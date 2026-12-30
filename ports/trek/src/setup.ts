/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import type { Random } from "./ranf.js";
import { xsched } from "./schedule.js";
import {
  CLOAK,
  COMPUTER,
  DEVICES,
  E_ENSLV,
  E_ISSUE,
  E_KATSB,
  E_KDESB,
  E_LRTB,
  E_REPRO,
  E_SNAP,
  E_SNOVA,
  ENTERPRISE,
  GREEN,
  IMPULSE,
  KM_EA,
  KM_EB,
  KM_LA,
  KM_LB,
  KM_OA,
  KM_OB,
  LIFESUP,
  LRSCAN,
  MAXEVENTS,
  MAXKLQUAD,
  NDEV,
  NINHAB,
  NQUADS,
  NSECTS,
  PHASER,
  SHIELD,
  SINS,
  SRSCAN,
  SSRADIO,
  TORPED,
  WARP,
  XPORTER,
  type GameState,
} from "./trek.js";

export interface SetupOptions {
  length: number;
  skill: number;
  password: string;
  tournamentCode?: string;
}

export interface SetupDependencies {
  random: Random;
  write(text: string): void;
  seed(seed: number): Random;
  initQuadrant(disableRedCheck: boolean): void;
  shortRangeScan(flag: number): void;
  attack(resting: boolean): void;
}

function tournamentSeed(code: string): number {
  let seed = 0;
  for (let index = 0; index < code.length; index++) {
    seed += code.charCodeAt(index) << index;
  }
  return seed;
}

function configureParameters(
  state: GameState,
  options: SetupOptions,
  initialRandom: Random,
  seed: (value: number) => Random,
): Random {
  // Set length/skill choices and, for tournament play, seed from the code.
  state.Game.length = options.length;
  state.Game.skill = options.skill;
  state.Game.tourn = options.password === "tournament";
  state.Game.passwd = state.Game.tourn
    ? options.tournamentCode ?? ""
    : options.password;
  const random = state.Game.tourn
    ? seed(tournamentSeed(state.Game.passwd))
    : initialRandom;

  state.Param.bases = state.Now.bases =
    options.skill === 6 ? 1 : random.ranf(6 - options.skill) + 2;
  state.Param.time = state.Now.time = 6 * options.length + 2;
  const skill = options.skill;
  const length = options.length;
  let klingons =
    skill * length * 3.5 * (random.franf() + 0.75);
  klingons = Math.trunc(klingons);
  if (klingons < skill * length * 5) {
    klingons = skill * length * 5;
  }
  if (klingons <= skill) klingons = 127;
  state.Param.klings = state.Now.klings = klingons;

  state.Param.energy = state.Ship.energy = 5000;
  state.Param.torped = state.Ship.torped = 10;
  state.Ship.ship = ENTERPRISE;
  state.Ship.shipname = "Enterprise";
  state.Param.shield = state.Ship.shield = 1500;
  state.Param.resource = state.Now.resource =
    state.Param.klings * state.Param.time;
  state.Param.reserves = state.Ship.reserves =
    (6 - skill) * 2;
  state.Param.crew = state.Ship.crew = 387;
  state.Param.brigfree = state.Ship.brigfree = 400;
  state.Ship.shldup = true;
  state.Ship.cond = GREEN;
  state.Ship.warp = 5;
  state.Ship.warp2 = 25;
  state.Ship.warp3 = 125;
  state.Ship.sinsbad = false;
  state.Ship.cloaked = false;
  state.Param.date = state.Now.date =
    (random.ranf(20) + 20) * 100;

  const damageFactor = Math.log(skill + 0.5);
  for (let device = 0; device < NDEV; device++) {
    state.Param.damfac[device] =
      DEVICES[device]!.name.startsWith("*") ? 0 : damageFactor;
  }
  state.Param.damprob[WARP] = 70;
  state.Param.damprob[SRSCAN] = 110;
  state.Param.damprob[LRSCAN] = 110;
  state.Param.damprob[PHASER] = 125;
  state.Param.damprob[TORPED] = 125;
  state.Param.damprob[IMPULSE] = 75;
  state.Param.damprob[SHIELD] = 150;
  state.Param.damprob[COMPUTER] = 20;
  state.Param.damprob[SSRADIO] = 35;
  state.Param.damprob[LIFESUP] = 30;
  state.Param.damprob[SINS] = 20;
  state.Param.damprob[CLOAK] = 50;
  state.Param.damprob[XPORTER] = 80;
  // These probabilities intentionally total exactly 1000.
  const probabilityTotal = state.Param.damprob.reduce(
    (sum, value) => sum + value,
    0,
  );
  if (probabilityTotal !== 1000) {
    throw new Error(`Device probabilities sum to ${probabilityTotal}`);
  }

  state.Param.dockfac = 0.5;
  state.Param.regenfac = Math.max(0, (5 - skill) * 0.05);
  state.Param.warptime = 10;
  state.Param.stopengy = 50;
  state.Param.shupengy = 40;
  state.Param.klingpwr =
    100 + 150 * skill + (skill >= 6 ? 150 : 0);
  state.Param.phasfac = 0.8;
  state.Param.hitfac = 0.5;
  state.Param.klingcrew = 200;
  state.Param.srndrprob = 0.0035;
  state.Param.moveprob[KM_OB] = 45;
  state.Param.movefac[KM_OB] = 0.09;
  state.Param.moveprob[KM_OA] = 40;
  state.Param.movefac[KM_OA] = -0.05;
  state.Param.moveprob[KM_EB] = 40;
  state.Param.movefac[KM_EB] = 0.075;
  state.Param.moveprob[KM_EA] = 25 + 5 * skill;
  state.Param.movefac[KM_EA] = -0.06 * skill;
  state.Param.moveprob[KM_LB] = 0;
  state.Param.movefac[KM_LB] = 0;
  state.Param.moveprob[KM_LA] = 10 + 10 * skill;
  state.Param.movefac[KM_LA] = 0.25;
  state.Param.eventdly[E_SNOVA] = 0.5;
  state.Param.eventdly[E_LRTB] = 25;
  state.Param.eventdly[E_KATSB] = 1;
  state.Param.eventdly[E_KDESB] = 3;
  state.Param.eventdly[E_ISSUE] = 1;
  state.Param.eventdly[E_SNAP] = 0.5;
  state.Param.eventdly[E_ENSLV] = 0.5;
  state.Param.eventdly[E_REPRO] = 2;
  state.Param.navigcrud[0] = 1.5;
  state.Param.navigcrud[1] = 0.75;
  state.Param.cloakenergy = 1000;
  state.Param.energylow = 1000;
  return random;
}

function initializeGalaxy(state: GameState, random: Random): void {
  // Reset every event and schedule the five permanent statistical events.
  for (let index = 0; index < MAXEVENTS; index++) {
    Object.assign(state.Event[index]!, {
      x: 0,
      y: 0,
      date: 1e50,
      evcode: 0,
      systemname: 0,
    });
  }
  state.Now.eventptr.fill(null);
  const eventDependencies = { random, write: () => undefined };
  xsched(
    state,
    E_SNOVA,
    1,
    0,
    0,
    0,
    eventDependencies,
  );
  xsched(
    state,
    E_LRTB,
    state.Param.klings,
    0,
    0,
    0,
    eventDependencies,
  );
  xsched(state, E_KATSB, 1, 0, 0, 0, eventDependencies);
  xsched(state, E_ISSUE, 1, 0, 0, 0, eventDependencies);
  xsched(state, E_SNAP, 1, 0, 0, 0, eventDependencies);
  state.Ship.sectx = random.ranf(NSECTS);
  state.Ship.secty = random.ranf(NSECTS);

  state.Game.killk = state.Game.kills = state.Game.killb = 0;
  state.Game.deaths = state.Game.negenbar = 0;
  state.Game.captives = 0;
  state.Game.killinhab = 0;
  state.Game.helps = 0;
  state.Game.killed = false;
  state.Game.snap = false;
  state.Move.endgame = 0;

  for (let x = 0; x < NQUADS; x++) {
    // Generate stars, black holes, and unscanned quadrant summaries.
    for (let y = 0; y < NQUADS; y++) {
      const stars = random.ranf(9) + 1;
      state.Quad[x]![y] = {
        bases: 0,
        klings: 0,
        scanned: -1,
        stars,
        holes: Math.max(0, random.ranf(3) - Math.trunc(stars / 5)),
        qsystemname: 0,
      };
    }
  }

  for (let system = 1; system < NINHAB; system++) {
    // Select distinct inhabited star systems.
    let x: number;
    let y: number;
    do {
      x = random.ranf(NQUADS);
      y = random.ranf(NQUADS);
    } while (state.Quad[x]![y]!.qsystemname !== 0);
    state.Quad[x]![y]!.qsystemname = system;
  }

  for (let base = 0; base < state.Param.bases; base++) {
    // Position distinct starbases; Enterprise starts at the first.
    let x: number;
    let y: number;
    do {
      x = random.ranf(NQUADS);
      y = random.ranf(NQUADS);
    } while (state.Quad[x]![y]!.bases > 0);
    state.Quad[x]![y]!.bases = 1;
    state.Now.base[base] = { x, y };
    state.Quad[x]![y]!.scanned = 1001;
    if (base === 0) {
      state.Ship.quadx = x;
      state.Ship.quady = y;
    }
  }

  for (let remaining = state.Param.klings; remaining > 0; ) {
    // Distribute Klingons in small groups without exceeding a quadrant limit.
    let group = random.ranf(4) + 1;
    if (group > remaining) group = remaining;
    let x: number;
    let y: number;
    do {
      x = random.ranf(NQUADS);
      y = random.ranf(NQUADS);
    } while (
      state.Quad[x]![y]!.klings + group > MAXKLQUAD
    );
    state.Quad[x]![y]!.klings += group;
    remaining -= group;
  }
}

/**
 * Initialize all game parameters and the galaxy, print the initial summary,
 * populate the starting quadrant, scan it, and permit the opening attack.
 */
export function setup(
  state: GameState,
  options: SetupOptions,
  dependencies: SetupDependencies,
): void {
  const random = configureParameters(
    state,
    options,
    dependencies.random,
    dependencies.seed,
  );
  initializeGalaxy(state, random);

  dependencies.write(`${state.Param.klings} Klingons\n`);
  dependencies.write(
    `${state.Param.bases} starbase${state.Param.bases > 1 ? "s" : ""}`,
  );
  dependencies.write(
    ` at ${state.Now.base[0]!.x},${state.Now.base[0]!.y}`,
  );
  for (let index = 1; index < state.Param.bases; index++) {
    dependencies.write(
      `, ${state.Now.base[index]!.x},${state.Now.base[index]!.y}`,
    );
  }
  dependencies.write(
    `\nIt takes ${state.Param.klingpwr} units to kill a Klingon\n`,
  );
  state.Move.free = false;
  dependencies.initQuadrant(false);
  dependencies.shortRangeScan(1);
  dependencies.attack(false);
}
