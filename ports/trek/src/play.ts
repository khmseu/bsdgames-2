/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { getcodpar, type Conversion } from "./getpar.js";
import type { GameState } from "./trek.js";

export type CommandAction = (argument: unknown) => void | Promise<void>;

export interface PlayDependencies {
  readCommand(): string | Promise<string>;
  actions: Record<string, CommandAction>;
  events(): number | Promise<number>;
  attack(): void | Promise<void>;
  checkCondition(): void | Promise<void>;
  listCommands(): string;
  invalidCommand(command: string): void;
}

/**
 * Original abbreviated command spellings. `value2` carries mode flags shared
 * by otherwise identical command handlers.
 */
export const COMMAND_TABLE: ReadonlyArray<Conversion<string>> = [
  { abbreviation: "abandon", full: "", value: "abandon" },
  { abbreviation: "ca", full: "pture", value: "capture" },
  { abbreviation: "cl", full: "oak", value: "cloak", value2: -1 },
  { abbreviation: "c", full: "omputer", value: "computer" },
  { abbreviation: "da", full: "mages", value: "damages" },
  { abbreviation: "destruct", full: "", value: "destruct" },
  { abbreviation: "do", full: "ck", value: "dock" },
  { abbreviation: "help", full: "", value: "help" },
  { abbreviation: "i", full: "mpulse", value: "impulse" },
  { abbreviation: "l", full: "rscan", value: "lrscan" },
  { abbreviation: "m", full: "ove", value: "move", value2: 0 },
  { abbreviation: "p", full: "hasers", value: "phaser" },
  { abbreviation: "ram", full: "", value: "move", value2: 1 },
  { abbreviation: "dump", full: "", value: "dump" },
  { abbreviation: "r", full: "est", value: "rest" },
  { abbreviation: "sh", full: "ield", value: "shield", value2: 0 },
  { abbreviation: "s", full: "rscan", value: "srscan", value2: 0 },
  { abbreviation: "st", full: "atus", value: "srscan", value2: -1 },
  { abbreviation: "terminate", full: "", value: "terminate" },
  { abbreviation: "t", full: "orpedo", value: "torpedo" },
  { abbreviation: "u", full: "ndock", value: "undock" },
  { abbreviation: "v", full: "isual", value: "visual" },
  { abbreviation: "w", full: "arp", value: "setwarp" },
];

/** Resolve the first original abbreviation match for a command token. */
export function resolveCommand(command: string) {
  if (command === "?") return undefined;
  return getcodpar(command, COMMAND_TABLE);
}

/**
 * Prepare one command turn, execute the selected command, advance events,
 * permit Klingon attacks, and finally recompute ship condition.
 */
export async function playTurn(
  state: GameState,
  dependencies: PlayDependencies,
): Promise<boolean> {
  state.Move.free = true;
  state.Move.time = 0;
  state.Move.shldchg = false;
  state.Move.newquad = 0;
  state.Move.resting = false;

  const command = (await dependencies.readCommand()).trim();
  const match = resolveCommand(command);
  if (!match) {
    if (command === "?")
      dependencies.invalidCommand(dependencies.listCommands());
    else dependencies.invalidCommand(command);
    return false;
  }
  const action = dependencies.actions[match.value];
  if (!action) throw new Error(`No action wired for command ${match.value}`);
  await action(match.value2);
  await dependencies.events();
  await dependencies.attack();
  await dependencies.checkCondition();
  return match.value === "terminate";
}
