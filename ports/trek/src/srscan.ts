/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import {
  LIFESUP,
  NSECTS,
  Q_DISTRESSED,
  SHIELD,
  SRSCAN,
  type GameState,
  type Quadrant,
} from "./trek.js";

export const CONDITION_NAMES = ["GREEN", "DOCKED", "YELLOW", "RED"] as const;

export interface ShortRangeDependencies {
  checkOut(device: number): boolean;
  damaged(device: number): boolean;
  confirm(prompt: string): boolean;
  hasInlineSetting(): boolean;
  lengthName(): string;
  skillName(): string;
  systemname(quadrant: Quadrant): string | undefined;
  write(text: string): void;
}

function statusRow(
  state: GameState,
  row: number,
  dependencies: ShortRangeDependencies,
): string {
  switch (row) {
    case 0:
      return `stardate      ${state.Now.date.toFixed(2)}`;
    case 1:
      return (
        `condition     ${CONDITION_NAMES[state.Ship.cond] ?? "?"}` +
        (state.Ship.cloaked ? ", CLOAKED" : "")
      );
    case 2:
      return `position      ${state.Ship.quadx},${state.Ship.quady}/${state.Ship.sectx},${state.Ship.secty}`;
    case 3:
      return `warp factor   ${state.Ship.warp.toFixed(1)}`;
    case 4:
      return `total energy  ${state.Ship.energy}`;
    case 5:
      return `torpedoes     ${state.Ship.torped}`;
    case 6: {
      let status = state.Ship.shldup ? "up" : "down";
      if (dependencies.damaged(SHIELD)) status = "damaged";
      const percent = Math.trunc(
        (100 * state.Ship.shield) / state.Param.shield,
      );
      return `shields       ${status}, ${percent}%`;
    }
    case 7:
      return `Klingons left ${state.Now.klings}`;
    case 8:
      return `time left     ${state.Now.time.toFixed(2)}`;
    case 9:
      return dependencies.damaged(LIFESUP)
        ? `life support  damaged, reserves = ${state.Ship.reserves.toFixed(2)}`
        : "life support  active";
    default:
      return "";
  }
}

/**
 * Produce a short-range scan, status report, or both.  A positive flag is an
 * automatic scan, zero permits an optional persistent status report, and a
 * negative flag prints status only.  Every map scan updates the computer
 * chart.
 */
export function srscan(
  state: GameState,
  flag: number,
  dependencies: ShortRangeDependencies,
): void {
  if (flag >= 0 && dependencies.checkOut(SRSCAN)) return;

  let status: boolean;
  if (flag !== 0) {
    status = true;
  } else {
    if (dependencies.hasInlineSetting()) {
      state.Etc.statreport = dependencies.confirm("status report");
    }
    status = state.Etc.statreport;
  }
  if (flag > 0) {
    state.Etc.statreport = true;
    if (!state.Etc.fast) return;
  }

  let quadrant: Quadrant | undefined;
  if (flag >= 0) {
    dependencies.write("\nShort range sensor scan\n");
    quadrant = state.Quad[state.Ship.quadx]![state.Ship.quady]!;
    quadrant.scanned =
      quadrant.klings * 100 + quadrant.bases * 10 + quadrant.stars;
    dependencies.write(
      `  ${Array.from({ length: NSECTS }, (_, i) => `${i} `).join("")}\n`,
    );
  }

  for (let x = 0; x < NSECTS; x++) {
    if (flag >= 0) {
      dependencies.write(
        `${x} ${state.Sect[x]!.map((symbol) => `${symbol} `).join("")}${x}`,
      );
      if (status) dependencies.write("   ");
    }
    if (status) dependencies.write(statusRow(state, x, dependencies));
    dependencies.write("\n");
  }

  if (flag < 0) {
    dependencies.write(`current crew  ${state.Ship.crew}\n`);
    dependencies.write(`brig space    ${state.Ship.brigfree}\n`);
    dependencies.write(`Klingon power ${state.Param.klingpwr}\n`);
    dependencies.write(
      `Length, Skill ${dependencies.lengthName()}, ${dependencies.skillName()}\n`,
    );
    return;
  }

  dependencies.write(
    `  ${Array.from({ length: NSECTS }, (_, i) => `${i} `).join("")}\n`,
  );
  if (quadrant && (quadrant.qsystemname & Q_DISTRESSED) !== 0) {
    dependencies.write("Distressed ");
  }
  if (quadrant?.qsystemname) {
    dependencies.write(`Starsystem ${dependencies.systemname(quadrant)}\n`);
  }
}
