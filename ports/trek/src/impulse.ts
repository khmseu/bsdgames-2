/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import {
  DOCKED,
  IMPULSE,
  type GameState,
} from "./trek.js";

export interface ImpulseDependencies {
  damaged(device: number): boolean;
  out(device: number): void;
  readCourseDistance(): { course: number; distance: number } | undefined;
  confirm(prompt: string): boolean;
  move(course: number, time: number, speed: number): number;
  write(text: string): void;
}

function percent(value: number, total: number): number {
  return Math.trunc((100 * value) / total + 0.5);
}

/** Move under impulse power, checking energy and mission-time cost first. */
export function impulse(
  state: GameState,
  dependencies: ImpulseDependencies,
): void {
  if (state.Ship.cond === DOCKED) {
    dependencies.write(
      "Scotty: Sorry captain, but we are still docked.\n",
    );
    return;
  }
  if (dependencies.damaged(IMPULSE)) {
    dependencies.out(IMPULSE);
    return;
  }

  const input = dependencies.readCourseDistance();
  if (!input) return;
  const { course, distance } = input;
  const power = 20 + 100 * distance;
  let usage = percent(power, state.Ship.energy);
  if (usage >= 85) {
    dependencies.write(
      `Scotty: That would consume ${usage}% of our remaining energy.\n`,
    );
    if (!dependencies.confirm("Are you sure that is wise")) return;
    dependencies.write("Aye aye, sir\n");
  }

  const requestedTime = distance / 0.095;
  usage = percent(requestedTime, state.Now.time);
  if (usage >= 85) {
    dependencies.write(
      `Spock: That would take ${usage}% of our remaining time.\n`,
    );
    if (!dependencies.confirm("Are you sure that is wise")) return;
    dependencies.write("(He's finally gone mad)\n");
  }

  state.Move.time = dependencies.move(course, requestedTime, 0.095);
  state.Ship.energy -= 20 + 100 * state.Move.time * 0.095;
}
