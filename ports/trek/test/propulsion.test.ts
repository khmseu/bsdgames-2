import assert from "node:assert/strict";
import test from "node:test";

import {
  DOCKED,
  E_FIXDV,
  E_LRTB,
  IMPULSE,
  WARP,
  captureTimeSnapshot,
  createGameState,
  impulse,
  warp,
  type ImpulseDependencies,
  type WarpDependencies,
} from "../src/index.js";

const warpDependencies = (
  overrides: Partial<WarpDependencies> = {},
): WarpDependencies => ({
  random: { ranf: () => 100, franf: () => 0.5 },
  write: () => undefined,
  damaged: () => false,
  out: () => undefined,
  confirm: () => true,
  damage: () => undefined,
  move: (_flag, _course, time) => time,
  lose: (reason) => {
    throw new Error(`lost ${reason}`);
  },
  pause: () => undefined,
  ...overrides,
});

test("impulse handles dock, damage, warnings, and actual distance energy", () => {
  const state = createGameState();
  state.Ship.energy = 100;
  state.Now.time = 10;
  state.Ship.cond = DOCKED;
  const output: string[] = [];
  const base: ImpulseDependencies = {
    damaged: () => false,
    out: () => undefined,
    readCourseDistance: () => ({ course: 90, distance: 1 }),
    confirm: () => false,
    move: (_course, time) => time,
    write: (text) => output.push(text),
  };
  impulse(state, base);
  assert.equal(output[0], "Scotty: Sorry captain, but we are still docked.\n");

  state.Ship.cond = 0;
  const reported: number[] = [];
  impulse(state, {
    ...base,
    damaged: (device) => device === IMPULSE,
    out: (d) => reported.push(d),
  });
  assert.deepEqual(reported, [IMPULSE]);

  output.length = 0;
  impulse(state, { ...base, confirm: () => true, move: () => 0.5 });
  assert.equal(state.Ship.energy, 75.25);
  assert.deepEqual(output, [
    "Scotty: That would consume 120% of our remaining energy.\n",
    "Aye aye, sir\n",
    "Spock: That would take 105% of our remaining time.\n",
    "(He's finally gone mad)\n",
  ]);
});

test("warp handles dock and damaged warp drive exits", () => {
  const state = createGameState();
  state.Ship.cond = DOCKED;
  const output: string[] = [];
  warp(
    state,
    0,
    0,
    1,
    warpDependencies({ write: (text) => output.push(text) }),
  );
  assert.equal(output[0], "Enterprise is docked\n");

  state.Ship.cond = 0;
  const reported: number[] = [];
  warp(
    state,
    0,
    0,
    1,
    warpDependencies({
      damaged: (device) => device === WARP,
      out: (device) => reported.push(device),
    }),
  );
  assert.deepEqual(reported, [WARP]);
});

test("warp shortens high-speed movement and subtracts actual energy", () => {
  const state = createGameState();
  state.Ship.warp = 7;
  state.Ship.warp2 = 49;
  state.Ship.warp3 = 343;
  state.Ship.energy = 10_000;
  state.Now.time = 100;
  state.Param.warptime = 10;
  const damaged: Array<[number, number]> = [];
  const moved: number[] = [];

  warp(
    state,
    0,
    90,
    2,
    warpDependencies({
      random: { ranf: () => 0, franf: () => 0.5 },
      damage: (device, amount) => damaged.push([device, amount]),
      move: (_flag, _course, time) => {
        moved.push(time);
        return time;
      },
    }),
  );

  assert.equal(moved.length, 1);
  assert.ok(Math.abs(moved[0]! - (2 / 4.9) * 0.5) < 1e-12);
  assert.equal(damaged[0]![0], WARP);
  assert.ok(Math.abs(state.Ship.energy - 9657) < 1e-9);
});

test("warp positive portal advances dates and matching events", () => {
  const state = createGameState();
  state.Ship.warp = 10;
  state.Ship.warp2 = 100;
  state.Ship.warp3 = 1000;
  state.Ship.energy = 100_000;
  state.Now.time = 1000;
  state.Param.warptime = 10;
  state.Now.date = 100;
  state.Event[0]!.evcode = E_LRTB;
  state.Event[0]!.date = 200;
  const rolls = [100, 0, 0, 0];

  warp(
    state,
    0,
    0,
    10,
    warpDependencies({
      random: {
        ranf: () => rolls.shift() ?? 100,
        franf: () => 0.5,
      },
    }),
  );

  assert.equal(state.Now.date, 130);
  assert.equal(state.Event[0]!.date, 230);
});

test("warp negative portal restores a captured structured snapshot", () => {
  const state = createGameState();
  state.Now.date = 50;
  state.Quad[0]![0]!.stars = 3;
  state.Event[0]!.evcode = E_FIXDV;
  state.Event[0]!.date = 55;
  state.Now.eventptr[E_FIXDV] = state.Event[0]!;
  captureTimeSnapshot(state);
  state.Now.date = 100;
  state.Quad[0]![0]!.stars = 9;
  state.Event[0]!.date = 150;
  state.Game.snap = true;
  state.Ship.warp = 10;
  state.Ship.warp2 = 100;
  state.Ship.warp3 = 1000;
  state.Ship.energy = 100_000;
  state.Now.time = 1000;
  state.Param.warptime = 10;
  const rolls = [100, 0, 40, 100];

  warp(
    state,
    0,
    0,
    1,
    warpDependencies({
      random: {
        ranf: () => rolls.shift() ?? 100,
        franf: () => 0.5,
      },
    }),
  );

  assert.equal(state.Now.date, 50);
  assert.equal(state.Quad[0]![0]!.stars, 3);
  assert.equal(state.Now.eventptr[E_FIXDV], state.Event[0]);
  assert.equal(state.Event[0]!.date, 5);
});
