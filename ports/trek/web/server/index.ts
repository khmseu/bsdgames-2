import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createServer, type IncomingMessage } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocket, WebSocketServer } from "ws";

const trekDirectory = fileURLToPath(new URL("../../../", import.meta.url));
const webDirectory = fileURLToPath(new URL("../../dist/", import.meta.url));
const mimeTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
};

function localRequest(request: IncomingMessage): boolean {
  try {
    const url = new URL(`http://${request.headers.host}`);
    return ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  } catch {
    return false;
  }
}

export function createTrekServer() {
  let game: ChildProcessWithoutNullStreams | undefined;
  const server = createServer(async (request, response) => {
    if (!localRequest(request)) {
      response.writeHead(403).end("Local access only");
      return;
    }
    if (request.method !== "GET") {
      response.writeHead(405, { Allow: "GET" }).end();
      return;
    }
    const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
    const relative = pathname === "/" ? "index.html" : pathname.slice(1);
    const path = resolve(webDirectory, relative);
    if (!path.startsWith(`${resolve(webDirectory)}${sep}`)) {
      response.writeHead(404).end("Not found");
      return;
    }
    try {
      const body = await readFile(path);
      response
        .writeHead(200, {
          "Content-Type":
            mimeTypes[extname(path)] ?? "application/octet-stream",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "no-store",
        })
        .end(body);
    } catch (error) {
      if (
        (error as NodeJS.ErrnoException).code === "ENOENT" ||
        (error as NodeJS.ErrnoException).code === "EISDIR"
      ) {
        response.writeHead(404).end("Not found");
      } else {
        console.error("Unable to read web asset:", error);
        response.writeHead(500).end("Unable to read web asset");
      }
    }
  });
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 8192 });
  server.on("upgrade", (request, socket, head) => {
    if (
      !localRequest(request) ||
      request.url !== "/game" ||
      request.headers.origin !== `http://${request.headers.host}`
    ) {
      socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
      return;
    }
    sockets.handleUpgrade(request, socket, head, (client) => {
      sockets.emit("connection", client, request);
    });
  });
  sockets.on("connection", (client) => {
    const send = (message: object) => {
      if (client.readyState === WebSocket.OPEN)
        client.send(JSON.stringify(message));
    };
    if (game) {
      send({
        type: "error",
        text: "Another game is already open. Close it before starting a new one.",
      });
      client.close();
      return;
    }
    const child = spawn(process.execPath, ["dist/src/main.js"], {
      cwd: trekDirectory,
      stdio: "pipe",
    });
    game = child;
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (text: string) => send({ type: "output", text }));
    child.stderr.on("data", (text: string) => send({ type: "error", text }));
    child.on("error", (error) =>
      send({ type: "error", text: `Could not start Trek: ${error.message}` }),
    );
    child.on("close", (code, signal) => {
      if (game === child) game = undefined;
      send({ type: "exit", code, signal });
      client.close();
    });
    client.on("message", (data, isBinary) => {
      if (isBinary) {
        client.close(1003, "Text messages only");
        return;
      }
      let message: unknown;
      try {
        message = JSON.parse(data.toString());
      } catch {
        client.close(1007, "Invalid JSON");
        return;
      }
      if (
        typeof message !== "object" ||
        message === null ||
        !("input" in message) ||
        typeof message.input !== "string" ||
        /[\r\n]/.test(message.input) ||
        message.input.length > 4096
      ) {
        client.close(1008, "Invalid input");
        return;
      }
      if (child.stdin.writable) child.stdin.write(`${message.input}\n`);
    });
    client.on("error", (error) =>
      console.error("Game connection error:", error),
    );
    child.stdin.on("error", (error) =>
      send({ type: "error", text: `Game input failed: ${error.message}` }),
    );
    client.on("close", () => {
      if (child.exitCode === null && child.signalCode === null) child.kill();
    });
  });
  server.on("close", () => {
    for (const client of sockets.clients) client.terminate();
    sockets.close();
  });
  return server;
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }
  createTrekServer().listen(port, "127.0.0.1", () => {
    console.log(`Trek is available at http://127.0.0.1:${port}`);
  });
}
