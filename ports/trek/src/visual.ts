/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { NSECTS, type GameState } from "./trek.js";

// Direction table: three consecutive offsets form one visual course.
const VISUAL_DELTAS = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, -1],
  [-1, 0],
  [-1, 1],
] as const;

/**
 * Inspect three nearby sectors in a quantized direction.  This is slower and
 * riskier than using working sensors, so it costs time and permits an attack.
 */
export function visual(
  state: GameState,
  direction: number,
  write: (text: string) => void,
): void {
  if (direction < 0 || direction > 360) return;
  const start = Math.trunc((direction + 22) / 45);
  const symbols: string[] = [];
  const positions: Array<[number, number]> = [];

  for (let index = 0; index < 3; index++) {
    const [dx, dy] = VISUAL_DELTAS[start + index]!;
    const x = state.Ship.sectx + dx;
    const y = state.Ship.secty + dy;
    positions.push([x, y]);
    symbols.push(
      x < 0 || x >= NSECTS || y < 0 || y >= NSECTS
        ? "?"
        : state.Sect[x]![y]!,
    );
  }

  write(
    `${positions[0]![0]},${positions[0]![1]} ${symbols[0]} ` +
      `${symbols[1]} ${symbols[2]} ${positions[2]![0]},${positions[2]![1]}\n`,
  );
  state.Move.time = 0.05;
  state.Move.free = false;
}
