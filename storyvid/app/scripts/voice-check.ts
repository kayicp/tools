// `npm run voice-check -- path/to/clip.m4a` (or .wav/.mp3): measures ONE voice recording so the agent can learn your phone's
// format and your room without hearing anything. It changes nothing and stores nothing. Needs ffmpeg (ffprobe is optional).
// Paste the whole output to the agent.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { envelope, threshold, silences, HOP } from "../src/voice";
import { here } from "./load";

const arg = process.argv[2];
if (!arg) { console.log("Usage: npm run voice-check -- path/to/clip.wav"); process.exit(2); }
const file = here(arg);
if (!fs.existsSync(file)) { console.log(`File not found: ${file}`); process.exit(2); }

const SR = 48000;
const probe = spawnSync("ffprobe", ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=codec_name,sample_rate,channels,bit_rate", "-of", "default=noprint_wrappers=1:nokey=0", file], { encoding: "utf8" });
const dec = spawnSync("ffmpeg", ["-v", "error", "-i", file, "-f", "f32le", "-ac", "1", "-ar", String(SR), "-"], { maxBuffer: 1 << 30 });
if (dec.error || dec.status !== 0) {
  console.log(`ffmpeg could not read this file. ${dec.error ? dec.error.message : dec.stderr.toString().trim()}`);
  process.exit(1);
}
const buf = dec.stdout;
const x = new Float32Array(buf.length >> 2);
for (let i = 0; i < x.length; i++) x[i] = buf.readFloatLE(i * 4);
if (!x.length) { console.log("The file has no audio in it."); process.exit(1); }

const db = (v: number) => (v > 0 ? 20 * Math.log10(v) : -120);
const f1 = (v: number) => v.toFixed(1);
const dur = x.length / SR;
let peak = 0, hot = 0;
for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > peak) peak = a; if (a >= 0.999) hot++; }

const env = envelope(x, SR), thr = threshold(env), sorted = Float32Array.from(env).sort();
const pct = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
const speech = pct(0.95), floor = pct(0.1);
const total = env.length * HOP, sil = silences(env, thr, 0.3);
const lead = sil.length && sil[0].start === 0 ? sil[0].end : 0;
const last = sil[sil.length - 1];
const tail = last && last.end >= total - 0.02 ? last.end - last.start : 0;
const gaps = sil.filter(r => r.start > 0 && r.end < total - 0.02).map(r => r.end - r.start);

console.log(`FILE: ${file}`);
console.log(`FORMAT (ffprobe): ${probe.status === 0 ? probe.stdout.trim().split("\n").join(", ") : "ffprobe not available"}`);
console.log(`LENGTH: ${f1(dur)} s`);
console.log(`LOUDNESS: peak ${f1(db(peak))} dBFS, speech level ${f1(db(speech))} dBFS, room-noise level ${f1(db(floor))} dBFS, gap speech-to-noise ${f1(db(speech) - db(floor))} dB`);
console.log(`CLIPPED SAMPLES: ${((hot / x.length) * 100).toFixed(3)} %`);
console.log(`SILENCE AT START: ${f1(lead)} s, AT END: ${f1(tail)} s`);
console.log(`PAUSES >= 0.3 s INSIDE THE RECORDING: ${gaps.length}${gaps.length ? " (" + gaps.slice(0, 30).map(f1).join(", ") + " s)" : ""}`);

const notes: string[] = [];
if (lead < 1.5) notes.push(`starts after only ${f1(lead)} s of silence (plan: about 2 s of room tone at the start).`);
if (hot > 0 || db(peak) > -1) notes.push("too loud somewhere (clipping): put the phone a little farther away or speak a bit softer.");
if (db(speech) < -30) notes.push("very quiet: move closer (15-20 cm) or raise the recording level.");
if (db(speech) - db(floor) < 25) notes.push("the room is noisy compared to the voice: close windows, switch off fans, record somewhere with soft things around.");
console.log(notes.length ? "NOTES:\n - " + notes.join("\n - ") : "NOTES: nothing worrying measured. (This cannot judge how the voice sounds, only the numbers.)");
