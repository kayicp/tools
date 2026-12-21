// `npm run selftest`: checks the pure building blocks with made-up data, so a later change that breaks them is caught at once.
// Covers: voice.ts (loudness, pause finding, cutting one long recording into lines, trimming, WAV bytes) and ffmpeg-mix.ts (the sound-mix command).
// `npm run verify` runs this too. Exit code 1 if anything fails.
import { envelope, threshold, silences, autoCuts, trimRange, wav, peaks, mono, HOP } from "../src/voice";
import { mixArgs } from "./ffmpeg-mix";
import { wavSeconds, readClips } from "./clips";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { repair } from "../src/repair";
import { validate } from "../src/validate";

let fails = 0;
const t = (name: string, ok: boolean, detail = "") => {
  if (!ok) { fails++; console.log(`FAIL  ${name}${detail ? "  " + detail : ""}`); }
};
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

// ---- made-up "recording": three 1-second tone bursts with silence between, 16 kHz, a little deterministic noise
const SR = 16000, BURSTS: [number, number][] = [[0.5, 1.5], [2.5, 3.5], [4.5, 5.5]], TOTAL = 6.5;
const x = new Float32Array(Math.round(SR * TOTAL));
let seed = 1;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 - 0.5; };
for (let i = 0; i < x.length; i++) {
  const s = i / SR;
  const on = BURSTS.some(([a, b]) => s >= a && s < b);
  x[i] = (on ? 0.3 * Math.sin(2 * Math.PI * 220 * s) : 0) + 0.0005 * rnd();
}

// envelope: one value per 10 ms; loud inside a burst (0.3 / sqrt 2 = 0.212), quiet between
const env = envelope(x, SR);
t("envelope length", env.length === Math.ceil(x.length / Math.round(SR * HOP)), `got ${env.length}`);
t("envelope loud part", near(env[100], 0.212, 0.03), `got ${env[100]}`);
t("envelope quiet part", env[200] < 0.002, `got ${env[200]}`);

const thr = threshold(env);
t("threshold between quiet and loud", thr > 1e-4 && thr < 0.2, `got ${thr}`);
t("threshold of nothing", threshold(new Float32Array(0)) === 1e-4);

// silences: with a 0.6 s minimum only the three 1-second gaps count (the 0.5 s lead-in is too short)
const sil = silences(env, thr, 0.6);
t("three long silences", sil.length === 3, `got ${sil.length}`);
t("middle silence position", sil.length === 3 && near(sil[0].start, 1.5, 0.05) && near(sil[0].end, 2.5, 0.05) && near(sil[1].start, 3.5, 0.05) && near(sil[1].end, 4.5, 0.05));
t("lead-in counts with a shorter minimum", silences(env, thr, 0.4).length === 4);

// autoCuts: 3 lines -> 2 cuts in the middle of the two inner gaps; never at the very start or end
const cuts = autoCuts(x, SR, 3);
t("autoCuts finds 2 cuts", cuts.length === 2, `got ${cuts.length}`);
t("autoCuts positions", cuts.length === 2 && near(cuts[0], 2.0, 0.1) && near(cuts[1], 4.0, 0.1), `got ${cuts.join(", ")}`);
t("autoCuts for one line", autoCuts(x, SR, 1).length === 0);
t("autoCuts asks for more than exist", autoCuts(x, SR, 9).length <= 2);

// trimRange: the middle burst (2.5-3.5 s) inside a wider window, plus 80 ms of breathing room each side
const [s0, s1] = trimRange(x, SR, 1.6, 4.4, thr);
t("trim start", near(s0 / SR, 2.42, 0.05), `got ${s0 / SR}`);
t("trim end", near(s1 / SR, 3.58, 0.05), `got ${s1 / SR}`);
const [q0, q1] = trimRange(x, SR, 1.6, 2.4, thr); // only silence in the window: keep it all
t("trim of silence keeps the window", q0 === Math.floor(1.6 * SR) && q1 === Math.ceil(2.4 * SR));

// peaks, mono
const pk = peaks(x, 13);
t("peaks size", pk.length === 13);
t("peaks of a burst", near(pk[2], 0.3, 0.02), `got ${pk[2]}`);
const m = mono({ numberOfChannels: 2, length: 2, getChannelData: (c: number) => (c === 0 ? Float32Array.of(1, 0) : Float32Array.of(0, 1)) });
t("mono averages channels", m.length === 2 && near(m[0], 0.5, 1e-6) && near(m[1], 0.5, 1e-6));

// wav bytes: header fields + the samples survive a round trip
const w = wav(Float32Array.of(0, 0.5, -0.5, 1, -1, 2), 22050), v = new DataView(w), tag = (o: number) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
t("wav size", w.byteLength === 44 + 12);
t("wav tags", tag(0) === "RIFF" && tag(8) === "WAVE" && tag(12) === "fmt " && tag(36) === "data");
t("wav format", v.getUint16(20, true) === 1 && v.getUint16(22, true) === 1 && v.getUint32(24, true) === 22050 && v.getUint16(34, true) === 16);
t("wav samples", near(v.getInt16(46, true) / 32767, 0.5, 1e-3) && near(v.getInt16(48, true) / 32768, -0.5, 1e-3) && v.getInt16(52, true) === -32768 && v.getInt16(54, true) === 32767, "(2.0 must clamp to full scale)");

// ---- the sound-mix command (no ffmpeg needed: only the text of the command is checked)
const files = { sfx: [{ f: "a.wav", start: 1.2 }], music: [{ f: "m.wav", start: 0, end: 10, gain: 0.1 }] };
const graph = (a: string[] | undefined) => (a ? a[a.indexOf("-filter_complex") + 1] : "");
const count = (a: string[], s: string) => a.filter(z => z === s).length;

const plain = mixArgs("raw.mp4", "final.mp4", files, 10, false, false, 1, "measure");
t("mix (no voice, measure) exists", !!plain);
if (plain) {
  t("mix measures, writes nothing", plain.includes("null") && graph(plain).includes("ebur128") && !plain.includes("final.mp4"));
  t("mix delays the effect", graph(plain).includes("adelay=1200|1200"));
  t("mix loops the music", plain.includes("-stream_loop") && count(plain, "-i") === 3);
  t("no ducking without a voice", !graph(plain).includes("sidechaincompress"));
}
const ducked = mixArgs("raw.mp4", "final.mp4", files, 10, true, true, 1, "measure");
t("ducking with a voice", !!ducked && graph(ducked).includes("sidechaincompress") && graph(ducked).includes("asplit=2"));
const noDuck = mixArgs("raw.mp4", "final.mp4", files, 10, true, false, 1, "measure");
t("no ducking when switched off", !!noDuck && !graph(noDuck).includes("sidechaincompress"));
const fin = mixArgs("raw.mp4", "final.mp4", files, 10, true, true, 1, 3.5);
t("final pass applies the fixed gain", !!fin && graph(fin).includes("volume=3.50dB") && graph(fin).includes("alimiter") && fin[fin.length - 1] === "final.mp4" && fin.includes("copy"));
t("nothing to add -> undefined", mixArgs("raw.mp4", "final.mp4", { sfx: [], music: [] }, 10, false, false, 1, 0) === undefined);
t("only a voice -> undefined", mixArgs("raw.mp4", "final.mp4", { sfx: [], music: [] }, 10, true, true, 1, 0) === undefined);

// ---- voice clips for a render (scripts/clips.ts): length from the WAV header, then a folder of <line id>.wav files
const wavBytes = (seconds: number, sr = 22050) => Buffer.from(wav(new Float32Array(Math.round(seconds * sr)), sr));
t("wavSeconds one second", near(wavSeconds(wavBytes(1)), 1, 1e-6), `got ${wavSeconds(wavBytes(1))}`);
t("wavSeconds half a second at 48 kHz", near(wavSeconds(wavBytes(0.5, 48000)), 0.5, 1e-6));
t("wavSeconds of junk", Number.isNaN(wavSeconds(Buffer.from("this is not a wav file at all, not even close to one"))));
t("wavSeconds of a cut-off file", Number.isNaN(wavSeconds(wavBytes(1).subarray(0, 30))));
const clipTmp = fs.mkdtempSync(path.join(os.tmpdir(), "storyvid-selftest-")), clipIn = path.join(clipTmp, "in"), clipOut = path.join(clipTmp, "out");
fs.mkdirSync(clipIn); fs.mkdirSync(clipOut);
fs.writeFileSync(path.join(clipIn, "L2.wav"), wavBytes(0.5)); fs.writeFileSync(path.join(clipIn, "L1.wav"), wavBytes(1));
fs.writeFileSync(path.join(clipIn, "L9.wav"), wavBytes(1)); fs.writeFileSync(path.join(clipIn, "L3.wav"), Buffer.from("junk")); fs.writeFileSync(path.join(clipIn, "notes.txt"), "x");
const got = readClips(clipIn, ["L1", "L2", "L3", "L4"], clipOut);
t("readClips keeps line order and usable clips only", got.clips.map(c => c.id).join() === "L1,L2", `got ${got.clips.map(c => c.id).join()}`);
t("readClips lengths", got.clips.length === 2 && near(got.clips[0].seconds, 1, 1e-6) && near(got.clips[1].seconds, 0.5, 1e-6));
t("readClips copies the files for Remotion", got.clips.every(c => fs.existsSync(path.join(clipOut, c.src))) && got.clips[0].src === "clip-L1.wav");
t("readClips notes an unknown line and an unreadable file", got.notes.length === 2 && got.notes.some(n => n.includes("L9")) && got.notes.some(n => n.includes("L3")), got.notes.join(" | "));
t("readClips of a missing folder", readClips(path.join(clipTmp, "nope"), ["L1"], clipOut).clips.length === 0);
fs.rmSync(clipTmp, { recursive: true, force: true });

// ---- repair.ts: break the example episode in mechanical ways; repair must give back a valid episode, say what it did, and never touch the input
try {
  const exDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../SPEC/examples");
  const rd = (f: string) => JSON.parse(fs.readFileSync(path.join(exDir, f), "utf8"));
  const sJ = rd("series.world.example.json"), eJ = rd("episode.world.example.json");
  const base = validate(sJ, eJ);
  t("repair baseline: the example has no errors", base.errors.length === 0, base.errors.join(" | "));
  const bad = JSON.parse(JSON.stringify(eJ));
  const ev0: any[] = bad.scenes[0].events;
  ev0[0].bogus = 1;                                                  // unknown field
  const sfx = ev0.find(v => v.type === "sfx"); if (sfx) sfx.name = String(sfx.name).toUpperCase(); // wrong case
  const wd = ev0.find(v => v.at && v.at.word); if (wd) { wd.at.line = String(wd.at.line).toLowerCase(); wd.at.word = "qqqqqqqq"; } // id case + a word that is not in the line
  const mv = bad.scenes.flatMap((sc: any) => sc.events).find((v: any) => v.type === "move"); if (mv) mv.how = "tiptoe"; // synonym
  if (bad.scenes.length > 2) bad.scenes[1].from = bad.scenes[1].to;     // gap between scenes (only if scene 2 has more than one line)
  const before = JSON.stringify(bad);
  const fx = repair(sJ, bad);
  const after = validate(fx.series, fx.episode);
  t("repair leaves the input alone", JSON.stringify(bad) === before);
  t("repair gives a valid episode", after.errors.length === 0, after.errors.slice(0, 3).join(" | "));
  t("repair reports what it did", fx.fixed.length >= 3, `got ${fx.fixed.length}: ${fx.fixed.join(" | ")}`);
  t("repair of an untouched example changes no wording", JSON.stringify(repair(sJ, eJ).episode.voiceover) === JSON.stringify(eJ.voiceover));
  t("repair of junk returns it as it is", repair("x", 5).fixed.length === 0);
} catch (err) { fails++; console.log(`FAIL  repair self-test crashed: ${(err as Error).message}`); }

console.log(fails ? `\n${fails} self-test(s) FAILED. Paste the FAIL lines to the agent.` : "Self-tests: all passed.");
process.exit(fails ? 1 : 0);
