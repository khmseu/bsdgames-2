import assert from "node:assert/strict";
import test from "node:test";

import {
  E_FIXDV,
  ENTERPRISE,
  LRSCAN,
  PHASER,
  Q_DISTRESSED,
  SHIELD,
  SRSCAN,
  createGameState,
  lrscan,
  srscan,
  type ShortRangeDependencies,
} from "../src/index.js";

test("lrscan checks damage, updates chart values, and preserves barriers", () => {
  const state = createGameState();
  state.Ship.quadx = 0;
  state.Ship.quady = 0;
  state.Quad[0]![0]!.klings = 2;
  state.Quad[0]![0]!.bases = 1;
  state.Quad[0]![0]!.stars = 3;
  state.Quad[0]![1]!.stars = -1;
  const output: string[] = [];

  lrscan(
    state,
    (device) => device === LRSCAN,
    (text) => output.push(text),
  );
  assert.equal(output.length, 0);
  lrscan(state, () => false, (text: string) => output.push(text));

  assert.equal(state.Quad[0]![0]!.scanned, 213);
  assert.equal(state.Quad[0]![1]!.scanned, 1000);
  const rendered = output.join("");
  assert.ok(rendered.startsWith("Long range scan for quadrant 0,0"));
  assert.ok(rendered.includes("  !  *  !  *  !  *  !"));
  assert.ok(rendered.includes(" 213 !"));
  assert.ok(rendered.includes(" /// !"));
});

const srDependencies = (
  overrides: Partial<ShortRangeDependencies> = {},
): ShortRangeDependencies => ({
  checkOut: () => false,
  damaged: () => false,
  confirm: () => true,
  hasInlineSetting: () => false,
  lengthName: () => "short",
  skillName: () => "novice",
  systemname: () => "Talos IV",
  write: () => undefined,
  ...overrides,
});

test("srscan renders map, status rows, and distressed system data", () => {
  const state = createGameState();
  state.Ship.sectx = 4;
  state.Ship.secty = 5;
  state.Sect[4]![5] = ENTERPRISE;
  state.Now.date = 1234;
  state.Ship.warp = 5;
  state.Ship.energy = 5000;
  state.Ship.torped = 10;
  state.Ship.shield = 750;
  state.Param.shield = 1500;
  state.Now.klings = 12;
  state.Now.time = 25;
  state.Ship.reserves = 4;
  state.Etc.statreport = true;
  state.Quad[0]![0]!.qsystemname = Q_DISTRESSED | 1;
  const output: string[] = [];

  srscan(
    state,
    0,
    srDependencies({ write: (text) => output.push(text) }),
  );

  const rendered = output.join("");
  assert.ok(rendered.includes("Short range sensor scan"));
  assert.ok(rendered.includes("stardate      1234.00"));
  assert.ok(rendered.includes("position      0,0/4,5"));
  assert.ok(rendered.includes("shields       down, 50%"));
  assert.ok(rendered.includes("life support  active"));
  assert.ok(rendered.endsWith("Distressed Starsystem Talos IV\n"));
});

test("srscan auto mode is skipped in slow mode and status-only bypasses sensor check", () => {
  const state = createGameState();
  let checks = 0;
  const output: string[] = [];
  const dependencies = srDependencies({
    checkOut: (device) => {
      checks++;
      return device === SRSCAN;
    },
    write: (text) => output.push(text),
  });

  srscan(state, -1, dependencies);
  assert.equal(checks, 0);
  assert.ok(output.join("").includes("current crew  0"));

  output.length = 0;
  state.Etc.fast = false;
  srscan(state, 1, { ...dependencies, checkOut: () => false });
  assert.deepEqual(output, []);
  assert.equal(state.Etc.statreport, true);
});

test("srscan reports damaged shields and inline status preference", () => {
  const state = createGameState();
  state.Etc.statreport = false;
  state.Param.shield = 1000;
  const output: string[] = [];
  state.Event[0]!.evcode = E_FIXDV;
  state.Event[0]!.systemname = SHIELD;

  srscan(
    state,
    0,
    srDependencies({
      hasInlineSetting: () => true,
      confirm: () => true,
      damaged: (device) => device === SHIELD || device === PHASER,
      write: (text) => output.push(text),
    }),
  );

  assert.equal(state.Etc.statreport, true);
  assert.ok(output.join("").includes("shields       damaged, 0%"));
});
