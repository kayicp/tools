import { words, findWord } from "./validate";
import type { EpisodeT } from "./schema";

export const FPS = 30;
export type Word = { text: string; start: number; end: number; line: string; index: number };
/** One recorded voiceover line (SPEC/01 v1.1). `seconds` = length of the trimmed clip; `src` = a URL the player/renderer can play. */
export type Clip = { id: string; src: string; seconds: number };

import { UNIT, GAP, GAP_AFTER_QUESTION } from "./pace"; // breath between lines + seconds per "weight unit" (about 120 words per minute): see pace.ts for why
export const DARK_BEAT = 0.9; // minimum silence after the last line of a scene that fades through black: the fade starts AFTER the line ends, never over its last words
export const END_HOLD = 1.4; // seconds the video stays up after the last line (no end card)

/** Rough syllable count (English). Only used to spread words inside a line, so "close" is good enough. */
export function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!w) return 1;
  if (/\d/.test(w)) return 2;
  if (w.length <= 3) return 1;
  const n = (w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g) ?? []).length;
  return Math.max(1, n);
}
// Extra time a speaker takes after punctuation, in weight units.
const pauseAfter = (w: string) => /[.!?\u2026]["')\]\u201d\u2019]*$/.test(w) ? 1.2 : /[,;:\u2014\u2013-]["')\]\u201d\u2019]*$/.test(w) ? 0.6 : 0;

/**
 * Timeline of the voiceover.
 * - `audio` is a Record (line id -> clip seconds): every line that has a clip starts/ends exactly there; words inside it are spread by syllables and punctuation.
 *   Lines without a clip use a text estimate.
 * - `audio` is a number (old mode, one file): the text estimate is stretched so the last word ends where the recording ends.
 * - no `audio`: text estimate only.
 */
export function estimate(ep: EpisodeT, audio?: number | Record<string, number>) {
  const clips = typeof audio === "object" ? audio : undefined;
  const stretchTo = typeof audio === "number" ? audio : undefined;
  let t = 0;
  // lines that end a scene which fades through black always get a silent beat
  // (so does a scene that time passes after, whatever its transition)
  const darkEnd = new Set(ep.scenes.filter((s, i) => s.transitionOut === "fade_black" || s.transitionOut === "time_skip" || ep.scenes[i + 1]?.timeJump).map(s => s.to));
  const all: Word[] = [];
  const lines: Record<string, { start: number; end: number }> = {};
  for (const l of ep.voiceover) {
    const ws = words(l.text);
    const weight = ws.map(w => 0.6 + syllables(w));
    const pause: number[] = ws.map((w, i) => (i < ws.length - 1 ? pauseAfter(w) : 0));
    const sum = weight.reduce((a, b) => a + b, 0) + pause.reduce((a, b) => a + b, 0);
    const dur = clips?.[l.id] ?? sum * UNIT;
    const sec = dur / sum;
    let u = 0;
    const start = t;
    ws.forEach((text, index) => {
      const s = t + u * sec;
      u += weight[index];
      all.push({ text, index, line: l.id, start: s, end: t + u * sec });
      u += pause[index];
    });
    lines[l.id] = { start, end: t + dur };
    t += dur + (/\?["')\]\u201d\u2019]*$/.test(l.text.trim()) ? GAP_AFTER_QUESTION : GAP) + Math.max(l.pause ?? 0, darkEnd.has(l.id) ? DARK_BEAT : 0); // the breath + the story's silent beat
  }
  let speech = t;
  if (stretchTo) {
    const k = stretchTo / (t - GAP);
    for (const w of all) { w.start *= k; w.end *= k; }
    for (const l of Object.values(lines)) { l.start *= k; l.end *= k; }
    speech = stretchTo;
  } else if (clips) speech = t - GAP;
  // (a text estimate keeps the last breath: it is the beat before the end card)
  // Never stop on the last syllable: without an end card the picture holds, so the last line can be read, the face seen and the music fade out.
  const lastEnd = lines[ep.voiceover[ep.voiceover.length - 1]!.id]!.end;
  return { words: all, lines, speech, total: ep.episode.endCard.show ? speech + 1.5 : Math.max(speech, lastEnd + END_HOLD) };
}

/** Timeline for a render/preview's props: per-line clips win over the one-file `audio`. */
export const timelineOf = (ep: EpisodeT, audio?: { seconds: number }, clips?: Clip[]) =>
  estimate(ep, clips?.length ? Object.fromEntries(clips.map(c => [c.id, c.seconds])) : audio?.seconds);

type At = { line: string; word: string; occurrence?: number; offsetMs?: number } | { line: string; edge: string; offsetMs?: number };
export function anchorTime(ep: EpisodeT, tl: ReturnType<typeof estimate>, at: At) {
  let t: number;
  if ("word" in at) {
    const i = findWord(ep.voiceover.find(l => l.id === at.line)!.text, at.word)[(at.occurrence ?? 1) - 1];
    t = tl.words.find(w => w.line === at.line && w.index === i)!.start;
  } else t = tl.lines[at.line][at.edge as "start" | "end"];
  return t + (at.offsetMs ?? 0) / 1000;
}
