import assert from "node:assert/strict";
import test from "node:test";

import {
  DOCKED,
  E_FIXDV,
  PHASER,
  SRSCAN,
  checkOut,
  createGameState,
  dcrept,
  out,
} from "../src/index.js";

test("out preserves singular and plural device grammar", () => {
  const output: string[] = [];
  out(PHASER, (text) => output.push(text));
  out(SRSCAN, (text) => output.push(text));

  assert.deepEqual(output, [
    "Sulu reports phasers are damaged\n",
    "Scotty reports S.R. scanners are damaged\n",
  ]);
});

test("checkOut permits a damaged device only while docked", () => {
  const state = createGameState();
  state.Event[0]!.evcode = E_FIXDV;
  state.Event[0]!.systemname = PHASER;
  const output: string[] = [];

  assert.equal(
    checkOut(state, PHASER, (text) => output.push(text)),
    true,
  );
  state.Ship.cond = DOCKED;
  assert.equal(
    checkOut(state, PHASER, (text) => output.push(text)),
    false,
  );
  assert.equal(output.at(-1), "  Using starbase phasers\n");
});

test("dcrept reports repair times in flight and while docked", () => {
  const state = createGameState();
  state.Now.date = 100;
  state.Param.dockfac = 0.5;
  state.Event[0]!.evcode = E_FIXDV;
  state.Event[0]!.systemname = PHASER;
  state.Event[0]!.date = 104;
  const output: string[] = [];

  dcrept(state, (text) => output.push(text));

  assert.equal(
    output.join(""),
    "Damage control report:\n\t\t\t  repair times\ndevice\t\t\tin flight  docked\n" +
      "phasers                    4.00     2.00\n",
  );
});

test("dcrept reassures the captain when every device is functional", () => {
  const state = createGameState();
  const output: string[] = [];

  dcrept(state, (text) => output.push(text));
  assert.deepEqual(output, [
    "Damage control report:\n",
    "All devices functional\n",
  ]);
});
