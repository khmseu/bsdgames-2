/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import {
  COMPUTER,
  DOCKED,
  NBANKS,
  PHASER,
  SRSCAN,
  type GameState,
} from "./trek.js";

// Phaser-hit scaling factors; the formula is documented at the firing loop.
const ALPHA = 3;
const BETA = 3;
const GAMMA = 0.3;
const EPSILON = 150;
const OMEGA = 10.596;

export interface PhaserBank {
  units: number;
  angle: number;
  spread: number;
}

export type PhaserRequest =
  | { mode: "automatic"; units: number }
  | { mode: "manual"; banks: PhaserBank[] };

export interface PhaserDependencies {
  random: Random;
  write(text: string): void;
  damaged(device: number): boolean;
  out(device: number): void;
  killKlingon(x: number, y: number): void;
  skipLine(): void;
}

function cTrunc(value: number): number {
  return Math.trunc(value);
}

/**
 * Allocate units across distance-sorted Klingons, first satisfying rounded
 * target requirements and then redistributing any remaining energy.
 */
function automaticBanks(
  state: GameState,
  totalUnits: number,
  write: (text: string) => void,
): { banks: PhaserBank[]; extra: number } {
  const banks = Array.from({ length: NBANKS }, () => ({
    units: 0,
    angle: 0,
    spread: 0,
  }));
  const count = Math.min(state.Etc.nkling, NBANKS);
  const distribution = (count * (count + 1)) / 2;
  const required: number[] = [];
  let extra = totalUnits;

  for (let index = 0; index < count; index++) {
    const klingon = state.Etc.klingon[index]!;
    const distanceFactor =
      (ALPHA * BETA * OMEGA) /
      (klingon.dist * klingon.dist + EPSILON);
    const angleFactor = distanceFactor * GAMMA;
    required[index] = Math.floor(klingon.power / angleFactor + 0.5);
    const bank = banks[index]!;
    bank.angle = Math.atan2(
      klingon.y - state.Ship.secty,
      state.Ship.sectx - klingon.x,
    );
    bank.units = cTrunc(((count - index) / distribution) * extra);
    extra -= bank.units;
    const excess = bank.units - required[index]!;
    if (excess > 0) {
      extra += excess;
      bank.units -= excess;
    }
  }

  if (extra > 0) {
    for (let index = 0; index < count; index++) {
      const bank = banks[index]!;
      const needed = required[index]! - bank.units;
      if (needed <= 0) continue;
      if (needed >= extra) {
        bank.units += extra;
        extra = 0;
        break;
      }
      bank.units = required[index]!;
      extra -= needed;
    }
    if (extra > 0) write(`${extra} units overkill\n`);
  }
  return { banks, extra };
}

/**
 * Fire up to NBANKS simultaneously.  Manual mode supplies units/course/spread
 * for each bank; automatic mode allocates units to sorted Klingons.  Spread is
 * 0..1, with nonzero spread useful when short-range scanners are unavailable.
 */
export function phaser(
  state: GameState,
  request: PhaserRequest | undefined,
  dependencies: PhaserDependencies,
): void {
  if (state.Ship.cond === DOCKED) {
    dependencies.write("Phasers cannot fire through starbase shields\n");
    return;
  }
  if (dependencies.damaged(PHASER)) {
    dependencies.out(PHASER);
    return;
  }
  if (state.Ship.shldup) {
    dependencies.write("Sulu: Captain, we cannot fire through shields.\n");
    return;
  }
  if (state.Ship.cloaked) {
    dependencies.write(
      "Sulu: Captain, surely you must realize that we cannot fire\n" +
        "  phasers with the cloaking device up.\n",
    );
    return;
  }
  if (!request) return;

  let mode = request.mode;
  if (mode === "automatic" && dependencies.damaged(COMPUTER)) {
    dependencies.write("Computer damaged, manual selected\n");
    dependencies.skipLine();
    return;
  }
  if (mode === "manual" || dependencies.damaged(SRSCAN)) {
    mode = "manual";
  }

  let banks: PhaserBank[];
  let extra = 0;
  if (mode === "manual") {
    if (request.mode !== "manual") return;
    dependencies.write(`${state.Ship.energy} units available\n`);
    let used = 0;
    banks = Array.from({ length: NBANKS }, () => ({
      units: 0,
      angle: 0,
      spread: 0,
    }));
    for (let index = 0; index < NBANKS; index++) {
      const requested = request.banks[index];
      if (!requested || requested.units === 0) break;
      if (
        requested.units < 0 ||
        requested.angle < 0 ||
        requested.angle > 360 ||
        requested.spread < 0 ||
        requested.spread > 1
      ) {
        return;
      }
      used += requested.units;
      if (used > state.Ship.energy) {
        dependencies.write("available energy exceeded.  ");
        dependencies.skipLine();
        return;
      }
      banks[index] = {
        units: requested.units,
        angle: requested.angle * 0.0174532925,
        spread: requested.spread,
      };
    }
    state.Ship.energy -= used;
  } else {
    if (state.Etc.nkling <= 0) {
      dependencies.write(
        "Sulu: But there are no Klingons in this quadrant\n",
      );
      return;
    }
    dependencies.write("Phasers locked on target.  ");
    if (request.mode !== "automatic" || request.units <= 0) return;
    dependencies.write(`${state.Ship.energy} units available\n`);
    if (request.units > state.Ship.energy) {
      dependencies.write("available energy exceeded.  ");
      dependencies.skipLine();
      return;
    }
    state.Ship.energy -= request.units;
    const allocation = automaticBanks(state, request.units, dependencies.write);
    banks = allocation.banks;
    extra = allocation.extra;
  }

  state.Move.free = false;
  for (let bankIndex = 0; bankIndex < NBANKS; bankIndex++) {
    const bank = banks[bankIndex]!;
    if (bank.units <= 0) continue;
    dependencies.write(`\nPhaser bank ${bankIndex} fires:\n`);
    for (let index = 0; index < state.Etc.nkling; index++) {
      if (bank.units <= 0) break;
      const klingon = state.Etc.klingon[index]!;
      /*
       * Hit = OMEGA * ((spread + ALPHA) * (random + BETA))
       *       / (distance^2 + EPSILON)
       *       * (cos(delta * spread) + GAMMA)
       *       * bank units.
       *
       * ALPHA scales spread, BETA scales the 0..1 random fraction, GAMMA is
       * the coarse angle crud factor, EPSILON is the squared-distance floor,
       * and OMEGA normalizes the model. The factors before the cosine are
       * intended to stay at or below one; cosine itself is never greater than
       * one.
       */
      let distanceFactor =
        (BETA + dependencies.random.franf()) *
        (ALPHA + bank.spread) *
        OMEGA;
      distanceFactor /= klingon.dist * klingon.dist + EPSILON;
      distanceFactor *= bank.units;
      const actualAngle = Math.atan2(
        klingon.y - state.Ship.secty,
        state.Ship.sectx - klingon.x,
      );
      const angleFactor = Math.cos(
        (actualAngle - bank.angle) * bank.spread + GAMMA,
      );
      if (angleFactor < 0) continue;

      const hit = cTrunc(angleFactor * distanceFactor + 0.5);
      klingon.power -= hit;
      dependencies.write(`${hit} unit hit on Klingon`);
      if (!dependencies.damaged(SRSCAN)) {
        dependencies.write(` at ${klingon.x},${klingon.y}`);
      }
      dependencies.write("\n");
      bank.units -= hit;
      if (klingon.power <= 0) {
        dependencies.killKlingon(klingon.x, klingon.y);
        index--;
      }
    }
  }

  for (const bank of banks) extra += bank.units;
  if (extra > 0) dependencies.write(`\n${extra} units expended on empty space\n`);
}
