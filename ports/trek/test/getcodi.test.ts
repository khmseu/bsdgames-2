import assert from "node:assert/strict";
import test from "node:test";

import { getcodi } from "../src/index.js";

test("getcodi accepts inclusive course boundaries and distance range", () => {
  assert.deepEqual(
    getcodi((prompt) => (prompt === "Course" ? 0 : Number.MIN_VALUE)),
    { course: 0, distance: Number.MIN_VALUE },
  );
  assert.deepEqual(
    getcodi((prompt) => (prompt === "Course" ? 360 : 15)),
    { course: 360, distance: 15 },
  );
});

test("getcodi rejects an invalid course before reading distance", () => {
  const prompts: string[] = [];
  const result = getcodi((prompt) => {
    prompts.push(prompt);
    return prompt === "Course" ? 361 : 1;
  });

  assert.equal(result, undefined);
  assert.deepEqual(prompts, ["Course"]);
});

test("getcodi rejects non-positive or excessive distance", () => {
  for (const distance of [0, -1, 15.01]) {
    assert.equal(
      getcodi((prompt) => (prompt === "Course" ? 90 : distance)),
      undefined,
    );
  }
});

test("getcodi preserves the original NaN comparison behavior", () => {
  const result = getcodi((prompt) =>
    prompt === "Course" ? Number.NaN : Number.NaN,
  );

  assert.ok(result);
  assert.ok(Number.isNaN(result.course));
  assert.ok(Number.isNaN(result.distance));
});
