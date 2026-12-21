// Voice clips for a render (SPEC/01 v1.1): the page uploads one trimmed WAV per voiceover line (web/Voice.tsx makes them with src/voice.ts wav()); render.ts reads them back here.
// Pure Node, no ffprobe: the length comes from the WAV header itself. A line with no clip (or an unreadable one) keeps the estimated timing, as in the page preview.
import fs from "node:fs";
import path from "node:path";
import type { Clip } from "../src/timing";

/** Length in seconds of a WAV file's bytes, or NaN when they are not a readable WAV. Walks the chunks, so extra chunks (LIST, ...) do not matter. */
export function wavSeconds(b: Buffer): number {
  if (b.length < 44 || b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WAVE") return NaN;
  let rate = 0, frame = 0, bytes = -1;
  for (let o = 12; o + 8 <= b.length;) {
    const id = b.toString("ascii", o, o + 4), size = b.readUInt32LE(o + 4), body = o + 8;
    if (id === "fmt " && body + 16 <= b.length) { rate = b.readUInt32LE(body + 4); frame = b.readUInt16LE(body + 12); } // sample rate, block align (= bytes per sample frame)
    else if (id === "data") { bytes = Math.min(size, b.length - body); break; } // a streamed WAV may claim 0xFFFFFFFF bytes: never trust past the end
    o = body + size + (size & 1);
  }
  return rate > 0 && frame > 0 && bytes >= 0 ? bytes / frame / rate : NaN;
}

/** Reads <dir>/<line id>.wav for the lines of the episode and copies each into `copyTo` as clip-<id>.wav (the folder Remotion serves).
 *  Returns the clips in line order (src = the copied file name, which Episode.tsx turns into a staticFile URL) and notes for the creator. */
export function readClips(dir: string, lineIds: string[], copyTo: string): { clips: Clip[]; notes: string[] } {
  const notes: string[] = [];
  const known = new Set(lineIds), seconds = new Map<string, number>();
  const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith(".wav")).sort() : [];
  for (const f of names) {
    const id = f.slice(0, -4);
    if (!known.has(id)) { notes.push(`Voice clip ${f} matches no line of this episode: ignored.`); continue; }
    const s = wavSeconds(fs.readFileSync(path.join(dir, f)));
    if (!(s > 0)) { notes.push(`Voice clip ${f} is not a readable WAV file: line ${id} keeps its estimated timing.`); continue; }
    fs.copyFileSync(path.join(dir, f), path.join(copyTo, `clip-${id}.wav`));
    seconds.set(id, s);
  }
  return { clips: lineIds.filter(id => seconds.has(id)).map(id => ({ id, src: `clip-${id}.wav`, seconds: seconds.get(id)! })), notes };
}
