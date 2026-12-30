/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import { unschedule } from "./schedule.js";
import {
  CLOAK,
  EMPTY,
  E_FIXDV,
  GREEN,
  L_CAPTURED,
  NDEV,
  NSECTS,
  QUEENE,
  SHUTTLE,
  XPORTER,
  type GameState,
} from "./trek.js";

export interface AbandonDependencies {
  random: Random;
  write(text: string): void;
  damaged(device: number): boolean;
  out(device: number): void;
  lose(reason: number): never;
  initQuadrant(disableRedCheck: boolean): void;
  dock(): void;
  compKlingonDistance(newQuadrant: boolean): void;
  systemname(): string | undefined;
}

/**
 * Abandon Enterprise to the shuttlecraft, beam the crew to a present system
 * when possible, and seek prisoner exchange at a surviving starbase.  A
 * successful exchange outfits the Fairie Queene, removes old repair events,
 * redistributes damage probabilities, and restarts beside a base. The Faire
 * Queene cannot itself be abandoned, and a damaged shuttle or absent base
 * leaves the captain captured. Crew stranded in space is counted as ordinary
 * loss, though the original designer noted it ought to count more heavily.
 */
export function abandon(
  state: GameState,
  dependencies: AbandonDependencies,
): void {
  if (state.Ship.ship === QUEENE) {
    dependencies.write("You may not abandon ye Faire Queene\n");
    return;
  }

  if (state.Ship.cond !== 1) {
    // Decide the fate of the crew left behind.
    if (dependencies.damaged(SHUTTLE)) {
      dependencies.out(SHUTTLE);
      return;
    }
    dependencies.write("Officers escape in shuttlecraft\n");
    const quadrant = state.Quad[state.Ship.quadx]![state.Ship.quady]!;
    if (quadrant.qsystemname === 0 || dependencies.damaged(XPORTER)) {
      dependencies.write(
        `Entire crew of ${state.Ship.crew} left to die in outer space\n`,
      );
      state.Game.deaths += state.Ship.crew;
    } else {
      dependencies.write(
        `Crew beams down to planet ${dependencies.systemname()}\n`,
      );
    }
  }

  if (
    // Prisoners may be exchanged only while a Federation starbase survives.
    state.Now.bases === 0 ||
    state.Game.captives < 20 * state.Game.skill
  ) {
    dependencies.lose(L_CAPTURED);
  }

  dependencies.write(
    "You are hereby put in charge of an antiquated but still\n" +
      "  functional ship, the Fairie Queene.\n",
  );
  state.Ship.ship = QUEENE;
  // Re-outfit the replacement ship.
  state.Ship.shipname = "Fairie Queene";
  state.Param.energy = state.Ship.energy = 3000;
  state.Param.torped = state.Ship.torped = 6;
  state.Param.shield = state.Ship.shield = 1250;
  state.Ship.shldup = false;
  state.Ship.cloaked = false;
  state.Ship.warp = 5;
  state.Ship.warp2 = 25;
  state.Ship.warp3 = 125;
  state.Ship.cond = GREEN;

  for (const event of state.Event) {
    // Clear old-ship damage before redistributing device probabilities.
    if (event.evcode === E_FIXDV) {
      unschedule(state, event, dependencies.write);
    }
  }

  let probability =
    state.Param.damprob[SHUTTLE]! + state.Param.damprob[CLOAK]!;
  state.Param.damprob[SHUTTLE] = 0;
  state.Param.damprob[CLOAK] = 0;
  while (probability > 0) {
    // Redistribute disabled shuttle/cloak probability across remaining devices.
    for (let device = 0; device < NDEV; device++) {
      if (state.Param.damprob[device] === 0) continue;
      state.Param.damprob[device]!++;
      probability--;
      if (probability <= 0) break;
    }
  }

  const base = dependencies.random.ranf(state.Now.bases);
  state.Ship.quadx = state.Now.base[base]!.x;
  state.Ship.quady = state.Now.base[base]!.y;
  while (true) {
    // Place the Queene beside the selected starbase, then dock it.
    dependencies.initQuadrant(true);
    state.Sect[state.Ship.sectx]![state.Ship.secty] = EMPTY;
    for (let attempt = 0; attempt < 5; attempt++) {
      const x = state.Etc.starbase.x + dependencies.random.ranf(3) - 1;
      if (x < 0 || x >= NSECTS) continue;
      const y = state.Etc.starbase.y + dependencies.random.ranf(3) - 1;
      if (y < 0 || y >= NSECTS) continue;
      state.Ship.sectx = x;
      state.Ship.secty = y;
      if (state.Sect[x]![y] === EMPTY) {
        state.Sect[x]![y] = QUEENE;
        dependencies.dock();
        dependencies.compKlingonDistance(false);
        return;
      }
    }
  }
}
