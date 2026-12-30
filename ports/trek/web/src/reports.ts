export type StatusWord = "GREEN" | "YELLOW" | "RED" | "DOCKED";

export interface TextSegment {
  text: string;
  status?: StatusWord;
}

export function statusSegments(text: string): TextSegment[] {
  const pattern = /\b(GREEN|YELLOW|RED|DOCKED)\b/g;
  const segments: TextSegment[] = [];
  let start = 0;

  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > start) segments.push({ text: text.slice(start, index) });
    segments.push({ text: match[0], status: match[0] as StatusWord });
    start = index + match[0].length;
  }

  if (start < text.length) segments.push({ text: text.slice(start) });
  return segments;
}

export type ReportKind = "sector" | "chart" | "status" | "damage" | "distress";

export function stripCommandPrompt(text: string): string {
  const lines = text.split("\n");
  let promptIndex = -1;
  for (let index = lines.length - 1; index >= 0; index--) {
    if (/^(?:Command: |Request: )/.test(lines[index] ?? "")) {
      promptIndex = index;
      break;
    }
  }
  const content =
    promptIndex >= 0 ? lines.slice(0, promptIndex).join("\n") : text;
  return content.replace(/^\n+/, "").trimEnd();
}
