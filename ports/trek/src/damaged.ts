/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { E_FIXDV, type GameState } from "./trek.js";

/** A device is damaged exactly when a matching E_FIXDV event is scheduled. */
export function damaged(state: GameState, device: number): boolean {
  return state.Event.some(
    (event) => event.evcode === E_FIXDV && event.systemname === device,
  );
}
