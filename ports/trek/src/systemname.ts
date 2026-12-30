/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import {
  Q_DISTRESSED,
  Q_SYSTEM,
  SYSTEM_NAMES,
  type GameState,
  type Quadrant,
} from "./trek.js";

/**
 * Resolve a quadrant's inhabited-system name, including the indirection used
 * by distressed systems.  Missing or dead systems return undefined.
 */
export function systemname(
  state: GameState,
  quadrant: Quadrant,
): string | undefined {
  let index = quadrant.qsystemname;

  if ((index & Q_DISTRESSED) !== 0) {
    index = state.Event[index & Q_SYSTEM]?.systemname ?? 0;
  }

  index &= Q_SYSTEM;
  if (index === 0) {
    return undefined;
  }

  return SYSTEM_NAMES[index];
}
