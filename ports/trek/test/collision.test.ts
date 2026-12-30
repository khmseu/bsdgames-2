import assert from "node:assert/strict";
import test from "node:test";

import {
  BASE,
  E_FIXDV,
  KLINGON,
  L_STAR,
  SINS,
  STAR,
  createGameState,
  dumpme,
  ram,
  type RamDependencies,
} from "../src/index.js";

function ramDependencies(
  overrides: Partial<RamDependencies> = {},
): RamDependencies {
  return {
    random: {
      ranf: () => 0,
      franf: () => 0.5,
    },
    write: () => undefined,
    pause: () => undefined,
    lose: (reason) => {
      throw new Error(`lost ${reason}`);
    },
    killKlingon: () => undefined,
    killBase: () => undefined,
    damaged: () => false,
    damage: () => undefined,
    ...overrides,
  };
}

test("ram destroys a Klingon, applies casualties, and damages devices", () => {
  const state = createGameState();
  state.Sect[3]![4] = KLINGON;
  state.Game.skill = 2;
  state.Ship.crew = 100;
  state.Ship.shldup = true;
  state.Param.damfac.fill(1);
  const killed: Array<[number, number]> = [];
  const damaged: number[] = [];

  ram(
    state,
    3,
    4,
    ramDependencies({
      random: {
        ranf: (max) => (max === 100 ? 20 : 0),
        franf: () => 0.5,
      },
      killKlingon: (x, y) => killed.push([x, y]),
      damage: (device) => damaged.push(device),
    }),
  );

  assert.deepEqual(killed, [[3, 4]]);
  assert.equal(state.Game.deaths, 10);
  assert.equal(state.Ship.crew, 90);
  assert.equal(damaged.length, 16);
  assert.equal(state.Ship.shldup, false);
});

test("ram destroys a base and only penalizes a working navigation system", () => {
  const state = createGameState();
  state.Sect[1]![2] = BASE;
  state.Game.skill = 1;
  let killedBase = false;

  ram(
    state,
    1,
    2,
    ramDependencies({
      killBase: () => {
        killedBase = true;
      },
      damaged: (device) => device !== SINS,
    }),
  );
  assert.equal(killedBase, true);
  assert.equal(state.Game.killb, 1);
});

test("ram into a star loses with the star reason", () => {
  const state = createGameState();
  state.Sect[2]![2] = STAR;
  let reason = 0;

  assert.throws(() =>
    ram(
      state,
      2,
      2,
      ramDependencies({
        lose: (value) => {
          reason = value;
          throw new Error("lost");
        },
      }),
    ),
  );
  assert.equal(reason, L_STAR);
});

test("dumpme relocates the ship, defers repairs, and resets move time", () => {
  const state = createGameState();
  state.Now.date = 100;
  state.Move.time = 2;
  state.Event[0]!.evcode = E_FIXDV;
  state.Event[0]!.date = 108;
  const values = [3, 4, 5, 6];
  const output: string[] = [];
  let events = false;

  dumpme(state, true, {
    random: {
      ranf: () => values.shift()!,
      franf: () => 0.5,
    },
    events: () => {
      events = true;
      state.Now.date += state.Move.time;
    },
    write: (text) => output.push(text),
  });

  assert.equal(state.Ship.quadx, 3);
  assert.equal(state.Ship.quady, 4);
  assert.equal(state.Ship.sectx, 5);
  assert.equal(state.Ship.secty, 6);
  assert.equal(state.Event[0]!.date, 108.75);
  assert.equal(events, true);
  assert.equal(state.Move.time, 0);
  assert.ok(output.join("").includes("Enterprise falls into a black hole."));
  assert.ok(output.join("").includes("It is stardate 102.75"));
});
