/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { nextTick, ref } from "vue";
import { createTranscript } from "../src/transcript.js";

test("transcript retains the entire session and clears for a new one", async () => {
  const screen = ref<HTMLElement>();
  const log = createTranscript(screen);
  const output = "x".repeat(200_001);

  log.append("game start\n");
  log.append(output);
  log.append("\ncommand\n");
  assert.equal(log.transcript.value, `game start\n${output}\ncommand\n`);

  log.clear();
  assert.equal(log.transcript.value, "");
  log.append("new game\n");
  await nextTick();
  assert.equal(log.transcript.value, "new game\n");
});

test("transcript follows only from the bottom and respects pending user scrolls", async () => {
  const viewport = { scrollTop: 298, scrollHeight: 400, clientHeight: 100 };
  const screen = ref(viewport as HTMLElement);
  const log = createTranscript(screen);

  log.append("first");
  log.append("second");
  viewport.scrollHeight = 600;
  await nextTick();
  assert.equal(viewport.scrollTop, 600);

  viewport.scrollTop = 100;
  log.append("while reading");
  viewport.scrollHeight = 700;
  await nextTick();
  assert.equal(viewport.scrollTop, 100);

  viewport.scrollTop = 600;
  log.append("pending scroll");
  viewport.scrollTop = 200;
  viewport.scrollHeight = 800;
  await nextTick();
  assert.equal(viewport.scrollTop, 200);

  viewport.scrollTop = 700;
  log.append("old game");
  log.clear();
  viewport.scrollHeight = 900;
  await nextTick();
  assert.equal(viewport.scrollTop, 700);
});
