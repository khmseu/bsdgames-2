/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import { E_EVENT, type GameState, type TrekEvent } from "./trek.js";

export interface ScheduleTrace {
  write(text: string): void;
}

export interface ScheduleDependencies extends ScheduleTrace {
  random: Random;
}

function writeScheduleTrace(
  state: GameState,
  dependencies: ScheduleTrace | undefined,
  type: number,
  date: number,
  slot: number,
  x: number,
  y: number,
  parameter: number,
): void {
  if (state.Trace !== 0) {
    if (!dependencies) {
      throw new Error("schedule tracing requires a writer");
    }
    dependencies.write(
      `schedule: type ${type} @ ${date.toFixed(2)} slot ${slot} parm ${x} ${y} ${parameter}\n`,
    );
  }
}

export function schedule(
  state: GameState,
  type: number,
  offset: number,
  x: number,
  y: number,
  parameter: number,
  dependencies?: ScheduleTrace,
): TrekEvent {
  const date = state.Now.date + offset;
  const slot = state.Event.findIndex((event) => event.evcode === 0);

  if (slot < 0) {
    throw new Error(
      `Cannot schedule event ${type} parm ${x} ${y} ${parameter}`,
    );
  }

  writeScheduleTrace(state, dependencies, type, date, slot, x, y, parameter);

  const scheduled = state.Event[slot]!;
  scheduled.evcode = type;
  scheduled.date = date;
  scheduled.x = x;
  scheduled.y = y;
  scheduled.systemname = parameter;
  state.Now.eventptr[type] = scheduled;
  return scheduled;
}

export function reschedule(
  state: GameState,
  event: TrekEvent,
  offset: number,
  write?: (text: string) => void,
): void {
  const date = state.Now.date + offset;
  event.date = date;

  if (state.Trace !== 0) {
    if (!write) {
      throw new Error("schedule tracing requires a writer");
    }
    write(
      `reschedule: type ${event.evcode} parm ${event.x} ${event.y} ${event.systemname} @ ${date.toFixed(2)}\n`,
    );
  }
}

export function unschedule(
  state: GameState,
  event: TrekEvent,
  write?: (text: string) => void,
): void {
  if (state.Trace !== 0) {
    if (!write) {
      throw new Error("schedule tracing requires a writer");
    }
    write(
      `unschedule: type ${event.evcode} @ ${event.date.toFixed(2)} parm ${event.x} ${event.y} ${event.systemname}\n`,
    );
  }

  state.Now.eventptr[event.evcode & E_EVENT] = null;
  event.date = 1e50;
  event.evcode = 0;
}

export function xsched(
  state: GameState,
  eventType: number,
  factor: number,
  x: number,
  y: number,
  parameter: number,
  dependencies: ScheduleDependencies,
): TrekEvent {
  const delay =
    (-state.Param.eventdly[eventType]! *
      state.Param.time *
      Math.log(dependencies.random.franf())) /
    factor;
  return schedule(state, eventType, delay, x, y, parameter, dependencies);
}

export function xresched(
  state: GameState,
  event: TrekEvent,
  eventType: number,
  factor: number,
  dependencies: ScheduleDependencies,
): void {
  const delay =
    (-state.Param.eventdly[eventType]! *
      state.Param.time *
      Math.log(dependencies.random.franf())) /
    factor;
  reschedule(state, event, delay, dependencies.write);
}
