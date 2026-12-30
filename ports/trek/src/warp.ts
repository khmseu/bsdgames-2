/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import { reschedule } from "./schedule.js";
import {
  DOCKED,
  E_FIXDV,
  E_LRTB,
  L_TOOFAST,
  MAXEVENTS,
  NDEV,
  WARP,
  type GameState,
  type WarpSnapshot,
} from "./trek.js";

export interface WarpDependencies {
  random: Random;
  write(text: string): void;
  damaged(device: number): boolean;
  out(device: number): void;
  confirm(prompt: string): boolean;
  damage(device: number, amount: number): void;
  move(flag: number, course: number, time: number, speed: number): number;
  lose(reason: number): never;
  pause(seconds: number): void;
}

function percentage(value: number, total: number): number {
  return Math.trunc((100 * value) / total + 0.5);
}

/** Copy mutable galaxy state and encode event references as stable indices. */
function captureSnapshot(state: GameState): WarpSnapshot {
  return {
    Quad: state.Quad.map((row) => row.map((quadrant) => ({ ...quadrant }))),
    Event: state.Event.map((event) => ({ ...event })),
    Now: {
      ...state.Now,
      eventptr: state.Now.eventptr.map((event) =>
        event ? state.Event.indexOf(event) : null,
      ),
      base: state.Now.base.map((base) => ({ ...base })),
    },
  };
}

/** Restore copied state and reconnect event-pointer slots by their indices. */
function restoreSnapshot(state: GameState, snapshot: WarpSnapshot): void {
  state.Quad = snapshot.Quad.map((row) =>
    row.map((quadrant) => ({ ...quadrant })),
  );
  state.Event = snapshot.Event.map((event) => ({ ...event }));
  state.Now = {
    ...snapshot.Now,
    base: snapshot.Now.base.map((base) => ({ ...base })),
    eventptr: snapshot.Now.eventptr.map((index) =>
      index === null ? null : state.Event[index]!,
    ),
  };
}

/**
 * Shared warp engine for normal moves, ramming moves, and automatic escape.
 * `distance` is captain-supplied for normal commands and internally supplied
 * for emergency override.  The shared movement engine handles the actual
 * travel; this routine adds warnings, energy use, and warp-nine anomalies.
 */
export function warp(
  state: GameState,
  flag: number,
  course: number,
  requestedDistance: number,
  dependencies: WarpDependencies,
): void {
  if (state.Ship.cond === DOCKED) {
    dependencies.write(`${state.Ship.shipname} is docked\n`);
    return;
  }
  if (dependencies.damaged(WARP)) {
    dependencies.out(WARP);
    return;
  }

  let distance = requestedDistance;
  let power = (distance + 0.05) * state.Ship.warp3;
  let percentUsed = percentage(power, state.Ship.energy);
  if (percentUsed >= 85) {
    dependencies.write(
      `Scotty: That would consume ${percentUsed}% of our remaining energy.\n`,
    );
    if (!dependencies.confirm("Are you sure that is wise")) return;
  }

  const speed = state.Ship.warp2 / state.Param.warptime;
  let time = distance / speed;
  percentUsed = percentage(time, state.Now.time);
  if (percentUsed >= 85) {
    dependencies.write(
      `Spock: That would take ${percentUsed}% of our remaining time.\n`,
    );
    if (!dependencies.confirm("Are you sure that is wise")) return;
  }

  if (
    state.Ship.warp > 6 &&
    dependencies.random.ranf(100) <
      20 + 15 * (state.Ship.warp - 6)
  ) {
    const fraction = dependencies.random.franf();
    distance *= fraction;
    time *= fraction;
    dependencies.damage(
      WARP,
      (fraction + 1) *
        state.Ship.warp *
        (dependencies.random.franf() + 0.25) *
        0.2,
    );
  }

  state.Move.time = dependencies.move(flag, course, time, speed);
  distance = state.Move.time * speed;
  state.Ship.energy -=
    distance * state.Ship.warp3 * (Number(state.Ship.shldup) + 1);

  if (state.Ship.warp <= 9) return;
  dependencies.write("\n\n  ___ Speed exceeding warp nine ___\n\n");
  dependencies.pause(2);
  dependencies.write("Ship's safety systems malfunction\n");
  dependencies.pause(2);
  dependencies.write("Crew experiencing extreme sensory distortion\n");
  dependencies.pause(4);

  if (dependencies.random.ranf(100) >= 100 * distance) {
    dependencies.write("Equilibrium restored -- all systems normal\n");
    return;
  }

  percentUsed = dependencies.random.ranf(100);
  if (percentUsed < 70) {
    if (percentUsed < 35 || !state.Game.snap) {
      const portalTime =
        (state.Ship.warp - 8) *
        distance *
        (dependencies.random.franf() + 1);
      state.Now.date += portalTime;
      dependencies.write(
        `Positive time portal entered -- it is now Stardate ${state.Now.date.toFixed(2)}\n`,
      );
      for (let index = 0; index < MAXEVENTS; index++) {
        const eventCode = state.Event[index]!.evcode;
        if (eventCode === E_FIXDV || eventCode === E_LRTB) {
          state.Event[index]!.date += portalTime;
        }
      }
      return;
    }

    const oldDate = state.Now.date;
    const snapshot = state.Etc.snapshot;
    if (!snapshot) {
      throw new Error("negative time portal requires a snapshot");
    }
    restoreSnapshot(state, snapshot);
    dependencies.write(
      `Negative time portal entered -- it is now Stardate ${state.Now.date.toFixed(2)}\n`,
    );
    for (const event of state.Event) {
      if (event.evcode === E_FIXDV) {
        reschedule(
          state,
          event,
          event.date - oldDate,
          dependencies.write,
        );
      }
    }
    return;
  }

  if (percentUsed < 80) {
    dependencies.lose(L_TOOFAST);
  }
  dependencies.write(
    "Equilibrium restored -- extreme damage occurred to ship systems\n",
  );
  for (let device = 0; device < NDEV; device++) {
    dependencies.damage(
      device,
      (3 * (dependencies.random.franf() + dependencies.random.franf()) + 1) *
        state.Param.damfac[device]!,
    );
  }
  state.Ship.shldup = false;
}

/** Save the world portion copied by E_SNAP for a later negative time portal. */
export function captureTimeSnapshot(state: GameState): void {
  state.Etc.snapshot = captureSnapshot(state);
}
