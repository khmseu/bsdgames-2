/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

export interface CharacterInput {
  get(): string;
}

export function cgetc(input: CharacterInput): string {
  return input.get();
}
