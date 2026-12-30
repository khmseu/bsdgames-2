import assert from "node:assert/strict";
import test from "node:test";

import {
  BASE,
  EMPTY,
  ENTERPRISE,
  E_LRTB,
  HOLE,
  L_NEGENB,
  STAR,
  createGameState,
  move,
  type MoveDependencies,
} from "../src/index.js";

function movement(
  state: ReturnType<typeof createGameState>,
  overrides: Partial<MoveDependencies> = {},
): MoveDependencies {
  const beam = state.Event[0]!;
  beam.evcode = E_LRTB;
  beam.date = 1e50;
  state.Now.eventptr[E_LRTB] = beam;
  return {
    random: { ranf: () => 0, franf: () => 0.5 },
    write: () => undefined,
    damaged: () => false,
    compKlingonDistance: () => undefined,
    attack: () => undefined,
    checkCondition: () => undefined,
    dump: () => undefined,
    lose: (reason) => {
      throw new Error(`lost ${reason}`);
    },
    initQuadrant: () => undefined,
    ram: () => undefined,
    ...overrides,
  };
}

test("move follows an unobstructed course and computes actual time", () => {
  const state = createGameState();
  state.Ship.sectx = 5;
  state.Ship.secty = 5;
  state.Sect[5]![5] = ENTERPRISE;
  const dependencies = movement(state);

  const time = move(state, 0, 0, 0.1, 2, dependencies);

  assert.equal(state.Ship.sectx, 3);
  assert.equal(state.Ship.secty, 5);
  assert.equal(state.Move.free, false);
  assert.equal(state.Sect[3]![5], ENTERPRISE);
  assert.ok(Math.abs(time - 0.1) < 1e-12);
});

test("move truncates at a long range tractor beam", () => {
  const state = createGameState();
  state.Ship.sectx = 5;
  state.Ship.secty = 5;
  const dependencies = movement(state);
  state.Now.eventptr[E_LRTB]!.date = 0.2;
  state.Now.date = 0;

  const time = move(state, 0, 0, 1, 1, dependencies);

  assert.ok(Math.abs(time - 0.205) < 1e-12);
  assert.equal(state.Ship.sectx, 3);
});

test("move stops before an obstacle while the computer works", () => {
  const state = createGameState();
  state.Ship.sectx = 5;
  state.Ship.secty = 5;
  state.Sect[4]![5] = STAR;
  state.Param.stopengy = 10;
  state.Ship.energy = 100;
  const output: string[] = [];
  const dependencies = movement(state, { write: (text) => output.push(text) });

  const time = move(state, 0, 0, 1, 1, dependencies);

  assert.equal(state.Ship.sectx, 5);
  assert.equal(state.Ship.energy, 90);
  assert.equal(time, 0);
  assert.equal(
    output[0],
    "Computer reports navigation error; Enterprise stopped at 5,5\n",
  );
  assert.equal(state.Sect[4]![5], STAR);
});

test("move rams an obstacle when the computer is damaged", () => {
  const state = createGameState();
  state.Ship.sectx = 5;
  state.Ship.secty = 5;
  state.Sect[4]![5] = BASE;
  const collisions: Array<[number, number]> = [];
  const dependencies = movement(state, {
    damaged: (device) => device === 7,
    ram: (x, y) => collisions.push([x, y]),
  });

  move(state, 0, 0, 1, 1, dependencies);
  assert.deepEqual(collisions, [[4, 5]]);
});

test("move handles a black hole and reinitializes the quadrant", () => {
  const state = createGameState();
  state.Ship.sectx = 5;
  state.Ship.secty = 5;
  state.Sect[4]![5] = HOLE;
  const calls: string[] = [];
  const dependencies = movement(state, {
    damaged: (device) => device === 7,
    dump: (blackHole) => calls.push(`dump:${blackHole}`),
    initQuadrant: () => calls.push("init"),
  });

  move(state, 1, 0, 1, 1, dependencies);
  assert.deepEqual(calls, ["dump:true", "init"]);
});

test("move entering a boundary attacks, checks conditions, and bounces", () => {
  const state = createGameState();
  state.Ship.quadx = 0;
  state.Ship.quady = 0;
  state.Ship.sectx = 0;
  state.Ship.secty = 0;
  const calls: string[] = [];
  const dependencies = movement(state, {
    compKlingonDistance: () => calls.push("distance"),
    attack: () => calls.push("attack"),
    checkCondition: () => calls.push("condition"),
    dump: () => {
      calls.push("dump");
      state.Ship.quadx = 1;
      state.Ship.quady = 1;
      state.Ship.sectx = 1;
      state.Ship.secty = 1;
    },
    initQuadrant: () => calls.push("init"),
  });

  move(state, 0, 0, 1, 1, dependencies);

  assert.deepEqual(calls, [
    "distance",
    "attack",
    "condition",
    "dump",
    "init",
    "distance",
  ]);
});

test("move loses at the negative energy barrier if the computer is damaged", () => {
  const state = createGameState();
  state.Ship.quadx = 0;
  state.Ship.sectx = 0;
  const dependencies = movement(state, {
    damaged: (device) => device === 7,
  });
  let reason = 0;
  dependencies.lose = (value) => {
    reason = value;
    throw new Error("lost");
  };

  assert.throws(() => move(state, 0, 0, 1, 1, dependencies), /lost/);
  assert.equal(reason, L_NEGENB);
});
