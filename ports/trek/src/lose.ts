/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { score } from "./score.js";
import { L_NOTIME, type GameState } from "./trek.js";

export const LOSS_MESSAGES = [
  "You ran out of time",
  "You ran out of energy",
  "You have been destroyed",
  "You ran into the negative energy barrier",
  "You destroyed yourself by nova'ing that star",
  "You have been caught in a supernova",
  "You just suffocated in outer space",
  "You could not be rematerialized",
  "\n\u001a\f ***\u0007 Ship's hull has imploded\u0007 ***",
  "You have burned up in a star",
  "Well, you destroyed yourself, but it didn't do any good",
  "You have been captured by Klingons and mercilessly tortured",
  "Your last crew member died",
] as const;

export interface LoseDependencies {
  write(text: string): void;
  pause(seconds: number): void;
  finish(): never;
}

/**
 * Print the loss reason, mark the game over, calculate score, and transfer
 * control to the outer next-game loop.
 */
export function lose(
  state: GameState,
  reason: number,
  dependencies: LoseDependencies,
): never {
  state.Game.killed = true;
  dependencies.pause(1);
  const message = LOSS_MESSAGES[reason - 1];
  if (!message) throw new Error(`Invalid loss reason ${reason}`);
  dependencies.write(`\n${message}\n`);
  if (reason === L_NOTIME) state.Game.killed = false;
  state.Move.endgame = -1;
  score(state, dependencies.write);
  dependencies.finish();
}
