/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions
 * are met:
 * 1. Redistributions of source code must retain the above copyright
 *    notice, this list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright
 *    notice, this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the University nor the names of its contributors
 *    may be used to endorse or promote products derived from this software
 *    without specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE REGENTS AND CONTRIBUTORS ``AS IS'' AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
 * ARE DISCLAIMED. IN NO EVENT SHALL THE REGENTS OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS
 * OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION)
 * HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT
 * LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY
 * OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF
 * SUCH DAMAGE.
 */

export const NSECTS = 10;
export const NQUADS = 8;
export const NINHAB = 32;
export const Q_DISTRESSED = 0o200;
export const Q_SYSTEM = 0o77;

/** Sector-map symbols. */
export const EMPTY = ".";
export const STAR = "*";
export const BASE = "#";
export const ENTERPRISE = "E";
export const QUEENE = "Q";
export const KLINGON = "K";
export const INHABIT = "@";
export const HOLE = " ";

/** Device indices and common game constants. */
export const NDEV = 16;
export const WARP = 0;
export const SRSCAN = 1;
export const LRSCAN = 2;
export const PHASER = 3;
export const TORPED = 4;
export const IMPULSE = 5;
export const SHIELD = 6;
export const COMPUTER = 7;
export const SSRADIO = 8;
export const LIFESUP = 9;
export const SINS = 10;
export const CLOAK = 11;
export const XPORTER = 12;
export const SHUTTLE = 13;

/** Pending-event codes and metadata flags. */
export const NEVENTS = 12;
export const E_LRTB = 1;
export const E_KATSB = 2;
export const E_KDESB = 3;
export const E_ISSUE = 4;
export const E_ENSLV = 5;
export const E_REPRO = 6;
export const E_FIXDV = 7;
export const E_ATTACK = 8;
export const E_SNAP = 9;
export const E_SNOVA = 10;
export const E_GHOST = 0o100;
export const E_HIDDEN = 0o200;
export const E_EVENT = 0o77;
export const MAXEVENTS = 25;

/** Maximum local Klingons and ship condition codes. */
export const MAXKLQUAD = 9;
export const GREEN = 0;
export const DOCKED = 1;
export const YELLOW = 2;
export const RED = 3;
export const MAXBASES = 9;
export const MAXDISTR = 5;
export const NBANKS = 6;

/**
 * Klingon movement phases: old quadrant before/after attack, entering
 * quadrant before/after attack, and leaving quadrant before/after attack.
 */
export const KM_OB = 0;
export const KM_OA = 1;
export const KM_EB = 2;
export const KM_EA = 3;
export const KM_LB = 4;
export const KM_LA = 5;

/** Loss-reason codes corresponding to LOSS_MESSAGES. */
export const L_NOTIME = 1;
export const L_NOENGY = 2;
export const L_DSTRYD = 3;
export const L_NEGENB = 4;
export const L_SUICID = 5;
export const L_SNOVA = 6;
export const L_NOLIFE = 7;
export const L_NOHELP = 8;
export const L_TOOFAST = 9;
export const L_STAR = 10;
export const L_DSTRCT = 11;
export const L_CAPTURED = 12;
export const L_NOCREW = 13;
export const xTRACE = 1;

/**
 * Galactic state.  `qsystemname` indexes SYSTEM_NAMES.  Its Q_DISTRESSED bit
 * means that the low Q_SYSTEM bits instead identify an Event whose systemname
 * records the star system.  `scanned` is the displayed chart value: -1 is
 * unknown, 1000 is supernova, and 1001 denotes a known starbase.
 */
export const SYSTEM_NAMES = [
  "ERROR",
  "Talos IV",
  "Rigel III",
  "Deneb VII",
  "Canopus V",
  "Icarus I",
  "Prometheus II",
  "Omega VII",
  "Elysium I",
  "Scalos IV",
  "Procyon IV",
  "Arachnid I",
  "Argo VIII",
  "Triad III",
  "Echo IV",
  "Nimrod III",
  "Nemisis IV",
  "Centarurus I",
  "Kronos III",
  "Spectros V",
  "Beta III",
  "Gamma Tranguli VI",
  "Pyris III",
  "Triachus",
  "Marcus XII",
  "Kaland",
  "Ardana",
  "Stratos",
  "Eden",
  "Arrikis",
  "Epsilon Eridani IV",
  "Exo III",
] as const;

export const DEVICES = [
  { name: "warp drive", person: "Scotty" },
  { name: "S.R. scanners", person: "Scotty" },
  { name: "L.R. scanners", person: "Scotty" },
  { name: "phasers", person: "Sulu" },
  { name: "photon tubes", person: "Sulu" },
  { name: "impulse engines", person: "Scotty" },
  { name: "shield control", person: "Sulu" },
  { name: "computer", person: "Spock" },
  { name: "subspace radio", person: "Uhura" },
  { name: "life support", person: "Scotty" },
  { name: "navigation system", person: "Chekov" },
  { name: "cloaking device", person: "Scotty" },
  { name: "transporter", person: "Scotty" },
  { name: "shuttlecraft", person: "Scotty" },
  { name: "*ERR 14*", person: "Nobody" },
  { name: "*ERR 15*", person: "Nobody" },
] as const;

/**
 * Galaxy-chart state for one quadrant.
 *
 * Most global mutable game state lives in this module. The Node entry point
 * provides runtime dependencies, while every file retains its own local
 * helpers. In the original C version, initialized globals lived separately
 * and file-layout order was serialization-sensitive.
 *
 * `qsystemname` indexes SYSTEM_NAMES. A value with Q_DISTRESSED set instead
 * uses its low Q_SYSTEM bits as an Event index whose `systemname` is the real
 * name. A zero means no live system. `scanned` is the starchart entry: 0..999
 * are displayed directly, -1 means unknown, 1000 means supernova, and 1001 is
 * the special starbase-known/other-unknown value.
 */
export interface Quadrant {
  bases: number;
  klings: number;
  holes: number;
  scanned: number;
  stars: number;
  qsystemname: number;
}

/**
 * One pending event. `systemname` follows the one-based SYSTEM_NAMES index
 * convention. `evcode` stores an E_EVENT base code plus optional E_HIDDEN and
 * E_GHOST flags; zero is unallocated. A distress event's `systemname` remains
 * the reported system even when the quadrant points back to the event slot.
 */
export interface TrekEvent {
  x: number;
  y: number;
  date: number;
  evcode: number;
  systemname: number;
}

/**
 * Event systemname values use the same one-based system-name convention as
 * quadrants.  Hidden and ghost events retain their base event code in E_EVENT:
 * 0 is unallocated, E_HIDDEN is not reportable by a damaged radio, and
 * E_GHOST represents an already-expired distress report.
 */
/** Current per-quadrant Klingon position, power, and navigation distances. */
export interface Klingon {
  x: number;
  y: number;
  power: number;
  dist: number;
  avgdist: number;
  srndreq: number;
}

export interface Coordinate {
  x: number;
  y: number;
}

/** Mutable ship status, position, resources, equipment, and condition. */
export interface ShipState {
  warp: number;
  warp2: number;
  warp3: number;
  shldup: boolean;
  cloaked: boolean;
  energy: number;
  shield: number;
  reserves: number;
  crew: number;
  brigfree: number;
  torped: number;
  cloakgood: boolean;
  quadx: number;
  quady: number;
  sectx: number;
  secty: number;
  cond: number;
  /** The SINS works, but has not yet been calibrated to a starbase. */
  sinsbad: boolean;
  shipname: string;
  ship: string;
  distressed: number;
}

/** Scoring and player choices retained for the life of the current game. */
export interface GameCounters {
  killk: number;
  deaths: number;
  negenbar: number;
  killb: number;
  kills: number;
  skill: number;
  length: number;
  killed: boolean;
  killinhab: number;
  tourn: boolean;
  passwd: string;
  snap: boolean;
  helps: number;
  captives: number;
}

/** Per-command timing and flags consumed by events and attacks. */
export interface MoveState {
  free: boolean;
  endgame: number;
  shldchg: boolean;
  newquad: number;
  resting: boolean;
  time: number;
}

/** Baselines and tuning factors used by movement, damage, and event logic. */
export interface Parameters {
  bases: number;
  klings: number;
  date: number;
  time: number;
  resource: number;
  energy: number;
  shield: number;
  reserves: number;
  crew: number;
  brigfree: number;
  torped: number;
  damfac: number[];
  dockfac: number;
  regenfac: number;
  stopengy: number;
  shupengy: number;
  klingpwr: number;
  warptime: number;
  phasfac: number;
  moveprob: number[];
  movefac: number[];
  eventdly: number[];
  navigcrud: number[];
  cloakenergy: number;
  /** Device damage probabilities. Their sum must be 1000. */
  damprob: number[];
  hitfac: number;
  klingcrew: number;
  srndrprob: number;
  energylow: number;
}

/** Live game totals, event references, and known starbase coordinates. */
export interface CurrentState {
  bases: number;
  klings: number;
  date: number;
  time: number;
  resource: number;
  distressed: number;
  /**
   * The latest scheduled event for each event type, or null when none is
   * scheduled. Event code consumers must not assume every entry is live.
   */
  eventptr: Array<TrekEvent | null>;
  base: Coordinate[];
}

/** Auxiliary lists and flags, including time-portal rollback state. */
export interface OtherState {
  klingon: Klingon[];
  nkling: number;
  fast: boolean;
  starbase: Coordinate;
  /** Structured equivalent of the original Quad/Event/Now time-warp snapshot. */
  snapshot: WarpSnapshot | null;
  statreport: boolean;
}

export interface WarpSnapshot {
  Quad: Quadrant[][];
  Event: TrekEvent[];
  Now: Omit<CurrentState, "eventptr"> & {
    eventptr: Array<number | null>;
  };
}

/** Complete portable equivalent of trek's original global state. */
export interface GameState {
  Quad: Quadrant[][];
  Sect: string[][];
  Event: TrekEvent[];
  Ship: ShipState;
  Game: GameCounters;
  Move: MoveState;
  Param: Parameters;
  Now: CurrentState;
  Etc: OtherState;
  Trace: number;
}

const quadrant = (): Quadrant => ({
  bases: 0,
  klings: 0,
  holes: 0,
  scanned: -1,
  stars: 0,
  qsystemname: 0,
});

const event = (): TrekEvent => ({
  x: 0,
  y: 0,
  date: 1e50,
  evcode: 0,
  systemname: 0,
});

const klingon = (): Klingon => ({
  x: 0,
  y: 0,
  power: 0,
  dist: 0,
  avgdist: 0,
  srndreq: 0,
});

/** Build an independent, zero-initialized state for a new game or test. */
export function createGameState(): GameState {
  return {
    Quad: Array.from({ length: NQUADS }, () =>
      Array.from({ length: NQUADS }, quadrant),
    ),
    Sect: Array.from({ length: NSECTS }, () =>
      Array.from({ length: NSECTS }, () => EMPTY),
    ),
    Event: Array.from({ length: MAXEVENTS }, event),
    Ship: {
      warp: 0,
      warp2: 0,
      warp3: 0,
      shldup: false,
      cloaked: false,
      energy: 0,
      shield: 0,
      reserves: 0,
      crew: 0,
      brigfree: 0,
      torped: 0,
      cloakgood: false,
      quadx: 0,
      quady: 0,
      sectx: 0,
      secty: 0,
      cond: GREEN,
      sinsbad: false,
      shipname: "Enterprise",
      ship: ENTERPRISE,
      distressed: 0,
    },
    Game: {
      killk: 0,
      deaths: 0,
      negenbar: 0,
      killb: 0,
      kills: 0,
      skill: 0,
      length: 0,
      killed: false,
      killinhab: 0,
      tourn: false,
      passwd: "",
      snap: false,
      helps: 0,
      captives: 0,
    },
    Move: {
      free: false,
      endgame: 0,
      shldchg: false,
      newquad: 0,
      resting: false,
      time: 0,
    },
    Param: {
      bases: 0,
      klings: 0,
      date: 0,
      time: 0,
      resource: 0,
      energy: 0,
      shield: 0,
      reserves: 0,
      crew: 0,
      brigfree: 0,
      torped: 0,
      damfac: Array<number>(NDEV).fill(0),
      dockfac: 0,
      regenfac: 0,
      stopengy: 0,
      shupengy: 0,
      klingpwr: 0,
      warptime: 0,
      phasfac: 0,
      moveprob: Array<number>(6).fill(0),
      movefac: Array<number>(6).fill(0),
      eventdly: Array<number>(NEVENTS).fill(0),
      navigcrud: Array<number>(2).fill(0),
      cloakenergy: 0,
      damprob: Array<number>(NDEV).fill(0),
      hitfac: 0,
      klingcrew: 0,
      srndrprob: 0,
      energylow: 0,
    },
    Now: {
      bases: 0,
      klings: 0,
      date: 0,
      time: 0,
      resource: 0,
      distressed: 0,
      eventptr: Array<TrekEvent | null>(NEVENTS).fill(null),
      base: Array.from({ length: MAXBASES }, () => ({ x: 0, y: 0 })),
    },
    Etc: {
      klingon: Array.from({ length: MAXKLQUAD }, klingon),
      nkling: 0,
      fast: false,
      starbase: { x: 0, y: 0 },
      snapshot: null,
      statreport: false,
    },
    Trace: 0,
  };
}
