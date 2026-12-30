import assert from "node:assert/strict";
import test from "node:test";

import {
  COMPUTER,
  E_ENSLV,
  E_HIDDEN,
  E_KDESB,
  createGameState,
  kalc,
  computer,
  type ComputerDependencies,
} from "../src/index.js";

const dependencies = (
  overrides: Partial<ComputerDependencies> = {},
): ComputerDependencies => ({
  write: () => undefined,
  checkOut: () => false,
  score: () => 0,
  warp: () => undefined,
  ...overrides,
});

test("kalc computes original normalized quadrant course and distance", () => {
  const state = createGameState();
  state.Ship.quadx = 1;
  state.Ship.quady = 2;
  state.Ship.sectx = 0;
  state.Ship.secty = 0;

  assert.deepEqual(kalc(state, 1, 2, 10, 0), {
    course: 180,
    distance: 1,
  });
});

test("computer chart marks ship, unknown, supernova, base, and known scans", () => {
  const state = createGameState();
  state.Quad[0]![1]!.scanned = 1000;
  state.Quad[0]![2]!.scanned = 1001;
  state.Quad[0]![3]!.scanned = 123;
  const output: string[] = [];
  computer(
    state,
    { type: "chart" },
    dependencies({ write: (text) => output.push(text) }),
  );
  const rendered = output.join("");
  assert.ok(rendered.includes("$$$ "));
  assert.ok(rendered.includes("/// "));
  assert.ok(rendered.includes(".1. "));
  assert.ok(rendered.includes("123 "));
  assert.ok(rendered.includes("... "));
});

test("computer trajectory checks scanners and prints each calculation", () => {
  const state = createGameState();
  state.Etc.nkling = 1;
  Object.assign(state.Etc.klingon[0]!, { x: 3, y: 4 });
  const output: string[] = [];
  computer(
    state,
    { type: "trajectory" },
    dependencies({ write: (text) => output.push(text) }),
  );
  assert.match(
    output.join(""),
    /Klingon at 3,4: course \d+  dist \d+\.\d{3}/,
  );

  output.length = 0;
  computer(
    state,
    { type: "trajectory" },
    dependencies({
      checkOut: (device) => device === 1,
      write: (text) => output.push(text),
    }),
  );
  assert.deepEqual(output, []);
});

test("computer calculates costs and rejects negative range", () => {
  const state = createGameState();
  state.Ship.warp = 5;
  state.Param.warptime = 10;
  const output: string[] = [];
  const writer = (text: string) => output.push(text);
  computer(
    state,
    { type: "pheff", range: 1 },
    dependencies({ write: writer }),
  );
  computer(
    state,
    { type: "warpcost", distance: 2 },
    dependencies({ write: writer }),
  );
  computer(
    state,
    { type: "impcost", distance: 1 },
    dependencies({ write: writer }),
  );
  const rendered = output.join("");
  assert.ok(rendered.includes("Phasers are 34% effective"));
  assert.ok(rendered.includes("Warp 5.00 distance 2.00 cost 0.80"));
  assert.ok(rendered.includes("Distance 1.00 cost 10.53 stardates 120 units"));
});

test("computer course supports movement and distress list visibility", () => {
  const state = createGameState();
  let move: [number, number] | undefined;
  computer(
    state,
    {
      type: "course",
      quadrant: { x: 1, y: 1 },
      sector: { x: 2, y: 3 },
      move: true,
    },
    dependencies({
      warp: (course, distance) => {
        move = [course, distance];
      },
    }),
  );
  assert.ok(move);

  state.Event[0]!.evcode = E_KDESB;
  state.Event[0]!.x = 2;
  state.Event[0]!.y = 3;
  state.Event[1]!.evcode = E_HIDDEN | E_ENSLV;
  state.Event[1]!.systemname = 4;
  const output: string[] = [];
  computer(
    state,
    { type: "distresslist" },
    dependencies({ write: (text) => output.push(text) }),
  );
  assert.ok(
    output.join("").includes(
      "Klingon is attacking starbase in quadrant 2,3",
    ),
  );
  assert.ok(!output.join("").includes("Canopus"));
});

test("computer refuses requests while control is unavailable", () => {
  const state = createGameState();
  let checked = 0;
  computer(
    state,
    { type: "score" },
    dependencies({
      checkOut: (device) => {
        checked = device;
        return true;
      },
    }),
  );
  assert.equal(checked, COMPUTER);
});
