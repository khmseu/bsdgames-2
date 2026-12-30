import assert from "node:assert/strict";
import test from "node:test";

import {
  EMPTY,
  KLINGON,
  MAXKLQUAD,
  STAR,
  createGameState,
  klmove,
} from "../src/index.js";

test("klmove leaves a Klingon in place when its movement roll misses", () => {
  const state = createGameState();
  state.Etc.nkling = 1;
  state.Param.moveprob[0] = 0;
  Object.assign(state.Etc.klingon[0]!, {
    x: 3,
    y: 3,
    avgdist: 2,
    dist: 2,
    power: 100,
  });
  state.Sect[3]![3] = KLINGON;
  const output: string[] = [];

  klmove(state, 0, {
    random: { ranf: () => 0, franf: () => 0 },
    damaged: () => false,
    write: (text) => output.push(text),
  });

  assert.deepEqual(
    { x: state.Etc.klingon[0]!.x, y: state.Etc.klingon[0]!.y },
    { x: 3, y: 3 },
  );
  assert.deepEqual(output, []);
});

test("klmove moves toward the Enterprise and recomputes distance", () => {
  const state = createGameState();
  state.Ship.sectx = 5;
  state.Ship.secty = 5;
  state.Move.newquad = 0;
  state.Etc.nkling = 1;
  Object.assign(state.Etc.klingon[0]!, {
    x: 2,
    y: 2,
    avgdist: 1,
    dist: 10,
    power: 100,
  });
  state.Sect[2]![2] = KLINGON;
  state.Param.moveprob[0] = 100;
  state.Param.movefac[0] = 1;
  const output: string[] = [];
  const random = [0, 26, 1, 1];

  klmove(state, 0, {
    random: { ranf: () => random.shift() ?? 0, franf: () => 0 },
    damaged: () => false,
    write: (text) => output.push(text),
  });

  const klingon = state.Etc.klingon[0]!;
  assert.notDeepEqual([klingon.x, klingon.y], [2, 2]);
  assert.equal(state.Sect[klingon.x]![klingon.y], KLINGON);
  assert.equal(state.Sect[2]![2], EMPTY);
  assert.equal(klingon.dist, Math.hypot(5 - klingon.x, 5 - klingon.y));
  assert.ok(output[0]!.includes("moves to"));
});

test("klmove transfers a Klingon escaping to a neighboring quadrant", () => {
  const state = createGameState();
  state.Ship.quadx = 2;
  state.Ship.quady = 2;
  state.Ship.sectx = 5;
  state.Ship.secty = 5;
  state.Etc.nkling = 1;
  Object.assign(state.Etc.klingon[0]!, {
    x: 0,
    y: 0,
    avgdist: 8,
    dist: 8,
    power: 100,
  });
  state.Sect[0]![0] = KLINGON;
  state.Quad[2]![2]!.klings = 1;
  state.Quad[1]![1]!.klings = MAXKLQUAD - 1;
  state.Quad[1]![1]!.scanned = 200;
  state.Quad[2]![2]!.scanned = 300;
  state.Param.moveprob[0] = 100;
  state.Param.movefac[0] = -1;
  const output: string[] = [];
  const random = [0, 74, 1, 1];

  klmove(state, 0, {
    random: { ranf: () => random.shift() ?? 0, franf: () => 0 },
    damaged: () => false,
    write: (text) => output.push(text),
  });

  assert.equal(state.Etc.nkling, 0);
  assert.equal(state.Quad[1]![1]!.klings, MAXKLQUAD);
  assert.equal(state.Quad[2]![2]!.klings, 0);
  assert.equal(state.Quad[1]![1]!.scanned, 300);
  assert.equal(state.Quad[2]![2]!.scanned, 200);
  assert.equal(state.Sect[0]![0], EMPTY);
  assert.equal(output[0], "Klingon at 0,0 escapes to quadrant 1,1\n");
});

test("klmove avoids occupied sectors", () => {
  const state = createGameState();
  state.Ship.sectx = 5;
  state.Ship.secty = 5;
  state.Etc.nkling = 1;
  Object.assign(state.Etc.klingon[0]!, {
    x: 2,
    y: 2,
    avgdist: 2,
    dist: 2,
    power: 100,
  });
  state.Sect[2]![2] = KLINGON;
  state.Sect[3]![3] = STAR;
  state.Param.moveprob[0] = 100;
  state.Param.movefac[0] = 1;
  const random = [0, 26, 1, 1];

  klmove(state, 0, {
    random: { ranf: () => random.shift() ?? 0, franf: () => 0 },
    damaged: () => false,
    write: () => undefined,
  });

  assert.equal(state.Sect[3]![3], STAR);
});
