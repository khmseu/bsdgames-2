import assert from "node:assert/strict";
import test from "node:test";

import { autover, createGameState, RED } from "../src/index.js";

test("autover reproduces the C routine's state changes and calls", () => {
  const state = createGameState();
  state.Ship.shipname = "Enterprise";
  state.Ship.energy = 1000;
  state.Ship.shldup = true;
  state.Etc.nkling = 3;

  const output: string[] = [];
  const calls: Array<[string, ...number[]]> = [];
  autover(state, {
    random: {
      franf: () => 0.5,
      ranf: (max) => {
        assert.equal(max, 360);
        return 123;
      },
    },
    write: (text) => output.push(text),
    warp: (flag, course, distance) =>
      calls.push(["warp", flag, course, distance]),
    attack: (resting) => calls.push(["attack", resting]),
  });

  assert.equal(state.Ship.warp, 7);
  assert.equal(state.Ship.warp2, 49);
  assert.equal(state.Ship.warp3, 343);
  assert.equal(state.Etc.nkling, -1);
  assert.equal(state.Ship.cond, RED);
  assert.deepEqual(output, [
    "\u0007RED ALERT:  The Enterprise is in a supernova quadrant\n",
    "***  Emergency override attempts to hurl Enterprise to safety\n",
  ]);
  assert.deepEqual(calls, [
    ["warp", -1, 123, 750 / (343 * 2)],
    ["attack", 0],
  ]);
});

test("autover caps its emergency distance at 1.4142 quadrants", () => {
  const state = createGameState();
  state.Ship.energy = 1_000_000;

  let distance = 0;
  autover(state, {
    random: {
      franf: () => 0,
      ranf: () => 0,
    },
    write: () => undefined,
    warp: (_flag, _course, actualDistance) => {
      distance = actualDistance;
    },
    attack: () => undefined,
  });

  assert.equal(distance, 1.4142);
});
