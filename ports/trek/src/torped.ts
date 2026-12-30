/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import {
  BASE,
  DOCKED,
  EMPTY,
  HOLE,
  INHABIT,
  KLINGON,
  NSECTS,
  STAR,
  TORPED,
  type GameState,
} from "./trek.js";

export interface TorpedoRequest {
  course: number;
  burstAngle?: number;
  burstRequested: boolean;
}

export interface TorpedoDependencies {
  random: Random;
  write(text: string): void;
  checkOut(device: number): boolean;
  damaged(device: number): boolean;
  damage(device: number, amount: number): void;
  killKlingon(x: number, y: number): void;
  killSystem(x: number, y: number, captainFault: number): void;
  killBase(x: number, y: number): void;
  nova(x: number, y: number): void;
}

function cTrunc(value: number): number {
  return Math.trunc(value);
}

/**
 * Randomize a torpedo course.  Excess spread can misfire, damage the tubes,
 * and randomize the course further; raised shields and docking double the
 * effect on aiming accuracy.
 */
export function randcourse(
  state: GameState,
  torpedoNumber: number,
  dependencies: Pick<
    TorpedoDependencies,
    "random" | "write" | "damage"
  >,
): number {
  let deviation = cTrunc(
    (dependencies.random.franf() + dependencies.random.franf() - 1) * 20,
  );
  if (Math.abs(deviation) > 12) {
    dependencies.write("Photon tubes misfire");
    if (torpedoNumber < 0) dependencies.write("\n");
    else dependencies.write(` on torpedo ${torpedoNumber}\n`);
    if (dependencies.random.ranf(2)) {
      dependencies.damage(
        TORPED,
        0.2 * Math.abs(deviation) * (dependencies.random.franf() + 1),
      );
    }
    deviation *= 1 + 2 * dependencies.random.franf();
  }

  if (state.Ship.shldup || state.Ship.cond === DOCKED) {
    let factor = 1 + state.Ship.shield / state.Param.shield;
    if (state.Ship.cond === DOCKED) factor = 2;
    deviation *= factor;
  }
  return cTrunc(deviation);
}

function renderTrack(
  state: GameState,
  course: number,
  torpedoNumber: number,
  dependencies: TorpedoDependencies,
): void {
  const adjustedCourse =
    course + randcourse(state, torpedoNumber, dependencies);
  const angle = adjustedCourse * 0.0174532925;
  let dx = -Math.cos(angle);
  let dy = Math.sin(angle);
  const bigger = Math.max(Math.abs(dx), Math.abs(dy));
  dx /= bigger;
  dy /= bigger;
  let x = state.Ship.sectx + 0.5;
  let y = state.Ship.secty + 0.5;
  if (state.Ship.cond !== DOCKED) state.Ship.torped--;

  dependencies.write("Torpedo track");
  if (torpedoNumber > 0) {
    dependencies.write(`, torpedo number ${torpedoNumber}`);
  }
  dependencies.write(`:\n${x.toFixed(1).padStart(6)}\t${y.toFixed(1).padStart(4)}\n`);

  while (true) {
    x += dx;
    y += dy;
    const ix = cTrunc(x);
    const iy = cTrunc(y);
    if (x < 0 || x >= NSECTS || y < 0 || y >= NSECTS) {
      dependencies.write("Torpedo missed\n");
      break;
    }
    dependencies.write(
      `${x.toFixed(1).padStart(6)}\t${y.toFixed(1).padStart(4)}\n`,
    );

    switch (state.Sect[ix]![iy]) {
      case EMPTY:
        continue;
      case HOLE:
        dependencies.write("Torpedo disappears into a black hole\n");
        break;
      case KLINGON:
        for (let index = 0; index < state.Etc.nkling; index++) {
          const klingon = state.Etc.klingon[index]!;
          if (klingon.x !== ix || klingon.y !== iy) continue;
          klingon.power -= 500 + dependencies.random.ranf(501);
          if (klingon.power > 0) {
            dependencies.write(
              `*** Hit on Klingon at ${ix},${iy}: extensive damages\n`,
            );
          } else {
            dependencies.killKlingon(ix, iy);
          }
          break;
        }
        break;
      case STAR:
        dependencies.nova(ix, iy);
        break;
      case INHABIT:
        dependencies.killSystem(ix, iy, -1);
        break;
      case BASE:
        dependencies.killBase(state.Ship.quadx, state.Ship.quady);
        state.Game.killb++;
        break;
      default:
        dependencies.write(
          `Unknown object ${state.Sect[ix]![iy]} at ${ix},${iy} destroyed\n`,
        );
        state.Sect[ix]![iy] = EMPTY;
        break;
    }
    break;
  }
}

/**
 * Fire one torpedo or a three-torpedo burst.  Torpedoes retain power over
 * distance, but their course error increases with range and shield state.
 */
export function torped(
  state: GameState,
  request: TorpedoRequest | undefined,
  dependencies: TorpedoDependencies,
): void {
  if (state.Ship.cloaked) {
    dependencies.write(
      "Federation regulations do not permit attack while cloaked.\n",
    );
    return;
  }
  if (dependencies.checkOut(TORPED)) return;
  if (state.Ship.torped <= 0) {
    dependencies.write("All photon torpedos expended\n");
    return;
  }
  if (!request) return;
  if (request.course < 0 || request.course > 360) return;

  let burst = request.burstRequested ? 1 : 0;
  if (state.Ship.torped < 3) {
    dependencies.write("No-burst mode selected\n");
    burst = 0;
  }
  if (burst) {
    if (
      request.burstAngle === undefined ||
      request.burstAngle <= 0
    ) {
      return;
    }
    if (request.burstAngle > 15) {
      dependencies.write("Maximum burst angle is 15 degrees\n");
      return;
    }
  }

  let torpedoNumber = burst ? 1 : -1;
  let course = request.course - (burst ? request.burstAngle! : 0);
  for (; torpedoNumber !== 0 && torpedoNumber <= 3; torpedoNumber++) {
    renderTrack(state, course, torpedoNumber, dependencies);
    if (
      dependencies.damaged(TORPED) ||
      state.Quad[state.Ship.quadx]![state.Ship.quady]!.stars < 0
    ) {
      break;
    }
    course += request.burstAngle ?? 0;
  }
  state.Move.free = false;
}
