/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import {
  CLOAK,
  DOCKED,
  QUEENE,
  SHIELD,
  SRSCAN,
  type GameState,
} from "./trek.js";

export interface ShieldDependencies {
  damaged(device: number): boolean;
  out(device: number): void;
  hasInlineSetting(): boolean;
  readSetting(): boolean;
  confirm(prompt: string): boolean;
  write(text: string): void;
}

/**
 * Control shields (automatic or manual) and the cloaking device.  A positive
 * flag is automatic shield-up on condition red; negative selects cloak; zero
 * controls shields explicitly.  Changing either state costs a move, and
 * same-move shield attacks use a reduced transition effectiveness.
 */
export function shield(
  state: GameState,
  flag: number,
  dependencies: ShieldDependencies,
): void {
  if (
    flag > 0 &&
    (state.Ship.shldup || dependencies.damaged(SRSCAN))
  ) {
    return;
  }

  const cloak = flag < 0;
  let device: string;
  let verb: "is" | "are";
  let deviceIndex: number;
  let pronoun: "it" | "them";
  let current: boolean;

  if (cloak) {
    if (state.Ship.ship === QUEENE) {
      dependencies.write(
        "Ye Faire Queene does not have the cloaking device.\n",
      );
      return;
    }
    device = "Cloaking device";
    verb = "is";
    deviceIndex = CLOAK;
    pronoun = "it";
    current = state.Ship.cloaked;
  } else {
    device = "Shields";
    verb = "are";
    deviceIndex = SHIELD;
    pronoun = "them";
    current = state.Ship.shldup;
  }

  if (dependencies.damaged(deviceIndex)) {
    if (flag <= 0) {
      dependencies.out(deviceIndex);
    }
    return;
  }
  if (state.Ship.cond === DOCKED) {
    dependencies.write(`${device} ${verb} down while docked\n`);
    return;
  }

  let next: boolean;
  if (flag <= 0 && dependencies.hasInlineSetting()) {
    next = dependencies.readSetting();
  } else {
    const prompt = current
      ? `${device} ${verb} up.  Do you want ${pronoun} down`
      : `${device} ${verb} down.  Do you want ${pronoun} up`;
    if (!dependencies.confirm(prompt)) {
      return;
    }
    next = !current;
  }

  if (current === next) {
    dependencies.write(`${device} already ${next ? "up" : "down"}\n`);
    return;
  }

  if (next) {
    if (flag >= 0) {
      state.Ship.energy -= state.Param.shupengy;
    } else {
      state.Ship.cloakgood = false;
    }
  }
  state.Move.free = false;
  if (flag >= 0) {
    state.Move.shldchg = true;
    state.Ship.shldup = next;
  } else {
    state.Ship.cloaked = next;
  }
}
