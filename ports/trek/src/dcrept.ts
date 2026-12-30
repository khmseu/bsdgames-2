/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import {
  DEVICES,
  DOCKED,
  E_FIXDV,
  type GameState,
} from "./trek.js";

/**
 * Report pending device repair times, converting the remaining date into both
 * in-flight and docked repair estimates. The source remains the E_FIXDV event
 * list; docked and in-flight factors are reciprocals so exactly one is 1.0.
 */
export function dcrept(state: GameState, write: (text: string) => void): void {
  const m1 =
    state.Ship.cond === DOCKED ? 1 / state.Param.dockfac : 1;
  const m2 = state.Ship.cond === DOCKED ? 1 : state.Param.dockfac;
  let first = true;

  write("Damage control report:\n");
  for (const event of state.Event) {
    if (event.evcode !== E_FIXDV) {
      continue;
    }
    if (first) {
      write("\t\t\t  repair times\n");
      write("device\t\t\tin flight  docked\n");
      first = false;
    }

    const remaining = event.date - state.Now.date;
    const name = DEVICES[event.systemname]?.name;
    if (name === undefined) {
      throw new Error(`Invalid device ${event.systemname}`);
    }
    const inFlight = (remaining * m1 + 0.005).toFixed(2).padStart(7);
    const docked = (remaining * m2 + 0.005).toFixed(2).padStart(7);
    write(`${name.padEnd(24)}${inFlight}  ${docked}\n`);
  }

  if (first) {
    write("All devices functional\n");
  }
}
