/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { damaged } from "./damaged.js";
import { out } from "./out.js";
import { DEVICES, DOCKED, type GameState } from "./trek.js";

/**
 * Report a damaged device.  It is unavailable unless the ship is docked, in
 * which case the corresponding starbase equipment can be used. The return
 * value is false for a usable device (working or docked fallback) and true
 * only when the device is really unavailable.
 */
export function checkOut(
  state: GameState,
  device: number,
  write: (text: string) => void,
): boolean {
  if (!damaged(state, device)) {
    return false;
  }

  out(device, write);
  if (state.Ship.cond !== DOCKED) {
    return true;
  }

  const definition = DEVICES[device];
  if (!definition) {
    throw new Error(`Invalid device ${device}`);
  }
  write(`  Using starbase ${definition.name}\n`);
  return false;
}
