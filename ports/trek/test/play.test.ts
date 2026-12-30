import assert from "node:assert/strict";
import test from "node:test";

import { createGameState, playTurn, resolveCommand } from "../src/index.js";

test("resolveCommand preserves original abbreviations and arguments", () => {
  assert.equal(resolveCommand("ca")?.value, "capture");
  assert.equal(resolveCommand("capture")?.value, "capture");
  assert.equal(resolveCommand("cloak")?.value2, -1);
  assert.equal(resolveCommand("ram")?.value2, 1);
  assert.equal(resolveCommand("status")?.value2, -1);
  assert.equal(resolveCommand("invalid"), undefined);
});

test("playTurn resets move state then runs command, events, attack, condition", () => {
  const state = createGameState();
  state.Move.free = false;
  state.Move.time = 12;
  state.Move.shldchg = true;
  state.Move.newquad = 2;
  state.Move.resting = true;
  const calls: string[] = [];

  const terminated = playTurn(state, {
    readCommand: () => "do",
    actions: {
      dock: (argument) => {
        assert.equal(argument, undefined);
        calls.push("command");
      },
    },
    events: () => {
      calls.push("events");
      return 0;
    },
    attack: () => {
      calls.push("attack");
    },
    checkCondition: () => {
      calls.push("condition");
    },
    listCommands: () => "",
    invalidCommand: () => assert.fail("unexpected invalid command"),
  });

  assert.equal(state.Move.free, true);
  assert.equal(state.Move.time, 0);
  assert.equal(state.Move.newquad, 0);
  return terminated.then((result) => {
    assert.equal(result, false);
    assert.deepEqual(calls, ["command", "events", "attack", "condition"]);
  });
});
