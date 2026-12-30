import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  completeName,
  getcodpar,
  E_ENSLV,
  E_GHOST,
  E_HIDDEN,
  E_KDESB,
  L_NOHELP,
  SSRADIO,
  createGameState,
  dumpgame,
  dumpssradio,
  help,
  restartgame,
  type HelpDependencies,
} from "../src/index.js";

test("coded parameters accept abbreviations and complete suffixes", () => {
  const requests = [
    { abbreviation: "ch", full: "art", value: "chart" },
    { abbreviation: "t", full: "rajectory", value: "trajectory" },
    { abbreviation: "c", full: "ourse", value: "course" },
    { abbreviation: "m", full: "ove", value: "move" },
  ] as const;

  assert.equal(getcodpar("ch", requests)?.value, "chart");
  assert.equal(getcodpar("chart", requests)?.value, "chart");
  assert.equal(getcodpar("t", requests)?.value, "trajectory");
  assert.equal(getcodpar("traj", requests)?.value, "trajectory");
  assert.equal(getcodpar("c", requests)?.value, "course");
  assert.equal(getcodpar("m", requests)?.value, "move");
  assert.equal(getcodpar("cour", requests)?.value, "course");
  assert.equal(getcodpar("cx", requests), undefined);
  assert.equal(completeName("c", "ch", "art"), false);

  const lengths = [
    { abbreviation: "s", full: "hort", value: 1 },
    { abbreviation: "m", full: "edium", value: 2 },
    { abbreviation: "l", full: "ong", value: 4 },
  ] as const;
  assert.equal(getcodpar("short", lengths)?.value, 1);
  assert.equal(getcodpar("m", lengths)?.value, 2);
  assert.equal(getcodpar("lon", lengths)?.value, 4);

  const skills = [
    { abbreviation: "n", full: "ovice", value: 1 },
    { abbreviation: "f", full: "air", value: 2 },
    { abbreviation: "g", full: "ood", value: 3 },
    { abbreviation: "e", full: "xpert", value: 4 },
    { abbreviation: "c", full: "ommodore", value: 5 },
    { abbreviation: "i", full: "mpossible", value: 6 },
  ] as const;
  assert.equal(getcodpar("nov", skills)?.value, 1);
  assert.equal(getcodpar("c", skills)?.value, 5);
  assert.equal(getcodpar("imp", skills)?.value, 6);

  const shields = [
    { abbreviation: "u", full: "p", value: true },
    { abbreviation: "d", full: "own", value: false },
  ] as const;
  assert.equal(getcodpar("up", shields)?.value, true);
  assert.equal(getcodpar("d", shields)?.value, false);
});

test("dumpssradio reveals hidden calls and clears ghosts", () => {
  const state = createGameState();
  state.Event[0]!.evcode = E_HIDDEN | E_KDESB;
  state.Event[0]!.x = 1;
  state.Event[0]!.y = 2;
  state.Event[1]!.evcode = E_HIDDEN | E_GHOST | E_ENSLV;
  state.Event[1]!.x = 3;
  state.Event[1]!.y = 4;
  const output: string[] = [];

  const cancel = dumpssradio(
    state,
    () => "Talos IV",
    (text) => output.push(text),
  );

  assert.equal(cancel, true);
  assert.equal(state.Event[1]!.evcode, 0);
  assert.ok(output.join("").includes("Starbase in quadrant 1,2"));
  assert.ok(output.join("").includes("no longer distressed"));
});

const helpDependencies = (
  overrides: Partial<HelpDependencies> = {},
): HelpDependencies => ({
  random: { ranf: () => 1, franf: () => 1 },
  write: () => undefined,
  pause: () => undefined,
  damaged: () => false,
  out: () => undefined,
  initQuadrant: () => undefined,
  dock: () => undefined,
  compKlingonDistance: () => undefined,
  lose: (reason) => {
    throw new Error(`lost ${reason}`);
  },
  ...overrides,
});

test("help routes to a local base and docks a successful rematerialization", () => {
  const state = createGameState();
  state.Now.bases = 1;
  state.Now.base[0] = { x: 3, y: 4 };
  state.Etc.starbase = { x: 2, y: 2 };
  let docked = 0;
  help(
    state,
    helpDependencies({
      random: { ranf: () => 1, franf: () => 1 },
      initQuadrant: () => {
        state.Etc.starbase = { x: 2, y: 2 };
      },
      dock: () => docked++,
    }),
  );
  assert.equal(docked, 1);
  assert.equal(state.Game.helps, 1);
  assert.equal(state.Ship.quadx, 3);
  assert.equal(state.Ship.quady, 4);
});

test("help reports damaged radio and loses after failed rematerialization", () => {
  const state = createGameState();
  const out: number[] = [];
  help(
    state,
    helpDependencies({
      damaged: (device) => device === SSRADIO,
      out: (device) => out.push(device),
    }),
  );
  assert.deepEqual(out, [SSRADIO]);

  state.Now.bases = 1;
  state.Quad[0]![0]!.bases = 1;
  let reason = 0;
  assert.throws(
    () =>
      help(
        state,
        helpDependencies({
          random: { ranf: () => 1, franf: () => 0 },
          lose: (value) => {
            reason = value;
            throw new Error("lost");
          },
        }),
      ),
    /lost/,
  );
  assert.equal(reason, L_NOHELP);
});

test("dumpgame round-trips state and rejects missing saves", async () => {
  const directory = await mkdtemp(join(tmpdir(), "trek-save-"));
  const path = join(directory, "trek.dump");
  try {
    const state = createGameState();
    state.Ship.energy = 4321;
    state.Event[0]!.evcode = E_KDESB;
    state.Now.eventptr[E_KDESB] = state.Event[0]!;
    await dumpgame(state, path);
    const restored = await restartgame(path);

    assert.ok(restored);
    assert.equal(restored.Ship.energy, 4321);
    assert.equal(restored.Now.eventptr[E_KDESB], restored.Event[0]);
    assert.equal(await restartgame(join(directory, "missing.dump")), undefined);
  } finally {
    await rm(directory, { recursive: true });
  }
});
