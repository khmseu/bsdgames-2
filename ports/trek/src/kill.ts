/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { schedule, unschedule } from "./schedule.js";
import {
  DOCKED,
  E_ENSLV,
  E_GHOST,
  E_KATSB,
  E_KDESB,
  E_REPRO,
  EMPTY,
  Q_DISTRESSED,
  Q_SYSTEM,
  SSRADIO,
  SYSTEM_NAMES,
  type GameState,
  type TrekEvent,
} from "./trek.js";

/*
 * KILL KILL KILL !!!
 *
 * This file handles the killing off of almost anything: Klingons, starbases,
 * inhabited systems, and the distress calls associated with them.
 */

export interface KillDependencies {
  write(text: string): void;
  damaged(device: number): boolean;
  systemname(quadrantX: number, quadrantY: number): string | undefined;
  undock(): void;
  win(): never;
}

/**
 * Handle a Klingon's death.
 *
 * Remove it from the sector and Klingon list, and update galaxy/global counts.
 * The Klingon is deliberately not removed from the event list here; an event
 * that later catches the dead Klingon handles its own stale entry. Mission time
 * is then recomputed, and the game is won if this was the last Klingon.
 */
export function killk(
  state: GameState,
  x: number,
  y: number,
  dependencies: Pick<KillDependencies, "write" | "win">,
): void {
  dependencies.write(`   *** Klingon at ${x},${y} destroyed ***\n`);
  state.Now.klings--;
  state.Sect[x]![y] = EMPTY;
  const quadrant = state.Quad[state.Ship.quadx]![state.Ship.quady]!;
  quadrant.klings--;
  quadrant.scanned -= 100;
  state.Game.killk++;

  for (let index = 0; index < state.Etc.nkling; index++) {
    const klingon = state.Etc.klingon[index]!;
    if (klingon.x !== x || klingon.y !== y) continue;
    state.Etc.nkling--;
    for (; index < state.Etc.nkling; index++) {
      state.Etc.klingon[index] = state.Etc.klingon[index + 1]!;
    }
    break;
  }

  if (state.Now.klings <= 0) dependencies.win();
  state.Now.time = state.Now.resource / state.Now.klings;
}

/** Destroy a starbase, updating charts, base lists, docking, and radio reports. */
export function killb(
  state: GameState,
  x: number,
  y: number,
  dependencies: Pick<
    KillDependencies,
    "write" | "damaged" | "undock"
  >,
): void {
  const quadrant = state.Quad[x]![y]!;
  if (quadrant.bases <= 0) return;

  if (!dependencies.damaged(SSRADIO)) {
    if (quadrant.scanned < 1000) quadrant.scanned -= 10;
    else if (quadrant.scanned > 1000) quadrant.scanned = -1;
  }
  quadrant.bases = 0;
  state.Now.bases--;
  const baseIndex = state.Now.base.findIndex(
    (base) => base.x === x && base.y === y,
  );
  if (baseIndex < 0) {
    throw new Error(`Cannot find starbase at ${x},${y}`);
  }
  state.Now.base[baseIndex] = { ...state.Now.base[state.Now.bases]! };

  if (x === state.Ship.quadx && y === state.Ship.quady) {
    state.Sect[state.Etc.starbase.x]![state.Etc.starbase.y] = EMPTY;
    if (state.Ship.cond === DOCKED) dependencies.undock();
    dependencies.write(
      `Starbase at ${state.Etc.starbase.x},${state.Etc.starbase.y} destroyed\n`,
    );
  } else if (!dependencies.damaged(SSRADIO)) {
    dependencies.write(
      "Uhura: Starfleet command reports that the starbase in\n" +
        `   quadrant ${x},${y} has been destroyed\n`,
    );
  } else {
    schedule(
      state,
      E_KATSB | E_GHOST,
      1e50,
      x,
      y,
      0,
      { write: dependencies.write },
    );
  }
}

/** Destroy an inhabited star system and invalidate its distress event. */
export function kills(
  state: GameState,
  x: number,
  y: number,
  flag: number,
  dependencies: Pick<KillDependencies, "write" | "systemname">,
): void {
  let quadrant;
  if (flag !== 0) {
    quadrant = state.Quad[state.Ship.quadx]![state.Ship.quady]!;
    state.Sect[x]![y] = EMPTY;
    const name = dependencies.systemname(
      state.Ship.quadx,
      state.Ship.quady,
    );
    if (name === undefined) return;
    dependencies.write(
      `Inhabited starsystem ${name} at ${x},${y} destroyed\n`,
    );
    if (flag < 0) state.Game.killinhab++;
  } else {
    quadrant = state.Quad[x]![y]!;
  }

  if ((quadrant.qsystemname & Q_DISTRESSED) !== 0) {
    const event = state.Event[quadrant.qsystemname & Q_SYSTEM]!;
    dependencies.write(
      `Distress call for ${SYSTEM_NAMES[event.systemname]} invalidated\n`,
    );
    unschedule(state, event, dependencies.write);
  }
  quadrant.qsystemname = 0;
  quadrant.stars--;
}

/** Nullify distress calls at the specified quadrant, or mark them as ghosts. */
export function killd(
  state: GameState,
  x: number,
  y: number,
  inform: boolean,
  write: (text: string) => void,
): void {
  const quadrant = state.Quad[x]![y]!;
  for (const event of state.Event) {
    if (event.x !== x || event.y !== y) continue;
    switch (event.evcode) {
      case E_KDESB:
        if (inform) {
          write(`Distress call for starbase in ${x},${y} nullified\n`);
          unschedule(state, event, write);
        }
        break;
      case E_ENSLV:
      case E_REPRO:
        if (inform) {
          write(
            `Distress call for ${SYSTEM_NAMES[event.systemname]} in quadrant ${x},${y} nullified\n`,
          );
          quadrant.qsystemname = event.systemname;
          unschedule(state, event, write);
        } else {
          event.evcode |= E_GHOST;
        }
        break;
    }
  }
}
