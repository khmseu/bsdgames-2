/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { damaged } from "./damaged.js";
import { reschedule, schedule } from "./schedule.js";
import {
  DEVICES,
  DOCKED,
  E_FIXDV,
  type GameState,
} from "./trek.js";

export interface DamageDependencies {
  write(text: string): void;
}

/**
 * Add repair time to a device.  Damage is measured in stardates; docked ships
 * repair faster, and repeated damage extends the existing repair event.
 * Repairs are scheduled at absolute dates, so docking and undocking must
 * reschedule every outstanding repair.
 */
export function damage(
  state: GameState,
  device: number,
  amount: number,
  dependencies: DamageDependencies,
): void {
  if (amount <= 0) {
    return;
  }

  const definition = DEVICES[device];
  if (!definition) {
    throw new Error(`Invalid device ${device}`);
  }
  dependencies.write(`\t${definition.name} damaged\n`);

  if (state.Ship.cond === DOCKED) {
    amount *= state.Param.dockfac;
  }

  if (!damaged(state, device)) {
    schedule(state, E_FIXDV, amount, 0, 0, device, {
      write: dependencies.write,
    });
    return;
  }

  const oldDamage = state.Event.find(
    (event) => event.evcode === E_FIXDV && event.systemname === device,
  );
  if (!oldDamage) {
    throw new Error(`Cannot find old damages ${device}`);
  }

  reschedule(
    state,
    oldDamage,
    oldDamage.date - state.Now.date + amount,
    dependencies.write,
  );
}
