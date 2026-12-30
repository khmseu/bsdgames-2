/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import { RED, type GameState } from "./trek.js";

export interface AutomaticOverrideDependencies {
  random: Random;
  write(text: string): void;
  warp(flag: number, course: number, distance: number): void;
  attack(resting: number): void;
}

/**
 * Escape from a supernova quadrant after `checkcond` calls for an automatic
 * override.  It selects warp greater than 6, limits travel to sqrt(2)
 * quadrants, and deliberately leaves that higher warp factor active. The
 * caller must reset warp after the escape; the override does not restore it.
 */
export function autover(
  state: GameState,
  dependencies: AutomaticOverrideDependencies,
): void {
  const { Ship, Etc } = state;
  const { random, write, warp, attack } = dependencies;

  write(`\u0007RED ALERT:  The ${Ship.shipname} is in a supernova quadrant\n`);
  write(
    `***  Emergency override attempts to hurl ${Ship.shipname} to safety\n`,
  );

  Ship.warp = 6 + 2 * random.franf();
  Ship.warp2 = Ship.warp * Ship.warp;
  Ship.warp3 = Ship.warp2 * Ship.warp;

  let distance =
    (0.75 * Ship.energy) / (Ship.warp3 * (Number(Ship.shldup) + 1));
  if (distance > 1.4142) {
    distance = 1.4142;
  }

  const course = random.ranf(360);
  Etc.nkling = -1;
  Ship.cond = RED;
  warp(-1, course, distance);
  attack(0);
}
