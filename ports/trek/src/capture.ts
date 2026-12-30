/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import { SSRADIO, type GameState, type Klingon } from "./trek.js";

export interface CaptureDependencies {
  random: Random;
  write(text: string): void;
  damaged(device: number): boolean;
  out(device: number): void;
  killKlingon(x: number, y: number): void;
}

/**
 * Select a random Klingon when more than one is present. This is deliberately
 * crude; the original notes that a captain-selected target would be possible.
 */
export function selectklingon(state: GameState, random: Random): Klingon {
  const index =
    state.Etc.nkling < 2 ? 0 : random.ranf(state.Etc.nkling);
  const klingon = state.Etc.klingon[index];
  if (!klingon) throw new Error("No Klingon is available for capture");
  return klingon;
}

/**
 * Request surrender over subspace radio.  Surrender probability depends on
 * remaining Klingon/Enterprise power, the initial Klingon power, the number
 * of Klingons present, and the skill-independent surrender factor.
 */
export function capture(
  state: GameState,
  dependencies: CaptureDependencies,
): void {
  if (state.Ship.cloaked) {
    dependencies.write("Ship-ship communications out when cloaked\n");
    return;
  }
  if (dependencies.damaged(SSRADIO)) {
    dependencies.out(SSRADIO);
    return;
  }
  if (state.Etc.nkling <= 0) {
    dependencies.write("Uhura: Getting no response, sir\n");
    return;
  }

  const klingon = selectklingon(state, dependencies.random);
  state.Move.free = false;
  state.Move.time = 0.05;
  klingon.srndreq++;
  const probability =
    (state.Param.klingpwr * state.Ship.energy) /
    (klingon.power * state.Etc.nkling) *
    state.Param.srndrprob;
  const chance = Math.trunc(probability);
  if (state.Trace !== 0) {
    dependencies.write(`Prob = ${chance} (${probability.toFixed(4)})\n`);
  }
  if (chance > dependencies.random.ranf(100)) {
    dependencies.write(
      `Klingon at ${klingon.x},${klingon.y} surrenders\n`,
    );
    let captives = dependencies.random.ranf(state.Param.klingcrew);
    if (captives > 0) {
      dependencies.write(
        `${state.Param.klingcrew - captives} klingons commit suicide rather than be taken captive\n`,
      );
    }
    captives = Math.min(captives, state.Ship.brigfree);
    state.Ship.brigfree -= captives;
    dependencies.write(`${captives} captives taken\n`);
    dependencies.killKlingon(klingon.x, klingon.y);
    return;
  }
  dependencies.write("Fat chance, captain\n");
}
