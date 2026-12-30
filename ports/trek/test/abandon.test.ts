import assert from "node:assert/strict";
import test from "node:test";

import {
  E_FIXDV,
  L_CAPTURED,
  QUEENE,
  SHUTTLE,
  XPORTER,
  abandon,
  capture,
  createGameState,
  destruct,
  selectklingon,
  type AbandonDependencies,
  type CaptureDependencies,
  type DestructDependencies,
} from "../src/index.js";

test("selectklingon and capture record requests and take capped captives", () => {
  const state = createGameState();
  state.Etc.nkling = 2;
  state.Etc.klingon[1] = {
    x: 3,
    y: 4,
    power: 10,
    dist: 1,
    avgdist: 1,
    srndreq: 0,
  };
  state.Param.klingpwr = 100;
  state.Param.srndrprob = 1;
  state.Param.klingcrew = 20;
  state.Ship.energy = 1000;
  state.Ship.brigfree = 8;
  const killed: Array<[number, number]> = [];
  const output: string[] = [];
  const randoms = [1, 1, 0, 10];
  const dependencies: CaptureDependencies = {
    random: { ranf: () => randoms.shift()!, franf: () => 0 },
    write: (text) => output.push(text),
    damaged: () => false,
    out: () => undefined,
    killKlingon: (x, y) => killed.push([x, y]),
  };

  assert.equal(selectklingon(state, { ...dependencies.random }).x, 3);
  capture(state, dependencies);
  assert.equal(state.Etc.klingon[1]!.srndreq, 1);
  assert.equal(state.Ship.brigfree, 0);
  assert.deepEqual(killed, [[3, 4]]);
  assert.ok(output.join("").includes("8 captives taken"));
  assert.equal(state.Move.time, 0.05);
});

test("capture observes cloak, radio, and no-target exits", () => {
  const state = createGameState();
  const output: string[] = [];
  const dependencies: CaptureDependencies = {
    random: { ranf: () => 0, franf: () => 0 },
    write: (text) => output.push(text),
    damaged: () => false,
    out: () => undefined,
    killKlingon: () => undefined,
  };
  state.Ship.cloaked = true;
  capture(state, dependencies);
  state.Ship.cloaked = false;
  capture(state, dependencies);
  assert.deepEqual(output, [
    "Ship-ship communications out when cloaked\n",
    "Uhura: Getting no response, sir\n",
  ]);
});

const abandonDependencies = (
  overrides: Partial<AbandonDependencies> = {},
): AbandonDependencies => ({
  random: { ranf: () => 0, franf: () => 0 },
  write: () => undefined,
  damaged: () => false,
  out: () => undefined,
  lose: (reason) => {
    throw new Error(`lost ${reason}`);
  },
  initQuadrant: () => undefined,
  dock: () => undefined,
  compKlingonDistance: () => undefined,
  systemname: () => "Talos IV",
  ...overrides,
});

test("abandon rejects Queene, damaged shuttle, and inadequate exchange", () => {
  const state = createGameState();
  state.Ship.ship = QUEENE;
  let output = "";
  abandon(state, abandonDependencies({ write: (text) => (output += text) }));
  assert.ok(output.includes("may not abandon"));
  state.Ship.ship = "E";
  const out: number[] = [];
  abandon(
    state,
    abandonDependencies({
      damaged: (device) => device === SHUTTLE,
      out: (device) => out.push(device),
    }),
  );
  assert.deepEqual(out, [SHUTTLE]);

  state.Ship.cond = 1;
  assert.throws(
    () =>
      abandon(
        state,
        abandonDependencies({
          lose: (reason) => {
            assert.equal(reason, L_CAPTURED);
            throw new Error("captured");
          },
        }),
      ),
    /captured/,
  );
});

test("abandon counts abandoned crew and equips the Fairie Queene", () => {
  const state = createGameState();
  state.Ship.crew = 100;
  state.Now.bases = 1;
  state.Game.skill = 1;
  state.Game.captives = 20;
  state.Now.base[0] = { x: 2, y: 3 };
  state.Event[0]!.evcode = E_FIXDV;
  state.Param.damprob.fill(0);
  state.Param.damprob[SHUTTLE] = 2;
  state.Param.damprob[XPORTER] = 2;
  const randoms = [0, 1, 1];
  let docked = 0;

  abandon(
    state,
    abandonDependencies({
      random: { ranf: (max) => randoms.shift() ?? 0, franf: () => 0 },
      damaged: (device) => device === XPORTER,
      initQuadrant: () => {
        state.Etc.starbase = { x: 4, y: 4 };
        state.Sect[4]![4] = "#";
      },
      dock: () => docked++,
    }),
  );

  assert.equal(state.Game.deaths, 100);
  assert.equal(state.Ship.ship, QUEENE);
  assert.equal(state.Ship.energy, 3000);
  assert.equal(state.Event[0]!.evcode, 0);
  assert.equal(state.Param.damprob[SHUTTLE], 0);
  assert.equal(docked, 1);
});

const destructDependencies = (
  overrides: Partial<DestructDependencies> = {},
): DestructDependencies => ({
  damaged: () => false,
  out: () => undefined,
  write: () => undefined,
  pause: () => undefined,
  password: () => "secret",
  killKlingon: () => undefined,
  lose: (reason) => {
    throw new Error(`lost ${reason}`);
  },
  ...overrides,
});

test("destruct aborts invalid passwords and detonates in-range Klingons", () => {
  const state = createGameState();
  state.Game.passwd = "secret";
  const output: string[] = [];
  destruct(
    state,
    destructDependencies({
      password: () => "wrong",
      write: (text) => output.push(text),
    }),
  );
  assert.ok(output.join("").includes("aborted"));

  state.Ship.energy = 100;
  state.Ship.crew = 300;
  state.Etc.nkling = 2;
  Object.assign(state.Etc.klingon[0]!, { x: 1, y: 1, power: 20, dist: 50 });
  Object.assign(state.Etc.klingon[1]!, { x: 2, y: 2, power: 100, dist: 50 });
  const killed: Array<[number, number]> = [];
  assert.throws(
    () =>
      destruct(
        state,
        destructDependencies({
          killKlingon: (x, y) => {
            killed.push([x, y]);
            state.Etc.klingon[0] = state.Etc.klingon[1]!;
            state.Etc.nkling--;
          },
        }),
      ),
    /lost 11/,
  );
  assert.deepEqual(killed, [[1, 1]]);
  assert.equal(state.Game.deaths, 300);
  assert.equal(state.Game.killed, true);
});
