import assert from "node:assert/strict";
import test from "node:test";

import {
  DOCKED,
  E_ENSLV,
  E_GHOST,
  E_KATSB,
  E_KDESB,
  E_REPRO,
  EMPTY,
  KLINGON,
  Q_DISTRESSED,
  createGameState,
  killb,
  killd,
  killk,
  kills,
} from "../src/index.js";

test("killk removes a Klingon, updates counts and time, and fires win", () => {
  const state = createGameState();
  state.Now.klings = 2;
  state.Now.resource = 20;
  state.Game.killk = 0;
  state.Quad[0]![0]!.klings = 1;
  state.Quad[0]![0]!.scanned = 123;
  state.Sect[2]![3] = KLINGON;
  state.Etc.nkling = 1;
  Object.assign(state.Etc.klingon[0]!, { x: 2, y: 3 });
  const output: string[] = [];

  killk(state, 2, 3, {
    write: (text) => output.push(text),
    win: () => {
      throw new Error("win");
    },
  });
  assert.equal(state.Now.klings, 1);
  assert.equal(state.Quad[0]![0]!.klings, 0);
  assert.equal(state.Quad[0]![0]!.scanned, 23);
  assert.equal(state.Sect[2]![3], EMPTY);
  assert.equal(state.Game.killk, 1);
  assert.equal(state.Now.time, 20);
  assert.equal(output[0], "   *** Klingon at 2,3 destroyed ***\n");
});

test("killb updates chart/base list and handles local docking", () => {
  const state = createGameState();
  state.Quad[0]![0]!.bases = 1;
  state.Quad[0]![0]!.scanned = 113;
  state.Now.bases = 2;
  state.Now.base[0] = { x: 0, y: 0 };
  state.Now.base[1] = { x: 2, y: 2 };
  state.Etc.starbase = { x: 4, y: 4 };
  state.Sect[4]![4] = "#";
  state.Ship.cond = DOCKED;
  let undocked = 0;

  killb(state, 0, 0, {
    write: () => undefined,
    damaged: () => false,
    undock: () => undocked++,
  });

  assert.equal(state.Now.bases, 1);
  assert.equal(state.Quad[0]![0]!.scanned, 103);
  assert.deepEqual(state.Now.base[0], { x: 2, y: 2 });
  assert.equal(state.Sect[4]![4], EMPTY);
  assert.equal(undocked, 1);
});

test("killb schedules a ghost radio report when subspace radio is out", () => {
  const state = createGameState();
  state.Quad[2]![3]!.bases = 1;
  state.Now.bases = 1;
  state.Now.base[0] = { x: 2, y: 3 };

  killb(state, 2, 3, {
    write: () => undefined,
    damaged: () => true,
    undock: () => undefined,
  });

  assert.equal(state.Event[0]!.evcode, E_KATSB | E_GHOST);
  assert.equal(state.Event[0]!.date, state.Now.date + 1e50);
});

test("kills clears a local system, invalidates distress, and counts captain fault", () => {
  const state = createGameState();
  const quadrant = state.Quad[0]![0]!;
  quadrant.stars = 2;
  quadrant.qsystemname = Q_DISTRESSED | 2;
  state.Event[2]!.evcode = E_ENSLV;
  state.Event[2]!.systemname = 4;

  kills(state, 3, 4, -1, {
    write: () => undefined,
    systemname: () => "Canopus V",
  });

  assert.equal(quadrant.qsystemname, 0);
  assert.equal(quadrant.stars, 1);
  assert.equal(state.Event[2]!.evcode, 0);
  assert.equal(state.Game.killinhab, 1);
});

test("killd nullifies or ghosts matching distress events", () => {
  const state = createGameState();
  Object.assign(state.Event[0]!, { x: 2, y: 3, evcode: E_KDESB });
  Object.assign(state.Event[1]!, {
    x: 2,
    y: 3,
    evcode: E_REPRO,
    systemname: 4,
  });

  killd(state, 2, 3, false, () => undefined);
  assert.equal(state.Event[0]!.evcode, E_KDESB);
  assert.equal(state.Event[1]!.evcode, E_REPRO | E_GHOST);

  state.Event[1]!.evcode = E_REPRO;
  killd(state, 2, 3, true, () => undefined);
  assert.equal(state.Event[0]!.evcode, 0);
  assert.equal(state.Event[1]!.evcode, 0);
  assert.equal(state.Quad[2]![3]!.qsystemname, 4);
});
