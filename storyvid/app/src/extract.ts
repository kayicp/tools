// Finds series/episode JSON inside pasted WAM replies (clipboard, terminal or any text), so the creator can copy whole replies.
// Every JSON the prompts produce starts with {"schemaVersion". Later copies win.
const START = /\{\s*"schemaVersion"/g;

/** End index (exclusive) of the object opening at `from`, or -1 if it never closes before `limit`. */
function closeOf(t: string, from: number, limit: number): number {
  let depth = 0, str = false;
  for (let i = from; i < limit; i++) {
    const c = t[i];
    if (str) { if (c === "\\") i++; else if (c === '"') str = false; }
    else if (c === '"') str = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return i + 1;
  }
  return -1;
}
const noTrailingCommas = (s: string) =>
  s.replace(/("(?:[^"\\]|\\.)*")|,(\s*[}\]])/g, (_all, str: string | undefined, close: string | undefined) => str ?? close ?? "");

type Hit = { kind: "series" | "episode"; num?: number; value?: unknown; error?: string };
function hits(text: string): Hit[] {
  const starts = [...text.matchAll(START)].map(m => m.index!);
  return starts.map((from, i): Hit => {
    const limit = starts[i + 1] ?? text.length, end = closeOf(text, from, limit);
    const src = text.slice(from, end < 0 ? limit : end);
    const kind = /"(scenes|voiceover|episode)"\s*:/.test(src) ? "episode" as const : "series" as const;
    const n = src.match(/"number"\s*:\s*(\d+)/);
    const num = kind === "episode" && n ? Number(n[1]) : undefined;
    if (end < 0) return { kind, num, error: "it is cut off (the closing } is missing). Ask the WAM to write it again, then copy the new reply and run the command again." };
    try { return { kind, num, value: JSON.parse(noTrailingCommas(src)) }; }
    catch (e) { return { kind, num, error: `it is not valid JSON: ${(e as Error).message}` }; }
  });
}

export function pick(text: string, kind: "series" | "episode", ep?: number): { value: unknown } | { error: string } {
  const all = hits(text).filter(h => h.kind === kind);
  const mine = kind === "episode" && ep !== undefined ? all.filter(h => h.num === ep) : all;
  const last = mine.at(-1);
  if (!last) {
    if (kind === "series") return { error: "I found no series JSON in this text. Copy a whole p08 reply: every p08 reply starts with the series JSON, then the episode JSON." };
    const have = [...new Set(all.map(h => h.num).filter(x => x !== undefined))].sort((a, b) => a! - b!);
    return { error: `I found no JSON for episode ${ep ?? "?"} in this text.` + (have.length ? ` Episodes in the text: ${have.join(", ")}.` : " Copy the whole p08 reply that has it.") };
  }
  return last.error ? { error: `The ${kind === "series" ? "series JSON" : `episode ${last.num ?? ""} JSON`}: ${last.error}` } : { value: last.value };
}

/** Every JSON of this kind in the text (for the season check). Broken ones are skipped. Series: only the last copy. Episodes: the last copy of each number. */
export function allOf(text: string, kind: "series" | "episode"): unknown[] {
  const ok = hits(text).filter(h => h.kind === kind && h.value !== undefined);
  if (kind === "series") return ok.slice(-1).map(h => h.value);
  const byNum = new Map<string, unknown>();
  ok.forEach((h, i) => byNum.set(h.num === undefined ? `x${i}` : String(h.num), h.value));
  return [...byNum.values()];
}
