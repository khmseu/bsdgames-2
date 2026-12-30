/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import {
  reschedule,
  schedule,
  unschedule,
  xresched,
  xsched,
} from "./schedule.js";
import { captureTimeSnapshot } from "./warp.js";
import {
  DEVICES,
  DOCKED,
  E_ATTACK,
  E_ENSLV,
  E_EVENT,
  E_FIXDV,
  E_GHOST,
  E_HIDDEN,
  E_ISSUE,
  E_KATSB,
  E_KDESB,
  E_LRTB,
  E_REPRO,
  E_SNAP,
  E_SNOVA,
  KLINGON,
  LIFESUP,
  L_NOTIME,
  MAXDISTR,
  MAXEVENTS,
  MAXKLQUAD,
  NQUADS,
  NSECTS,
  Q_DISTRESSED,
  Q_SYSTEM,
  SINS,
  SSRADIO,
  SYSTEM_NAMES,
  type GameState,
  type TrekEvent,
} from "./trek.js";

export interface EventDependencies {
  /** Platform operations invoked by the otherwise pure event processor. */
  random: Random;
  write(text: string): void;
  confirmRestCancel(): boolean;
  lose(reason: number): never;
  supernova(x: number, y: number): void;
  initQuadrant(disableRedCheck: boolean): void;
  damaged(device: number): boolean;
  killBase(x: number, y: number): void;
  attack(resting: boolean): void;
  sector(): { x: number; y: number };
  compKlingonDistance(newQuadrant: boolean): void;
  dumpSubspaceRadio(): boolean;
}

function chooseWeightedQuadrant(state: GameState, random: Random) {
  let remaining = random.ranf(state.Now.klings) + 1;
  for (let x = 0; x < NQUADS; x++) {
    for (let y = 0; y < NQUADS; y++) {
      const quadrant = state.Quad[x]![y]!;
      if (quadrant.stars < 0) continue;
      remaining -= quadrant.klings;
      if (remaining <= 0) return { x, y };
    }
  }
  throw new Error("Cannot locate Klingon for long range tractor beam");
}

function scheduleTrace(
  state: GameState,
  dependencies: EventDependencies,
): { random: Random; write(text: string): void } {
  return { random: dependencies.random, write: dependencies.write };
}

function findDistressTarget(
  state: GameState,
  random: Random,
): { x: number; y: number } | undefined {
  for (let attempt = 0; attempt < 100; attempt++) {
    const x = random.ranf(NQUADS);
    const y = random.ranf(NQUADS);
    const quadrant = state.Quad[x]![y]!;
    if (
      (x === state.Ship.quadx && y === state.Ship.quady) ||
      quadrant.stars < 0 ||
      (quadrant.qsystemname & Q_DISTRESSED) !== 0 ||
      (quadrant.qsystemname & Q_SYSTEM) === 0 ||
      quadrant.klings <= 0
    ) {
      continue;
    }
    return { x, y };
  }
  return undefined;
}

function findReproductionQuadrant(
  state: GameState,
  centerX: number,
  centerY: number,
): { x: number; y: number } | undefined {
  for (let x = centerX - 1; x <= centerX + 1; x++) {
    if (x < 0 || x >= NQUADS) continue;
    for (let y = centerY - 1; y <= centerY + 1; y++) {
      if (y < 0 || y >= NQUADS) continue;
      const quadrant = state.Quad[x]![y]!;
      if (quadrant.klings >= MAXKLQUAD || quadrant.stars < 0) continue;
      return { x, y };
    }
  }
  return undefined;
}

function processRepair(
  state: GameState,
  event: TrekEvent,
  dependencies: EventDependencies,
): boolean {
  const device = event.systemname;
  unschedule(state, event, dependencies.write);
  dependencies.write(
    `${DEVICES[device]!.person} reports repair work on the ${DEVICES[device]!.name} finished.\n`,
  );
  switch (device) {
    case LIFESUP:
      state.Ship.reserves = state.Param.reserves;
      break;
    case SINS:
      if (state.Ship.cond !== DOCKED) {
        dependencies.write(
          "Spock has tried to recalibrate your Space Internal Navigation System,\n" +
            "  but he has no standard base to calibrate to.  Suggest you get\n" +
            "  to a starbase immediately so that you can properly recalibrate.\n",
        );
        state.Ship.sinsbad = true;
      }
      break;
    case SSRADIO:
      return dependencies.dumpSubspaceRadio();
  }
  return false;
}

/**
 * Advance stardate and Federation resources, processing every event crossed
 * by the elapsed interval.  It consumes/regenerates energy and life support
 * after event resolution, and handles rest attacks and cancellation. This is
 * the central simulation clock: Klingon population drives resource burn,
 * each trap is processed at its absolute date, and no later event is handled
 * before the earlier state transition is complete.
 */
export function events(
  state: GameState,
  warp: boolean,
  dependencies: EventDependencies,
): number {
  if (state.Move.time <= 0) {
    // A free move still needs time-left recomputation after Klingon kills.
    state.Now.time = state.Now.resource / state.Now.klings;
    return 0;
  }

  state.Ship.cloakgood = true;
  const initialDate = state.Now.date;
  if (state.Move.time > 0.5 && state.Move.resting) {
    // Long rests create an attack event every half stardate.
    schedule(
      state,
      E_ATTACK,
      0.5,
      0,
      0,
      0,
      scheduleTrace(state, dependencies),
    );
  }

  while (true) {
    let cancelRest = false;
    let eventIndex = -1;
    let eventDate = initialDate + state.Move.time;
    for (let index = 0; index < MAXEVENTS; index++) {
      const candidate = state.Event[index]!;
      if (
        candidate.evcode === 0 ||
        (candidate.evcode & E_GHOST) !== 0
      ) {
        continue;
      }
      if (candidate.date < eventDate) {
        eventDate = candidate.date;
        eventIndex = index;
      }
    }

    const event = eventIndex >= 0 ? state.Event[eventIndex]! : undefined;
    const elapsed = eventDate - state.Now.date;
    state.Now.resource -= state.Now.klings * elapsed;
    state.Now.time = state.Now.resource / state.Now.klings;
    state.Now.date = eventDate;
    if (state.Now.time <= 0) dependencies.lose(L_NOTIME);

    if (state.Trace !== 0 && event) {
      dependencies.write(
        `xdate = ${eventDate.toFixed(2)}, evcode ${event.evcode} params ${event.x} ${event.y} ${event.systemname}\n`,
      );
    }
    if (!event) break;

    switch (event.evcode & E_EVENT) {
      case E_SNOVA:
        // Supernovae immediately schedule their statistical successor.
        dependencies.supernova(-1, 0);
        xresched(
          state,
          event,
          E_SNOVA,
          1,
          scheduleTrace(state, dependencies),
        );
        break;
      case E_LRTB: {
        // Requeue before the pull; docked ships are immune to this event.
        xresched(
          state,
          event,
          E_LRTB,
          state.Now.klings,
          scheduleTrace(state, dependencies),
        );
        if (state.Ship.cond !== DOCKED) {
          const destination = chooseWeightedQuadrant(
            state,
            dependencies.random,
          );
          if (
            destination.x !== state.Ship.quadx ||
            destination.y !== state.Ship.quady
          ) {
            state.Ship.quadx = destination.x;
            state.Ship.quady = destination.y;
            dependencies.write(
              `\n${state.Ship.shipname} caught in long range tractor beam\n` +
                `*** Pulled to quadrant ${destination.x},${destination.y}\n`,
            );
            state.Ship.sectx = dependencies.random.ranf(NSECTS);
            state.Ship.secty = dependencies.random.ranf(NSECTS);
            dependencies.initQuadrant(false);
            state.Move.time = eventDate - initialDate;
          }
        }
        break;
      }
      case E_KATSB: {
        // Find a defended base without an existing destruction event.
        if (state.Now.bases <= 0) {
          unschedule(state, event, dependencies.write);
          break;
        }
        let target: { x: number; y: number } | undefined;
        for (let index = 0; index < state.Now.bases; index++) {
          const base = state.Now.base[index]!;
          if (state.Quad[base.x]![base.y]!.klings <= 0) continue;
          const alreadyDistressed = state.Event.some(
            (candidate) =>
              (candidate.evcode & E_EVENT) === E_KDESB &&
              candidate.x === base.x &&
              candidate.y === base.y,
          );
          if (!alreadyDistressed) {
            target = base;
            break;
          }
        }
        if (!target) {
          reschedule(
            state,
            event,
            0.5 + 3 * dependencies.random.franf(),
            dependencies.write,
          );
          break;
        }
        xresched(
          state,
          event,
          E_KATSB,
          1,
          scheduleTrace(state, dependencies),
        );
        const destruction = xsched(
          state,
          E_KDESB,
          1,
          target.x,
          target.y,
          0,
          scheduleTrace(state, dependencies),
        );
        if (!dependencies.damaged(SSRADIO)) {
          dependencies.write(
            "\nUhura:  Captain, we have received a distress signal\n" +
              `  from the starbase in quadrant ${target.x},${target.y}.\n`,
          );
          cancelRest = true;
        } else {
          destruction.evcode |= E_HIDDEN;
        }
        break;
      }
      case E_KDESB: {
        // A stale event is harmless if either the base or Klingons are gone.
        const { x, y } = event;
        unschedule(state, event, dependencies.write);
        const quadrant = state.Quad[x]![y]!;
        if (quadrant.bases <= 0 || quadrant.klings <= 0) break;
        if (x === state.Ship.quadx && y === state.Ship.quady) {
          dependencies.write("\nSpock: ");
        }
        dependencies.killBase(x, y);
        break;
      }
      case E_ISSUE: {
        // Only current, inhabited, Klingon-held systems can issue distress.
        xresched(
          state,
          event,
          E_ISSUE,
          1,
          scheduleTrace(state, dependencies),
        );
        if (state.Ship.distressed >= MAXDISTR) break;
        const target = findDistressTarget(state, dependencies.random);
        if (!target) break;
        const quadrant = state.Quad[target.x]![target.y]!;
        state.Ship.distressed++;
        const enslavement = xsched(
          state,
          E_ENSLV,
          1,
          target.x,
          target.y,
          quadrant.qsystemname,
          scheduleTrace(state, dependencies),
        );
        const eventIndex = state.Event.indexOf(enslavement);
        quadrant.qsystemname = eventIndex | Q_DISTRESSED;
        if (!dependencies.damaged(SSRADIO)) {
          dependencies.write(
            `\nUhura: Captain, starsystem ${SYSTEM_NAMES[enslavement.systemname]} in quadrant ${target.x},${target.y} is under attack\n`,
          );
          cancelRest = true;
        } else {
          enslavement.evcode |= E_HIDDEN;
        }
        break;
      }
      case E_ENSLV: {
        // A Klingon-free system recovers; otherwise reproduction starts.
        const { x, y, systemname } = event;
        unschedule(state, event, dependencies.write);
        const quadrant = state.Quad[x]![y]!;
        if (quadrant.klings <= 0) {
          quadrant.qsystemname = systemname;
          break;
        }
        const reproduction = schedule(
          state,
          E_REPRO,
          state.Param.eventdly[E_REPRO]! * dependencies.random.franf(),
          x,
          y,
          systemname,
          scheduleTrace(state, dependencies),
        );
        if (!dependencies.damaged(SSRADIO)) {
          dependencies.write(
            `\nUhura:  We've lost contact with starsystem ${SYSTEM_NAMES[systemname]}\n` +
              `  in quadrant ${x},${y}.\n`,
          );
        } else {
          reproduction.evcode |= E_HIDDEN;
        }
        break;
      }
      case E_REPRO: {
        // Reproduce locally, or place the child in an adjacent legal quadrant.
        let { x, y } = event;
        let quadrant = state.Quad[x]![y]!;
        if (quadrant.klings <= 0) {
          unschedule(state, event, dependencies.write);
          quadrant.qsystemname = event.systemname;
          break;
        }
        xresched(
          state,
          event,
          E_REPRO,
          1,
          scheduleTrace(state, dependencies),
        );
        if (state.Now.klings === 127) break;
        if (quadrant.klings >= MAXKLQUAD) {
          const destination = findReproductionQuadrant(state, x, y);
          if (!destination) break;
          ({ x, y } = destination);
          quadrant = state.Quad[x]![y]!;
        }
        quadrant.klings++;
        state.Now.klings++;
        if (x === state.Ship.quadx && y === state.Ship.quady) {
          const sector = dependencies.sector();
          state.Sect[sector.x]![sector.y] = KLINGON;
          const klingon = state.Etc.klingon[state.Etc.nkling++]!;
          Object.assign(klingon, {
            x: sector.x,
            y: sector.y,
            power: state.Param.klingpwr,
            srndreq: 0,
          });
          dependencies.compKlingonDistance(
            state.Etc.klingon[0]!.dist !==
              state.Etc.klingon[0]!.avgdist,
          );
        }
        state.Now.time = state.Now.resource / state.Now.klings;
        break;
      }
      case E_SNAP:
        // Snapshot Quad/Event/Now for the negative time-portal case.
        xresched(
          state,
          event,
          E_SNAP,
          1,
          scheduleTrace(state, dependencies),
        );
        captureTimeSnapshot(state);
        state.Game.snap = true;
        break;
      case E_ATTACK:
        // Rest attacks recur until the rest ends or is cancelled.
        if (!state.Move.resting) {
          unschedule(state, event, dependencies.write);
          break;
        }
        dependencies.attack(true);
        reschedule(state, event, 0.5, dependencies.write);
        break;
      case E_FIXDV:
        cancelRest = processRepair(state, event, dependencies);
        break;
    }

    if (
      cancelRest &&
      state.Move.resting &&
      dependencies.confirmRestCancel()
    ) {
      state.Move.time = eventDate - initialDate;
    }
  }

  const restAttack = state.Now.eventptr[E_ATTACK];
  if (restAttack) unschedule(state, restAttack, dependencies.write);

  if (!warp) {
    // Time warps omit normal cloak, regeneration, and reserve consumption.
    if (state.Ship.cloaked) {
      state.Ship.energy -= state.Param.cloakenergy * state.Move.time;
    }
    const regeneration = 1 - Math.exp(
      -state.Param.regenfac * state.Move.time,
    );
    state.Ship.shield +=
      (state.Param.shield - state.Ship.shield) * regeneration;
    state.Ship.energy +=
      (state.Param.energy - state.Ship.energy) * regeneration;
    if (
      dependencies.damaged(LIFESUP) &&
      state.Ship.cond !== DOCKED
    ) {
      state.Ship.reserves -= state.Move.time;
    }
  }
  return 0;
}
