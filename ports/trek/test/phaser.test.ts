import assert from "node:assert/strict";
import test from "node:test";

import {
  COMPUTER,
  DOCKED,
  PHASER,
  createGameState,
  phaser,
  type PhaserDependencies,
} from "../src/index.js";

const dependencies = (
  overrides: Partial<PhaserDependencies> = {},
): PhaserDependencies => ({
  random: { franf: () => 0.5, ranf: () => 0 },
  write: () => undefined,
  damaged: () => false,
  out: () => undefined,
  killKlingon: () => undefined,
  skipLine: () => undefined,
  ...overrides,
});

function target(state: ReturnType<typeof createGameState>, power = 1000) {
  state.Etc.nkling = 1;
  Object.assign(state.Etc.klingon[0]!, {
    x: 3,
    y: 3,
    dist: 4,
    power,
  });
}

test("phaser exits for dock, damaged control, shields, and cloak", () => {
  const outputs = [
    "Phasers cannot fire through starbase shields\n",
    "Sulu: Captain, we cannot fire through shields.\n",
  ];
  const state = createGameState();
  const seen: string[] = [];
  state.Ship.cond = DOCKED;
  phaser(state, undefined, dependencies({ write: (text) => seen.push(text) }));
  state.Ship.cond = 0;
  state.Ship.shldup = true;
  phaser(state, undefined, dependencies({ write: (text) => seen.push(text) }));
  assert.deepEqual(seen, outputs);

  const out: number[] = [];
  state.Ship.shldup = false;
  phaser(
    state,
    undefined,
    dependencies({
      damaged: (device) => device === PHASER,
      out: (device) => out.push(device),
    }),
  );
  assert.deepEqual(out, [PHASER]);
});

test("manual phasers validate energy and deduct only valid requests", () => {
  const state = createGameState();
  state.Ship.energy = 100;
  const output: string[] = [];
  phaser(
    state,
    {
      mode: "manual",
      banks: [{ units: 101, angle: 0, spread: 0 }],
    },
    dependencies({ write: (text) => output.push(text) }),
  );
  assert.equal(state.Ship.energy, 100);
  assert.ok(output.includes("available energy exceeded.  "));

  target(state, 1000);
  phaser(
    state,
    {
      mode: "manual",
      banks: [{ units: 50, angle: 315, spread: 0 }],
    },
    dependencies(),
  );
  assert.equal(state.Ship.energy, 50);
  assert.equal(state.Move.free, false);
});

test("automatic phasers require targets and a working computer", () => {
  const state = createGameState();
  state.Ship.energy = 1000;
  const output: string[] = [];
  phaser(
    state,
    { mode: "automatic", units: 100 },
    dependencies({ write: (text) => output.push(text) }),
  );
  assert.ok(output.join("").includes("no Klingons"));

  target(state);
  let skipped = 0;
  phaser(
    state,
    { mode: "automatic", units: 100 },
    dependencies({
      damaged: (device) => device === COMPUTER,
      skipLine: () => skipped++,
      write: (text) => output.push(text),
    }),
  );
  assert.equal(skipped, 1);
  assert.ok(output.join("").includes("Computer damaged, manual selected"));
});

test("automatic phasers allocate energy, hit, and destroy a Klingon", () => {
  const state = createGameState();
  state.Ship.energy = 2000;
  state.Ship.sectx = 5;
  state.Ship.secty = 5;
  target(state, 1);
  const killed: Array<[number, number]> = [];
  const output: string[] = [];

  phaser(
    state,
    { mode: "automatic", units: 1000 },
    dependencies({
      random: { franf: () => 0.5, ranf: () => 0 },
      killKlingon: (x, y) => {
        killed.push([x, y]);
        state.Etc.nkling = 0;
      },
      write: (text) => output.push(text),
    }),
  );

  assert.deepEqual(killed, [[3, 3]]);
  assert.equal(state.Ship.energy, 1000);
  assert.ok(output.join("").includes("Phaser bank 0 fires"));
});

test("manual phaser remainder is reported as empty-space overkill", () => {
  const state = createGameState();
  state.Ship.energy = 100;
  state.Etc.nkling = 0;
  const output: string[] = [];
  phaser(
    state,
    { mode: "manual", banks: [{ units: 100, angle: 0, spread: 0 }] },
    dependencies({
      damaged: () => false,
      write: (text) => output.push(text),
    }),
  );

  assert.ok(output.join("").includes("100 units expended on empty space"));
});
