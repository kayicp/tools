// Voice clips for a render (SPEC/01 v1.1): the page uploads one trimmed WAV per voiceover line (web/Voice.tsx makes them with src/voice.ts wav()); render.ts reads them back here.
// Pure Node, no ffprobe: the length comes from the WAV header itself. A line with no clip (or an unreadable one) keeps the estimated timing, as in the page preview.
// 16-bit clips are made equally loud on the way through (voice.ts levelled), so a --clips folder of raw phone takes sounds like the page preview.
import fs from "node:fs";
import path from "node:path";
import { levelled, mono, wav } from "../src/voice";
import type { Clip } from "../src/timing";

type Info = { format: number; channels: number; rate: number; frame: number; bits: number; data: number; bytes: number };

/** The parts of a WAV header we need, or undefined when the bytes are not a readable WAV. Walks the chunks, so extra chunks (LIST, ...) do not matter. */
function wavInfo(b: Buffer): Info | undefined {
  if (b.length < 44 || b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WAVE") return undefined;
  let format = 0, channels = 0, rate = 0, frame = 0, bits = 0, data = 0, bytes = -1;
  for (let o = 12; o + 8 <= b.length;) {
    const id = b.toString("ascii", o, o + 4), size = b.readUInt32LE(o + 4), body = o + 8;
    if (id === "fmt " && body + 16 <= b.length) {
      format = b.readUInt16LE(body); channels = b.readUInt16LE(body + 2); rate = b.readUInt32LE(body + 4);
      frame = b.readUInt16LE(body + 12); bits = b.readUInt16LE(body + 14); // block align = bytes per sample frame
    } else if (id === "data") { data = body; bytes = Math.min(size, b.length - body); break; } // a streamed WAV may claim 0xFFFFFFFF bytes: never trust past the end
    o = body + size + (size & 1);
  }
  return rate > 0 && frame > 0 && bytes >= 0 ? { format, channels, rate, frame, bits, data, bytes } : undefined;
}

/** Length in seconds of a WAV file's bytes, or NaN when they are not a readable WAV. */
export function wavSeconds(b: Buffer): number {
  const i = wavInfo(b);
  return i ? i.bytes / i.frame / i.rate : NaN;
}

/** The same recording as 16-bit mono at the shared speaking level, or undefined for a WAV kind we leave alone (24-bit, float, ...). */
export function levelWav(b: Buffer): Buffer | undefined {
  const i = wavInfo(b);
  if (!i || i.format !== 1 || i.bits !== 16 || i.channels < 1 || i.frame !== i.channels * 2) return undefined;
  const length = Math.floor(i.bytes / i.frame);
  const x = mono({ numberOfChannels: i.channels, length, getChannelData: (c: number) => {
    const d = new Float32Array(length);
    for (let s = 0; s < length; s++) d[s] = b.readInt16LE(i.data + s * i.frame + c * 2) / 32768;
    return d;
  } });
  return Buffer.from(wav(levelled(x, i.rate), i.rate));
}

/** Reads <dir>/<line id>.wav for the lines of the episode and writes each into `copyTo` as clip-<id>.wav (the folder Remotion serves).
 *  Returns the clips in line order (src = the written file name, which Episode.tsx turns into a staticFile URL) and notes for the creator. */
export function readClips(dir: string, lineIds: string[], copyTo: string): { clips: Clip[]; notes: string[] } {
  const notes: string[] = [];
  const known = new Set(lineIds), seconds = new Map<string, number>();
  const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith(".wav")).sort() : [];
  for (const f of names) {
    const id = f.slice(0, -4);
    if (!known.has(id)) { notes.push(`Voice clip ${f} matches no line of this episode: ignored.`); continue; }
    const bytes = fs.readFileSync(path.join(dir, f)), s = wavSeconds(bytes);
    if (!(s > 0)) { notes.push(`Voice clip ${f} is not a readable WAV file: line ${id} keeps its estimated timing.`); continue; }
    const even = levelWav(bytes);
    if (!even) notes.push(`Voice clip ${f} is not a 16-bit WAV: used as it is, its loudness is not evened out.`);
    fs.writeFileSync(path.join(copyTo, `clip-${id}.wav`), even ?? bytes);
    seconds.set(id, s);
  }
  return { clips: lineIds.filter(id => seconds.has(id)).map(id => ({ id, src: `clip-${id}.wav`, seconds: seconds.get(id)! })), notes };
}
