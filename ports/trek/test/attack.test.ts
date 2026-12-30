import assert from "node:assert/strict";
import test from "node:test";

import {
  DOCKED,
  L_DSTRYD,
  SHIELD,
  SRSCAN,
  attack,
  createGameState,
  type AttackDependencies,
} from "../src/index.js";

const dependencies = (
  overrides: Partial<AttackDependencies> = {},
): AttackDependencies => ({
  random: {
    ranf: () => 0,
    franf: () => 0.5,
  },
  write: () => undefined,
  damaged: () => false,
  damage: () => undefined,
  klmove: () => undefined,
  lose: (reason) => {
    throw new Error(`lost ${reason}`);
  },
  ...overrides,
});

function attackState() {
  const state = createGameState();
  state.Move.free = false;
  state.Etc.nkling = 1;
  state.Now.date = 1234;
  state.Quad[0]![0]!.stars = 2;
  state.Ship.energy = 1000;
  state.Ship.shield = 500;
  state.Param.shield = 1000;
  state.Param.hitfac = 0.5;
  state.Param.phasfac = 0.8;
  state.Param.damprob[0] = 1000;
  state.Param.damfac[0] = 1;
  state.Game.skill = 1;
  Object.assign(state.Etc.klingon[0]!, {
    x: 3,
    y: 4,
    power: 100,
    avgdist: 2,
  });
  return state;
}

test("attack observes free, empty, supernova, cloak, and dock exits", () => {
  const scenarios = [
    (state: ReturnType<typeof attackState>) => (state.Move.free = true),
    (state: ReturnType<typeof attackState>) => (state.Etc.nkling = 0),
    (state: ReturnType<typeof attackState>) =>
      (state.Quad[0]![0]!.stars = -1),
    (state: ReturnType<typeof attackState>) => {
      state.Ship.cloaked = true;
      state.Ship.cloakgood = true;
    },
  ];
  for (const modify of scenarios) {
    const state = attackState();
    modify(state);
    const moves: number[] = [];
    attack(state, false, dependencies({ klmove: (flag) => moves.push(flag) }));
    assert.deepEqual(moves, []);
  }

  const state = attackState();
  state.Ship.cond = DOCKED;
  const moves: number[] = [];
  const output: string[] = [];
  attack(
    state,
    false,
    dependencies({
      klmove: (flag) => moves.push(flag),
      write: (text) => output.push(text),
    }),
  );
  assert.deepEqual(moves, [0]);
  assert.equal(output[0], "Starbase shields protect the Enterprise\n");
});

test("attack applies shield absorption, energy use, and Klingon depletion", () => {
  const state = attackState();
  state.Ship.shldup = true;
  const moves: number[] = [];
  const output: string[] = [];

  attack(
    state,
    false,
    dependencies({
      random: { ranf: () => 0, franf: () => 0.5 },
      klmove: (flag) => moves.push(flag),
      write: (text) => output.push(text),
    }),
  );

  assert.deepEqual(moves, [0, 1]);
  assert.equal(state.Etc.klingon[0]!.power, 80);
  assert.equal(state.Ship.shield, 480);
  assert.equal(state.Ship.energy, 980);
  assert.equal(
    output.join(""),
    "\nStardate 1234.00: Klingon attack:\n" +
      "\u0007HIT: 40 units from 3,4, shields absorb 50%, effective hit 20\n",
  );
});

test("attack reports critical damage and knocks down damaged shields", () => {
  const state = attackState();
  state.Ship.shldup = true;
  state.Param.hitfac = 10;
  state.Game.skill = 6;
  state.Param.damprob.fill(0);
  state.Param.damprob[SHIELD] = 1000;
  const damagedDevices: number[] = [];
  const output: string[] = [];

  attack(
    state,
    false,
    dependencies({
      random: {
        ranf: (max) => (max === 1000 ? 500 : 0),
        franf: () => 0.5,
      },
      damaged: (device) => device === SHIELD || device === SRSCAN,
      damage: (device, amount) => {
        damagedDevices.push(device);
        assert.ok(amount > 0);
      },
      write: (text) => output.push(text),
    }),
  );

  assert.deepEqual(damagedDevices, [SHIELD]);
  assert.equal(state.Ship.shldup, false);
  assert.equal(state.Move.shldchg, false);
  assert.ok(output.join("").includes("\u0007CRITICAL HIT!!!\u0007\n"));
  assert.ok(output.join("").includes("Sulu: Shields knocked down, captain.\n"));
});

test("attack loses immediately when an effective hit empties energy", () => {
  const state = attackState();
  state.Ship.energy = 1;
  state.Param.hitfac = 1;
  let loss = 0;

  assert.throws(
    () =>
      attack(
        state,
        false,
        dependencies({
          lose: (reason) => {
            loss = reason;
            throw new Error("lost");
          },
        }),
      ),
    /lost/,
  );
  assert.equal(loss, L_DSTRYD);
});

test("attack records casualties after severe hits", () => {
  const state = attackState();
  state.Param.hitfac = 10;
  state.Ship.crew = 100;
  state.Ship.energy = 10_000;
  state.Game.deaths = 0;
  let fractional = 0;

  attack(
    state,
    false,
    dependencies({
      random: {
        ranf: () => 11,
        franf: () => (fractional++ === 1 ? 1 : 0.5),
      },
    }),
  );

  assert.equal(state.Game.deaths, 6);
  assert.equal(state.Ship.crew, 94);
});
