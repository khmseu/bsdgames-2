/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import {
  INHABIT,
  L_SNOVA,
  NQUADS,
  NSECTS,
  SSRADIO,
  STAR,
  type GameState,
  type Quadrant,
} from "./trek.js";

export interface SupernovaDependencies {
  random: Random;
  write(text: string): void;
  pause(seconds: number): void;
  damaged(device: number): boolean;
  lose(reason: number): never;
  killBase(x: number, y: number): void;
  killDistress(x: number, y: number, inform: boolean): void;
  win(): never;
}

function chooseQuadrant(state: GameState, random: Random) {
  while (true) {
    const x = random.ranf(NQUADS);
    const y = random.ranf(NQUADS);
    const quadrant = state.Quad[x]![y]!;
    if (quadrant.stars > 0) return { x, y, quadrant };
  }
}

function chooseLocalStar(
  state: GameState,
  quadrant: Quadrant,
  random: Random,
): { x: number; y: number } {
  let remaining = random.ranf(quadrant.stars);
  for (let x = 0; x < NSECTS; x++) {
    for (let y = 0; y < NSECTS; y++) {
      const symbol = state.Sect[x]![y];
      if (symbol !== STAR && symbol !== INHABIT) continue;
      remaining--;
      if (remaining <= 0) return { x, y };
    }
  }
  throw new Error("Quadrant star count does not match sector map");
}

/**
 * Cause a supernova in a selected or specified quadrant.  A local supernova
 * may leave the Enterprise with an emergency escape, but one nearby is
 * immediately fatal.  The affected quadrant becomes uninhabitable forever.
 */
export function snova(
  state: GameState,
  starX: number,
  starY: number,
  dependencies: SupernovaDependencies,
): void {
  let quadrantX: number;
  let quadrantY: number;
  let sectorX = starX;
  let sectorY = starY;
  let local = false;
  let quadrant: Quadrant;

  if (starX < 0) {
    ({ x: quadrantX, y: quadrantY, quadrant } =
      chooseQuadrant(state, dependencies.random));
    if (
      state.Ship.quadx === quadrantX &&
      state.Ship.quady === quadrantY
    ) {
      ({ x: sectorX, y: sectorY } = chooseLocalStar(
        state,
        quadrant,
        dependencies.random,
      ));
      local = true;
    }
  } else {
    quadrantX = state.Ship.quadx;
    quadrantY = state.Ship.quady;
    quadrant = state.Quad[quadrantX]![quadrantY]!;
    local = true;
  }

  if (local) {
    dependencies.write(
      `\u0007\nRED ALERT: supernova occuring at ${sectorX},${sectorY}\n`,
    );
    const dx = sectorX - state.Ship.sectx;
    const dy = sectorY - state.Ship.secty;
    if (dx * dx + dy * dy <= 2) {
      dependencies.write("***  Emergency override attem");
      dependencies.pause(1);
      dependencies.write("\n");
      dependencies.lose(L_SNOVA);
    }
    quadrant.scanned = 1000;
  } else if (!dependencies.damaged(SSRADIO)) {
    quadrant.scanned = 1000;
    dependencies.write(
      "\nUhura: Captain, Starfleet Command reports a supernova\n" +
        `  in quadrant ${quadrantX},${quadrantY}.  Caution is advised\n`,
    );
  }

  const klingons = quadrant.klings;
  const stars = quadrant.stars;
  state.Now.klings -= klingons;
  if (starX >= 0) {
    state.Game.kills += stars;
    if (quadrant.bases) dependencies.killBase(quadrantX, quadrantY);
    state.Game.killk += klingons;
  } else if (quadrant.bases) {
    dependencies.killBase(quadrantX, quadrantY);
  }
  dependencies.killDistress(quadrantX, quadrantY, starX >= 0);
  quadrant.stars = -1;
  quadrant.klings = 0;

  if (state.Now.klings <= 0) {
    dependencies.write(
      "Lucky devil, that supernova destroyed the last klingon\n",
    );
    dependencies.win();
  }
}
