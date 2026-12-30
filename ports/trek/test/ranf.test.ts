import assert from "node:assert/strict";
import test from "node:test";

import { MathRandom } from "../src/index.js";

test("ranf preserves the original signed-rand shift and modulo operation", () => {
  const random = new MathRandom(() => 0x12345 / 0x80000000);

  assert.equal(random.ranf(360), (0x12345 >> 5) % 360);
  assert.equal(random.ranf(0), 0);
  assert.equal(random.ranf(-1), 0);
});

test("franf uses the low fifteen random bits and the original divisor", () => {
  const value = 0x7fff_ffff;
  const random = new MathRandom(() => (value + 0.5) / 0x80000000);

  assert.equal(random.franf(), 1);
});
