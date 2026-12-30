/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import {
  COMPUTER,
  E_ENSLV,
  E_EVENT,
  E_HIDDEN,
  E_KDESB,
  E_REPRO,
  MAXEVENTS,
  NQUADS,
  NSECTS,
  SRSCAN,
  SYSTEM_NAMES,
  type GameState,
} from "./trek.js";

export interface ComputerDependencies {
  write(text: string): void;
  checkOut(device: number): boolean;
  score(): number;
  warp(course: number, distance: number): void;
}

export type ComputerRequest =
  | { type: "chart" }
  | { type: "trajectory" }
  | { type: "course"; quadrant?: { x: number; y: number }; sector: { x: number; y: number }; move: boolean }
  | { type: "score" }
  | { type: "pheff"; range: number }
  | { type: "warpcost"; distance: number; warp?: number }
  | { type: "impcost"; distance: number }
  | { type: "distresslist" };

export function kalc(
  state: GameState,
  targetQuadrantX: number,
  targetQuadrantY: number,
  targetSectorX: number,
  targetSectorY: number,
): { course: number; distance: number } {
  const dx =
    state.Ship.quadx +
    state.Ship.sectx / NSECTS -
    (targetQuadrantX + targetSectorX / NSECTS);
  const dy =
    targetQuadrantY +
    targetSectorY / NSECTS -
    (state.Ship.quady + state.Ship.secty / NSECTS);
  let angle = Math.atan2(dy, dx);
  if (angle < 0) angle += 6.283185307;
  return {
    course: Math.trunc(angle * 57.29577951 + 0.5),
    distance: Math.sqrt(dx * dx + dy * dy),
  };
}

function printCalculation(
  write: (text: string) => void,
  course: number,
  distance: number,
): void {
  write(`: course ${course}  dist ${distance.toFixed(3)}\n`);
}

/**
 * On-board computer requests:
 * - chart: all sectors ever scanned, with `.1.` for a base-only record
 * - trajectory: course and distance to each visible Klingon
 * - course/move: calculate from the current position, optionally move
 * - score, phaser effectiveness, and warp/impulse costs
 * - distresslist: visible starbase and starsystem distress events
 */
export function computer(
  state: GameState,
  request: ComputerRequest,
  dependencies: ComputerDependencies,
): void {
  if (dependencies.checkOut(COMPUTER)) return;

  switch (request.type) {
    case "chart":
      dependencies.write(
        "Computer record of galaxy for all long range sensor scans\n\n",
      );
      dependencies.write(
        `  ${Array.from({ length: NQUADS }, (_, x) => `-${x}- `).join("")}\n`,
      );
      for (let x = 0; x < NQUADS; x++) {
        dependencies.write(`${x} `);
        for (let y = 0; y < NQUADS; y++) {
          if (x === state.Ship.quadx && y === state.Ship.quady) {
            dependencies.write("$$$ ");
            continue;
          }
          const quadrant = state.Quad[x]![y]!;
          if (quadrant.scanned >= 1000) {
            dependencies.write(
              quadrant.scanned > 1000 ? ".1. " : "/// ",
            );
          } else if (quadrant.scanned < 0) {
            dependencies.write("... ");
          } else {
            dependencies.write(`${quadrant.scanned.toString().padStart(3)} `);
          }
        }
        dependencies.write(`${x}\n`);
      }
      dependencies.write(
        `  ${Array.from({ length: NQUADS }, (_, x) => `-${x}- `).join("")}\n`,
      );
      break;
    case "trajectory":
      if (dependencies.checkOut(SRSCAN)) break;
      if (state.Etc.nkling <= 0) {
        dependencies.write("No Klingons in this quadrant\n");
        break;
      }
      for (let index = 0; index < state.Etc.nkling; index++) {
        const klingon = state.Etc.klingon[index]!;
        dependencies.write(
          `Klingon at ${klingon.x},${klingon.y}`,
        );
        const { course, distance } = kalc(
          state,
          state.Ship.quadx,
          state.Ship.quady,
          klingon.x,
          klingon.y,
        );
        printCalculation(dependencies.write, course, distance);
      }
      break;
    case "course": {
      const target = request.quadrant ?? {
        x: state.Ship.quadx,
        y: state.Ship.quady,
      };
      if (
        target.x < 0 ||
        target.x >= NSECTS ||
        target.y < 0 ||
        target.y >= NSECTS ||
        request.sector.x < 0 ||
        request.sector.x >= NSECTS ||
        request.sector.y < 0 ||
        request.sector.y >= NSECTS
      ) {
        break;
      }
      const { course, distance } = kalc(
        state,
        target.x,
        target.y,
        request.sector.x,
        request.sector.y,
      );
      if (request.move) {
        dependencies.warp(course, distance);
      } else {
        dependencies.write(
          `${state.Ship.quadx},${state.Ship.quady}/${state.Ship.sectx},${state.Ship.secty} to ${target.x},${target.y}/${request.sector.x},${request.sector.y}`,
        );
        printCalculation(dependencies.write, course, distance);
      }
      break;
    }
    case "score":
      dependencies.score();
      break;
    case "pheff":
      if (request.range < 0) break;
      {
        const effectiveness = Math.trunc(
          0.9 ** (request.range * 10) * 98 + 0.5,
        );
        dependencies.write(
          `Phasers are ${effectiveness}% effective at that range\n`,
        );
      }
      break;
    case "warpcost": {
      if (request.distance < 0) break;
      const factor = request.warp && request.warp > 0
        ? request.warp
        : state.Ship.warp;
      const cost =
        (request.distance + 0.05) * factor * factor * factor;
      const integerCost = Math.trunc(cost);
      const time = state.Param.warptime * request.distance / (factor * factor);
      dependencies.write(
        `Warp ${factor.toFixed(2)} distance ${request.distance.toFixed(2)} cost ${time.toFixed(2)} stardates ${integerCost} (${integerCost * 2} w/ shlds up) units\n`,
      );
      break;
    }
    case "impcost": {
      if (request.distance < 0) break;
      const cost = Math.trunc(20 + 100 * request.distance);
      const time = request.distance / 0.095;
      dependencies.write(
        `Distance ${request.distance.toFixed(2)} cost ${time.toFixed(2)} stardates ${cost} units\n`,
      );
      break;
    }
    case "distresslist": {
      let empty = true;
      dependencies.write("\n");
      for (let index = 0; index < MAXEVENTS; index++) {
        const event = state.Event[index]!;
        if ((event.evcode & E_HIDDEN) !== 0) continue;
        switch (event.evcode & E_EVENT) {
          case E_KDESB:
            dependencies.write(
              `Klingon is attacking starbase in quadrant ${event.x},${event.y}\n`,
            );
            empty = false;
            break;
          case E_ENSLV:
          case E_REPRO:
            dependencies.write(
              `Starsystem ${SYSTEM_NAMES[event.systemname]} in quadrant ${event.x},${event.y} is distressed\n`,
            );
            empty = false;
            break;
        }
      }
      if (empty) dependencies.write("No known distress calls are active\n");
      break;
    }
  }
}
