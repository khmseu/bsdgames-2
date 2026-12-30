/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import {
  DOCKED,
  L_DSTRYD,
  SHIELD,
  SRSCAN,
  type GameState,
} from "./trek.js";

export interface AttackDependencies {
  random: Random;
  write(text: string): void;
  damaged(device: number): boolean;
  damage(device: number, amount: number): void;
  klmove(flag: number): void;
  lose(reason: number): never;
}

function cTrunc(value: number): number {
  return Math.trunc(value);
}

function selectDamagedDevice(state: GameState, random: Random): number {
  let selection = random.ranf(1000);
  let index = 0;
  for (; selection >= 0; index++) {
    selection -= state.Param.damprob[index]!;
  }
  return index - 1;
}

/**
 * Perform a Klingon attack when the move is not free, the quadrant is active,
 * and the cloak is effective.  Klingons move before and after firing.  Hits
 * damage shields and ship energy, can critically damage devices, and may cause
 * crew casualties. A cloak just raised does not become effective until the
 * move consumes time. Exposed devices are selected more often for critical
 * damage, while the selected device's damage factor controls repair duration.
 */
export function attack(
  state: GameState,
  resting: boolean,
  dependencies: AttackDependencies,
): void {
  if (state.Move.free) {
    // Free commands do not provoke an attack.
    return;
  }
  const quadrant = state.Quad[state.Ship.quadx]![state.Ship.quady]!;
  if (state.Etc.nkling <= 0 || quadrant.stars < 0) {
    return;
  }
  if (state.Ship.cloaked && state.Ship.cloakgood) {
    return;
  }

  dependencies.klmove(0);
  if (state.Ship.cond === DOCKED) {
    if (!resting) {
      dependencies.write(
        `Starbase shields protect the ${state.Ship.shipname}\n`,
      );
    }
    return;
  }

  const changeFactor = state.Move.shldchg
    ? 0.25 + 0.5 * dependencies.random.franf()
    : 1;
  let maxHit = 0;
  let totalHit = 0;
  let announced = false;

  for (let index = 0; index < state.Etc.nkling; index++) {
    // Low-power Klingons conserve energy and do not attack.
    const klingon = state.Etc.klingon[index]!;
    if (klingon.power < 20) {
      continue;
    }
    if (!announced) {
      dependencies.write(
        `\nStardate ${state.Now.date.toFixed(2)}: Klingon attack:\n`,
      );
      announced = true;
    }

    // Compute the directional effectiveness and deplete attacker power.
    const dustFactor = 0.9 + 0.01 * dependencies.random.franf();
    let hit = cTrunc(
      klingon.power *
        dustFactor ** klingon.avgdist *
        state.Param.hitfac,
    );
    const oldPower = klingon.power;
    klingon.power = cTrunc(
      oldPower *
        state.Param.phasfac *
        (1 + (dependencies.random.franf() - 0.5) * 0.2),
    );

    let shieldAbsorbed = 0;
    if (state.Ship.shldup || state.Move.shldchg) {
      // Shields absorb a proportional share, capped by available shield power.
      const proportion = state.Ship.shield / state.Param.shield;
      shieldAbsorbed = cTrunc(proportion * changeFactor * hit);
      if (shieldAbsorbed > state.Ship.shield) {
        shieldAbsorbed = state.Ship.shield;
      }
      state.Ship.shield -= shieldAbsorbed;
    }

    dependencies.write(`\u0007HIT: ${hit} units`);
    if (!dependencies.damaged(SRSCAN)) {
      dependencies.write(` from ${klingon.x},${klingon.y}`);
    }
    const percentAbsorbed = cTrunc((shieldAbsorbed * 100) / hit);
    hit -= shieldAbsorbed;
    if (shieldAbsorbed > 0) {
      dependencies.write(
        `, shields absorb ${percentAbsorbed}%, effective hit ${hit}\n`,
      );
    } else {
      dependencies.write("\n");
    }

    totalHit += hit;
    maxHit = Math.max(maxHit, hit);
    state.Ship.energy -= hit;

    if (
      // Threshold selection varies with skill; critical damage chooses a device
      // according to the original probability vector.
      hit >=
      (15 - state.Game.skill) * (25 - dependencies.random.ranf(12))
    ) {
      dependencies.write("\u0007CRITICAL HIT!!!\u0007\n");
      const device = selectDamagedDevice(state, dependencies.random);
      const extraDamage =
        (hit * state.Param.damfac[device]!) /
          (75 + dependencies.random.ranf(25)) +
        0.5;
      dependencies.damage(device, extraDamage);
      if (dependencies.damaged(SHIELD)) {
        if (state.Ship.shldup) {
          dependencies.write("Sulu: Shields knocked down, captain.\n");
        }
        state.Ship.shldup = false;
        state.Move.shldchg = false;
      }
    }

    if (state.Ship.energy <= 0) {
      dependencies.lose(L_DSTRYD);
    }
  }

  if (maxHit >= 200 || totalHit >= 500) {
    // Severe total or peak hits may produce casualties.
    const casualties = cTrunc(
      totalHit * 0.015 * dependencies.random.franf(),
    );
    if (casualties >= 2) {
      dependencies.write(
        `McCoy: we suffered ${casualties} casualties in that attack.\n`,
      );
      state.Game.deaths += casualties;
      state.Ship.crew -= casualties;
    }
  }

  dependencies.klmove(1);
}
