/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { reschedule } from "./schedule.js";
import {
  BASE,
  DOCKED,
  E_FIXDV,
  GREEN,
  NSECTS,
  type GameState,
} from "./trek.js";

export interface DockDependencies {
  write(text: string): void;
  dumpSubspaceRadio(): void;
}

function adjacentToBase(state: GameState): boolean {
  for (
    let x = state.Ship.sectx - 1;
    x <= state.Ship.sectx + 1;
    x++
  ) {
    if (x < 0 || x >= NSECTS) {
      continue;
    }
    for (
      let y = state.Ship.secty - 1;
      y <= state.Ship.secty + 1;
      y++
    ) {
      if (y < 0 || y >= NSECTS) {
        continue;
      }
      if (state.Sect[x]![y] === BASE) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Dock only beside a starbase.  Replenish resources, disembark captives, drop
 * defenses, reset navigation, deliver radio messages, and shorten repairs.
 * Captives affect the score at this transfer time, not when originally taken.
 */
export function dock(
  state: GameState,
  dependencies: DockDependencies,
): void {
  if (state.Ship.cond === DOCKED) {
    dependencies.write("Chekov: But captain, we are already docked\n");
    return;
  }
  if (!adjacentToBase(state)) {
    dependencies.write(
      "Chekov: But captain, we are not adjacent to a starbase.\n",
    );
    return;
  }

  state.Ship.energy = state.Param.energy;
  state.Ship.torped = state.Param.torped;
  state.Ship.shield = state.Param.shield;
  state.Ship.crew = state.Param.crew;
  state.Game.captives += state.Param.brigfree - state.Ship.brigfree;
  state.Ship.brigfree = state.Param.brigfree;

  state.Ship.shldup = false;
  state.Ship.cloaked = false;
  state.Ship.cond = DOCKED;
  state.Ship.reserves = state.Param.reserves;
  state.Ship.sinsbad = false;

  dependencies.dumpSubspaceRadio();

  for (const event of state.Event) {
    if (event.evcode !== E_FIXDV) {
      continue;
    }
    reschedule(
      state,
      event,
      (event.date - state.Now.date) * state.Param.dockfac,
      dependencies.write,
    );
  }
}

/** Leave a starbase and reverse the docked repair-time acceleration. */
export function undock(
  state: GameState,
  write: (text: string) => void,
): void {
  if (state.Ship.cond !== DOCKED) {
    write("Sulu: Pardon me captain, but we are not docked.\n");
    return;
  }

  state.Ship.cond = GREEN;
  state.Move.free = false;

  for (const event of state.Event) {
    if (event.evcode !== E_FIXDV) {
      continue;
    }
    reschedule(
      state,
      event,
      (event.date - state.Now.date) / state.Param.dockfac,
      write,
    );
  }
}
