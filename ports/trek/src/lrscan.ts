/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { LRSCAN, NQUADS, type GameState } from "./trek.js";

/**
 * Print neighboring quadrants as a three-digit Klingon/base/star summary.
 * `///` denotes a supernova.  Every successful scan updates the long-range
 * computer chart.
 */
export function lrscan(
  state: GameState,
  checkOut: (device: number) => boolean,
  write: (text: string) => void,
): void {
  if (checkOut(LRSCAN)) return;

  write(
    `Long range scan for quadrant ${state.Ship.quadx},${state.Ship.quady}\n\n`,
  );
  for (
    let y = state.Ship.quady - 1;
    y <= state.Ship.quady + 1;
    y++
  ) {
    write(y < 0 || y >= NQUADS ? "      " : `     ${y}`);
  }

  for (
    let x = state.Ship.quadx - 1;
    x <= state.Ship.quadx + 1;
    x++
  ) {
    write("\n  -------------------\n");
    if (x < 0 || x >= NQUADS) {
      write("  !  *  !  *  !  *  !");
      continue;
    }
    write(`${x} !`);
    for (
      let y = state.Ship.quady - 1;
      y <= state.Ship.quady + 1;
      y++
    ) {
      if (y < 0 || y >= NQUADS) {
        write("  *  !");
        continue;
      }
      const quadrant = state.Quad[x]![y]!;
      if (quadrant.stars < 0) {
        write(" /// !");
        quadrant.scanned = 1000;
        continue;
      }
      quadrant.scanned =
        quadrant.klings * 100 + quadrant.bases * 10 + quadrant.stars;
      write(` ${quadrant.scanned.toString().padStart(3)} !`);
    }
  }
  write("\n  -------------------\n");
}
