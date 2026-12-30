/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import {
  DOCKED,
  GREEN,
  L_NOCREW,
  L_NOENGY,
  L_NOLIFE,
  L_SNOVA,
  RED,
  YELLOW,
  type GameState,
} from "./trek.js";

export interface CheckConditionDependencies {
  lose(reason: number): never;
  autover(): void;
  killDistress(x: number, y: number, inform: boolean): void;
}

/**
 * Check ship survival and post-move condition.  Supernova recovery is skipped
 * during automatic override to prevent recursive escapes; otherwise it
 * escapes or loses the ship. After survival checks, irrelevant distress calls
 * are cleared, then docked state is preserved or RED/YELLOW/GREEN is derived.
 */
export function checkcond(
  state: GameState,
  dependencies: CheckConditionDependencies,
): void {
  if (state.Ship.reserves < 0) {
    dependencies.lose(L_NOLIFE);
  }
  if (state.Ship.energy <= 0) {
    dependencies.lose(L_NOENGY);
  }
  if (state.Ship.crew <= 0) {
    dependencies.lose(L_NOCREW);
  }

  if (state.Etc.nkling < 0) {
    return;
  }

  const quadrant = state.Quad[state.Ship.quadx]![state.Ship.quady]!;
  if (quadrant.stars < 0) {
    dependencies.autover();
  }
  if (quadrant.stars < 0) {
    dependencies.lose(L_SNOVA);
  }

  if (state.Etc.nkling <= 0) {
    dependencies.killDistress(state.Ship.quadx, state.Ship.quady, true);
  }

  if (state.Ship.cond === DOCKED) {
    return;
  }
  if (state.Etc.nkling > 0) {
    state.Ship.cond = RED;
    return;
  }
  if (state.Ship.energy < state.Param.energylow) {
    state.Ship.cond = YELLOW;
    return;
  }
  state.Ship.cond = GREEN;
}
