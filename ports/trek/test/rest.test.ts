import assert from "node:assert/strict";
import test from "node:test";

import {
  DOCKED,
  E_LRTB,
  createGameState,
  rest,
  type RestDependencies,
} from "../src/index.js";

const dependencies = (
  overrides: Partial<RestDependencies> = {},
): RestDependencies => ({
  confirm: () => true,
  write: () => undefined,
  ...overrides,
});

test("rest ignores non-positive durations", () => {
  const state = createGameState();
  rest(
    state,
    0,
    dependencies({ confirm: () => assert.fail("unexpected prompt") }),
  );
  rest(
    state,
    -1,
    dependencies({ confirm: () => assert.fail("unexpected prompt") }),
  );
  assert.equal(state.Move.resting, false);
});

test("rest requests confirmation for expensive waits and respects refusal", () => {
  const state = createGameState();
  state.Now.time = 10;
  const output: string[] = [];

  rest(
    state,
    7,
    dependencies({
      confirm: () => false,
      write: (text) => output.push(text),
    }),
  );

  assert.deepEqual(output, [
    "Spock: That would take 70% of our remaining time.\n",
  ]);
  assert.equal(state.Move.resting, false);
});

test("rest stops just after an undocked long-range tractor beam", () => {
  const state = createGameState();
  state.Now.date = 100;
  state.Now.time = 100;
  const event = state.Event[0]!;
  event.evcode = E_LRTB;
  event.date = 104;
  state.Now.eventptr[E_LRTB] = event;

  rest(state, 10, dependencies());

  assert.equal(state.Move.time, 4.0001);
  assert.equal(state.Move.free, false);
  assert.equal(state.Move.resting, true);
});

test("docked rest is not bounded by a tractor beam", () => {
  const state = createGameState();
  state.Now.date = 100;
  state.Now.time = 100;
  state.Ship.cond = DOCKED;
  const event = state.Event[0]!;
  event.evcode = E_LRTB;
  event.date = 104;
  state.Now.eventptr[E_LRTB] = event;

  rest(state, 10, dependencies());

  assert.equal(state.Move.time, 10);
});
