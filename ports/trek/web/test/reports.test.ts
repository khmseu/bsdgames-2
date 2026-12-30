import assert from "node:assert/strict";
import test from "node:test";

import { statusSegments, stripCommandPrompt } from "../src/reports.js";

test("statusSegments highlights named status words only", () => {
  assert.deepEqual(statusSegments("condition GREEN\ncondition RED\nDOCKED"), [
    { text: "condition " },
    { text: "GREEN", status: "GREEN" },
    { text: "\ncondition " },
    { text: "RED", status: "RED" },
    { text: "\n" },
    { text: "DOCKED", status: "DOCKED" },
  ]);
  assert.deepEqual(statusSegments("greenhouse REDUCED"), [
    { text: "greenhouse REDUCED" },
  ]);
});

test("stripCommandPrompt removes prompt lines and trailing whitespace", () => {
  assert.equal(
    stripCommandPrompt(
      "\nShort range sensor scan\n  stardate 2400.00\nCommand: ",
    ),
    "Short range sensor scan\n  stardate 2400.00",
  );
  assert.equal(stripCommandPrompt("Request: "), "");
});
