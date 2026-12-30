#!/usr/bin/env node
/*
 * Copyright (c) 1980, 1993
 *     The Regents of the University of California.  All rights reserved.
 * See LICENSE for the BSD-3-Clause license terms.
 */

import { createInterface, type Interface } from "node:readline";
import { stdin, stdout } from "node:process";

import { abandon } from "./abandon.js";
import { attack } from "./attack.js";
import { autover } from "./autover.js";
import { capture } from "./capture.js";
import { checkcond } from "./checkcond.js";
import { checkOut } from "./checkOut.js";
import { computer, type ComputerRequest } from "./computer.js";
import { compkldist } from "./compkl.js";
import { damage } from "./damage.js";
import { damaged } from "./damaged.js";
import { dcrept } from "./dcrept.js";
import { destruct } from "./destruct.js";
import { dock, undock } from "./dock.js";
import { dumpgame, restartgame } from "./dumpgame.js";
import { dumpme } from "./dumpme.js";
import { dumpssradio } from "./dumpssradio.js";
import { events } from "./events.js";
import {
  getcodpar,
  getfltpar,
  getintpar,
  getynpar,
  splitParameters,
} from "./getpar.js";
import { help } from "./help.js";
import { impulse } from "./impulse.js";
import { initquad, sector } from "./initquad.js";
import { killb, killd, killk, kills } from "./kill.js";
import { klmove } from "./klmove.js";
import { lose } from "./lose.js";
import { lrscan } from "./lrscan.js";
import { move } from "./move.js";
import { nova } from "./nova.js";
import { out } from "./out.js";
import { phaser, type PhaserBank } from "./phaser.js";
import { COMMAND_TABLE, playTurn } from "./play.js";
import { ram } from "./ram.js";
import { MathRandom, type Random } from "./ranf.js";
import { rest } from "./rest.js";
import { score } from "./score.js";
import { setwarp } from "./setwarp.js";
import { setup } from "./setup.js";
import { shield } from "./shield.js";
import { snova } from "./snova.js";
import { srscan } from "./srscan.js";
import { systemname } from "./systemname.js";
import { torped } from "./torped.js";
import {
  CLOAK,
  ENTERPRISE,
  L_DSTRYD,
  type GameState,
  createGameState,
} from "./trek.js";
import { visual } from "./visual.js";
import { warp } from "./warp.js";
import { win } from "./win.js";

class GameFinished extends Error {
  /** Collect piped or interactive lines without losing already-buffered input. */
  constructor() {
    super("game finished");
  }
}

/**
 * Node terminal adapter for the original main/setup/play flow.  Random access,
 * prompting, and game-end control flow are dependencies at this boundary;
 * individual game modules remain deterministic and testable.
 */
class Runtime {
  private state: GameState = createGameState();
  private random: Random = new MathRandom();
  private pending: string[] = [];
  private terminating = false;
  private readonly terminal: Interface;
  private readonly lines: string[] = [];
  private lineWaiter: ((line: string) => void) | undefined;

  constructor() {
    this.terminal = createInterface({ input: stdin, output: stdout });
    this.terminal.on("line", (line) => {
      if (this.lineWaiter) {
        const waiter = this.lineWaiter;
        this.lineWaiter = undefined;
        waiter(line);
      } else {
        this.lines.push(line);
      }
    });
  }

  write = (text: string): void => {
    stdout.write(text);
  };

  /** Read one token stream, preserving command parameters for later prompts. */
  private async prompt(label: string): Promise<string> {
    if (this.pending.length > 0) return this.pending.shift()!;
    stdout.write(`${label}: `);
    if (this.lines.length > 0) return this.lines.shift()!;
    return new Promise<string>((resolve) => {
      this.lineWaiter = resolve;
    });
  }

  private async integer(label: string): Promise<number | undefined> {
    const value = getintpar(await this.prompt(label));
    if (value === undefined)
      this.write("invalid input; please enter an integer\n");
    return value;
  }

  private async floating(label: string): Promise<number | undefined> {
    const value = getfltpar(await this.prompt(label));
    if (value === undefined)
      this.write("invalid input; please enter a number\n");
    return value;
  }

  private async setupLength(): Promise<number | undefined> {
    while (true) {
      const input = (
        await this.prompt("What length game (1/2/4)")
      ).toLowerCase();
      if (input === "?") {
        this.write("short medium long restart\n");
        continue;
      }
      const numeric = getintpar(input);
      if (numeric !== undefined && [1, 2, 4].includes(numeric)) return numeric;
      const match = getcodpar(input, [
        { abbreviation: "s", full: "hort", value: 1 },
        { abbreviation: "m", full: "edium", value: 2 },
        { abbreviation: "l", full: "ong", value: 4 },
      ]);
      if (match) return match.value;
      this.write("invalid input; ? for valid inputs\n");
    }
  }

  private async setupSkill(): Promise<number | undefined> {
    while (true) {
      const input = (await this.prompt("What skill game (1-6)")).toLowerCase();
      if (input === "?") {
        this.write("novice fair good expert commodore impossible\n");
        continue;
      }
      const numeric = getintpar(input);
      if (numeric !== undefined && numeric >= 1 && numeric <= 6) return numeric;
      const match = getcodpar(input, [
        { abbreviation: "n", full: "ovice", value: 1 },
        { abbreviation: "f", full: "air", value: 2 },
        { abbreviation: "g", full: "ood", value: 3 },
        { abbreviation: "e", full: "xpert", value: 4 },
        { abbreviation: "c", full: "ommodore", value: 5 },
        { abbreviation: "i", full: "mpossible", value: 6 },
      ]);
      if (match) return match.value;
      this.write("invalid input; ? for valid inputs\n");
    }
  }

  private async yesNo(label: string): Promise<boolean> {
    while (true) {
      const input = (await this.prompt(label)).toLowerCase();
      if (input === "?") {
        this.write("yes no\n");
        continue;
      }
      const answer = getynpar(input);
      if (answer !== undefined) return answer;
      this.write("invalid input; ? for valid inputs\n");
    }
  }

  private damaged = (device: number) => damaged(this.state, device);
  private out = (device: number) => out(device, this.write);
  private checkOut = (device: number) =>
    checkOut(this.state, device, this.write);
  private finish = (): never => {
    throw new GameFinished();
  };
  private lose = (reason: number): never =>
    lose(this.state, reason, {
      write: this.write,
      pause: () => undefined,
      finish: this.finish,
    });
  private win = (): never =>
    win(this.state, {
      write: this.write,
      pause: () => undefined,
      finish: this.finish,
    });
  private compkl = (newQuadrant: boolean) =>
    compkldist(this.state, newQuadrant);
  private killK = (x: number, y: number) =>
    killk(this.state, x, y, { write: this.write, win: this.win });
  private killB = (x: number, y: number) =>
    killb(this.state, x, y, {
      write: this.write,
      damaged: this.damaged,
      undock: () => undock(this.state, this.write),
    });
  private killSystem = (x: number, y: number, flag: number) =>
    kills(this.state, x, y, flag, {
      write: this.write,
      systemname: (qx, qy) => systemname(this.state, this.state.Quad[qx]![qy]!),
    });
  private dumpRadio = () =>
    dumpssradio(
      this.state,
      (quadrant) => systemname(this.state, quadrant),
      this.write,
    );
  private sector = () => sector(this.state, this.random);
  private initquad = (disable: boolean) =>
    initquad(this.state, disable, {
      random: this.random,
      write: this.write,
      damaged: this.damaged,
      shield: (setting) =>
        shield(this.state, setting, {
          damaged: this.damaged,
          out: this.out,
          hasInlineSetting: () => false,
          readSetting: () => true,
          confirm: () => true,
          write: this.write,
        }),
    });
  private dock = () =>
    dock(this.state, {
      write: this.write,
      dumpSubspaceRadio: this.dumpRadio,
    });
  private damage = (device: number, amount: number) =>
    damage(this.state, device, amount, { write: this.write });
  private klmove = (flag: number) =>
    klmove(this.state, flag, {
      random: this.random,
      write: this.write,
      damaged: this.damaged,
    });
  private attack = (resting = false) =>
    attack(this.state, resting, {
      random: this.random,
      write: this.write,
      damaged: this.damaged,
      damage: this.damage,
      klmove: this.klmove,
      lose: this.lose,
    });
  private ram = (x: number, y: number) =>
    ram(this.state, x, y, {
      random: this.random,
      write: this.write,
      pause: () => undefined,
      lose: this.lose,
      killKlingon: this.killK,
      killBase: this.killB,
      damaged: this.damaged,
      damage: this.damage,
    });
  private dump = (blackHole: boolean) =>
    dumpme(this.state, blackHole, {
      random: this.random,
      write: this.write,
      events: (finalize) => this.events(finalize),
    });
  private supernova = (x: number, y: number) =>
    snova(this.state, x, y, {
      random: this.random,
      write: this.write,
      pause: () => undefined,
      damaged: this.damaged,
      lose: this.lose,
      killBase: this.killB,
      killDistress: (qx, qy, inform) =>
        killd(this.state, qx, qy, inform, this.write),
      win: this.win,
    });
  private nova = (x: number, y: number) =>
    nova(this.state, x, y, {
      random: this.random,
      write: this.write,
      supernova: this.supernova,
      killKlingon: this.killK,
      killSystem: this.killSystem,
      killBase: this.killB,
      lose: this.lose,
    });
  private move = (flag: number, course: number, time: number, speed: number) =>
    move(this.state, flag, course, time, speed, {
      random: this.random,
      write: this.write,
      damaged: this.damaged,
      compKlingonDistance: this.compkl,
      attack: this.attack,
      checkCondition: () =>
        checkcond(this.state, {
          lose: this.lose,
          autover: this.autover,
          killDistress: (x, y, inform) =>
            killd(this.state, x, y, inform, this.write),
        }),
      dump: this.dump,
      lose: this.lose,
      initQuadrant: this.initquad,
      ram: this.ram,
    });
  private warp = (flag: number, course: number, distance: number) =>
    warp(this.state, flag, course, distance, {
      random: this.random,
      write: this.write,
      damaged: this.damaged,
      out: this.out,
      confirm: () => true,
      damage: this.damage,
      move: this.move,
      lose: this.lose,
      pause: () => undefined,
    });
  private autover = () =>
    autover(this.state, {
      random: this.random,
      write: this.write,
      warp: this.warp,
      attack: () => this.attack(false),
    });
  private events = (warpTime = false) =>
    events(this.state, warpTime, {
      random: this.random,
      write: this.write,
      confirmRestCancel: () => true,
      lose: this.lose,
      supernova: this.supernova,
      initQuadrant: this.initquad,
      damaged: this.damaged,
      killBase: this.killB,
      attack: this.attack,
      sector: this.sector,
      compKlingonDistance: this.compkl,
      dumpSubspaceRadio: this.dumpRadio,
    });

  private async courseDistance() {
    const course = await this.integer("Course");
    if (course === undefined || course < 0 || course > 360) return undefined;
    const distance = await this.floating("Distance");
    if (distance === undefined || distance <= 0 || distance > 15)
      return undefined;
    return { course, distance };
  }

  private async commandMove(flag: unknown): Promise<void> {
    const request = await this.courseDistance();
    if (request) this.warp(Number(flag), request.course, request.distance);
  }

  private async commandImpulse(): Promise<void> {
    const request = await this.courseDistance();
    if (!request) return;
    impulse(this.state, {
      damaged: this.damaged,
      out: this.out,
      readCourseDistance: () => request,
      confirm: () => true,
      move: (course, time, speed) => this.move(0, course, time, speed),
      write: this.write,
    });
  }

  private async commandDestruct(): Promise<void> {
    if (this.damaged(7)) {
      this.out(7);
      return;
    }
    const password = await this.prompt("Enter password verification");
    destruct(this.state, {
      damaged: this.damaged,
      out: this.out,
      write: this.write,
      pause: () => undefined,
      password: () => password,
      killKlingon: this.killK,
      lose: this.lose,
    });
  }

  private async commandTorpedo(): Promise<void> {
    const course = await this.integer("Torpedo course");
    if (course === undefined) return;
    let burstRequested = false;
    let burstAngle: number | undefined;
    if (this.state.Ship.torped >= 3) {
      burstRequested = await this.yesNo("Do you want a burst");
      if (burstRequested) burstAngle = await this.integer("burst angle");
    }
    torped(
      this.state,
      { course, burstRequested, burstAngle },
      {
        random: this.random,
        write: this.write,
        checkOut: this.checkOut,
        damaged: this.damaged,
        damage: this.damage,
        killKlingon: this.killK,
        killSystem: this.killSystem,
        killBase: this.killB,
        nova: this.nova,
      },
    );
  }

  private async commandPhaser(): Promise<void> {
    let mode: "manual" | "automatic" | undefined;
    while (mode === undefined) {
      const input = (await this.prompt("Manual or automatic")).toLowerCase();
      if (input === "?") {
        this.write("manual automatic\n");
        continue;
      }
      mode = getcodpar(input, [
        { abbreviation: "m", full: "anual", value: "manual" as const },
        { abbreviation: "a", full: "utomatic", value: "automatic" as const },
      ])?.value;
      if (mode === undefined) this.write("invalid input; ? for valid inputs\n");
    }
    if (mode === "automatic") {
      const units = await this.integer("Units to fire");
      if (units !== undefined) {
        phaser(this.state, { mode, units }, this.phaserDependencies());
      }
      return;
    }
    const banks: PhaserBank[] = [];
    for (let index = 0; index < 6; index++) {
      this.write(
        `${this.state.Ship.energy} units available\n\nBank ${index}:\n`,
      );
      const units = await this.integer("units");
      if (units === undefined || units === 0) break;
      const course = await this.integer("course");
      const spread = await this.floating("spread");
      if (course === undefined || spread === undefined) return;
      banks.push({ units, angle: course, spread });
    }
    phaser(this.state, { mode: "manual", banks }, this.phaserDependencies());
  }

  private phaserDependencies() {
    return {
      random: this.random,
      write: this.write,
      damaged: this.damaged,
      out: this.out,
      killKlingon: this.killK,
      skipLine: () => undefined,
    };
  }

  /** Parse and execute one original computer-request session. */
  private async commandComputer(): Promise<void> {
    const computerRequests = [
      { abbreviation: "ch", full: "art", value: "chart" },
      { abbreviation: "t", full: "rajectory", value: "trajectory" },
      { abbreviation: "c", full: "ourse", value: "course" },
      { abbreviation: "m", full: "ove", value: "move" },
      { abbreviation: "s", full: "core", value: "score" },
      { abbreviation: "p", full: "heff", value: "pheff" },
      { abbreviation: "w", full: "arpcost", value: "warpcost" },
      { abbreviation: "i", full: "mpcost", value: "impcost" },
      { abbreviation: "d", full: "istresslist", value: "distresslist" },
    ] as const;

    while (true) {
      const type = (await this.prompt("Request")).toLowerCase();
      if (type === "?") {
        this.write(
          "chart trajectory course move score pheff warpcost impcost distresslist\n",
        );
        continue;
      }
      const requestName = getcodpar(type, computerRequests)?.value;
      let request: ComputerRequest | undefined;
      switch (requestName) {
        case "chart":
          request = { type: "chart" };
          break;
        case "trajectory":
          request = { type: "trajectory" };
          break;
        case "score":
          request = { type: "score" };
          break;
        case "distresslist":
          request = { type: "distresslist" };
          break;
        case "pheff": {
          const range = await this.floating("range");
          if (range !== undefined) request = { type: "pheff", range };
          break;
        }
        case "warpcost": {
          const distance = await this.floating("distance");
          const factor = await this.floating("warp factor");
          if (distance !== undefined)
            request = { type: "warpcost", distance, warp: factor };
          break;
        }
        case "impcost": {
          const distance = await this.floating("distance");
          if (distance !== undefined) request = { type: "impcost", distance };
          break;
        }
        case "course":
        case "move": {
          const quadrantX = await this.integer("Quadrant");
          const quadrantY = await this.integer("q-y");
          const sectorX = await this.integer("Sector");
          const sectorY = await this.integer("s-y");
          if (
            [quadrantX, quadrantY, sectorX, sectorY].every(
              (value) => value !== undefined,
            )
          ) {
            request = {
              type: "course",
              quadrant: { x: quadrantX!, y: quadrantY! },
              sector: { x: sectorX!, y: sectorY! },
              move: type === "move",
            };
          }
          break;
        }
        default:
          this.write("invalid input; ? for valid inputs\n");
          continue;
      }
      if (request) {
        computer(this.state, request, {
          write: this.write,
          checkOut: this.checkOut,
          score: () => score(this.state, this.write),
          warp: (course, distance) => this.warp(-1, course, distance),
        });
      }
      break;
    }
  }

  /** Bind the original command table to the integrated game operations. */
  private async actions() {
    return {
      abandon: () =>
        abandon(this.state, {
          random: this.random,
          write: this.write,
          damaged: this.damaged,
          out: this.out,
          lose: this.lose,
          initQuadrant: this.initquad,
          dock: this.dock,
          compKlingonDistance: this.compkl,
          systemname: () =>
            systemname(
              this.state,
              this.state.Quad[this.state.Ship.quadx]![this.state.Ship.quady]!,
            ),
        }),
      capture: () =>
        capture(this.state, {
          random: this.random,
          write: this.write,
          damaged: this.damaged,
          out: this.out,
          killKlingon: this.killK,
        }),
      cloak: (argument: unknown) =>
        shield(this.state, Number(argument), this.shieldDependencies()),
      computer: () => this.commandComputer(),
      damages: () => dcrept(this.state, this.write),
      destruct: () => this.commandDestruct(),
      dock: this.dock,
      help: () =>
        help(this.state, {
          random: this.random,
          write: this.write,
          pause: () => undefined,
          damaged: this.damaged,
          out: this.out,
          initQuadrant: this.initquad,
          dock: this.dock,
          compKlingonDistance: this.compkl,
          lose: this.lose,
        }),
      impulse: () => this.commandImpulse(),
      lrscan: () => lrscan(this.state, this.checkOut, this.write),
      move: (flag: unknown) => this.commandMove(flag),
      phaser: () => this.commandPhaser(),
      dump: async () => {
        await dumpgame(this.state);
      },
      rest: async () => {
        const duration = await this.floating("How long");
        if (duration !== undefined) {
          rest(this.state, duration, {
            confirm: () => true,
            write: this.write,
          });
        }
      },
      shield: () => this.commandShield(),
      srscan: (argument: unknown) =>
        srscan(this.state, Number(argument), {
          checkOut: this.checkOut,
          damaged: this.damaged,
          confirm: () => true,
          hasInlineSetting: () => false,
          lengthName: () => "",
          skillName: () => "",
          systemname: (quadrant) => systemname(this.state, quadrant),
          write: this.write,
        }),
      terminate: () => {
        this.terminating = true;
      },
      torpedo: () => this.commandTorpedo(),
      undock: () => undock(this.state, this.write),
      visual: async () => {
        const direction = await this.integer("direction");
        if (direction !== undefined) visual(this.state, direction, this.write);
      },
      setwarp: async () => {
        const factor = await this.floating("Warp factor");
        if (factor !== undefined) setwarp(this.state, factor, this.write);
      },
    };
  }

  private async commandShield(): Promise<void> {
    let setting: boolean | undefined;
    const inline = this.pending.shift();
    if (inline !== undefined) {
      if (inline === "?") {
        this.write("up down\n");
      } else {
        setting = getcodpar(inline.toLowerCase(), [
          { abbreviation: "u", full: "p", value: true },
          { abbreviation: "d", full: "own", value: false },
        ])?.value;
        if (setting !== undefined) {
          const resolvedSetting = setting;
          shield(this.state, 0, {
            ...this.shieldDependencies(),
            hasInlineSetting: () => true,
            readSetting: () => resolvedSetting,
          });
          return;
        }
        this.write("invalid input; ? for valid inputs\n");
      }
    }

    while (setting === undefined) {
      const input = (await this.prompt("Up or down")).toLowerCase();
      if (input === "?") {
        this.write("up down\n");
        continue;
      }
      setting = getcodpar(input, [
        { abbreviation: "u", full: "p", value: true },
        { abbreviation: "d", full: "own", value: false },
      ])?.value;
      if (setting === undefined)
        this.write("invalid input; ? for valid inputs\n");
    }
    if (setting === undefined) return;
    const resolvedSetting = setting;
    shield(this.state, 0, {
      ...this.shieldDependencies(),
      hasInlineSetting: () => true,
      readSetting: () => resolvedSetting,
    });
  }

  private shieldDependencies() {
    return {
      damaged: this.damaged,
      out: this.out,
      hasInlineSetting: () => false,
      readSetting: () => true,
      confirm: () => true,
      write: this.write,
    };
  }

  private startState(): void {
    this.state = createGameState();
    this.state.Ship.shipname = "Enterprise";
    this.state.Ship.ship = ENTERPRISE;
  }

  /** Run the startup banner, repeated setup/play loops, and another-game prompt. */
  async run(): Promise<void> {
    let fast = false;
    for (const argument of process.argv.slice(2)) {
      if (argument === "-f") fast = true;
      if (argument === "-s") fast = false;
      if (!argument.startsWith("-")) {
        this.write(`Invalid option: ${argument}\n`);
      }
    }
    this.write(
      "\n   * * *   S T A R   T R E K   * * *\n\nPress return to continue.\n",
    );
    stdout.write("");
    if (this.lines.length > 0) this.lines.shift()!;
    else {
      await new Promise<string>((resolve) => {
        this.lineWaiter = resolve;
      });
    }
    while (true) {
      this.startState();
      this.state.Etc.fast = fast;
      const restored = await this.yesNo("Restart previous game");
      if (restored) {
        const saved = await restartgame();
        if (saved) this.state = saved;
        else this.write("cannot restart\n");
      }
      if (!restored || this.state.Param.klings === 0) {
        const length = await this.setupLength();
        const skill = await this.setupSkill();
        const password = await this.prompt("Enter a password");
        if (
          length === undefined ||
          skill === undefined ||
          ![1, 2, 4].includes(length) ||
          skill < 1 ||
          skill > 6
        ) {
          this.write("invalid setup\n");
          continue;
        }
        const tournamentCode =
          password === "tournament"
            ? await this.prompt("Enter tournament code")
            : undefined;
        setup(
          this.state,
          { length, skill, password, tournamentCode },
          {
            random: this.random,
            write: this.write,
            seed: () => this.random,
            initQuadrant: this.initquad,
            shortRangeScan: (flag) =>
              srscan(this.state, flag, {
                checkOut: this.checkOut,
                damaged: this.damaged,
                confirm: () => true,
                hasInlineSetting: () => false,
                lengthName: () => "",
                skillName: () => "",
                systemname: (quadrant) => systemname(this.state, quadrant),
                write: this.write,
              }),
            attack: this.attack,
          },
        );
      }
      const actions = await this.actions();
      try {
        while (!this.terminating) {
          stdout.write("\nCommand: ");
          const line =
            this.lines.length > 0
              ? this.lines.shift()!
              : await new Promise<string>((resolve) => {
                  this.lineWaiter = resolve;
                });
          this.pending = splitParameters(line);
          const command = this.pending.shift() ?? "";
          await playTurn(this.state, {
            readCommand: () => command,
            actions,
            events: this.events,
            attack: () => this.attack(false),
            checkCondition: () =>
              checkcond(this.state, {
                lose: this.lose,
                autover: this.autover,
                killDistress: (x, y, inform) =>
                  killd(this.state, x, y, inform, this.write),
              }),
            listCommands: () =>
              COMMAND_TABLE.map(
                (entry) => `${entry.abbreviation}${entry.full}`,
              ).join(" "),
            invalidCommand: (value) =>
              this.write(
                value.includes(" ")
                  ? `${value}\n`
                  : `invalid input; ? for valid inputs\n`,
              ),
          });
        }
      } catch (error) {
        if (!(error instanceof GameFinished)) throw error;
      }
      this.terminating = false;
      if (!(await this.yesNo("Another game"))) break;
    }
    this.terminal.close();
  }
}

/** Start the package's Node terminal entry point. */
export async function main(): Promise<void> {
  await new Runtime().run();
}

if (
  process.argv[1]?.endsWith("main.js") ||
  process.argv[1]?.endsWith("main.ts")
) {
  await main();
}
