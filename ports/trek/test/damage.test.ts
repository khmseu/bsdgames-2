import assert from "node:assert/strict";
import test from "node:test";

import {
  DEVICES,
  DOCKED,
  E_FIXDV,
  PHASER,
  WARP,
  createGameState,
  damage,
} from "../src/index.js";

test("damage ignores non-positive repair time", () => {
  const state = createGameState();
  const output: string[] = [];

  damage(state, WARP, 0, { write: (text) => output.push(text) });
  damage(state, WARP, -1, { write: (text) => output.push(text) });

  assert.equal(
    state.Event.some((event) => event.evcode === E_FIXDV),
    false,
  );
  assert.deepEqual(output, []);
});

test("damage schedules a new repair event", () => {
  const state = createGameState();
  state.Now.date = 100;
  const output: string[] = [];

  damage(state, PHASER, 12.5, { write: (text) => output.push(text) });

  const event = state.Now.eventptr[E_FIXDV]!;
  assert.equal(event.evcode, E_FIXDV);
  assert.equal(event.systemname, PHASER);
  assert.equal(event.date, 112.5);
  assert.deepEqual(output, [`\t${DEVICES[PHASER]!.name} damaged\n`]);
});

test("damage extends an existing repair and applies the dock factor", () => {
  const state = createGameState();
  state.Now.date = 100;
  state.Ship.cond = DOCKED;
  state.Param.dockfac = 0.5;

  damage(state, WARP, 4, { write: () => undefined });
  const event = state.Now.eventptr[E_FIXDV]!;
  assert.equal(event.date, 102);

  state.Now.date = 101;
  damage(state, WARP, 6, { write: () => undefined });
  assert.equal(event.date, 105);
});
