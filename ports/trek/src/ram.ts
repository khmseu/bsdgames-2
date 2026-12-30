/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import {
  BASE,
  INHABIT,
  KLINGON,
  L_STAR,
  NDEV,
  SINS,
  STAR,
  type GameState,
} from "./trek.js";

export interface RamDependencies {
  random: Random;
  write(text: string): void;
  pause(seconds: number): void;
  lose(reason: number): never;
  killKlingon(x: number, y: number): void;
  killBase(x: number, y: number): void;
  damaged(device: number): boolean;
  damage(device: number, amount: number): void;
}

/**
 * Resolve collision with a Klingon, star, inhabited system, or starbase.
 * Destroyable objects are removed, but every nonfatal collision causes
 * casualties and widespread ship damage.
 */
export function ram(
  state: GameState,
  x: number,
  y: number,
  dependencies: RamDependencies,
): void {
  dependencies.write("\u0007RED ALERT\u0007: collision imminent\n");
  const collision = state.Sect[x]![y]!;

  switch (collision) {
    case KLINGON:
      dependencies.write(
        `${state.Ship.shipname} rams Klingon at ${x},${y}\n`,
      );
      dependencies.killKlingon(x, y);
      break;
    case STAR:
    case INHABIT:
      dependencies.write(
        "Yeoman Rand: Captain, isn't it getting hot in here?\n",
      );
      dependencies.pause(2);
      dependencies.write(
        "Spock: Hull temperature approaching 550 Degrees Kelvin.\n",
      );
      dependencies.lose(L_STAR);
      break;
    case BASE:
      dependencies.write(`You ran into the starbase at ${x},${y}\n`);
      dependencies.killBase(state.Ship.quadx, state.Ship.quady);
      if (!dependencies.damaged(SINS)) {
        state.Game.killb++;
      }
      break;
  }

  dependencies.pause(2);
  dependencies.write(`${state.Ship.shipname} heavily damaged\n`);

  const casualties = 10 + dependencies.random.ranf(20 * state.Game.skill);
  state.Game.deaths += casualties;
  state.Ship.crew -= casualties;
  dependencies.write(
    `McCoy: Take it easy Jim; we had ${casualties} casualties.\n`,
  );

  for (let device = 0; device < NDEV; device++) {
    if (dependencies.random.ranf(100) < 20) {
      continue;
    }
    dependencies.damage(
      device,
      (2.5 * (dependencies.random.franf() + dependencies.random.franf()) +
        1) *
        state.Param.damfac[device]!,
    );
  }
  state.Ship.shldup = false;
}
