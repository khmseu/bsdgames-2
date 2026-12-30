import assert from "node:assert/strict";
import test from "node:test";

import {
  Q_DISTRESSED,
  SYSTEM_NAMES,
  createGameState,
  systemname,
} from "../src/index.js";

test("systemname returns the name for an inhabited quadrant", () => {
  const state = createGameState();
  const quadrant = state.Quad[2]![3]!;
  quadrant.qsystemname = 17;

  assert.equal(systemname(state, quadrant), SYSTEM_NAMES[17]);
});

test("systemname resolves distressed quadrants through the event table", () => {
  const state = createGameState();
  const quadrant = state.Quad[0]![0]!;
  quadrant.qsystemname = Q_DISTRESSED | 4;
  state.Event[4]!.systemname = 23;

  assert.equal(systemname(state, quadrant), SYSTEM_NAMES[23]);
});

test("systemname returns undefined when there is no starsystem", () => {
  const state = createGameState();
  const quadrant = state.Quad[0]![0]!;

  assert.equal(systemname(state, quadrant), undefined);

  quadrant.qsystemname = Q_DISTRESSED | 4;
  state.Event[4]!.systemname = 0;
  assert.equal(systemname(state, quadrant), undefined);
});
