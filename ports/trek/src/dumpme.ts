/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import { reschedule } from "./schedule.js";
import {
  E_FIXDV,
  NQUADS,
  NSECTS,
  type GameState,
} from "./trek.js";

export interface DumpDependencies {
  random: Random;
  write(text: string): void;
  events(finalize: boolean): void;
}

/**
 * Relocate the ship after a negative-energy barrier or black hole.  This does
 * not initialize the destination quadrant; pending device repairs are deferred
 * by the same time consumed during displacement. `blackHole` distinguishes
 * the two reports and the caller remains responsible for initialization.
 */
export function dumpme(
  state: GameState,
  blackHole: boolean,
  dependencies: DumpDependencies,
): void {
  state.Ship.quadx = dependencies.random.ranf(NQUADS);
  state.Ship.quady = dependencies.random.ranf(NQUADS);
  state.Ship.sectx = dependencies.random.ranf(NSECTS);
  state.Ship.secty = dependencies.random.ranf(NSECTS);
  const delay = 1.5 * dependencies.random.franf();
  state.Move.time += delay;

  if (blackHole) {
    dependencies.write(
      `${state.Ship.shipname} falls into a black hole.\n`,
    );
  } else {
    dependencies.write(
      "Computer applies full reverse power to avoid hitting the\n" +
        "   negative energy barrier.  A space warp was entered.\n",
    );
  }

  for (const event of state.Event) {
    if (event.evcode !== E_FIXDV) {
      continue;
    }
    reschedule(
      state,
      event,
      event.date - state.Now.date + delay,
      dependencies.write,
    );
  }
  dependencies.events(true);
  dependencies.write(
    `You are now in quadrant ${state.Ship.quadx},${state.Ship.quady}. ` +
      `It is stardate ${state.Now.date.toFixed(2)}\n`,
  );
  state.Move.time = 0;
}
