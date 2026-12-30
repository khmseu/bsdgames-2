import assert from "node:assert/strict";
import test from "node:test";

import {
  DOCKED,
  GREEN,
  L_NOCREW,
  L_NOENGY,
  L_NOLIFE,
  L_SNOVA,
  RED,
  YELLOW,
  checkcond,
  createGameState,
  type CheckConditionDependencies,
} from "../src/index.js";

const calls = () => {
  const lost: number[] = [];
  const overrides: number[] = [];
  const distress: Array<[number, number, boolean]> = [];
  const dependencies: CheckConditionDependencies = {
    lose: (reason) => {
      lost.push(reason);
      throw new Error(`lost ${reason}`);
    },
    autover: () => overrides.push(1),
    killDistress: (x, y, inform) => distress.push([x, y, inform]),
  };
  return { dependencies, distress, lost, overrides };
};

test("checkcond reports life-support, energy, then crew loss in priority order", () => {
  for (const [field, value, reason] of [
    ["reserves", -1, L_NOLIFE],
    ["energy", 0, L_NOENGY],
    ["crew", 0, L_NOCREW],
  ] as const) {
    const state = createGameState();
    state.Ship.reserves = 1;
    state.Ship.energy = 1;
    state.Ship.crew = 1;
    state.Ship[field] = value;
    const observed = calls();

    assert.throws(() => checkcond(state, observed.dependencies));
    assert.deepEqual(observed.lost, [reason]);
  }
});

test("automatic override mode returns before supernova and condition checks", () => {
  const state = createGameState();
  state.Ship.reserves = 1;
  state.Ship.energy = 10;
  state.Ship.crew = 1;
  state.Etc.nkling = -1;
  state.Quad[0]![0]!.stars = -1;
  const observed = calls();

  checkcond(state, observed.dependencies);
  assert.deepEqual(observed.overrides, []);
  assert.deepEqual(observed.distress, []);
});

test("an uncleared supernova calls override and then loses the ship", () => {
  const state = createGameState();
  state.Ship.reserves = 1;
  state.Ship.energy = 10;
  state.Ship.crew = 1;
  state.Quad[0]![0]!.stars = -1;
  const observed = calls();

  assert.throws(() => checkcond(state, observed.dependencies), /lost 6/);
  assert.deepEqual(observed.overrides, [1]);
  assert.deepEqual(observed.lost, [L_SNOVA]);
});

test("checkcond clears distress and assigns green, yellow, or red", () => {
  for (const [klingons, energy, expected] of [
    [0, 2000, GREEN],
    [0, 999, YELLOW],
    [1, 999, RED],
  ] as const) {
    const state = createGameState();
    state.Ship.reserves = 1;
    state.Ship.energy = energy;
    state.Ship.crew = 1;
    state.Etc.nkling = klingons;
    state.Param.energylow = 1000;
    const observed = calls();

    checkcond(state, observed.dependencies);
    assert.equal(state.Ship.cond, expected);
    assert.equal(observed.distress.length, klingons === 0 ? 1 : 0);
  }
});

test("docked condition remains docked", () => {
  const state = createGameState();
  state.Ship.reserves = 1;
  state.Ship.energy = 10;
  state.Ship.crew = 1;
  state.Ship.cond = DOCKED;
  state.Param.energylow = 1000;
  const observed = calls();

  checkcond(state, observed.dependencies);
  assert.equal(state.Ship.cond, DOCKED);
});
