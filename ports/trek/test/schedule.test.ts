import assert from "node:assert/strict";
import test from "node:test";

import {
  E_FIXDV,
  E_ISSUE,
  createGameState,
  reschedule,
  schedule,
  unschedule,
  xresched,
  xsched,
  type ScheduleDependencies,
} from "../src/index.js";

const dependencies = (): ScheduleDependencies => ({
  random: {
    franf: () => 0.5,
    ranf: () => 0,
  },
  write: () => undefined,
});

test("schedule uses the first free event slot and updates its pointer", () => {
  const state = createGameState();
  state.Now.date = 1000;
  state.Event[0]!.evcode = E_FIXDV;

  const event = schedule(state, E_ISSUE, 2.5, 3, 4, 5);

  assert.equal(event, state.Event[1]);
  assert.deepEqual(
    {
      x: event.x,
      y: event.y,
      date: event.date,
      evcode: event.evcode,
      systemname: event.systemname,
    },
    { x: 3, y: 4, date: 1002.5, evcode: E_ISSUE, systemname: 5 },
  );
  assert.equal(state.Now.eventptr[E_ISSUE], event);
});

test("schedule throws when every event slot is occupied", () => {
  const state = createGameState();
  for (const event of state.Event) {
    event.evcode = E_ISSUE;
  }

  assert.throws(
    () => schedule(state, E_FIXDV, 1, 0, 0, 2),
    /Cannot schedule event 7 parm 0 0 2/,
  );
});

test("reschedule and unschedule preserve original date semantics", () => {
  const state = createGameState();
  state.Now.date = 500;
  const event = schedule(state, E_FIXDV, 10, 1, 2, 3);

  reschedule(state, event, 7.25);
  assert.equal(event.date, 507.25);

  unschedule(state, event);
  assert.equal(event.evcode, 0);
  assert.equal(event.date, 1e50);
  assert.equal(state.Now.eventptr[E_FIXDV], null);
});

test("xsched and xresched use the original exponential delay", () => {
  const state = createGameState();
  state.Now.date = 100;
  state.Param.time = 40;
  state.Param.eventdly[E_ISSUE] = 0.25;
  const expectedDelay = (-0.25 * 40 * Math.log(0.5)) / 2;
  const scheduler = dependencies();

  const event = xsched(state, E_ISSUE, 2, 1, 2, 3, scheduler);
  assert.ok(Math.abs(event.date - (100 + expectedDelay)) < 1e-12);

  state.Now.date = 200;
  xresched(state, event, E_ISSUE, 2, scheduler);
  assert.ok(Math.abs(event.date - (200 + expectedDelay)) < 1e-12);
});

test("trace output is emitted before scheduling and rescheduling", () => {
  const state = createGameState();
  state.Now.date = 20;
  state.Trace = 1;
  const output: string[] = [];
  const event = schedule(state, E_FIXDV, 3, 1, 2, 4, {
    ...dependencies(),
    write: (text) => output.push(text),
  });
  reschedule(state, event, 5, (text) => output.push(text));

  assert.deepEqual(output, [
    "schedule: type 7 @ 23.00 slot 0 parm 1 2 4\n",
    "reschedule: type 7 parm 1 2 4 @ 25.00\n",
  ]);
});
