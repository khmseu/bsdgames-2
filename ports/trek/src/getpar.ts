/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

export interface Conversion<T> {
  abbreviation: string;
  full: string;
  value: T;
  value2?: unknown;
}

export function completeName(
  input: string,
  abbreviation: string,
  full: string,
): boolean {
  if (!input.startsWith(abbreviation)) return false;
  const rest = input.slice(abbreviation.length);
  if (!rest) return true;
  return full.startsWith(rest);
}

export function getcodpar<T>(
  input: string,
  table: ReadonlyArray<Conversion<T>>,
): Conversion<T> | undefined {
  return table.find((entry) =>
    completeName(input, entry.abbreviation, entry.full),
  );
}

export function getintpar(input: string): number | undefined {
  if (!/^[+-]?\d+$/.test(input.trim())) return undefined;
  const value = Number(input);
  return Number.isSafeInteger(value) ? value : undefined;
}

export function getfltpar(input: string): number | undefined {
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(input.trim())) {
    return undefined;
  }
  return Number(input);
}

export function getynpar(input: string): boolean | undefined {
  const match = getcodpar(input.toLowerCase(), [
    { abbreviation: "y", full: "es", value: true },
    { abbreviation: "n", full: "o", value: false },
  ]);
  return match?.value;
}

export function splitParameters(line: string): string[] {
  return line.trim().split(/[\s;]+/).filter(Boolean);
}
