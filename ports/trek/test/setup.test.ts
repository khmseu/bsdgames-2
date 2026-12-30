import assert from "node:assert/strict";
import test from "node:test";

import {
  COMPUTER,
  DEVICES,
  E_ISSUE,
  E_KATSB,
  E_LRTB,
  E_SNAP,
  E_SNOVA,
  NINHAB,
  createGameState,
  setup,
  type Random,
  type SetupDependencies,
} from "../src/index.js";

class CyclingRandom implements Random {
  constructor(private value = 1) {}

  ranf(max: number): number {
    if (max <= 0) return 0;
    this.value = (this.value * 1664525 + 1013904223) >>> 0;
    const result = (this.value >>> 5) % max;
    return result;
  }

  franf(): number {
    return 0.5;
  }
}

function setupDependencies(
  random: Random,
  overrides: Partial<SetupDependencies> = {},
): SetupDependencies {
  return {
    random,
    seed: () => random,
    write: () => undefined,
    initQuadrant: () => undefined,
    shortRangeScan: () => undefined,
    attack: () => undefined,
    ...overrides,
  };
}

test("setup initializes parameters, galaxy, events, and starting callbacks", () => {
  const state = createGameState();
  const output: string[] = [];
  const calls: string[] = [];
  setup(
    state,
    { length: 2, skill: 3, password: "secret" },
    setupDependencies(new CyclingRandom(), {
      write: (text) => output.push(text),
      initQuadrant: () => calls.push("init"),
      shortRangeScan: (flag) => calls.push(`scan:${flag}`),
      attack: (resting) => calls.push(`attack:${resting}`),
    }),
  );

  assert.equal(state.Param.bases, 2);
  assert.equal(state.Param.time, 14);
  assert.equal(state.Param.klings, 30);
  assert.equal(state.Param.klingpwr, 550);
  assert.equal(
    state.Param.damprob.reduce((a, b) => a + b, 0),
    1000,
  );
  assert.equal(state.Param.damfac[COMPUTER], Math.log(3.5));
  assert.equal(state.Param.damfac[14], 0);
  assert.equal(state.Param.eventdly[E_ISSUE], 1);
  assert.equal(state.Event.filter((event) => event.evcode !== 0).length, 5);
  for (const type of [E_SNOVA, E_LRTB, E_KATSB, E_ISSUE, E_SNAP]) {
    assert.ok(state.Now.eventptr[type]);
  }
  assert.equal(
    state.Quad.flat().filter((quadrant) => quadrant.qsystemname !== 0).length,
    NINHAB - 1,
  );
  assert.equal(
    state.Quad.flat().reduce((sum, quadrant) => sum + quadrant.bases, 0),
    state.Param.bases,
  );
  assert.equal(
    state.Quad.flat().reduce((sum, quadrant) => sum + quadrant.klings, 0),
    state.Param.klings,
  );
  assert.deepEqual(calls, ["init", "scan:1", "attack:false"]);
  assert.ok(output.join("").includes("It takes 550 units to kill a Klingon"));
});

test("setup uses impossible skill rules and tournament seeding", () => {
  const state = createGameState();
  let seed = 0;
  setup(
    state,
    {
      length: 1,
      skill: 6,
      password: "tournament",
      tournamentCode: "AB",
    },
    setupDependencies(new CyclingRandom(), {
      seed: (value) => {
        seed = value;
        return new CyclingRandom();
      },
    }),
  );
  assert.equal(seed, "A".charCodeAt(0) + ("B".charCodeAt(0) << 1));
  assert.equal(state.Game.tourn, true);
  assert.equal(state.Param.bases, 1);
  assert.equal(state.Param.klingpwr, 1150);
  assert.equal(state.Param.regenfac, 0);
  assert.equal(state.Ship.reserves, 0);
  assert.equal(state.Game.passwd, "AB");
});

test("setup reports all starbase coordinates", () => {
  const state = createGameState();
  const output: string[] = [];
  setup(
    state,
    { length: 1, skill: 1, password: "secret" },
    setupDependencies(new CyclingRandom(), {
      write: (text) => output.push(text),
    }),
  );
  const rendered = output.join("");
  assert.match(rendered, /^5 Klingons\n\d starbases? at \d,\d/);
  assert.ok(!rendered.includes(`${DEVICES[COMPUTER]!.name} damaged`));
});
