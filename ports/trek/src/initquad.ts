/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { compkldist } from "./compkl.js";
import type { Random } from "./ranf.js";
import {
  BASE,
  COMPUTER,
  EMPTY,
  HOLE,
  INHABIT,
  KLINGON,
  NSECTS,
  RED,
  STAR,
  type Coordinate,
  type GameState,
} from "./trek.js";

export interface InitQuadrantDependencies {
  random: Random;
  write(text: string): void;
  damaged(device: number): boolean;
  shield(setting: number): void;
}

export function sector(state: GameState, random: Random): Coordinate {
  let coordinate: Coordinate;
  do {
    coordinate = {
      x: random.ranf(NSECTS),
      y: random.ranf(NSECTS),
    };
  } while (state.Sect[coordinate.x]![coordinate.y] !== EMPTY);

  return coordinate;
}

/**
 * Populate the current quadrant from the galaxy summary.  Everything except
 * the Enterprise is placed randomly.  Entering Klingon space raises RED and
 * may prompt for shields when the computer works. The suppression flag is
 * used by abandonment/help paths that know they are immediately docking.
 */
export function initquad(
  state: GameState,
  disableRedCheck: boolean,
  dependencies: InitQuadrantDependencies,
): void {
  const quadrant = state.Quad[state.Ship.quadx]![state.Ship.quady]!;
  if (quadrant.stars < 0) {
    return;
  }

  state.Etc.nkling = quadrant.klings;
  const baseCount = quadrant.bases;
  let starCount = quadrant.stars;
  const holeCount = quadrant.holes;

  if (state.Etc.nkling > 0 && !disableRedCheck) {
    dependencies.write("Condition RED\n");
    state.Ship.cond = RED;
    if (!dependencies.damaged(COMPUTER)) {
      dependencies.shield(1);
    }
  }

  for (let x = 0; x < NSECTS; x++) {
    for (let y = 0; y < NSECTS; y++) {
      state.Sect[x]![y] = EMPTY;
    }
  }
  state.Sect[state.Ship.sectx]![state.Ship.secty] = state.Ship.ship;

  for (let index = 0; index < state.Etc.nkling; index++) {
    const position = sector(state, dependencies.random);
    state.Sect[position.x]![position.y] = KLINGON;
    const klingon = state.Etc.klingon[index]!;
    klingon.x = position.x;
    klingon.y = position.y;
    klingon.power = state.Param.klingpwr;
    klingon.srndreq = 0;
  }
  compkldist(state, true);

  if (baseCount > 0) {
    const position = sector(state, dependencies.random);
    state.Sect[position.x]![position.y] = BASE;
    state.Etc.starbase = position;
  }

  if (quadrant.qsystemname !== 0) {
    const position = sector(state, dependencies.random);
    state.Sect[position.x]![position.y] = INHABIT;
    starCount--;
  }

  for (let index = 0; index < holeCount; index++) {
    const position = sector(state, dependencies.random);
    state.Sect[position.x]![position.y] = HOLE;
  }

  for (let index = 0; index < starCount; index++) {
    const position = sector(state, dependencies.random);
    state.Sect[position.x]![position.y] = STAR;
  }

  state.Move.newquad = 1;
}
