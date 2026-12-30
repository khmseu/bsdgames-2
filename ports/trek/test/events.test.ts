import assert from "node:assert/strict";
import test from "node:test";

import {
  DEVICES,
  E_ATTACK,
  E_ENSLV,
  E_FIXDV,
  E_ISSUE,
  E_LRTB,
  E_REPRO,
  LIFESUP,
  SINS,
  createGameState,
  events,
  type EventDependencies,
} from "../src/index.js";

const dependencies = (
  overrides: Partial<EventDependencies> = {},
): EventDependencies => ({
  random: { ranf: () => 0, franf: () => 0.5 },
  write: () => undefined,
  confirmRestCancel: () => false,
  lose: (reason) => {
    throw new Error(`lost ${reason}`);
  },
  supernova: () => undefined,
  initQuadrant: () => undefined,
  damaged: () => false,
  killBase: () => undefined,
  attack: () => undefined,
  sector: () => ({ x: 0, y: 0 }),
  compKlingonDistance: () => undefined,
  dumpSubspaceRadio: () => false,
  ...overrides,
});

function timedState() {
  const state = createGameState();
  state.Move.time = 1;
  state.Now.date = 100;
  state.Now.resource = 100;
  state.Now.klings = 10;
  state.Now.time = 10;
  state.Param.energy = 5000;
  state.Param.shield = 1500;
  state.Param.regenfac = 0;
  state.Param.time = 10;
  return state;
}

test("events with no elapsed time only recomputes remaining time", () => {
  const state = createGameState();
  state.Move.time = 0;
  state.Now.resource = 42;
  state.Now.klings = 3;

  assert.equal(events(state, false, dependencies()), 0);
  assert.equal(state.Now.time, 14);
});

test("events advances resources and applies cloak, regeneration, and life support", () => {
  const state = timedState();
  state.Ship.cloaked = true;
  state.Param.cloakenergy = 20;
  state.Ship.energy = 1000;
  state.Ship.shield = 500;
  state.Ship.reserves = 10;

  events(
    state,
    false,
    dependencies({ damaged: (device) => device === LIFESUP }),
  );

  assert.equal(state.Now.date, 101);
  assert.equal(state.Now.resource, 90);
  assert.equal(state.Now.time, 9);
  assert.equal(state.Ship.energy, 980);
  assert.equal(state.Ship.shield, 500);
  assert.equal(state.Ship.reserves, 9);
  assert.equal(state.Ship.cloakgood, true);
});

test("events resolves repairs and recalibrates life support and SINS", () => {
  const state = timedState();
  state.Ship.reserves = 0;
  state.Event[0]!.evcode = E_FIXDV;
  state.Event[0]!.systemname = LIFESUP;
  state.Event[0]!.date = 100.5;
  state.Param.reserves = 8;
  state.Event[1]!.evcode = E_FIXDV;
  state.Event[1]!.systemname = SINS;
  state.Event[1]!.date = 100.75;
  const output: string[] = [];

  events(state, false, dependencies({ write: (text) => output.push(text) }));

  assert.equal(state.Event[0]!.evcode, 0);
  assert.equal(state.Event[1]!.evcode, 0);
  assert.equal(state.Ship.reserves, 8);
  assert.equal(state.Ship.sinsbad, true);
  assert.ok(
    output
      .join("")
      .includes(
        `${DEVICES[SINS]!.person} reports repair work on the ${DEVICES[SINS]!.name} finished.`,
      ),
  );
});

test("tractor beam moves the ship and truncates the requested move", () => {
  const state = timedState();
  state.Event[0]!.evcode = E_LRTB;
  state.Event[0]!.date = 100.25;
  state.Quad[0]![0]!.klings = 1;
  state.Quad[2]![3]!.klings = 9;
  state.Now.eventptr[E_LRTB] = state.Event[0]!;
  state.Param.eventdly[E_LRTB] = 1;
  let initialized = 0;
  events(
    state,
    false,
    dependencies({
      random: {
        ranf: (max) => (max === state.Now.klings ? 5 : 3),
        franf: () => 0.5,
      },
      initQuadrant: () => initialized++,
    }),
  );

  assert.equal(initialized, 1);
  assert.equal(state.Move.time, 0.25);
  assert.equal(state.Ship.quadx, 2);
  assert.equal(state.Ship.quady, 3);
});

test("rest schedules attacks and clears the rest attack afterward", () => {
  const state = timedState();
  state.Move.resting = true;
  state.Move.time = 1;
  let attacks = 0;

  events(
    state,
    false,
    dependencies({ attack: (resting) => resting && attacks++ }),
  );

  assert.equal(attacks, 1);
  assert.equal(state.Now.eventptr[E_ATTACK], null);
});

test("time expiration calls loss before processing later work", () => {
  const state = timedState();
  state.Now.resource = 5;
  let reason = 0;
  assert.throws(
    () =>
      events(
        state,
        false,
        dependencies({
          lose: (value) => {
            reason = value;
            throw new Error("lost");
          },
        }),
      ),
    /lost/,
  );
  assert.equal(reason, 1);
  assert.equal(state.Now.time, -0.5);
});

test("distress issue selects an inhabited attacked quadrant", () => {
  const state = timedState();
  state.Event[0]!.evcode = E_ISSUE;
  state.Event[0]!.date = 100.5;
  state.Param.eventdly[E_ISSUE] = 1;
  state.Param.eventdly[E_ENSLV] = 1;
  state.Param.eventdly[E_REPRO] = 1;
  state.Quad[4]![5]!.qsystemname = 14;
  state.Quad[4]![5]!.klings = 1;
  state.Quad[4]![5]!.stars = 1;
  const values = [4, 5];
  const output: string[] = [];

  events(
    state,
    false,
    dependencies({
      random: {
        ranf: (max) => (max === 8 ? values.shift()! : 0),
        franf: () => 0.5,
      },
      write: (text) => output.push(text),
    }),
  );

  assert.equal(state.Ship.distressed, 1);
  assert.notEqual(state.Quad[4]![5]!.qsystemname, 14);
  assert.ok(output.join("").includes("starsystem Echo IV"));
});
