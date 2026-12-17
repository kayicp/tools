import { words, findWord } from "./validate";
import type { EpisodeT } from "./schema";

export const FPS = 30;
export type Word = { text: string; start: number; end: number; line: string; index: number };
// M0: estimated timing. M1 replaces this function with Whisper alignment; nothing else should change.
// With audio, the estimate is stretched so the last word ends where the recording ends.
export function estimate(ep: EpisodeT, audioSeconds?: number) {
  let t = 0;
  const all: Word[] = [];
  const lines: Record<string, { start: number; end: number }> = {};
  for (const l of ep.voiceover) {
    const start = t;
    words(l.text).forEach((text, index) => { all.push({ text, index, line: l.id, start: t, end: t + 0.4 }); t += 0.4; });
    lines[l.id] = { start, end: t };
    t += 0.15;
  }
  let speech = t;
  if (audioSeconds) {
    const k = audioSeconds / (t - 0.15);
    for (const w of all) { w.start *= k; w.end *= k; }
    for (const l of Object.values(lines)) { l.start *= k; l.end *= k; }
    speech = audioSeconds;
  }
  return { words: all, lines, speech, total: speech + (ep.episode.endCard.show ? 1.5 : 0) };
}

type At = { line: string; word: string; occurrence?: number; offsetMs?: number } | { line: string; edge: string; offsetMs?: number };
export function anchorTime(ep: EpisodeT, tl: ReturnType<typeof estimate>, at: At) {
  let t: number;
  if ("word" in at) {
    const i = findWord(ep.voiceover.find(l => l.id === at.line)!.text, at.word)[(at.occurrence ?? 1) - 1];
    t = tl.words.find(w => w.line === at.line && w.index === i)!.start;
  } else t = tl.lines[at.line][at.edge as "start" | "end"];
  return t + (at.offsetMs ?? 0) / 1000;
}
