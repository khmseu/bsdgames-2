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

/** Match a C-style abbreviated command or its optional complete suffix. */
export function completeName(
  input: string,
  abbreviation: string,
  full: string,
): boolean {
  if (input.length < abbreviation.length) return false;
  if (!input.startsWith(abbreviation)) return false;
  const rest = input.slice(abbreviation.length);
  if (!rest) return true;
  return full.startsWith(rest);
}

/** Find the first conversion-table entry matching an abbreviated input. */
export function getcodpar<T>(
  input: string,
  table: ReadonlyArray<Conversion<T>>,
): Conversion<T> | undefined {
  return table.find((entry) =>
    completeName(input, entry.abbreviation, entry.full),
  );
}

/** Parse one base-ten integer in the original strict token format. */
export function getintpar(input: string): number | undefined {
  if (!/^[+-]?\d+$/.test(input.trim())) return undefined;
  const value = Number(input);
  return Number.isSafeInteger(value) ? value : undefined;
}

/** Parse a floating-point token, including optional exponent notation. */
export function getfltpar(input: string): number | undefined {
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(input.trim())) {
    return undefined;
  }
  return Number(input);
}

/** Parse an abbreviated yes/no response. */
export function getynpar(input: string): boolean | undefined {
  const match = getcodpar(input.toLowerCase(), [
    { abbreviation: "y", full: "es", value: true },
    { abbreviation: "n", full: "o", value: false },
  ]);
  return match?.value;
}

/** Split a command line at the original whitespace/semicolon delimiters. */
/**
 * Tokenize the original whitespace/semicolon parameter delimiters. Command
 * parsers may therefore consume later parameters without rescanning raw input.
 */
export function splitParameters(line: string): string[] {
  return line
    .trim()
    .split(/[\s;]+/)
    .filter(Boolean);
}
