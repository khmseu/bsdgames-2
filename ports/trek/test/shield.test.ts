import assert from "node:assert/strict";
import test from "node:test";

import {
  CLOAK,
  DOCKED,
  QUEENE,
  SHIELD,
  SRSCAN,
  createGameState,
  setwarp,
  shield,
  type ShieldDependencies,
} from "../src/index.js";

test("setwarp updates all powers and retains warnings and limits", () => {
  const state = createGameState();
  const output: string[] = [];

  setwarp(state, -1, (text) => output.push(text));
  assert.equal(state.Ship.warp, 0);
  setwarp(state, 0.5, (text) => output.push(text));
  setwarp(state, 10.1, (text) => output.push(text));
  setwarp(state, 7, (text) => output.push(text));

  assert.deepEqual(output, [
    "Minimum warp speed is 1.0\n",
    "Maximum speed is warp 10.0\n",
    "Damage to warp engines may occur above warp 6.0\n",
  ]);
  assert.equal(state.Ship.warp, 7);
  assert.equal(state.Ship.warp2, 49);
  assert.equal(state.Ship.warp3, 343);
});

const shieldDependencies = (
  overrides: Partial<ShieldDependencies> = {},
): ShieldDependencies => ({
  damaged: () => false,
  out: () => undefined,
  hasInlineSetting: () => false,
  readSetting: () => true,
  confirm: () => true,
  write: () => undefined,
  ...overrides,
});

test("automatic shield control short-circuits with shields or scanners damaged", () => {
  const raised = createGameState();
  raised.Ship.shldup = true;
  shield(
    raised,
    1,
    shieldDependencies({
      damaged: () => assert.fail("damage should not be checked"),
    }),
  );
  assert.equal(raised.Move.free, false);

  const scannerBroken = createGameState();
  const checked: number[] = [];
  shield(
    scannerBroken,
    1,
    shieldDependencies({
      damaged: (device) => {
        checked.push(device);
        return device === SRSCAN;
      },
    }),
  );
  assert.deepEqual(checked, [SRSCAN]);
  assert.equal(scannerBroken.Ship.shldup, false);
});

test("raising shields spends energy and marks the move", () => {
  const state = createGameState();
  state.Move.free = true;
  state.Ship.energy = 500;
  state.Param.shupengy = 40;

  shield(state, 0, shieldDependencies());

  assert.equal(state.Ship.shldup, true);
  assert.equal(state.Ship.energy, 460);
  assert.equal(state.Move.free, false);
  assert.equal(state.Move.shldchg, true);
});

test("cloaking skips Queene and damaged cloak control", () => {
  const state = createGameState();
  state.Ship.ship = QUEENE;
  const output: string[] = [];
  shield(
    state,
    -1,
    shieldDependencies({ write: (text) => output.push(text) }),
  );
  assert.deepEqual(output, [
    "Ye Faire Queene does not have the cloaking device.\n",
  ]);

  state.Ship.ship = "E";
  const out: number[] = [];
  shield(
    state,
    -1,
    shieldDependencies({
      damaged: (device) => device === CLOAK,
      out: (device) => out.push(device),
    }),
  );
  assert.deepEqual(out, [CLOAK]);
});

test("docked controls report down and inline settings are honored", () => {
  const state = createGameState();
  state.Ship.cond = DOCKED;
  const output: string[] = [];
  shield(
    state,
    0,
    shieldDependencies({ write: (text) => output.push(text) }),
  );
  assert.equal(output[0], "Shields are down while docked\n");

  state.Ship.cond = 0;
  shield(
    state,
    0,
    shieldDependencies({
      hasInlineSetting: () => true,
      readSetting: () => false,
    }),
  );
  assert.equal(state.Ship.shldup, false);
});

test("damaged shield control reports unless invoked automatically", () => {
  const state = createGameState();
  const reported: number[] = [];
  const dependencies = shieldDependencies({
    damaged: (device) => device === SHIELD,
    out: (device) => reported.push(device),
  });

  shield(state, 0, dependencies);
  shield(state, 1, dependencies);
  assert.deepEqual(reported, [SHIELD]);
});
