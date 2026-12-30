/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { unschedule } from "./schedule.js";
import {
  E_ENSLV,
  E_EVENT,
  E_GHOST,
  E_HIDDEN,
  E_KDESB,
  E_REPRO,
  type GameState,
  type Quadrant,
} from "./trek.js";

/** Reveal distress events that were hidden while subspace radio was damaged. */
export function dumpssradio(
  state: GameState,
  systemname: (quadrant: Quadrant) => string | undefined,
  write: (text: string) => void,
): boolean {
  let restCancel = false;
  for (const event of state.Event) {
    if ((event.evcode & E_HIDDEN) === 0) continue;
    const quadrant = state.Quad[event.x]![event.y]!;
    if ((event.evcode & E_GHOST) !== 0) {
      unschedule(state, event, write);
      write(
        `Starsystem ${systemname(quadrant)} in quadrant ${event.x},${event.y} is no longer distressed\n`,
      );
      continue;
    }
    switch (event.evcode & E_EVENT) {
      case E_KDESB:
        write(
          `Starbase in quadrant ${event.x},${event.y} is under attack\n`,
        );
        restCancel = true;
        break;
      case E_ENSLV:
      case E_REPRO:
        write(
          `Starsystem ${systemname(quadrant)} in quadrant ${event.x},${event.y} is distressed\n`,
        );
        restCancel = true;
        break;
    }
  }
  return restCancel;
}
