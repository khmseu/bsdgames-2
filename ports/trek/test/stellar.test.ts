import assert from "node:assert/strict";
import test from "node:test";

import {
  BASE,
  EMPTY,
  ENTERPRISE,
  HOLE,
  INHABIT,
  KLINGON,
  L_SNOVA,
  STAR,
  createGameState,
  nova,
  snova,
  type NovaDependencies,
  type SupernovaDependencies,
} from "../src/index.js";

const novaDependencies = (
  overrides: Partial<NovaDependencies> = {},
): NovaDependencies => ({
  random: { ranf: () => 50, franf: () => 0.5 },
  write: () => undefined,
  supernova: () => undefined,
  killKlingon: () => undefined,
  killSystem: () => undefined,
  killBase: () => undefined,
  lose: (reason) => {
    throw new Error(`lost ${reason}`);
  },
  ...overrides,
});

test("nova honors failed and supernova rolls", () => {
  const state = createGameState();
  state.Quad[0]![0]!.stars = 2;
  state.Sect[2]![2] = STAR;
  const calls: string[] = [];
  let rolls = [0];
  nova(
    state,
    2,
    2,
    novaDependencies({
      random: { ranf: () => rolls.shift() ?? 0, franf: () => 0 },
      write: () => calls.push("failed"),
    }),
  );
  assert.deepEqual(calls, ["failed"]);
  rolls = [50, 0];
  nova(
    state,
    2,
    2,
    novaDependencies({
      random: { ranf: () => rolls.shift() ?? 0, franf: () => 0 },
      supernova: () => calls.push("supernova"),
    }),
  );
  assert.deepEqual(calls, ["failed", "supernova"]);
});

test("nova can become a hole and destroys adjacent objects", () => {
  const state = createGameState();
  state.Quad[0]![0]!.stars = 1;
  state.Sect[2]![2] = STAR;
  state.Sect[1]![1] = KLINGON;
  state.Sect[1]![2] = INHABIT;
  state.Sect[2]![3] = BASE;
  state.Ship.sectx = 3;
  state.Ship.secty = 3;
  state.Sect[3]![3] = ENTERPRISE;
  state.Ship.energy = 3000;
  const rolls = [50, 50, 0];
  const killed: string[] = [];

  nova(
    state,
    2,
    2,
    novaDependencies({
      random: { ranf: () => rolls.shift() ?? 50, franf: () => 0 },
      killKlingon: () => killed.push("klingon"),
      killSystem: () => killed.push("system"),
      killBase: () => killed.push("base"),
      lose: () => {
        throw new Error("unexpected loss");
      },
    }),
  );

  assert.equal(state.Sect[2]![2], HOLE);
  assert.equal(state.Quad[0]![0]!.holes, 1);
  assert.equal(state.Game.kills, 1);
  assert.deepEqual(killed.sort(), ["base", "klingon", "system"]);
  assert.equal(state.Ship.energy, 1000);
});

test("nova shield and energy damage can lose the Enterprise", () => {
  const state = createGameState();
  state.Quad[0]![0]!.stars = 1;
  state.Sect[2]![2] = STAR;
  state.Sect[3]![2] = ENTERPRISE;
  state.Ship.sectx = 3;
  state.Ship.secty = 2;
  state.Ship.shldup = true;
  state.Ship.shield = 500;
  state.Ship.energy = 1000;

  assert.throws(
    () =>
      nova(
        state,
        2,
        2,
        novaDependencies({
          random: { ranf: () => 50, franf: () => 0 },
        }),
      ),
    /lost 5/,
  );
  assert.equal(state.Ship.shield, 0);
  assert.equal(state.Ship.energy, -500);
});

const superDependencies = (
  overrides: Partial<SupernovaDependencies> = {},
): SupernovaDependencies => ({
  random: { ranf: () => 0, franf: () => 0 },
  write: () => undefined,
  pause: () => undefined,
  damaged: () => false,
  lose: (reason) => {
    throw new Error(`lost ${reason}`);
  },
  killBase: () => undefined,
  killDistress: () => undefined,
  win: () => {
    throw new Error("won");
  },
  ...overrides,
});

test("local supernova destroys nearby ship immediately", () => {
  const state = createGameState();
  state.Quad[0]![0]!.stars = 1;
  state.Ship.sectx = 1;
  state.Ship.secty = 1;
  let reason = 0;

  assert.throws(() =>
    snova(
      state,
      2,
      1,
      superDependencies({
        lose: (value) => {
          reason = value;
          throw new Error("lost");
        },
      }),
    ),
  );
  assert.equal(reason, L_SNOVA);
});

test("supernova clears a remote quadrant and can end the game", () => {
  const state = createGameState();
  state.Quad[2]![3]!.stars = 4;
  state.Quad[2]![3]!.klings = 2;
  state.Quad[2]![3]!.bases = 1;
  state.Now.klings = 2;
  state.Now.bases = 1;
  const rolls = [2, 3];
  let won = false;
  assert.throws(
    () =>
      snova(
        state,
        -1,
        0,
        superDependencies({
          random: {
            ranf: (max) => (max === 8 ? rolls.shift()! : 0),
            franf: () => 0,
          },
          win: () => {
            won = true;
            throw new Error("won");
          },
        }),
      ),
    /won/,
  );

  assert.equal(state.Now.klings, 0);
  assert.equal(state.Quad[2]![3]!.stars, -1);
  assert.equal(state.Quad[2]![3]!.klings, 0);
  assert.equal(won, true);
});
