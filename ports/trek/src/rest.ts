/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { DOCKED, E_LRTB, type GameState } from "./trek.js";

export interface RestDependencies {
  confirm(prompt: string): boolean;
  write(text: string): void;
}

/**
 * Wait for repairs or any other timed event.  Klingons attack during a long
 * rest, a rest cannot continue through a tractor beam, and significant
 * events may prompt the captain to cancel it.
 */
export function rest(
  state: GameState,
  duration: number,
  dependencies: RestDependencies,
): void {
  if (duration <= 0) {
    return;
  }

  const percent = Math.trunc((100 * duration) / state.Now.time + 0.5);
  if (percent >= 70) {
    dependencies.write(
      `Spock: That would take ${percent}% of our remaining time.\n`,
    );
    if (!dependencies.confirm("Are you really certain that is wise")) {
      return;
    }
  }

  state.Move.time = duration;
  const tractorBeam = state.Now.eventptr[E_LRTB];
  if (
    state.Ship.cond !== DOCKED &&
    tractorBeam &&
    state.Move.time > tractorBeam.date - state.Now.date
  ) {
    state.Move.time = tractorBeam.date - state.Now.date + 0.0001;
  }
  state.Move.free = false;
  state.Move.resting = true;
}
