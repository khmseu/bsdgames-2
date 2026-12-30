<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";

type ServerMessage =
  | { type: "output"; text: string }
  | { type: "error"; text: string }
  | { type: "exit"; code: number | null; signal: string | null };

const transcript = ref("");
const entry = ref("");
const status = ref<"connecting" | "connected" | "ended" | "error">("connecting");
const notice = ref("");
const screen = ref<HTMLElement>();
const input = ref<HTMLInputElement>();
let socket: WebSocket | undefined;

const commandReady = computed(() => /\nCommand: $/.test(transcript.value));
const prompt = computed(() => {
  const last = transcript.value.split("\n").at(-1)?.trim();
  if (!last || last.length > 80) return "Awaiting transmission";
  return last;
});
const actions = [
  { command: "srscan", label: "Short range", key: "01" },
  { command: "lrscan", label: "Long range", key: "02" },
  { command: "status", label: "Ship status", key: "03" },
  { command: "damages", label: "Damage report", key: "04" },
  { command: "computer", label: "Computer", key: "05" },
  { command: "?", label: "Command list", key: "06" },
];

function append(text: string) {
  transcript.value = (transcript.value + text).slice(-200_000);
  void nextTick(() => {
    if (screen.value) screen.value.scrollTop = screen.value.scrollHeight;
  });
}

function connect() {
  if (socket && socket.readyState < WebSocket.CLOSING) return;
  transcript.value = "";
  notice.value = "";
  status.value = "connecting";
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const connection = new WebSocket(`${protocol}//${location.host}/game`);
  socket = connection;
  connection.onopen = () => {
    status.value = "connected";
    void nextTick(() => input.value?.focus());
  };
  connection.onmessage = (event: MessageEvent<string>) => {
    const message = JSON.parse(event.data) as ServerMessage;
    if (message.type === "output") append(message.text);
    if (message.type === "error") {
      notice.value = message.text;
      status.value = "error";
    }
    if (message.type === "exit") {
      status.value = message.code === 0 ? "ended" : "error";
      if (message.code !== 0) {
        notice.value = `Game ended unexpectedly (${message.signal ?? message.code ?? "unknown reason"}).`;
      }
    }
  };
  connection.onerror = () => {
    notice.value = "Could not connect to the local game server.";
    status.value = "error";
  };
  connection.onclose = () => {
    if (status.value === "connected" || status.value === "connecting") {
      notice.value = "Connection to the game closed.";
      status.value = "error";
    }
  };
}

function send(value: string) {
  if (status.value !== "connected" || socket?.readyState !== WebSocket.OPEN) return;
  socket.send(JSON.stringify({ input: value }));
  append(`${value}\n`);
  entry.value = "";
  input.value?.focus();
}

function submit() {
  send(entry.value);
}

onMounted(connect);
onBeforeUnmount(() => socket?.close());
</script>

<template>
  <div class="shell">
    <header class="topbar">
      <a class="brand" href="/" aria-label="Trek command console">
        <span class="brand-mark" aria-hidden="true">✦</span>
        <span>TREK <small>COMMAND CONSOLE</small></span>
      </a>
      <div class="connection"><span :class="['status-dot', status]"></span>{{ status === 'connected' ? 'SYSTEM ONLINE' : status.toUpperCase() }}</div>
    </header>

    <main class="layout">
      <section class="intro">
        <div>
          <div class="eyebrow"><span></span> STARFLEET OPERATIONS / NCC-1701</div>
          <h1>Your command,<br><em>Captain.</em></h1>
          <p>Explore the galaxy. Protect the Federation. Bring your crew home.</p>
        </div>
        <div class="intro-index" aria-hidden="true"><span>MISSION</span><strong>01<span> / ∞</span></strong><small>AWAITING ORDERS</small></div>
      </section>

      <div class="workspace">
        <section class="console panel" aria-labelledby="console-title">
          <div class="panel-heading">
            <div><span class="section-number">01 /</span><h2 id="console-title">SHIP'S LOG</h2></div>
            <span class="live"><i></i> LIVE TRANSMISSION</span>
          </div>
          <div ref="screen" class="transcript" tabindex="0" role="log" aria-label="Game transcript">
            <pre>{{ transcript || "Establishing connection to the Enterprise…" }}</pre>
          </div>
          <div v-if="notice" class="notice" role="alert">{{ notice }}</div>
          <form v-if="status === 'connected'" class="command-line" @submit.prevent="submit">
            <label for="command" class="prompt-symbol" aria-label="Game input">›</label>
            <input id="command" ref="input" v-model="entry" maxlength="1000" autocomplete="off" spellcheck="false" :placeholder="transcript.includes('Press return to continue.') && !transcript.includes('Restart previous game:') ? 'Press Enter to continue' : `Respond to ${prompt}`">
            <button type="submit">TRANSMIT <span>↗</span></button>
          </form>
          <div v-else class="reconnect"><button type="button" @click="connect">START NEW SESSION ↗</button></div>
        </section>

        <aside class="sidebar">
          <section class="panel controls">
            <div class="panel-heading"><div><span class="section-number">02 /</span><h2>QUICK COMMANDS</h2></div></div>
            <p class="panel-description">Available when the ship is awaiting a command.</p>
            <div class="action-list">
              <button v-for="action in actions" :key="action.command" type="button" :disabled="!commandReady || status !== 'connected'" @click="send(action.command)">
                <span class="action-number">{{ action.key }}</span><span>{{ action.label }}</span><span class="action-arrow">↗</span>
              </button>
            </div>
          </section>
          <section class="field-note">
            <span class="note-icon">✳</span>
            <div><h2>FIELD NOTE</h2><p>Respond to each prompt in the console. Enter <strong>?</strong> at the command prompt to see all available orders.</p></div>
          </section>
        </aside>
      </div>
    </main>
    <footer><span>BSD TREK / TYPEScript EDITION</span><span>BUILT FOR THE FINAL FRONTIER <b>✦</b></span></footer>
  </div>
</template>
