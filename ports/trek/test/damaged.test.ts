import assert from "node:assert/strict";
import test from "node:test";

import {
  E_FIXDV,
  E_HIDDEN,
  LRSCAN,
  PHASER,
  createGameState,
  damaged,
} from "../src/index.js";

test("damaged finds a scheduled repair for the requested device", () => {
  const state = createGameState();
  state.Event[6]!.evcode = E_FIXDV;
  state.Event[6]!.systemname = PHASER;

  assert.equal(damaged(state, PHASER), true);
  assert.equal(damaged(state, LRSCAN), false);
});

test("damaged requires the exact device-fix event code", () => {
  const state = createGameState();
  state.Event[6]!.evcode = E_HIDDEN + E_FIXDV;
  state.Event[6]!.systemname = PHASER;

  assert.equal(damaged(state, PHASER), false);
});
