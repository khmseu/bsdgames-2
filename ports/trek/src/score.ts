/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { skillLabel } from "./gameLabels.js";
import { ENTERPRISE, type GameState } from "./trek.js";

function cInt(value: number): number {
  return Math.trunc(value);
}

/** Print the original score components and return their long integer total. */
export function score(
  state: GameState,
  write: (text: string) => void,
): number {
  write("\n*** Your score:\n");
  let component = cInt(
    (state.Param.klingpwr / 4) * state.Game.killk,
  );
  let total = component;
  if (component !== 0) {
    write(
      `${state.Game.killk} Klingons killed\t\t\t${component.toString().padStart(6)}\n`,
    );
  }

  let rateTime = state.Now.date - state.Param.date;
  if (rateTime < 1) rateTime = 1;
  const killRate = state.Game.killk / rateTime;
  component = cInt(400 * killRate);
  total += component;
  if (component !== 0) {
    write(
      `Kill rate ${killRate.toFixed(2)} Klingons/stardate  \t${component.toString().padStart(6)}\n`,
    );
  }

  component = cInt((-400 * state.Now.klings) / (state.Game.killk + 1));
  total += component;
  if (component !== 0) {
    write(
      `Penalty for ${state.Now.klings} klingons remaining\t${component.toString().padStart(6)}\n`,
    );
  }

  if (state.Move.endgame > 0) {
    component = 100 * state.Game.skill;
    total += component;
    write(
      `Bonus for winning a ${skillLabel(state.Game.skill)} game\t\t${component.toString().padStart(6)}\n`,
    );
  }
  if (state.Game.killed) {
    total -= 500;
    write("Penalty for getting killed\t\t  -500\n");
  }

  component = -100 * state.Game.killb;
  total += component;
  if (component !== 0) {
    write(
      `${state.Game.killb} starbases killed\t\t\t${component.toString().padStart(6)}\n`,
    );
  }
  component = -100 * state.Game.helps;
  total += component;
  if (component !== 0) {
    write(
      `${state.Game.helps} calls for help\t\t\t${component.toString().padStart(6)}\n`,
    );
  }
  component = -5 * state.Game.kills;
  total += component;
  if (component !== 0) {
    write(
      `${state.Game.kills} stars destroyed\t\t\t${component.toString().padStart(6)}\n`,
    );
  }
  component = -150 * state.Game.killinhab;
  total += component;
  if (component !== 0) {
    write(
      `${state.Game.killinhab} inhabited starsystems destroyed\t${component.toString().padStart(6)}\n`,
    );
  }
  if (state.Ship.ship !== ENTERPRISE) {
    total -= 200;
    write("penalty for abandoning ship\t\t  -200\n");
  }
  component = 3 * state.Game.captives;
  total += component;
  if (component !== 0) {
    write(
      `${state.Game.captives} Klingons captured\t\t\t${component.toString().padStart(6)}\n`,
    );
  }
  component = -state.Game.deaths;
  total += component;
  if (component !== 0) {
    write(
      `${state.Game.deaths} casualties\t\t\t\t${component.toString().padStart(6)}\n`,
    );
  }
  write(`\n***  TOTAL\t\t\t${total.toString().padStart(14)}\n`);
  return total;
}
