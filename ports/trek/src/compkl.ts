/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { GameState, Klingon } from "./trek.js";

function sortKlingons(klingons: Klingon[], count: number): void {
  let changed = true;
  while (changed) {
    changed = false;
    for (let index = 0; index < count - 1; index++) {
      const current = klingons[index]!;
      const next = klingons[index + 1]!;
      if (current.dist > next.dist) {
        klingons[index] = next;
        klingons[index + 1] = current;
        changed = true;
      }
    }
  }
}

export function compkldist(state: GameState, newQuadrant: boolean): void {
  if (state.Etc.nkling === 0) {
    return;
  }

  for (let index = 0; index < state.Etc.nkling; index++) {
    const klingon = state.Etc.klingon[index]!;
    const dx = state.Ship.sectx - klingon.x;
    const dy = state.Ship.secty - klingon.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    klingon.avgdist = newQuadrant
      ? distance
      : 0.5 * (klingon.dist + distance);
    klingon.dist = distance;
  }

  sortKlingons(state.Etc.klingon, state.Etc.nkling);
}
