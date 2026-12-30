/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { skillLabel } from "./gameLabels.js";
import { score } from "./score.js";
import { ENTERPRISE, type GameState } from "./trek.js";

export interface WinDependencies {
  write(text: string): void;
  pause(seconds: number): void;
  finish(): never;
}

/**
 * Report victory and score, apply the deliberately unusual promotion rule,
 * then transfer control to the next-game prompt.
 */
export function win(
  state: GameState,
  dependencies: WinDependencies,
): never {
  dependencies.pause(1);
  dependencies.write("\nCongratulations, you have saved the Federation\n");
  state.Move.endgame = 1;
  const total = score(state, dependencies.write);

  if (
    state.Game.helps === 0 &&
    state.Game.killb === 0 &&
    state.Game.killinhab === 0 &&
    5 * state.Game.kills + state.Game.deaths < 100 &&
    total >= 1000 &&
    state.Ship.ship === ENTERPRISE
  ) {
    dependencies.write("In fact, you are promoted one step in rank,\n");
    if (state.Game.skill >= 6) {
      dependencies.write("to the exalted rank of Commodore Emeritus\n");
    } else {
      dependencies.write(
        `from ${skillLabel(state.Game.skill)} to ${skillLabel(state.Game.skill + 1)}\n`,
      );
    }
  }
  dependencies.finish();
}
