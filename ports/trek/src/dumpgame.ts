/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { readFile, rename, writeFile } from "node:fs/promises";
import type { GameState } from "./trek.js";

/**
 * Bump this whenever serialized state changes in a way that would make an old
 * save ambiguous or unsafe to restore.
 */
export const SAVE_VERSION = 2;
export const DEFAULT_DUMP_FILE = "trek.dump";

interface SavedGame {
  version: number;
  state: GameState;
}

function cloneState(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState;
}

/**
 * Save a versioned state for restart.  The TypeScript port uses a portable,
 * atomically replaced JSON document instead of an address-sensitive memory
 * image. A rejected write is surfaced to the caller rather than represented by
 * a success-shaped fallback.
 */
export async function dumpgame(
  state: GameState,
  path = DEFAULT_DUMP_FILE,
): Promise<void> {
  const save: SavedGame = { version: SAVE_VERSION, state: cloneState(state) };
  const temporary = `${path}.tmp`;
  await writeFile(temporary, JSON.stringify(save), { mode: 0o644 });
  await rename(temporary, path);
}

/**
 * Restore a complete saved state.  Missing, malformed, or incompatible saves
 * are rejected as an unsuccessful restart. Restored event pointers must be
 * rebuilt from saved event indices before normal play continues.
 */
export async function restartgame(
  path = DEFAULT_DUMP_FILE,
): Promise<GameState | undefined> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch {
    return undefined;
  }

  let save: SavedGame;
  try {
    save = JSON.parse(text) as SavedGame;
  } catch {
    return undefined;
  }
  if (
    save.version !== SAVE_VERSION ||
    !save.state ||
    !Array.isArray(save.state.Quad) ||
    !Array.isArray(save.state.Event) ||
    !save.state.Ship ||
    !save.state.Now
  ) {
    return undefined;
  }

  const restored = cloneState(save.state);
  for (let index = 0; index < restored.Now.eventptr.length; index++) {
    const pointer = restored.Now.eventptr[index];
    if (
      pointer &&
      "evcode" in pointer &&
      typeof pointer.evcode === "number"
    ) {
      const matching = restored.Event.find(
        (event) =>
          event.x === pointer.x &&
          event.y === pointer.y &&
          event.evcode === pointer.evcode &&
          event.systemname === pointer.systemname,
      );
      restored.Now.eventptr[index] = matching ?? null;
    }
  }
  return restored;
}
