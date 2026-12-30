import assert from "node:assert/strict";
import test from "node:test";

import {
  BASE,
  EMPTY,
  ENTERPRISE,
  HOLE,
  INHABIT,
  KLINGON,
  RED,
  STAR,
  compkldist,
  createGameState,
  initquad,
  sector,
  type InitQuadrantDependencies,
} from "../src/index.js";

test("compkldist calculates averages and sorts Klingons by distance", () => {
  const state = createGameState();
  state.Ship.sectx = 0;
  state.Ship.secty = 0;
  state.Etc.nkling = 3;
  Object.assign(state.Etc.klingon[0]!, { x: 3, y: 4, dist: 1 });
  Object.assign(state.Etc.klingon[1]!, { x: 0, y: 2, dist: 8 });
  Object.assign(state.Etc.klingon[2]!, { x: 1, y: 0, dist: 4 });

  compkldist(state, false);
  assert.deepEqual(
    state.Etc.klingon.slice(0, 3).map(({ dist, avgdist }) => ({
      dist,
      avgdist,
    })),
    [
      { dist: 1, avgdist: 2.5 },
      { dist: 2, avgdist: 5 },
      { dist: 5, avgdist: 3 },
    ],
  );
});

test("sector retries occupied positions", () => {
  const state = createGameState();
  state.Sect[1]![2] = STAR;
  const values = [1, 2, 3, 4];

  const coordinate = sector(state, {
    franf: () => 0,
    ranf: () => values.shift()!,
  });

  assert.deepEqual(coordinate, { x: 3, y: 4 });
});

test("initquad populates every original object type and raises condition red", () => {
  const state = createGameState();
  const quadrant = state.Quad[2]![3]!;
  quadrant.klings = 2;
  quadrant.bases = 1;
  quadrant.qsystemname = 1;
  quadrant.holes = 1;
  quadrant.stars = 2;
  state.Ship.quadx = 2;
  state.Ship.quady = 3;
  state.Ship.sectx = 0;
  state.Ship.secty = 0;
  state.Param.klingpwr = 250;
  const values = [1, 0, 0, 1, 2, 2, 3, 3, 4, 4, 5, 5];
  const shieldCalls: number[] = [];
  const output: string[] = [];
  const dependencies: InitQuadrantDependencies = {
    random: {
      franf: () => 0,
      ranf: () => values.shift()!,
    },
    damaged: () => false,
    shield: (setting) => shieldCalls.push(setting),
    write: (text) => output.push(text),
  };

  initquad(state, false, dependencies);

  assert.equal(state.Ship.cond, RED);
  assert.deepEqual(output, ["Condition RED\n"]);
  assert.deepEqual(shieldCalls, [1]);
  assert.equal(state.Move.newquad, 1);
  assert.equal(state.Sect[0]![0], ENTERPRISE);
  assert.equal(
    state.Etc.klingon.slice(0, 2).every(({ power }) => power === 250),
    true,
  );
  const all = state.Sect.flat();
  assert.equal(all.filter((symbol) => symbol === KLINGON).length, 2);
  assert.equal(all.filter((symbol) => symbol === BASE).length, 1);
  assert.equal(all.filter((symbol) => symbol === INHABIT).length, 1);
  assert.equal(all.filter((symbol) => symbol === HOLE).length, 1);
  assert.equal(all.filter((symbol) => symbol === STAR).length, 1);
  assert.equal(all.filter((symbol) => symbol === EMPTY).length, 93);
});

test("initquad leaves a supernova quadrant untouched", () => {
  const state = createGameState();
  state.Quad[0]![0]!.stars = -1;
  state.Sect[1]![1] = STAR;

  initquad(state, false, {
    random: { franf: () => 0, ranf: () => 0 },
    damaged: () => false,
    shield: () => assert.fail("shield should not be called"),
    write: () => assert.fail("output should not be written"),
  });

  assert.equal(state.Sect[1]![1], STAR);
  assert.equal(state.Move.newquad, 0);
});
