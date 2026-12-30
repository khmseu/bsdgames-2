/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import {
  COMPUTER,
  EMPTY,
  E_LRTB,
  HOLE,
  L_NEGENB,
  NQUADS,
  NSECTS,
  SINS,
  type GameState,
} from "./trek.js";

export interface MoveDependencies {
  random: Random;
  write(text: string): void;
  damaged(device: number): boolean;
  compKlingonDistance(newQuadrant: boolean): void;
  attack(resting: boolean): void;
  checkCondition(): void;
  dump(blackHole: boolean): void;
  lose(reason: number): never;
  initQuadrant(disableRedCheck: boolean): void;
  ram(x: number, y: number): void;
}

function trunc(value: number): number {
  return Math.trunc(value);
}

/**
 * Shared warp/impulse movement engine.  It converts course to normalized
 * sector deltas, perturbs the course when SINS is damaged or uncalibrated,
 * truncates at a long-range tractor beam, handles objects and quadrant
 * boundaries, and lets Klingons attack while leaving a quadrant.  It returns
 * the actual elapsed time because collisions and traps can shorten a move.
 */
export function move(
  state: GameState,
  ramFlag: number,
  course: number,
  requestedTime: number,
  speed: number,
  dependencies: MoveDependencies,
): number {
  let time = requestedTime;
  if (state.Trace !== 0) {
    dependencies.write(
      `move: ramflag ${ramFlag} course ${course} time ${time.toFixed(2)} speed ${speed.toFixed(2)}\n`,
    );
  }

  let angle = course * 0.0174532925;
  if (dependencies.damaged(SINS)) {
    angle +=
      state.Param.navigcrud[1]! * (dependencies.random.franf() - 0.5);
  } else if (state.Ship.sinsbad) {
    angle +=
      state.Param.navigcrud[0]! * (dependencies.random.franf() - 0.5);
  }

  let dx = -Math.cos(angle);
  let dy = Math.sin(angle);
  let bigger = Math.abs(dx);
  if (Math.abs(dy) > bigger) bigger = Math.abs(dy);
  dx /= bigger;
  dy /= bigger;

  const tractorBeam = state.Now.eventptr[E_LRTB];
  if (!tractorBeam) {
    throw new Error("long range tractor beam event is not scheduled");
  }
  let eventTime = tractorBeam.date - state.Now.date;
  if (state.Trace !== 0) {
    dependencies.write(
      `E.ep = 0, ->evcode = ${tractorBeam.evcode}, ->date = ${tractorBeam.date.toFixed(2)}, evtime = ${eventTime.toFixed(2)}\n`,
    );
  }
  if (time > eventTime && state.Etc.nkling < 3) {
    eventTime += 0.005;
    time = eventTime;
  } else {
    eventTime = -1e50;
  }

  let distance = time * speed;
  state.Sect[state.Ship.sectx]![state.Ship.secty] = EMPTY;
  let x = state.Ship.sectx + 0.5;
  let y = state.Ship.secty + 0.5;
  const stepDistance = NSECTS * distance * bigger;
  let steps = Math.floor(stepDistance + 0.5);
  if (state.Trace !== 0) {
    dependencies.write(
      `dx = ${dx.toFixed(2)}, dy = ${dy.toFixed(2)}, xn = ${stepDistance.toFixed(2)}, n = ${steps}\n`,
    );
  }
  state.Move.free = false;

  let sectorX = 0;
  let sectorY = 0;
  for (let index = 0; index < steps; index++) {
    x += dx;
    y += dy;
    sectorX = trunc(x);
    sectorY = trunc(y);
    if (state.Trace !== 0) {
      dependencies.write(
        `ix = ${sectorX}, x = ${x.toFixed(2)}, iy = ${sectorY}, y = ${y.toFixed(2)}\n`,
      );
    }

    if (x < 0 || y < 0 || x >= NSECTS || y >= NSECTS) {
      const absoluteX =
        state.Ship.quadx * NSECTS + state.Ship.sectx + dx * stepDistance;
      const absoluteY =
        state.Ship.quady * NSECTS + state.Ship.secty + dy * stepDistance;
      sectorX =
        absoluteX < 0 ? -1 : trunc(absoluteX + 0.5);
      sectorY =
        absoluteY < 0 ? -1 : trunc(absoluteY + 0.5);
      if (state.Trace !== 0) {
        dependencies.write(
          `New quad: ix = ${sectorX}, iy = ${sectorY}\n`,
        );
      }

      state.Ship.sectx = trunc(x);
      state.Ship.secty = trunc(y);
      dependencies.compKlingonDistance(false);
      state.Move.newquad = 2;
      dependencies.attack(false);
      dependencies.checkCondition();
      state.Ship.quadx = trunc(sectorX / NSECTS);
      state.Ship.quady = trunc(sectorY / NSECTS);
      state.Ship.sectx = sectorX % NSECTS;
      state.Ship.secty = sectorY % NSECTS;

      if (
        sectorX < 0 ||
        state.Ship.quadx >= NQUADS ||
        sectorY < 0 ||
        state.Ship.quady >= NQUADS
      ) {
        if (!dependencies.damaged(COMPUTER)) {
          dependencies.dump(false);
        } else {
          dependencies.lose(L_NEGENB);
        }
      }
      dependencies.initQuadrant(false);
      steps = 0;
      break;
    }

    if (state.Sect[sectorX]![sectorY] !== EMPTY) {
      if (!dependencies.damaged(COMPUTER) && ramFlag <= 0) {
        sectorX = trunc(x - dx);
        sectorY = trunc(y - dy);
        dependencies.write(
          `Computer reports navigation error; ${state.Ship.shipname} stopped at ${sectorX},${sectorY}\n`,
        );
        state.Ship.energy -= state.Param.stopengy * speed;
        break;
      }
      if (state.Sect[sectorX]![sectorY] === HOLE) {
        dependencies.dump(true);
        dependencies.initQuadrant(false);
        steps = 0;
        break;
      }
      dependencies.ram(sectorX, sectorY);
      break;
    }
  }

  if (steps > 0) {
    const deltaX = state.Ship.sectx - sectorX;
    const deltaY = state.Ship.secty - sectorY;
    distance = Math.hypot(deltaX, deltaY) / NSECTS;
    time = distance / speed;
    if (eventTime > time) {
      time = eventTime;
    }
    state.Ship.sectx = sectorX;
    state.Ship.secty = sectorY;
  }

  state.Sect[state.Ship.sectx]![state.Ship.secty] = state.Ship.ship;
  dependencies.compKlingonDistance(false);
  return time;
}
