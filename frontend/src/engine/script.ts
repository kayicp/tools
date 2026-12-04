/**
 * Turns the human's script lines (text and/or voice clip and/or direction) into times. Pure.
 * Rule: a line with no typed time starts right after the previous line ends.
 * A line lasts as long as its voice clip, or an estimated reading time without one.
 */
import type { Cue } from './captions';

export interface ScriptLine {
  text: string;
  /** Typed start time in seconds, or null = automatic. */
  at: number | null;
  /** Length of the voice clip, or null = no clip. */
  clipSeconds: number | null;
  /** Direction words for the characters, like "bun happy talk hop". Empty or missing = none. */
  dir?: string;
}

/** One line's direction with its times. The scene decides what the words mean (library/director.ts). */
export interface Beat {
  /** Line number in the script panel, starting at 1 (used in warnings). */
  line: number;
  start: number;
  /** When the voice (or the estimated reading) ends. */
  end: number;
  dir: string;
}

export interface Arranged {
  /** Start time per input line (same order). null = the line is empty and ignored. */
  starts: (number | null)[];
  cues: Cue[];
  /** Lines that have a direction, sorted by start time. */
  beats: Beat[];
  duration: number;
  warnings: string[];
}

export const FIRST_AT = 0.3;
export const LINE_GAP = 0.25;
const TAIL = 0.8;

export const readingSeconds = (text: string): number =>
  Math.max(1.2, text.split(/\s+/).filter(Boolean).length / 2.5 + 0.3);

/**
 * "[2.5] hello // bun happy talk" -> typed time 2.5, text "hello", direction "bun happy talk".
 * The time and the direction are both optional. "//" only counts with a space (or the line edge) around it,
 * so web addresses in a caption are safe.
 */
export function parseTypedLine(raw: string): { at: number | null; text: string; dir: string } {
  const m = /^\s*\[(\d+(?:\.\d+)?)\]\s*(.*)$/.exec(raw);
  const body = m ? m[2] : raw;
  const cut = /(^|\s)\/\/(\s|$)/.exec(body);
  const text = (cut ? body.slice(0, cut.index) : body).trim();
  const dir = cut ? body.slice(cut.index + cut[0].length).trim() : '';
  return { at: m ? Number(m[1]) : null, text, dir };
}

/**
 * @param minDuration the scene's own length: the video is never shorter in automatic mode.
 * @param fixed video length typed by the human, or null = automatic.
 */
export function arrangeScript(lines: ScriptLine[], minDuration: number, fixed: number | null): Arranged {
  const warnings: string[] = [];
  let prevEnd: number | null = null;
  let lastEnd = 0;
  const items = lines.map((l) => {
    const dir = (l.dir ?? '').trim();
    if (l.text.trim() === '' && l.clipSeconds === null && dir === '') return null;
    const start: number = l.at ?? (prevEnd === null ? FIRST_AT : prevEnd + LINE_GAP);
    const end: number = start + (l.clipSeconds ?? readingSeconds(l.text));
    prevEnd = end;
    lastEnd = Math.max(lastEnd, end);
    return { start, end, text: l.text.trim(), dir, clip: l.clipSeconds !== null };
  });

  const byStart = items
    .flatMap((it, i) => (it ? [{ ...it, n: i + 1 }] : []))
    .sort((a, b) => a.start - b.start);

  let voice: { end: number; n: number } | null = null;
  for (const it of byStart) {
    if (!it.clip) continue;
    if (voice && it.start < voice.end - 0.05) warnings.push(`Voices of line ${voice.n} and line ${it.n} play at the same time.`);
    if (!voice || it.end > voice.end) voice = { end: it.end, n: it.n };
  }

  const captioned = byStart.filter((it) => it.text !== '');
  const cues: Cue[] = captioned.map((it, i) => {
    const next = captioned[i + 1];
    // Stay a moment after the voice ends, but never run into the next caption.
    return { start: it.start, end: Math.min(next ? next.start : Infinity, it.end + 0.3), text: it.text };
  });
  if (cues.some((c) => c.end - c.start < 0.3)) warnings.push('Two captions start at almost the same time. One will barely show.');

  const beats: Beat[] = byStart
    .filter((it) => it.dir !== '')
    .map((it) => ({ line: it.n, start: it.start, end: it.end, dir: it.dir }));

  const duration = fixed ?? Math.max(minDuration, Math.ceil((lastEnd + TAIL) * 10) / 10);
  if (fixed !== null && lastEnd > fixed + 0.05) {
    warnings.push(`The script ends at ${lastEnd.toFixed(1)}s but the video is ${fixed}s. The rest is CUT.`);
  }
  return { starts: items.map((it) => (it ? it.start : null)), cues, beats, duration, warnings };
}
