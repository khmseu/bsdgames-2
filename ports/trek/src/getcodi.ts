/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

export interface CourseDistance {
  course: number;
  distance: number;
}

export type CourseDistanceInput = (
  prompt: "Course" | "Distance",
) => number;

/**
 * Read course and distance for movement/computer commands.  A result is
 * returned only for course 0..360 and distance in the open/closed range
 * (0, 15]. Invalid input returns undefined so the caller drops the command.
 */
export function getcodi(input: CourseDistanceInput): CourseDistance | undefined {
  const course = input("Course");
  if (course < 0 || course > 360) {
    return undefined;
  }

  const distance = input("Distance");
  if (distance <= 0 || distance > 15) {
    return undefined;
  }

  return { course, distance };
}
