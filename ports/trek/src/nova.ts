/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import {
  BASE,
  EMPTY,
  ENTERPRISE,
  HOLE,
  INHABIT,
  KLINGON,
  L_SUICID,
  NSECTS,
  QUEENE,
  STAR,
  type GameState,
} from "./trek.js";

export interface NovaDependencies {
  random: Random;
  write(text: string): void;
  supernova(x: number, y: number): void;
  killKlingon(x: number, y: number): void;
  killSystem(x: number, y: number, flag: number): void;
  killBase(x: number, y: number): void;
  lose(reason: number): never;
}

/**
 * Resolve a torpedo-triggered nova.  A star can survive, nova, become a black
 * hole, or supernova; a nova propagates to adjacent stars and destroys or
 * damages nearby Klingons, systems, bases, and the Enterprise.
 */
export function nova(
  state: GameState,
  x: number,
  y: number,
  dependencies: NovaDependencies,
): void {
  const quadrant = state.Quad[state.Ship.quadx]![state.Ship.quady]!;
  if (state.Sect[x]![y] !== STAR || quadrant.stars < 0) return;
  if (dependencies.random.ranf(100) < 15) {
    dependencies.write(`Spock: Star at ${x},${y} failed to nova.\n`);
    return;
  }
  if (dependencies.random.ranf(100) < 5) {
    dependencies.supernova(x, y);
    return;
  }

  dependencies.write(`Spock: Star at ${x},${y} gone nova\n`);
  if (dependencies.random.ranf(4) !== 0) {
    state.Sect[x]![y] = EMPTY;
  } else {
    state.Sect[x]![y] = HOLE;
    quadrant.holes++;
  }
  quadrant.stars--;
  state.Game.kills++;

  for (let ix = x - 1; ix <= x + 1; ix++) {
    if (ix < 0 || ix >= NSECTS) continue;
    for (let iy = y - 1; iy <= y + 1; iy++) {
      if (iy < 0 || iy >= NSECTS) continue;
      switch (state.Sect[ix]![iy]) {
        case EMPTY:
        case HOLE:
          break;
        case KLINGON:
          dependencies.killKlingon(ix, iy);
          break;
        case STAR:
          nova(state, ix, iy, dependencies);
          break;
        case INHABIT:
          dependencies.killSystem(ix, iy, -1);
          break;
        case BASE:
          dependencies.killBase(state.Ship.quadx, state.Ship.quady);
          state.Game.killb++;
          break;
        case ENTERPRISE:
        case QUEENE: {
          let damage = 2000;
          if (state.Ship.shldup) {
            if (state.Ship.shield >= damage) {
              state.Ship.shield -= damage;
              damage = 0;
            } else {
              damage -= state.Ship.shield;
              state.Ship.shield = 0;
            }
          }
          state.Ship.energy -= damage;
          if (state.Ship.energy <= 0) dependencies.lose(L_SUICID);
          break;
        }
        default:
          dependencies.write(
            `Unknown object ${state.Sect[ix]![iy]} at ${ix},${iy} destroyed\n`,
          );
          state.Sect[ix]![iy] = EMPTY;
          break;
      }
    }
  }
}
