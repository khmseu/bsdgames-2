/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import {
  DOCKED,
  EMPTY,
  L_NOHELP,
  NSECTS,
  SSRADIO,
  type GameState,
} from "./trek.js";

export interface HelpDependencies {
  random: Random;
  write(text: string): void;
  pause(seconds: number): void;
  damaged(device: number): boolean;
  out(device: number): void;
  initQuadrant(disableRedCheck: boolean): void;
  dock(): void;
  compKlingonDistance(newQuadrant: boolean): void;
  lose(reason: number): never;
}

/**
 * Request rematerialization at the nearest starbase.  Quadrant distance
 * determines the success chance over three attempts; each success still needs
 * an empty adjacent sector, searched for up to five tries.
 */
export function help(
  state: GameState,
  dependencies: HelpDependencies,
): void {
  if (state.Ship.cond === DOCKED) {
    dependencies.write("Uhura: But Captain, we're already docked\n");
    return;
  }
  if (dependencies.damaged(SSRADIO)) {
    dependencies.out(SSRADIO);
    return;
  }
  if (state.Now.bases <= 0) {
    dependencies.write(
      "Uhura: I'm not getting any response from starbase\n",
    );
    return;
  }

  state.Game.helps++;
  let distance = 1e50;
  if (state.Quad[state.Ship.quadx]![state.Ship.quady]!.bases <= 0) {
    let closest = 0;
    for (let index = 0; index < state.Now.bases; index++) {
      const dx = state.Now.base[index]!.x - state.Ship.quadx;
      const dy = state.Now.base[index]!.y - state.Ship.quady;
      const candidate = Math.hypot(dx, dy);
      if (candidate < distance) {
        distance = candidate;
        closest = index;
      }
    }
    state.Ship.quadx = state.Now.base[closest]!.x;
    state.Ship.quady = state.Now.base[closest]!.y;
    dependencies.initQuadrant(true);
  } else {
    distance = 0;
  }

  state.Sect[state.Ship.sectx]![state.Ship.secty] = EMPTY;
  dependencies.write(
    `Starbase in ${state.Ship.quadx},${state.Ship.quady} responds\n`,
  );
  const failureThreshold = (
    1 - 0.94 ** distance
  ) ** (1 / 3);
  const attempts = ["first", "second", "third"];

  for (const attempt of attempts) {
    dependencies.pause(2);
    dependencies.write(`${attempt} attempt to rematerialize `);
    if (dependencies.random.franf() > failureThreshold) {
      for (let placement = 0; placement < 5; placement++) {
        const x =
          state.Etc.starbase.x + dependencies.random.ranf(3) - 1;
        if (x < 0 || x >= NSECTS) continue;
        const y =
          state.Etc.starbase.y + dependencies.random.ranf(3) - 1;
        if (
          y < 0 ||
          y >= NSECTS ||
          state.Sect[x]![y] !== EMPTY
        ) {
          continue;
        }
        dependencies.write("succeeds\n");
        state.Ship.sectx = x;
        state.Ship.secty = y;
        state.Sect[x]![y] = state.Ship.ship;
        dependencies.dock();
        dependencies.compKlingonDistance(false);
        return;
      }
    }
    dependencies.write("fails\n");
  }
  dependencies.lose(L_NOHELP);
}
