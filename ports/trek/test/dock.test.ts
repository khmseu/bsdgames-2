import assert from "node:assert/strict";
import test from "node:test";

import {
  BASE,
  DOCKED,
  E_FIXDV,
  GREEN,
  PHASER,
  createGameState,
  dock,
  undock,
} from "../src/index.js";

test("dock rejects an already docked ship and nonadjacent ship", () => {
  const state = createGameState();
  const output: string[] = [];
  const dependencies = {
    write: (text: string) => output.push(text),
    dumpSubspaceRadio: () => assert.fail("radio should not be dumped"),
  };

  state.Ship.cond = DOCKED;
  dock(state, dependencies);
  state.Ship.cond = GREEN;
  dock(state, dependencies);

  assert.deepEqual(output, [
    "Chekov: But captain, we are already docked\n",
    "Chekov: But captain, we are not adjacent to a starbase.\n",
  ]);
});

test("dock restores resources, transfers captives, and accelerates repairs", () => {
  const state = createGameState();
  state.Ship.sectx = 4;
  state.Ship.secty = 4;
  state.Sect[5]![5] = BASE;
  Object.assign(state.Ship, {
    energy: 10,
    torped: 1,
    shield: 2,
    crew: 100,
    brigfree: 350,
    shldup: true,
    cloaked: true,
    reserves: -1,
    sinsbad: true,
  });
  Object.assign(state.Param, {
    energy: 5000,
    torped: 10,
    shield: 1500,
    crew: 387,
    brigfree: 400,
    reserves: 8,
    dockfac: 0.5,
  });
  state.Now.date = 100;
  state.Event[0]!.evcode = E_FIXDV;
  state.Event[0]!.systemname = PHASER;
  state.Event[0]!.date = 110;
  let radio = 0;

  dock(state, {
    write: () => undefined,
    dumpSubspaceRadio: () => radio++,
  });

  assert.equal(state.Ship.cond, DOCKED);
  assert.equal(state.Ship.energy, 5000);
  assert.equal(state.Ship.torped, 10);
  assert.equal(state.Ship.shield, 1500);
  assert.equal(state.Ship.crew, 387);
  assert.equal(state.Ship.brigfree, 400);
  assert.equal(state.Game.captives, 50);
  assert.equal(state.Ship.shldup, false);
  assert.equal(state.Ship.cloaked, false);
  assert.equal(state.Ship.reserves, 8);
  assert.equal(state.Ship.sinsbad, false);
  assert.equal(state.Event[0]!.date, 105);
  assert.equal(radio, 1);
});

test("undock preserves green state and restores undocked repair time", () => {
  const state = createGameState();
  state.Ship.cond = DOCKED;
  state.Move.free = true;
  state.Now.date = 100;
  state.Param.dockfac = 0.5;
  state.Event[0]!.evcode = E_FIXDV;
  state.Event[0]!.date = 105;

  undock(state, () => undefined);

  assert.equal(state.Ship.cond, GREEN);
  assert.equal(state.Move.free, false);
  assert.equal(state.Event[0]!.date, 110);
});

test("undock rejects a ship that is not docked", () => {
  const state = createGameState();
  const output: string[] = [];
  undock(state, (text) => output.push(text));
  assert.deepEqual(output, [
    "Sulu: Pardon me captain, but we are not docked.\n",
  ]);
});
