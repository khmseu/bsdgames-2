/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { COMPUTER, L_DSTRCT, type GameState } from "./trek.js";

export interface DestructDependencies {
  damaged(device: number): boolean;
  out(device: number): void;
  write(text: string): void;
  pause(seconds: number): void;
  password(): string;
  killKlingon(x: number, y: number): void;
  lose(reason: number): never;
}

/**
 * Run the password-protected self-destruct sequence.  The blast can destroy
 * nearby Klingons, so a captain may still win by taking the final one.
 * Otherwise the sequence ends as an intentional loss after charging all crew
 * deaths and setting the killed flag.
 */
export function destruct(
  state: GameState,
  dependencies: DestructDependencies,
): void {
  if (dependencies.damaged(COMPUTER)) {
    dependencies.out(COMPUTER);
    return;
  }
  dependencies.write("\n\u0007 --- WORKING ---\u0007\n");
  dependencies.pause(3);
  for (let count = 10; count > 5; count--) {
    dependencies.write(`${"   ".repeat(10 - count)}${count}\n`);
    dependencies.pause(1);
  }
  if (dependencies.password() !== state.Game.passwd) {
    dependencies.write("Self destruct sequence aborted\n");
    return;
  }
  dependencies.write(
    "Password verified; self destruct sequence continues:\n",
  );
  dependencies.pause(2);
  for (let count = 5; count >= 0; count--) {
    dependencies.pause(1);
    dependencies.write(`${"   ".repeat(5 - count)}${count}\n`);
  }
  dependencies.pause(2);
  dependencies.write(
    `\u001a\f***** ${state.Ship.shipname} destroyed *****\n`,
  );
  state.Game.killed = true;
  const blast = 20 * state.Ship.energy;
  state.Game.deaths += state.Ship.crew;
  for (let index = 0; index < state.Etc.nkling; ) {
    const klingon = state.Etc.klingon[index]!;
    if (klingon.power * klingon.dist <= blast) {
      dependencies.killKlingon(klingon.x, klingon.y);
    } else {
      index++;
    }
  }
  dependencies.lose(L_DSTRCT);
}
