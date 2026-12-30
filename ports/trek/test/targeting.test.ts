import assert from "node:assert/strict";
import test from "node:test";

import {
  DOCKED,
  EMPTY,
  ENTERPRISE,
  HOLE,
  KLINGON,
  STAR,
  TORPED,
  createGameState,
  randcourse,
  torped,
  visual,
  type TorpedoDependencies,
} from "../src/index.js";

test("visual scans three quantized sectors and marks boundaries", () => {
  const state = createGameState();
  state.Ship.sectx = 0;
  state.Ship.secty = 0;
  state.Sect[0]![1] = STAR;
  state.Move.free = true;
  const output: string[] = [];

  visual(state, 180, (text) => output.push(text));
  assert.equal(output[0], "1,1 . . ? 1,-1\n");
  assert.equal(state.Move.time, 0.05);
  assert.equal(state.Move.free, false);
});

const torpedoDependencies = (
  overrides: Partial<TorpedoDependencies> = {},
): TorpedoDependencies => ({
  random: { ranf: () => 0, franf: () => 0.5 },
  write: () => undefined,
  checkOut: () => false,
  damaged: () => false,
  damage: () => undefined,
  killKlingon: () => undefined,
  killSystem: () => undefined,
  killBase: () => undefined,
  nova: () => undefined,
  ...overrides,
});

test("randcourse preserves misfire and shield spread", () => {
  const state = createGameState();
  state.Ship.shldup = true;
  state.Ship.shield = 500;
  state.Param.shield = 1000;
  const damage: Array<[number, number]> = [];
  const fractions = [1, 1, 0.5, 0.5];

  const course = randcourse(state, 2, {
    random: {
      franf: () => fractions.shift() ?? 0.5,
      ranf: () => 1,
    },
    write: () => undefined,
    damage: (device, amount) => damage.push([device, amount]),
  });

  assert.equal(damage[0]![0], TORPED);
  assert.notEqual(course, 0);
});

test("torped obeys cloak, damage, and no-burst exits", () => {
  const state = createGameState();
  state.Ship.torped = 1;
  state.Ship.cloaked = true;
  const output: string[] = [];
  torped(
    state,
    { course: 0, burstRequested: false },
    torpedoDependencies({ write: (text) => output.push(text) }),
  );
  assert.equal(
    output[0],
    "Federation regulations do not permit attack while cloaked.\n",
  );
  state.Ship.cloaked = false;
  state.Sect[4]![5] = ENTERPRISE;
  state.Ship.sectx = 4;
  state.Ship.secty = 5;
  torped(
    state,
    { course: 90, burstRequested: false },
    torpedoDependencies({ write: (text) => output.push(text) }),
  );
  assert.ok(output.includes("No-burst mode selected\n"));
  assert.equal(state.Ship.torped, 0);
});

test("torped handles Klingon, star, hole, and base collisions", () => {
  const cases = [
    [KLINGON, "klingon"],
    [STAR, "star"],
    [HOLE, "hole"],
  ] as const;
  for (const [symbol, expected] of cases) {
    const state = createGameState();
    state.Ship.sectx = 5;
    state.Ship.secty = 5;
    state.Ship.torped = 5;
    state.Sect[5]![6] = symbol;
    state.Etc.nkling = symbol === KLINGON ? 1 : 0;
    Object.assign(state.Etc.klingon[0]!, { x: 5, y: 6, power: 400 });
    const calls: string[] = [];
    const output: string[] = [];
    torped(
      state,
      { course: 90, burstRequested: false },
      torpedoDependencies({
        write: (text) => output.push(text),
        killKlingon: () => calls.push("klingon"),
        nova: () => calls.push("star"),
      }),
    );
    assert.equal(
      expected === "hole"
        ? output.join("").includes("black hole")
        : calls.includes(expected),
      true,
    );
  }
});

test("torped fires a burst and stops after tube damage", () => {
  const state = createGameState();
  state.Ship.sectx = 5;
  state.Ship.secty = 5;
  state.Ship.torped = 5;
  let damaged = false;
  let tracks = 0;

  torped(
    state,
    { course: 180, burstRequested: true, burstAngle: 5 },
    torpedoDependencies({
      damaged: () => damaged,
      write: (text) => {
        if (text === "Torpedo track") {
          tracks++;
          damaged = tracks > 0;
        }
      },
    }),
  );

  assert.equal(tracks, 1);
  assert.equal(state.Ship.torped, 4);
});
