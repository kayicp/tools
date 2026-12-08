/**
 * Read the human's caption file: .srt, .json or .txt.
 * - srt: normal subtitle file (has its own times).
 * - json: [{ "start": 0, "end": 2, "text": "..." }] or { "captions": [...] }. Optional "words".
 * - txt: one caption per line. A line may start with a time in seconds: [2.5] text.
 *   Lines without a time are spread by text length between the known times (an ESTIMATE).
 */
import { parseSrt, type Cue } from './captions';

export interface CaptionFile {
  cues: Cue[];
  /** True when times were guessed (txt). */
  estimated: boolean;
}

export function parseCaptions(name: string, source: string, duration: number): CaptionFile {
  const src = (source.charCodeAt(0) === 0xfeff ? source.slice(1) : source).replace(/\r/g, '').trim(); // drop a byte-order mark
  const lower = name.toLowerCase();
  let cues: Cue[];
  let estimated = false;

  if (lower.endsWith('.json')) {
    const data = JSON.parse(src) as Cue[] | { captions?: Cue[] };
    const list = Array.isArray(data) ? data : data.captions;
    if (!Array.isArray(list)) throw new Error('JSON must be a list, or { "captions": [...] }');
    cues = list.map((c, i) => {
      if (typeof c.start !== 'number' || typeof c.end !== 'number' || typeof c.text !== 'string') {
        throw new Error(`Caption ${i + 1} needs start (number), end (number) and text`);
      }
      return c;
    });
  } else if (lower.endsWith('.srt') || src.includes('-->')) {
    cues = parseSrt(src).map((c) => ({ ...c, text: c.text.replace(/<[^>]*>/g, '') }));
  } else {
    estimated = true;
    cues = spreadLines(src, duration);
  }

  cues = cues.filter((c) => c.text.trim() !== '' && c.end > c.start).sort((a, b) => a.start - b.start);
  if (cues.length === 0) throw new Error('No captions found in this file');
  return { cues, estimated };
}

function spreadLines(src: string, duration: number): Cue[] {
  const lines = src
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l !== '')
    .map((l) => {
      const m = /^\[(\d+(?:\.\d+)?)\]\s*(.*)$/.exec(l);
      return m ? { at: Number(m[1]), text: m[2] } : { at: null, text: l };
    });

  const starts: number[] = [];
  let i = 0;
  let from = 0;
  while (i < lines.length) {
    // One group = lines from i up to the next line that has its own time.
    const begin = lines[i].at ?? from;
    let j = i + 1;
    while (j < lines.length && lines[j].at === null) j++;
    const end = j < lines.length ? (lines[j].at as number) : duration;
    const weights = lines.slice(i, j).map((l) => l.text.length + 8);
    const total = weights.reduce((a, b) => a + b, 0);
    let t = begin;
    for (const w of weights) {
      starts.push(t);
      t += (Math.max(0, end - begin) * w) / total;
    }
    from = end;
    i = j;
  }
  return lines.map((l, k) => ({ start: starts[k], end: starts[k + 1] ?? duration, text: l.text }));
}
