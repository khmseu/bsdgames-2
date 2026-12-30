import assert from "node:assert/strict";
import test from "node:test";

import {
  ENTERPRISE,
  L_NOTIME,
  QUEENE,
  createGameState,
  lose,
  score,
  win,
} from "../src/index.js";

test("score preserves component calculations, penalties, and win bonus", () => {
  const state = createGameState();
  state.Param.klingpwr = 400;
  state.Param.date = 1000;
  state.Now.date = 1010;
  state.Now.klings = 10;
  state.Game.killk = 10;
  state.Game.skill = 3;
  state.Move.endgame = 1;
  state.Game.killb = 1;
  state.Game.helps = 2;
  state.Game.kills = 3;
  state.Game.killinhab = 1;
  state.Ship.ship = QUEENE;
  state.Game.captives = 4;
  state.Game.deaths = 5;
  const output: string[] = [];

  const total = score(state, (text) => output.push(text));
  assert.equal(total, 679);
  assert.ok(output.join("").includes("Bonus for winning a good game"));
  assert.ok(output.join("").includes("penalty for abandoning ship"));
  assert.ok(output.join("").includes("***  TOTAL"));
});

test("lose marks killed state except for timeout and finishes", () => {
  const state = createGameState();
  const output: string[] = [];
  let finished = 0;
  const dependencies = {
    write: (text: string) => output.push(text),
    pause: () => undefined,
    finish: () => {
      finished++;
      throw new Error("finished");
    },
  };
  assert.throws(() => lose(state, L_NOTIME, dependencies), /finished/);
  assert.equal(state.Game.killed, false);
  assert.equal(state.Move.endgame, -1);
  assert.equal(finished, 1);
  assert.ok(output.join("").includes("You ran out of time"));
});

test("win scores and promotes through the original rank path", () => {
  const state = createGameState();
  state.Ship.ship = ENTERPRISE;
  state.Game.skill = 2;
  state.Game.killk = 10;
  state.Now.klings = 0;
  state.Now.date = 10;
  state.Param.date = 0;
  state.Param.klingpwr = 400;
  const output: string[] = [];
  const dependencies = {
    write: (text: string) => output.push(text),
    pause: () => undefined,
    finish: () => {
      throw new Error("finished");
    },
  };

  assert.throws(() => win(state, dependencies), /finished/);
  assert.equal(state.Move.endgame, 1);
  assert.ok(output.join("").includes("from fair to good"));
});

test("win awards Commodore Emeritus at impossible skill", () => {
  const state = createGameState();
  state.Ship.ship = ENTERPRISE;
  state.Game.skill = 6;
  state.Game.killk = 10;
  state.Now.klings = 0;
  state.Now.date = 10;
  state.Param.date = 0;
  state.Param.klingpwr = 400;
  const output: string[] = [];
  assert.throws(
    () =>
      win(state, {
        write: (text) => output.push(text),
        pause: () => undefined,
        finish: () => {
          throw new Error("finished");
        },
      }),
    /finished/,
  );
  assert.ok(output.join("").includes("Commodore Emeritus"));
});
