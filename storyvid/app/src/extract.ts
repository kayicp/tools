// Finds series/episode JSON inside pasted WAM replies (clipboard, terminal or any text), so the creator can copy whole replies.
// Every JSON the prompts produce starts with {"schemaVersion". Later copies win. Episode SCRIPTS (p07) are compiled into episodes here too (compile.ts).
import { compileScripts } from "./compile";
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
  const found = jsonHits(text);
  const series = found.filter(h => h.kind === "series" && h.value !== undefined).at(-1)?.value;
  return [...found, ...compileScripts(text, series).map((c): Hit => ({ kind: "episode", num: c.num, value: c.episode, error: c.error }))];
}
function jsonHits(text: string): Hit[] {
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
    if (kind === "series") return { error: "I found no series JSON in this text. Copy the whole FIRST reply of the chat: the series JSON is near its top." };
    const have = [...new Set(all.map(h => h.num).filter(x => x !== undefined))].sort((a, b) => a! - b!);
    if (have.length) return { error: `I found no JSON for episode ${ep ?? "?"} in this text. Episodes in the text: ${have.join(", ")}.` };
    // No episode at all: say what was seen, so the cause can be told from this message alone.
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean), cut = (l: string) => `   ${l.slice(0, 100)}`;
    const clues = lines.filter(l => /episode|^\W{0,6}(scene|see)\b/i.test(l)).slice(0, 8);
    return { error: `I found no episode in this paste (${lines.length} lines). An episode starts with a line like "EPISODE 1: title", then SCENE, SEE and "name: words" lines.\n`
      + (clues.length ? `Lines that look like part of a script:\n${clues.map(cut).join("\n")}` : "No line mentions EPISODE, SCENE or SEE: the reply stopped early (type resume in the WAM chat) or only part of it was copied.")
      + `\nThe last lines of the paste:\n${lines.slice(-4).map(cut).join("\n")}` };
  }
  return last.error ? { error: `The ${kind === "series" ? "series JSON" : `episode ${last.num ?? ""} JSON`}: ${last.error}` } : { value: last.value };
}

/** The episode numbers found in the text, in order, each once (a cut-off episode counts, so its error gets shown). */
export function episodesIn(text: string): number[] {
  const nums = hits(text).flatMap(h => (h.kind === "episode" && h.num !== undefined ? [h.num] : []));
  return [...new Set(nums)].sort((a, b) => a - b);
}

/** Every JSON of this kind in the text (for the season check). Broken ones are skipped. Series: only the last copy. Episodes: the last copy of each number. */
export function allOf(text: string, kind: "series" | "episode"): unknown[] {
  const ok = hits(text).filter(h => h.kind === kind && h.value !== undefined);
  if (kind === "series") return ok.slice(-1).map(h => h.value);
  const byNum = new Map<string, unknown>();
  ok.forEach((h, i) => byNum.set(h.num === undefined ? `x${i}` : String(h.num), h.value));
  return [...byNum.values()];
}
