import assert from "node:assert/strict";
import { once } from "node:events";
import { get } from "node:http";
import { test } from "node:test";
import type { AddressInfo } from "node:net";
import { WebSocket } from "ws";
import { createTrekServer } from "../server/index.js";

test("local UI bridges a real Trek session and rejects other origins and sessions", async (t) => {
  const server = createTrekServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = (server.address() as AddressInfo).port;
  const origin = `http://127.0.0.1:${port}`;
  const url = `ws://127.0.0.1:${port}/game`;
  const clients: WebSocket[] = [];
  t.after(
    () =>
      new Promise<void>((resolve, reject) => {
        for (const client of clients) client.terminate();
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  );

  const page = await fetch(origin);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Trek \| Command Console/);
  const forbidden = await new Promise<number | undefined>((resolve, reject) => {
    get(origin, { headers: { Host: "attacker.example" } }, (response) => {
      response.resume();
      resolve(response.statusCode);
    }).on("error", reject);
  });
  assert.equal(forbidden, 403);

  const rejected = new WebSocket(url, { origin: "http://attacker.example" });
  const [rejection] = await once(rejected, "error");
  assert.match((rejection as Error).message, /403/);

  const client = new WebSocket(url, { origin });
  clients.push(client);
  let transcript = "";
  let wake: (() => void) | undefined;
  client.on("message", (raw) => {
    const message = JSON.parse(raw.toString()) as {
      type: string;
      text?: string;
    };
    if (message.type === "output") transcript += message.text;
    wake?.();
  });
  await once(client, "open");
  async function waitFor(text: string, start = 0) {
    const timeout = setTimeout(() => wake?.(), 5000);
    const deadline = Date.now() + 5000;
    try {
      while (!transcript.slice(start).includes(text) && Date.now() < deadline) {
        await new Promise<void>((resolve) => {
          wake = resolve;
        });
        wake = undefined;
      }
      assert.ok(
        transcript.slice(start).includes(text),
        `Missing "${text}" in: ${transcript}`,
      );
    } finally {
      clearTimeout(timeout);
    }
  }
  function send(input: string) {
    client.send(JSON.stringify({ input }));
  }

  await waitFor("Press return to continue.");
  const second = new WebSocket(url, { origin });
  clients.push(second);
  const [secondMessage] = await once(second, "message");
  assert.match(secondMessage.toString(), /Another game is already open/);
  second.terminate();

  send("");
  await waitFor("Restart previous game:");
  send("?");
  await waitFor("yes no", 0);
  send("no");
  await waitFor("What length game (1/2/4):");
  send("?");
  await waitFor("short medium long restart", 0);
  send("short");
  await waitFor("What skill game (1-6):");
  send("?");
  await waitFor("novice fair good expert commodore impossible", 0);
  send("novice");
  await waitFor("Enter a password:");
  send("test");
  await waitFor("Command:");
  let start = transcript.length;
  send("?");
  await waitFor("abandon", start);
  await waitFor("Command:", start);
  start = transcript.length;
  send("computer");
  await waitFor("Request:", start);
  start = transcript.length;
  send("?");
  await waitFor(
    "chart trajectory course move score pheff warpcost impcost distresslist",
    start,
  );
  await waitFor("Request:", start);
  start = transcript.length;
  send("nonsense");
  await waitFor("invalid input; ? for valid inputs", start);
  await waitFor("Request:", start);
  start = transcript.length;
  send("ch");
  await waitFor("Computer record of galaxy", start);
  await waitFor("Command:", start);
  start = transcript.length;
  send("phaser");
  await waitFor("Manual or automatic:", start);
  send("?");
  await waitFor("manual automatic", start);
  send("m");
  await waitFor("units:", start);
  send("0");
  await waitFor("Command:", start);
  start = transcript.length;
  send("shield ?");
  await waitFor("up down", start);
  await waitFor("Up or down:", start);
  send("up");
  await waitFor("Command:", start);
  start = transcript.length;
  send("shield up");
  await waitFor("Command:", start);
  start = transcript.length;
  send("terminate");
  await waitFor("Another game:", start);
  send("no");
  const [exitMessage] = await once(client, "message");
  assert.deepEqual(JSON.parse(exitMessage.toString()), {
    type: "exit",
    code: 0,
    signal: null,
  });
  await once(client, "close");

  const replacement = new WebSocket(url, { origin });
  clients.push(replacement);
  await once(replacement, "open");
  replacement.send(JSON.stringify({ input: "bad\ninput" }));
  const [code] = await once(replacement, "close");
  assert.equal(code, 1008);
});
