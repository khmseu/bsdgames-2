/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { compkldist } from "./compkl.js";
import type { Random } from "./ranf.js";
import {
  EMPTY,
  KLINGON,
  MAXKLQUAD,
  NQUADS,
  NSECTS,
  SRSCAN,
  type GameState,
  type Klingon,
} from "./trek.js";

export interface KlingonMoveDependencies {
  random: Random;
  damaged(device: number): boolean;
  write(text: string): void;
}

function cTrunc(value: number): number {
  return Math.trunc(value);
}

function updateChart(
  state: GameState,
  quadrantX: number,
  quadrantY: number,
  amount: number,
): void {
  const quadrant = state.Quad[quadrantX]![quadrantY]!;
  if (quadrant.scanned >= 0 && quadrant.scanned < 1000) {
    quadrant.scanned += amount;
  }
}

function escapedQuadrant(
  state: GameState,
  lookX: number,
  lookY: number,
): { x: number; y: number } | undefined {
  let x = state.Ship.quadx;
  let y = state.Ship.quady;
  if (lookX < 0) x--;
  else if (lookX >= NSECTS) x++;
  if (lookY < 0) y--;
  else if (lookY >= NSECTS) y++;

  if (
    x < 0 ||
    x >= NQUADS ||
    y < 0 ||
    y >= NQUADS ||
    state.Quad[x]![y]!.stars < 0 ||
    state.Quad[x]![y]!.klings > MAXKLQUAD - 1
  ) {
    return undefined;
  }
  return { x, y };
}

function moveKlingon(
  state: GameState,
  klingon: Klingon,
  nextX: number,
  nextY: number,
  dependencies: KlingonMoveDependencies,
): void {
  if (klingon.x === nextX && klingon.y === nextY) {
    return;
  }
  if (!dependencies.damaged(SRSCAN)) {
    dependencies.write(
      `Klingon at ${klingon.x},${klingon.y} moves to ${nextX},${nextY}\n`,
    );
  }
  state.Sect[klingon.x]![klingon.y] = EMPTY;
  klingon.x = nextX;
  klingon.y = nextY;
  state.Sect[nextX]![nextY] = KLINGON;
}

/**
 * Move Klingons toward or away from the Enterprise.  The flag selects the
 * before/after/leaving probability and distance factors.  Klingons take a
 * bounded number of steps, detour around occupied sectors, and may escape to
 * an adjacent quadrant.
 */
export function klmove(
  state: GameState,
  flag: number,
  dependencies: KlingonMoveDependencies,
): void {
  if (state.Trace !== 0) {
    dependencies.write(
      `klmove: fl = ${flag}, Etc.nkling = ${state.Etc.nkling}\n`,
    );
  }

  for (let index = 0; index < state.Etc.nkling; index++) {
    let klingon: Klingon | undefined = state.Etc.klingon[index]!;
    const probabilityScale =
      flag === 0 ? 100 : cTrunc((100 * klingon.power) / state.Param.klingpwr);
    const behavior = 2 * state.Move.newquad + flag;
    if (
      dependencies.random.ranf(probabilityScale) >=
      state.Param.moveprob[behavior]!
    ) {
      continue;
    }

    let motion = dependencies.random.ranf(75) - 25;
    motion = cTrunc(
      motion * klingon.avgdist * state.Param.movefac[behavior]!,
    );

    let dx =
      state.Ship.sectx -
      klingon.x +
      dependencies.random.ranf(3) -
      1;
    let dy =
      state.Ship.secty -
      klingon.y +
      dependencies.random.ranf(3) -
      1;
    let bigger = dx;
    if (dy > bigger) bigger = dy;
    if (bigger === 0) bigger = 1;
    dx = dx / bigger + 0.5;
    dy = dy / bigger + 0.5;
    if (motion < 0) {
      motion = -motion;
      dx = -dx;
      dy = -dy;
    }

    let fudgeX = 1;
    let fudgeY = 1;
    let nextX = klingon.x;
    let nextY = klingon.y;

    for (; motion > 0; motion--) {
      let lookX = cTrunc(nextX + dx);
      let lookY = cTrunc(nextY + dy);
      if (
        lookX < 0 ||
        lookX >= NSECTS ||
        lookY < 0 ||
        lookY >= NSECTS
      ) {
        const destination = escapedQuadrant(state, lookX, lookY);
        if (!destination) {
          break;
        }
        if (!dependencies.damaged(SRSCAN)) {
          dependencies.write(
            `Klingon at ${klingon.x},${klingon.y} escapes to quadrant ${destination.x},${destination.y}\n`,
          );
          updateChart(state, destination.x, destination.y, 100);
          updateChart(state, state.Ship.quadx, state.Ship.quady, -100);
        }
        state.Sect[klingon.x]![klingon.y] = EMPTY;
        state.Quad[destination.x]![destination.y]!.klings++;
        state.Etc.nkling--;
        state.Etc.klingon[index] =
          state.Etc.klingon[state.Etc.nkling]!;
        state.Quad[state.Ship.quadx]![state.Ship.quady]!.klings--;
        klingon = undefined;
        break;
      }

      if (state.Sect[lookX]![lookY] !== EMPTY) {
        lookX = nextX + fudgeX;
        if (lookX < 0 || lookX >= NSECTS) {
          lookX = cTrunc(nextX + dx);
        }
        if (state.Sect[lookX]![lookY] !== EMPTY) {
          fudgeX = -fudgeX;
          lookY = nextY + fudgeY;
          if (
            lookY < 0 ||
            lookY >= NSECTS ||
            state.Sect[lookX]![lookY] !== EMPTY
          ) {
            fudgeY = -fudgeY;
            break;
          }
        }
      }
      nextX = lookX;
      nextY = lookY;
    }

    if (klingon) {
      moveKlingon(state, klingon, nextX, nextY, dependencies);
    }
  }

  compkldist(state, false);
}
