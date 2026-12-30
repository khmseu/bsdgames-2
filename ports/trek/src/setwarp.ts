/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { GameState } from "./trek.js";

/** Set the warp factor used by later movement commands and validate its range. */
export function setwarp(
  state: GameState,
  warpFactor: number,
  write: (text: string) => void,
): void {
  if (warpFactor < 0) {
    return;
  }
  if (warpFactor < 1) {
    write("Minimum warp speed is 1.0\n");
    return;
  }
  if (warpFactor > 10) {
    write("Maximum speed is warp 10.0\n");
    return;
  }
  if (warpFactor > 6) {
    write("Damage to warp engines may occur above warp 6.0\n");
  }

  state.Ship.warp = warpFactor;
  state.Ship.warp2 = state.Ship.warp * warpFactor;
  state.Ship.warp3 = state.Ship.warp2 * warpFactor;
}
