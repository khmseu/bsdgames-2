/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

/** Original C random operations, supplied explicitly for deterministic tests. */
export interface Random {
  ranf(max: number): number;
  franf(): number;
}

/** Math.random-backed source preserving the old 31-bit/range transformations. */
export class MathRandom implements Random {
  constructor(private readonly random: () => number = Math.random) {}

  private next(): number {
    return Math.floor(this.random() * 0x80000000);
  }

  ranf(max: number): number {
    if (max <= 0) {
      return 0;
    }

    return (this.next() >>> 5) % max;
  }

  franf(): number {
    return (this.next() & 0o77777) / 32767;
  }
}
