/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { DEVICES } from "./trek.js";

/** Announce a device outage with the original responsible officer wording. */
export function out(device: number, write: (text: string) => void): void {
  const definition = DEVICES[device];
  if (!definition) {
    throw new Error(`Invalid device ${device}`);
  }

  const verb = definition.name.endsWith("s") ? "are" : "is";
  write(
    `${definition.person} reports ${definition.name} ${verb} damaged\n`,
  );
}
