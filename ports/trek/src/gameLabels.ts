/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

export const LENGTH_LABELS = [
  ["s", "hort"],
  ["m", "edium"],
  ["l", "ong"],
] as const;

export const SKILL_LABELS = [
  ["n", "ovice"],
  ["f", "air"],
  ["g", "ood"],
  ["e", "xpert"],
  ["c", "ommodore"],
  ["i", "mpossible"],
] as const;

/** Combine the original abbreviated and suffix portions into a display name. */
export function lengthLabel(value: number): string {
  const index = value > 2 ? 2 : value - 1;
  const label = LENGTH_LABELS[index];
  return label ? `${label[0]}${label[1]}` : "";
}

/** Resolve a skill number to its original novice-to-impossible label. */
export function skillLabel(value: number): string {
  const label = SKILL_LABELS[value - 1];
  return label ? `${label[0]}${label[1]}` : "";
}
