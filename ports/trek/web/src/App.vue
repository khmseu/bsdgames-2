<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { createTranscript } from "./transcript";
import {
  statusSegments,
  stripCommandPrompt,
  type ReportKind,
  type TextSegment,
} from "./reports";

type ServerMessage =
  | { type: "output"; text: string }
  | { type: "error"; text: string }
  | { type: "exit"; code: number | null; signal: string | null };

const entry = ref("");
const status = ref<"connecting" | "connected" | "ended" | "error">("connecting");
const notice = ref("");
const screen = ref<HTMLElement>();
const { transcript, append, clear } = createTranscript(screen);
const input = ref<HTMLInputElement>();
const topTab = ref<"sector" | "chart">("sector");
const bottomTab = ref<"status" | "damage" | "distress">("status");
const reports = ref({
  sector: "",
  chart: "",
  status: "",
  damage: "",
  distress: "",
});
let socket: WebSocket | undefined;
let pendingReport: { kind: ReportKind; stage: "capture" | "waitingRequest"; buffer: string } | undefined;

const commandReady = computed(() => transcript.value.endsWith("\nCommand: "));
const prompt = computed(() => {
  const last = transcript.value.slice(transcript.value.lastIndexOf("\n") + 1).trim();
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

function segmentText(text: string): TextSegment[] {
  return statusSegments(text);
}

function captureReport(kind: ReportKind, text: string) {
  if (pendingReport?.kind !== kind) return;
  pendingReport.buffer += text;
  if (/\nCommand:\s*$/.test(pendingReport.buffer) || pendingReport.buffer.includes("\nCommand:")) {
    reports.value[kind] = stripCommandPrompt(pendingReport.buffer);
    pendingReport = undefined;
  }
}

function sendRaw(value: string) {
  if (status.value !== "connected" || socket?.readyState !== WebSocket.OPEN) return;
  socket.send(JSON.stringify({ input: value }));
  append(`${value}\n`);
}

function refreshReport(kind: ReportKind) {
  if (status.value !== "connected" || socket?.readyState !== WebSocket.OPEN) return;
  pendingReport = { kind, stage: "capture", buffer: "" };
  if (kind === "chart" || kind === "distress") {
    pendingReport.stage = "waitingRequest";
    sendRaw("computer");
  } else if (kind === "sector") {
    sendRaw("srscan");
  } else if (kind === "status") {
    sendRaw("status");
  } else {
    sendRaw("damages");
  }
}

function setTopTab(tab: "sector" | "chart") {
  topTab.value = tab;
  refreshReport(tab);
}

function setBottomTab(tab: "status" | "damage" | "distress") {
  bottomTab.value = tab;
  refreshReport(tab);
}

function connect() {
  if (socket && socket.readyState < WebSocket.CLOSING) return;
  clear();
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
    if (message.type === "output") {
      append(message.text);
      if (pendingReport?.stage === "waitingRequest" && message.text.includes("Request:")) {
        const kind = pendingReport.kind;
        pendingReport.stage = "capture";
        pendingReport.buffer = "";
        sendRaw(kind === "chart" ? "ch" : "distresslist");
      } else if (pendingReport) {
        captureReport(pendingReport.kind, message.text);
      }
    }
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
  const first = value.trim().toLowerCase().split(/\s+/)[0] ?? "";
  if (["srscan", "s", "status", "st"].includes(first)) {
    pendingReport = { kind: first === "srscan" || first === "s" ? "sector" : "status", stage: "capture", buffer: "" };
  } else if (first === "damages" || first === "da") {
    pendingReport = { kind: "damage", stage: "capture", buffer: "" };
  } else if (first === "chart" || first === "ch") {
    pendingReport = { kind: "chart", stage: "capture", buffer: "" };
  } else if (first === "distresslist" || first === "d") {
    pendingReport = { kind: "distress", stage: "capture", buffer: "" };
  }
  sendRaw(value);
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
          <div ref="screen" class="transcript" :tabindex="transcript ? 0 : undefined" role="log" aria-label="Game transcript">
            <pre v-if="!transcript">Establishing connection to the Enterprise…</pre>
            <pre v-else><span v-for="(segment, index) in segmentText(transcript)" :key="index" :class="segment.status ? `status-word status-${segment.status.toLowerCase()}` : undefined">{{ segment.text }}</span></pre>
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
          <section class="panel report-panel">
            <div class="panel-heading">
              <div><span class="section-number">02 /</span><h2>SENSOR REPORTS</h2></div>
            </div>
            <div class="report-tabs" role="tablist" aria-label="Sensor reports">
              <button type="button" role="tab" :aria-selected="topTab === 'sector'" :class="{ active: topTab === 'sector' }" @click="setTopTab('sector')">Sector scan</button>
              <button type="button" role="tab" :aria-selected="topTab === 'chart'" :class="{ active: topTab === 'chart' }" @click="setTopTab('chart')">Computer chart</button>
            </div>
            <div class="report-body" role="tabpanel">
              <pre v-if="topTab === 'sector'">{{ reports.sector || 'No sector scan received yet.' }}</pre>
              <pre v-else>{{ reports.chart || 'No computer chart received yet.' }}</pre>
            </div>
          </section>

          <section class="panel report-panel">
            <div class="panel-heading">
              <div><span class="section-number">03 /</span><h2>SHIP INTELLIGENCE</h2></div>
            </div>
            <div class="report-tabs report-tabs-three" role="tablist" aria-label="Ship intelligence reports">
              <button type="button" role="tab" :aria-selected="bottomTab === 'status'" :class="{ active: bottomTab === 'status' }" @click="setBottomTab('status')">Status</button>
              <button type="button" role="tab" :aria-selected="bottomTab === 'damage'" :class="{ active: bottomTab === 'damage' }" @click="setBottomTab('damage')">Damage</button>
              <button type="button" role="tab" :aria-selected="bottomTab === 'distress'" :class="{ active: bottomTab === 'distress' }" @click="setBottomTab('distress')">Distress</button>
            </div>
            <div class="report-body" role="tabpanel">
              <pre v-if="bottomTab === 'status'"><span v-for="(segment, index) in segmentText(reports.status || 'No status report received yet.')" :key="index" :class="segment.status ? `status-word status-${segment.status.toLowerCase()}` : undefined">{{ segment.text }}</span></pre>
              <pre v-else-if="bottomTab === 'damage'">{{ reports.damage || 'No damage report received yet.' }}</pre>
              <pre v-else>{{ reports.distress || 'No distress list received yet.' }}</pre>
            </div>
            <div class="action-list compact-action-list">
              <button v-for="action in actions" :key="action.command" type="button" :disabled="!commandReady || status !== 'connected'" @click="send(action.command)">
                <span class="action-number">{{ action.key }}</span><span>{{ action.label }}</span><span class="action-arrow">↗</span>
              </button>
            </div>
          </section>
        </aside>
      </div>
    </main>
    <footer><span>BSD TREK / TYPEScript EDITION</span><span>BUILT FOR THE FINAL FRONTIER <b>✦</b></span></footer>
  </div>
</template>
