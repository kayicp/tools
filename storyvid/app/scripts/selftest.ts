// `npm run selftest`: checks the pure building blocks with made-up data, so a later change that breaks them is caught at once.
// Covers: voice.ts (loudness, pause finding, cutting one long recording into lines, trimming, WAV bytes) and ffmpeg-mix.ts (the sound-mix command).
// `npm run verify` runs this too. Exit code 1 if anything fails.
import { tuckAt } from "../src/looks";
import { takeNeeds } from "../src/needs";
import { envelope, threshold, silences, autoCuts, trimRange, wav, peaks, mono, levelled, VOICE_RMS, HOP } from "../src/voice";
import { mixArgs } from "./ffmpeg-mix";
import { wavSeconds, readClips } from "./clips";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { repair } from "../src/repair";
import { validate } from "../src/validate";
import { checkEvery, fixEveryText, postKit, checkStory } from "../src/check";
import { speakerCentre, buildCameras, showCues, camX } from "../src/camera";
import { pick } from "../src/extract";
import { sample, sampleThings, buildWorld } from "../src/world";
import { looseHeld, trackThings } from "../src/things";
import { AREAS } from "../../assets/src/backdrops/spots";
import { editNotes } from "../src/edit";
import { estimate, END_HOLD, lineSeconds, anchorTime } from "../src/timing";
import { lookAt, sizeAt, unlitAt, openAt } from "../src/looks";
import { compileScripts } from "../src/compile";
import { toDigits, spoken, spokenCount } from "../src/numbers";
import { shotsOf, keptInserts } from "../src/shots";

let fails = 0;
const t = (name: string, ok: boolean, detail = "") => {
  if (!ok) { fails++; console.log(`FAIL  ${name}${detail ? "  " + detail : ""}`); }
};
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

// sloppy writing the app mends by itself (2026-12-27)
{
  const go = (body: string, head = "SCENE: bakery_inside | day | cozy_slow") => compileScripts(`EPISODE 1: T\n${head}\nHERE: momo, kiki\n${body}`, { cast: [{ id: "momo" }, { id: "kiki" }], locations: [] })[0]!;
  for (const see of ["momo's eyes widen", "kiki's ears droop", "momo sighs with relief", "momo claps hands happily", "momo and kiki both laugh", "momo rushes over to kiki", "momo tilts head", "momo eyes light up", "momo smells the bread",
    "momo yawns and stretches", "cut to black", "play music tender_sad", "confetti falls", "hearts appear", "a heart above momo", "question mark above momo", "momo \u2753", "momo waves goodbye to kiki"]) {
    const got = go(`momo: Oh.\nSEE: ${see}\nkiki: Well?`);
    t(`sloppy see: "${see}" is understood`, !got.wanted.length, got.wanted.join(" | "));
  }
  const d = go("momo: (whispering) Hi there. *jumps*\nkiki: It was *you*. [sighs]");
  t("directions are not spoken or shown", d.episode.voiceover.map((v: any) => v.text).join("/") === "Hi there./It was you." && d.episode.voiceover[0].tone === "whisper", JSON.stringify(d.episode.voiceover));
  const e = go("momo: Oh.", "SCENE: bakery_inside | evening | happy music").episode.scenes[0];
  t("\"evening\" and \"happy music\" are understood", e.timeOfDay === "sunset" && e.music?.track === "bouncy_happy", `${e.timeOfDay} ${e.music?.track}`);
}

// no SEE line the writer is likely to send is dropped (2026-12-30): every motion, face and icon the prompt lists, and every way of looking
{
  const md = fs.readFileSync(new URL("../../prompts/src/story.md", import.meta.url), "utf8");
  const list = (label: string) => md.match(new RegExp(`^${label}[^:\n]*: (.+)$`, "m"))![1]!.replace(/\([^)]*\)/g, "").split(", ").map(x => x.trim());
  const conj = (v: string) => { const [a, ...r] = v.split(" "); return [a!.replace(/(sh|ch|x)$/, "$1e") + "s", ...r].join(" "); };
  const sees: [string, string][] = [];
  for (const m of list("MOTIONS")) for (const v of [m, conj(m)]) sees.push([`momo ${v}${/^high five/.test(v) ? " kiki" : ""}`, "park"]);
  for (const f of [...list("FACES"), ...list("ICONS")]) sees.push([`momo ${f}`, "park"]);
  for (const spot of AREAS.burrow_village.spots) sees.push([`momo goes to ${spot.name}; momo looks at ${spot.name}`, "burrow_village"]);
  for (const v of ["looks at", "turns to", "stares at", "looks back at", "looks up at", "gazes at"]) {
    sees.push([`momo goes to kiki; momo ${v} kiki`, "park"]);
    for (const th of ["the sky", "the door", "her feet", "the house"]) sees.push([`momo ${v} ${th}`, "burrow_village"]);
  }
  for (const [see, backdrop] of sees) {
    const got = compileScripts(`EPISODE 1: T\nSCENE: x | day | cozy_slow\nHERE: momo, kiki\nmomo: Oh.\nSEE: ${see}\nkiki: Well?`, { cast: [{ id: "momo" }, { id: "kiki" }], locations: [{ id: "x", backdrop }] })[0]!;
    t(`prompt word: "${see}" is understood`, !got.wanted.length, got.wanted.join(" | "));
  }
}

// natural ways of saying what the app can show (2026-12-30): none of these may be dropped
for (const see of ["bun walks pip to house_door", "bun runs back to pip", "bun comes back to pip", "rain gets heavier", "umbrella flips inside out", "pip taps foot", "pip opens house_door", "bun is soaked",
  "pip waits at house_door", "bun splashes in a puddle", "pip watches bun", "pip calls after bun", "pip stops", "pip dries bun's ears"]) {
  const got = compileScripts(`EPISODE 1: T\nSCENE: x | rainy | cozy_slow\nHERE: bun, pip\nbun: Oh.\nSEE: bun takes out umbrella\nbun: Hm.\nSEE: ${see}\npip: Well?`, { cast: [{ id: "bun" }, { id: "pip" }], locations: [{ id: "x", backdrop: "burrow_village" }] })[0]!;
  t(`natural see: "${see}" is understood`, !got.wanted.length, got.wanted.join(" | "));
}

// a key put on a necklace goes to the neck, not onto the floor
{
  const got = compileScripts("EPISODE 1: T\nSCENE: x | day | cozy_slow\nHERE: nell\nnell: A key!\nSEE: nell takes out key\nnell: On it goes.\nSEE: nell wears a necklace", { cast: [{ id: "nell" }], locations: [{ id: "x", backdrop: "park" }] })[0]!;
  t("the key in the hand becomes the necklace", got.episode.scenes[0].events.some((e: any) => e.type === "change" && e.item === "key" && e.to === "gone"));
}

// story-lean.md is what the creator pastes: its idea slot, and the two things DeepSeek got wrong in ds-11 and ds-13.
{
  const lean = fs.readFileSync(new URL("../../prompts/src/story-lean.md", import.meta.url), "utf8");
  t("lean prompt: idea slot, doors do not open, a squash is a break", ["[PASTE YOUR STORY IDEA HERE]", "nobody goes inside a house", '"momo breaks cake"'].every(x => lean.includes(x)));
}
t("prompt says only one thing gets a zoom", fs.readFileSync(new URL("../../prompts/src/story.md", import.meta.url), "utf8").includes("zooms in on only ONE thing per video"));
t("prompt teaches looking at a spot or the sky", fs.readFileSync(new URL("../../prompts/src/story.md", import.meta.url), "utf8").includes('"looks at house_door" for a spot, "looks at the sky"'));

// numbers: shown as digits, timed and counted as spoken
for (const [from, to] of [["Three hours later.", "3 hours later."], ["twenty-five cookies", "25 cookies"], ["One hundred and five!", "105!"], ["a thousand times", "1000 times"],
  ["one day, no one came", "one day, no one came"], ["High five!", "High five!"], ["One, two, three.", "One, 2, 3."], ["two and three", "2 and 3"], ["Two of them.", "Two of them."], ["*forty* coins", "*40* coins"]])
  t(`numbers: "${from}" is written "${to}"`, toDigits(from!) === to, toDigits(from!));
t("numbers: 25 is said as two words", spoken("25.").join(" ") === "twenty five" && spokenCount("I have 125 coins") === 7, spoken("25.").join(" "));
t("numbers: digits take as long as the words", near(lineSeconds("I have 25 coins."), lineSeconds("I have twenty five coins."), 0.01));
t("numbers: the app's script shows digits", compileScripts("EPISODE 1: T\nSCENE: bakery_inside | day | cozy_slow\nHERE: momo\nmomo: I ate three pies.", { cast: [{ id: "momo" }], locations: [] })[0]!.episode.voiceover[0].text === "I ate 3 pies.");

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

// levelled: a quiet take and a loud take of the same words end up equally loud; silence is not blown up
for (const [label, k] of [["quiet", 0.1], ["loud", 2]] as const) {
  const out = levelled(x.map(v => v * k), SR), level = envelope(out, SR)[100]!;
  t(`levelled ${label} take`, near(level, VOICE_RMS, 0.015), `got ${level}`);
}
t("levelled leaves silence alone", levelled(new Float32Array(1600), SR).every(v => v === 0));

// the video holds after the last line, with recorded clips too (it used to cut on the last syllable)
{
  const ep: any = { voiceover: [{ id: "L1", speaker: "a", text: "Hi there." }], scenes: [{ to: "L1", transitionOut: "cut" }], episode: { endCard: { show: false } } };
  t("the end holds after the last line", near(estimate(ep, { L1: 2 }).total, 2 + END_HOLD, 1e-6), `got ${estimate(ep, { L1: 2 }).total}`);
}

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
// (the next example-based blocks are skipped when SPEC/examples is absent)
const haveEx = fs.existsSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../SPEC/examples/episode.world.example.json"));
if (!haveEx) console.log("SKIP  example-based self-tests (no SPEC/examples)");
if (haveEx) try {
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
  t("repair of an untouched example changes no wording", JSON.stringify(repair(sJ, eJ).episode.voiceover.map((l: any) => l.text)) === JSON.stringify(eJ.voiceover.map((l: any) => l.text)));
  t("repair of junk returns it as it is", repair("x", 5).fixed.length === 0);
} catch (err) { fails++; console.log(`FAIL  repair self-test crashed: ${(err as Error).message}`); }

// ---- several episodes in one paste (p08 answers all 8 at once): every one is checked, one paste asks for all the fixes
if (haveEx) try {
  const exDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../SPEC/examples");
  const rd = (f: string) => JSON.parse(fs.readFileSync(path.join(exDir, f), "utf8"));
  const sJ = rd("series.world.example.json"), eJ = rd("episode.world.example.json");
  const numbered = (n: number) => { const c = JSON.parse(JSON.stringify(eJ)); c.episode.number = n; return c; };
  const fence = (o: unknown) => "```json\n" + JSON.stringify(o, null, 1) + "\n```\n";
  const broken = numbered(2); broken.scenes[0].location = "nowhere";
  const cut = fence(numbered(3)).slice(0, 600); // a reply that stopped half way, then written again by "resume"
  const text = fence(sJ) + "STAGING PLAN\n" + fence(numbered(1)) + fence(broken) + cut + "\nresume\n" + fence(sJ) + fence(numbered(3));
  const all = checkEvery(text);
  t("all episodes are found", all.map(a => a.num).join() === "1,2,3", `got ${all.map(a => a.num).join()}`);
  t("the good ones pass, the broken one does not", all.length === 3 && all[0].errors.length === 0 && all[1].errors.length > 0 && all[2].errors.length === 0, all.map(a => `${a.num}: ${a.errors[0] ?? "ok"}`).join(" | "));
  const fix = fixEveryText(all);
  t("one paste names only the failing episode", fix.includes("FOR EPISODE 2 ONLY") && !fix.includes("EPISODE 1") && !fix.includes("EPISODE 3"), fix.slice(0, 200));
  t("no fix text when all pass", fixEveryText(all.filter(a => !a.errors.length)) === "");
} catch (err) { fails++; console.log(`FAIL  multi-episode self-test crashed: ${(err as Error).message}`); }

// ---- camera: when not everyone fits, the speaker stays whole and nobody else is sliced if that can be avoided
{
  const whole = (c: number, p: number) => Math.abs(p - c) <= 376, gone = (c: number, p: number) => Math.abs(p - c) >= 664;
  for (const xs of [[1000, 1900, 1100], [1000, 500, 1500], [1000, 1600, 950]]) {
    const c = speakerCentre(xs, xs[0], 2160);
    t(`camera keeps the speaker whole ${xs}`, whole(c, xs[0]), `centre ${c}`);
    t(`camera slices nobody ${xs}`, xs.every(p => whole(c, p) || gone(c, p)), `centre ${c}`);
  }
}

// ---- camera: the opening pan of a new place never leaves the person who is talking out of the picture
{
  for (const x of [330, 2000, 2900]) {
    const sw: any = { id: "S1", location: "v", backdrop: "burrow_village", width: 3240, t0: 0, t1: 3, legacy: false, things: [], ops: [], talk: [], tracks: [{ character: "a", x0: x, facing0: "right", spawnT: 0, segs: [] }] };
    const cam = buildCameras([sw], () => "a")[0]!;
    const seen = [0, 0.4, 0.8, 1.2, 1.6, 2.5].every(s => x - camX(cam, s) >= 120 && x - camX(cam, s) <= 960);
    t(`opening pan keeps the speaker in view (x ${x})`, seen, `starts at ${camX(cam, 0)}`);
  }
}

// ---- the hook (2026-12-27): under a NARRATOR the first frame already shows who the story is about
{
  for (const [a, z] of [[930, 1300], [1700, 2100], [2600, 2950]] as const) {
    const who = (id: string, x: number) => ({ character: id, x0: x, facing0: "right", spawnT: 0, segs: [] });
    const sw: any = { id: "S1", location: "v", backdrop: "burrow_village", width: 3240, t0: 0, t1: 3, legacy: false, things: [], ops: [], talk: [], tracks: [who("a", a), who("b", z)] };
    const cam = buildCameras([sw], () => undefined)[0]!;
    const seen = [0, 0.4, 0.8, 1.6, 2.5].every(s => [a, z].every(x => x - camX(cam, s) >= 120 && x - camX(cam, s) <= 960));
    t(`narrator opening keeps both in view (${a}, ${z})`, seen, `starts at ${camX(cam, 0)}`);
  }
}

// ---- a "held" accessory that the story moves is one object: it starts in the hand, no pick_up needed
{
  const series = { locations: [{ id: "a", backdrop: "x" }], cast: [{ id: "rat", accessories: { held: "stamp" } }] };
  const scene = (events: any[]) => ({ scenes: [{ location: "a", actors: [], props: [], events }] });
  const ev = [{ type: "give", at: 0, character: "rat", to: "kiki", item: "stamp" }];
  t("moved held item is found", looseHeld(series, scene(ev)).get("stamp") === "rat");
  t("untouched held item stays on the body", looseHeld(series, scene([])).size === 0);
  const th = trackThings(series, scene(ev), () => 0, {});
  t("it starts in the owner's hand", th.scenes[0].start.some(s => s.item === "stamp" && s.holder === "rat"));
}

// ---- slips seen in the first 8-episode p08 reply (2026-12-22): repaired or only warned, so they need no WAM round
try {
  const series = { locations: [{ id: "t", backdrop: "bakery_inside" }], cast: [{ id: "momo" }, { id: "rat", accessories: { held: "carrot" } }] };
  const ep = {
    voiceover: [{ id: "L1", speaker: "momo", text: "one" }, { id: "L2", speaker: "rat", text: "two" }],
    scenes: [
      { location: "t", from: "L1", to: "L1", actors: [{ character: "momo", at: "counter" }], props: [{ name: "cookie", at: "counter" }, { name: "flower", at: "cookie" }], events: [] },
      { location: "t", from: "L2", to: "L2", actors: [{ character: "momo" }, { character: "rat", at: "flour_sacks" }], props: [], events: [] },
    ],
  };
  const fx: any = repair(series, ep).episode;
  t("a thing 'at' another thing gets its spot", fx.scenes[0].props[1].at === "counter", JSON.stringify(fx.scenes[0].props));
  t("a pop-in becomes a walk-in", fx.scenes[1].actors.length === 1 && fx.scenes[1].events.some((e: any) => e.type === "enter" && e.character === "rat" && e.from === "street_door" && e.to === "flour_sacks"), JSON.stringify(fx.scenes[1]));
  const again = trackThings(series, { scenes: [{ location: "t", actors: [], props: [], events: [{ type: "pick_up", at: 0, character: "rat", item: "carrot" }] }] }, () => 0, {});
  t("picking up what you hold is only a warning", again.errors.length === 0 && again.warnings.length === 1, again.errors.join(" | "));
} catch (err) { fails++; console.log(`FAIL  p08-slip self-test crashed: ${(err as Error).message}`); }

// ---- staging never blocks a video (creator 2026-12-22): break the example's staging badly; it must still build
if (haveEx) try {
  const exDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../SPEC/examples");
  const rd = (f: string) => JSON.parse(fs.readFileSync(path.join(exDir, f), "utf8"));
  const sJ = rd("series.world.example.json"), bad = rd("episode.world.example.json");
  for (const sc of bad.scenes.slice(1)) sc.actors = [];
  bad.scenes[0].events.push({ at: { line: bad.voiceover[0].id, edge: "end" }, type: "put_down", character: sJ.cast[0].id, item: "coin" });
  const fx = repair(sJ, bad), res = validate(fx.series, fx.episode);
  t("broken staging still builds", res.errors.length === 0, res.errors.slice(0, 3).join(" | "));
  t("missing characters are put back", fx.fixed.length > 0);
} catch (err) { fails++; console.log(`FAIL  staging self-test crashed: ${(err as Error).message}`); }

// ---- missing-picture notes, and a sad ending that stays quiet
{
  const L = (who: string, text: string, ...see: string[]) => ({ who, text, see });
  t("notes: a clean opening has none", editNotes([L("momo", "Do not eat it.", "big cookie"), L("kiki", "Why?")]).length === 0);
  const bad = editNotes([L("narrator", "Once upon a time."), L("momo", "I\u2019m so sad."), L("momo", "ok")]);
  t("notes: only the missing pictures, no taste advice", bad.length === 2, bad.join(" | "));
  const run = (music: string) => compileScripts(`EPISODE 1: T\nSCENE: bakery_inside | day | ${music}\nHERE: momo, kiki\nmomo: It is gone.\nSEE: momo cry\nkiki: Yes.\nSEE: kiki sad`, { cast: [{ id: "momo" }, { id: "kiki" }] })[0]!.episode;
  const sounds = (e: any) => e.scenes.flatMap((s: any) => s.events.filter((v: any) => v.type === "sfx").map((v: any) => v.name)).join();
  t("sad ending: no comic sound, no bright sting", sounds(run("tender_sad")) === "", sounds(run("tender_sad")));
  t("happy track keeps the sting", sounds(run("bouncy_happy")).includes("sting_rising_bright"));
  t("the cover is the hook, not the ending", run("cozy_slow").episode.coverLine === "L1");
}

// ---- the bigger kit (SPEC/06): changes to things, counts, face zoom, screen shake, cards. It must compile to a VALID episode.
try {
  const series = { schemaVersion: "1.0", series: { title: "K", slug: "k" }, cast: [{ id: "momo", displayName: "Momo", species: "bunny", colors: { main: "caramel" } }, { id: "kiki", displayName: "Kiki", species: "bunny", colors: { main: "mint" } }], locations: [{ id: "bakery", backdrop: "bakery_inside" }] };
  const script = "EPISODE 1: Kit\nSCENE: bakery | day | cozy_slow\nHERE: momo, kiki\nmomo: Three coins for one pie.\nSEE: pie on counter; momo shows 3 coin\nkiki: Look.\nSEE: pie breaks; zoom on momo\nmomo: Oh no.\nSEE: screen shake; card SOLD OUT; shout CRASH!\nkiki: Mine now.\nSEE: kiki breaks key; big momo";
  const c = compileScripts(script, series)[0]!, sc: any = c.episode.scenes[0], ev: any[] = sc.events;
  t("kit: nothing unknown", c.wanted.length === 0, c.wanted.join(" | "));
  t("kit: three coins", ev.some(e => e.type === "closeup" && e.item === "coin" && e.count === 3));
  t("kit: the pie and the key break", ["pie", "key"].every(i => ev.some(e => e.type === "change" && e.item === i && e.to === "broken")));
  t("kit: an unseen thing is shown big when it changes", ev.some(e => e.type === "closeup" && e.item === "key"));
  t("kit: face zooms and shake", ev.filter(e => e.type === "camera" && e.move === "push_to_face").length === 2 && ev.some(e => e.type === "camera" && e.move === "shake_big"));
  t("kit: cards", ["SOLD OUT", "CRASH!"].every(x => sc.onScreenText.some((o: any) => o.text === x)));
  const res = validate(series, c.episode);
  t("kit: the episode is valid", res.errors.length === 0, res.errors.slice(0, 3).join(" | "));
  const hid = compileScripts("EPISODE 1: Hide\nSCENE: bakery | day | cozy_slow\nHERE: momo, kiki\nmomo: Nothing here.\nSEE: momo hides cookie\nkiki: Really?\nSEE: momo shows cookie", series)[0]!.episode;
  const to = hid.scenes[0].events.filter((e: any) => e.type === "change").map((e: any) => e.to).join();
  t("hide: goes behind the back, comes out when shown", to === "hidden,unhidden" && validate(series, hid).errors.length === 0, to);
} catch (err) { fails++; console.log(`FAIL  kit self-test crashed: ${(err as Error).message}`); }

// ---- walking past someone never makes anyone jump, and time passing is always a time_skip (creator 2026-12-24)
try {
  const sw: any = { id: "S1", location: "b", backdrop: "bakery_inside", width: 2160, t0: 0, t1: 6, legacy: false, things: [], ops: [], talk: [], tracks: [
    { character: "a", x0: 580, facing0: "right", spawnT: 0, segs: [{ t0: 1, t1: 4.4, x0: 580, x1: 1650, how: "walk", kind: "move", origin: "spot" }] },
    { character: "b", x0: 930, facing0: "left", spawnT: 0, segs: [] },
  ] };
  let jump = 0, last: number[] | undefined;
  for (let f = 0; f <= 180; f++) {
    const xs = sample(sw, f / 30).map(p => p.x);
    if (last) jump = Math.max(jump, ...xs.map((x, i) => Math.abs(x - last![i]!)));
    last = xs;
  }
  t("passing: nobody jumps between two frames", jump < 30, `biggest step ${jump.toFixed(0)} px`);
  const mid = sample(sw, 2.1);
  t("passing: the walker is in front", mid[0]!.depth > mid[1]!.depth && mid[0]!.pass > 0, JSON.stringify(mid.map(p => [p.depth, p.pass])));
  const series = { cast: [{ id: "momo" }, { id: "kiki" }] };
  const skips = (body: string) => compileScripts(`EPISODE 1: T\nSCENE: bakery_inside | day | cozy_slow\nHERE: momo, kiki\nmomo: One.\n${body}`, series)[0]!.episode.scenes;
  const sky = skips("SCENE: bakery_inside | night\nkiki: Two.");
  t("time: day to night is a time skip", sky.length === 2 && sky[0].transitionOut === "time_skip");
  const card = skips("kiki: Two.\nSEE: card NEXT MORNING\nmomo: Three.");
  t("time: a time card starts a new scene and stays on screen", card.length === 2 && card[0].transitionOut === "time_skip" && card[1].timeJump === true && card[1].onScreenText.some((o: any) => o.text === "NEXT MORNING") && card[1].actors.length === 2, JSON.stringify(card.map((s: any) => [s.from, s.to, s.transitionOut, s.timeJump])));
  const own = skips("LATER: bakery_inside | night | star_wipe\nkiki: Two.");
  t("transition: the writer's choice is used", own[0].transitionOut === "star_wipe" && own[1].timeJump === true && own[1].timeOfDay === "night", JSON.stringify(own.map((s: any) => [s.transitionOut, s.timeJump])));
  t("heading: music is found without a time", skips("SCENE: bakery_inside | tender_sad\nkiki: Two.").at(-1).music?.track === "tender_sad");
  const magic = skips("SEE: kiki leaves by poof\nmomo: Gone?\nkiki: Boo.\nSEE: kiki enters by drop")[0].events;
  t("magic exit and entrance", magic.some((e: any) => e.type === "move" && e.to === "poof") && magic.some((e: any) => e.type === "enter" && e.from === "drop"), JSON.stringify(magic));
  const kept = skips("SEE: momo cry\nSCENE: bakery_inside\nkiki: Two.");
  t("a face stays on into the next scene", kept.at(-1).actors.find((a: any) => a.character === "momo")?.expression === "cry", JSON.stringify(kept.map((s: any) => s.actors)));
  const late = skips("LATER: bakery_inside\nkiki: Two.\nSEE: letter on counter");
  t("a thing that turns up later does not lie there from the start", !late[0].props.length && late[1].props.some((p: any) => p.name === "letter"), JSON.stringify(late.map((s: any) => s.props)));
  t("transition: another word for it is understood", skips("SCENE: bakery_inside | day | fade to black\nkiki: Two.")[0].transitionOut === "fade_black");
  const asSkip = skips("SCENE: bakery_inside | day | time skip\nkiki: Two.");
  t("transition: a time_skip means time passed", asSkip[0].transitionOut === "time_skip" && asSkip[1].timeJump === true);
  const appear = skips("LATER: bakery_inside\nmomo: Two.\nSEE: kiki leaves\nLATER: bakery_inside\nmomo: Three.\nSEE: kiki enters by poof").at(-1).events.find((e: any) => e.type === "enter");
  t("magic entrance waits for the picture after a time skip", appear?.at.offsetMs === 900, JSON.stringify(appear));
  const told = (body: string) => compileScripts(`EPISODE 1: T\nSCENE: bakery_inside | day | cozy_slow\nHERE: momo, kiki\nmomo: One.\n${body}`, series)[0]!.fix!.some(x => x.includes("jump in time"));
  const labelled = (body: string) => compileScripts(`EPISODE 1: T\nSCENE: bakery_inside | day | cozy_slow\nHERE: momo, kiki\nmomo: One.\n${body}`, series)[0]!;
  const silent = labelled("LATER: bakery_inside\nkiki: Two.");
  t("time skip: silence about it gets a label, not a warning", silent.episode.scenes[1].onScreenText.some((o: any) => o.text === "LATER") && !told("LATER: bakery_inside\nkiki: Two."), JSON.stringify(silent.fix));
  t("time skip: a dark sky needs no label", !labelled("LATER: bakery_inside | night\nkiki: Two.").episode.scenes[1].onScreenText.length);
  t("she = the one just spoken of", !labelled("SEE: kiki waves; she nods").wanted.length);
  t("time skip: a narrator line is enough", !told("LATER: bakery_inside\nnarrator: One hour later."));
  const big = skips("kiki: Two.\nSEE: big letter")[0];
  t("zoom: a thing the camera goes to is in the picture", big.props.some((p: any) => p.name === "letter") && big.events.some((e: any) => e.type === "closeup" && e.item === "letter"), JSON.stringify(big.props));
  const more = compileScripts("EPISODE 1: T\nSCENE: bakery_inside | day | cozy_slow\nHERE: momo, kiki\nmomo: It was *you*.\nSEE: momo looks at kiki; kiki points at momo; momo sighs; screen rain\nkiki: Me?\nSEE: kiki blushes; screen off", series)[0]!;
  const did: any[] = more.episode.scenes[0].events;
  t("see: looks at, points at, sighs, blushes are understood", !more.wanted.length && ["look_left", "point", "droop"].every(n => did.some(e => e.type === "action" && e.name === n)) && did.some(e => e.type === "expression" && e.value === "shy"), more.wanted.join(" | "));
  for (const [label, before] of [["own hand", "momo takes pie out of bag"], ["friend's hand", "kiki takes pie out of bag"], ["on the floor", "pie on counter"], ["never mentioned", "kiki waves"]]) {
    const got = compileScripts(`EPISODE 1: T\nSCENE: bakery_inside | day | cozy_slow\nHERE: momo, kiki\nmomo: Oh.\nSEE: ${before}\nkiki: Well?\nSEE: momo looks at pie`, series)[0]!;
    t(`see: "looks at pie" works (${label})`, !got.wanted.length && got.episode.scenes[0].events.some((e: any) => e.type === "action" && e.character === "momo" && /^(lean_in|look_left|look_right)$/.test(e.name)), got.wanted.join(" | "));
  }
  for (const see of ["momo pats kiki", "momo and kiki hold hands", "momo feeds kiki cookie", "momo and kiki share the pie", "momo tucks kiki in", "momo puts hat on kiki", "momo wears a scarf", "momo takes off the hat"]) {
    const got = compileScripts(`EPISODE 1: T\nSCENE: bakery_inside | day | cozy_slow\nHERE: momo, kiki\nmomo: Oh.\nSEE: ${see}\nkiki: Well?`, series)[0]!;
    t(`see: "${see}" is understood`, !got.wanted.length && got.episode.scenes[0].events.some((e: any) => ["action", "wear", "eat"].includes(e.type)), got.wanted.join(" | "));
  }
  for (const see of ["momo stirs the soup", "momo sweeps", "momo washes cup", "momo draws", "momo fixes clock", "momo plants flower", "it starts to snow", "leaves fall", "butterfly lands on momo", "fireworks", "momo turns off the light", "balloon floats away"]) {
    const got = compileScripts(`EPISODE 1: T\nSCENE: bakery_inside | day | cozy_slow\nHERE: momo, kiki\nmomo: Oh.\nSEE: ${see}\nkiki: Well?`, series)[0]!;
    t(`see: "${see}" is understood`, !got.wanted.length && got.episode.scenes[0].events.some((e: any) => ["action", "screen", "change"].includes(e.type)), got.wanted.join(" | "));
  }
  t("see: screen off ends the rain with the line before", did.find(e => e.type === "screen")?.durationLines === 1);
  t("a *marked* word is big and said without stars", more.episode.voiceover[0].text === "It was you." && more.episode.emphasis.some((e: any) => e.line === "L1" && e.word === "you"), JSON.stringify(more.episode.emphasis));
  const full = { schemaVersion: "1.0", series: { title: "K", slug: "k" }, cast: series.cast.map((c: any, i: number) => ({ id: c.id, displayName: c.id, species: "bunny", colors: { main: i ? "mint" : "caramel" } })), locations: [{ id: "bakery", backdrop: "bakery_inside" }] };
  const play = compileScripts("EPISODE 1: T\nSCENE: bakery | day | cozy_slow\nHERE: momo, kiki\nmomo (whispering): Catch.\nSEE: momo throws cookie to kiki; everyone jumps\nkiki (shouting): Got it!\nSEE: momo and kiki smile; kiki trips; momo falls asleep", full)[0]!;
  const acts: any[] = play.episode.scenes[0].events, n = (f: (e: any) => boolean) => acts.filter(f).length;
  t("see: throws, everyone, a and b, trips, falls asleep", !play.wanted.length && n(e => e.type === "give" && e.toss) === 1 && n(e => e.name === "jump") === 2 && n(e => e.value === "happy") === 2 && n(e => e.name === "fall_over") === 1 && n(e => e.name === "zzz") === 1, play.wanted.join(" | ") + JSON.stringify(acts));
  t("how to say it: whisper and shout reach the bubble", play.episode.voiceover.map((l: any) => l.tone).join() === "whisper,shout");
  t("new abilities make a valid episode", validate(full, play.episode).errors.length === 0, validate(full, play.episode).errors.slice(0, 3).join(" | "));
  const memory = skips("SCENE: bakery_inside | day | fade_white\nHERE: kiki\nkiki: Two.");
  t("a memory in the same place shows only who is listed", memory[1].actors.map((a: any) => a.character).join() === "kiki", JSON.stringify(memory[1].actors));
} catch (err) { fails++; console.log(`FAIL  passing/time-skip self-test crashed: ${(err as Error).message}`); }

try {
  const home = { schemaVersion: "1.0", series: { title: "H", slug: "h" }, cast: ["momo", "kiki"].map(id => ({ id, displayName: id, species: "bunny", colors: { main: "mint" } })), locations: [{ id: "den", backdrop: "home_living" }] };
  const c = compileScripts("EPISODE 1: T\nSCENE: den | night | cozy_slow\nHERE: momo, kiki\nmomo: Tea first.\nSEE: momo drinks tea; phone rings\nkiki: Then a story.\nSEE: kiki reads book; momo goes to bed; momo goes to sleep", home)[0]!;
  const ev: any[] = c.episode.scenes[0].events, any = (f: (e: any) => boolean) => ev.some(f);
  t("home: drink, ring, read, bed and sleep are understood", !c.wanted.length && any(e => e.type === "change" && e.item === "phone" && e.to === "shaking") && any(e => e.name === "phone_ring") && any(e => e.type === "move" && e.to === "bed") && any(e => e.name === "zzz") && !any(e => e.type === "eat") && ["cup", "book"].every(i => any(e => e.item === i)), c.wanted.join(" | ") + JSON.stringify(ev));
  t("home: the episode is valid and needs nothing new", validate(home, c.episode).errors.length === 0 && !takeNeeds(home, c.episode).needs.length, validate(home, c.episode).errors.slice(0, 3).join(" | "));
} catch (err) { fails++; console.log(`FAIL  home self-test crashed: ${(err as Error).message}`); }

// ---- doors (creator 2026-12-24): from the market into the bakery and out again
try {
  const full = { schemaVersion: "1.0", series: { title: "D", slug: "d" }, cast: ["momo", "kiki"].map(id => ({ id, displayName: id, species: "bunny", colors: { main: "mint" } })), locations: [{ id: "market", backdrop: "market" }, { id: "bakery", backdrop: "bakery_inside" }] };
  const run = (body: string) => compileScripts(`EPISODE 1: T\nSCENE: market | day | cozy_slow\nHERE: momo, kiki\nmomo: Bread!\n${body}`, full)[0]!;
  const evs = (c: any, i: number) => c.episode.scenes[i]?.events ?? [];
  const wrote = run("SEE: momo goes into the bakery\nSCENE: bakery | day\nmomo: Hello?");
  t("door: momo goes through the bakery door", evs(wrote, 0).some((e: any) => e.type === "move" && e.to === "bakery_door" && e.inside === true), wrote.wanted.join(" | ") + JSON.stringify(evs(wrote, 0)));
  t("door: and walks in from the street door inside", evs(wrote, 1).some((e: any) => e.type === "enter" && e.character === "momo" && e.from === "street_door"), JSON.stringify(evs(wrote, 1)));
  t("door: the episode is valid", validate(full, wrote.episode).errors.length === 0, validate(full, wrote.episode).errors.slice(0, 3).join(" | "));
  const forgot = run("SEE: momo enters the shop\nmomo: Smells good.");
  t("door: a forgotten SCENE line still follows them in", forgot.episode.scenes.length === 2 && forgot.episode.scenes[1].location === "bakery", JSON.stringify(forgot.episode.scenes.map((s: any) => s.location)));
  const back = run("SEE: momo goes inside\nSCENE: bakery\nmomo: One loaf.\nSEE: momo goes outside\nSCENE: market\nmomo: Done.");
  t("door: coming back out uses the bakery door", evs(back, 2).some((e: any) => e.type === "enter" && e.from === "bakery_door"), back.wanted.join(" | ") + JSON.stringify(evs(back, 2)));
  t("door: the friend outside is still there", back.episode.scenes[2]?.actors.some((a: any) => a.character === "kiki"), JSON.stringify(back.episode.scenes[2]?.actors));
  const more = run("SEE: momo walks in; momo knocks; momo sits on the bench; momo pays kiki; kiki hands momo the bread");
  t("door words: walking in is not walking out, and the new verbs are known", !more.wanted.length && !evs(more, 0).some((e: any) => e.inside), more.wanted.join(" | "));
} catch (err) { fails++; console.log(`FAIL  door self-test crashed: ${(err as Error).message}`); }

// ---- the prompt and the app agree (creator 2026-12-24: whatever the app can do, story.md teaches): each sentence is in the prompt AND understood
try {
  const md = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../prompts/src/story.md"), "utf8");
  const cast = { cast: [{ id: "momo" }, { id: "kiki" }] };
  const compile = (place: string, see: string) => compileScripts(`EPISODE 1: T\nSCENE: ${place} | day | cozy_slow\nHERE: kiki\nkiki: One.\nSEE: ${see}`, cast)[0]!;
  // said by real writers (2026-12-26): must be read, not reported back
  for (const s of ["question icon", "kiki question icon", "momo taps calculator", "momo turns to camera", "momo winks at the camera", "momo falls down", "momo trips over", "momo trembles with fear", "momo moves closer", "momo whispers to kiki", "momo smiles warmly at kiki", "momo has an idea", "momo does nothing"])
    t(`reader: "${s}" is understood`, !compile("park", s).wanted.length, compile("park", s).wanted.join(" | "));
  const sentences = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../prompts/src/story.md"), "utf8");
  t("prompt teaches near misses and where held goes", sentences.includes('the first one must "leaves" before the second one "enters"') && sentences.includes('Inside "accessories" a character may also have "held"'));
  const taught: [string, string[]][] = [
    ["home_living", ["momo tucks kiki in", "momo stirs the soup", "momo draws", "momo sweeps", "momo washes cup", "momo fixes clock", "momo plants flower"]],
    ["park", ["momo goes to the bench", "momo sits on the bench", "momo knocks", "momo waits", "momo walks away", "momo comes back",
      "momo walks over", "momo hands cookie back", "momo turns back", "momo kneels", "momo ducks", "momo pats kiki", "momo rolls her eyes", "momo crosses her arms"]],
    ["bakery_inside", ["momo goes into the kitchen", "momo goes outside", "momo bakes bread", "momo opens the door"]],
    ["burrow_village", ["momo goes home"]],
    ["market", ["momo goes into the bakery", "momo goes to the bakery", "momo comes out of the bakery", "momo picks up cookie", "momo holds up cup", "momo finds key",
      "momo opens gift_box", "momo opens box", "momo takes flower out of gift_box", "gift_box opens", "momo opens letter", "momo opens map", "momo opens book", "momo opens coin_bag", "momo opens padlock", "momo unlocks padlock", "momo closes book", "momo opens umbrella", "momo closes umbrella", "momo turns on flashlight", "momo turns off flashlight", "flower wilts", "flower blooms", "momo waters flower", "ice_cream melts", "egg hatches", "momo peels banana", "momo cuts cake", "momo deflates balloon", "momo blows up balloon", "momo fills basket", "momo empties cup", "umbrella starts open", "box starts open", "flashlight starts on", "cup starts empty", "flower starts wilted", "basket starts full", "cup is empty", "flower is fresh", "padlock is locked", "momo buys bread from kiki", "momo buys bread",
      "momo sells bread to kiki", "momo hands kiki the bread", "momo grabs cookie from kiki", "momo puts cookie down", "momo wants cake", "momo thinks of kiki",
      "momo turns to kiki", "momo pays kiki", "momo pays 3 coin to kiki", "momo nods", "momo gasps",
      "momo splits cookie", "momo pours tea", "momo pours kiki tea", "momo writes letter", "momo pulls kiki",
      "momo covers eyes", "momo catches cookie", "momo kicks ball", "momo kicks ball to kiki", "momo pops balloon", "balloon pops", "momo closes box", "momo wraps gift", "momo licks ice_cream",
      "momo swings umbrella", "momo digs", "momo digs up key", "momo rings the bell", "momo sings", "momo cheers kiki on", "momo jumps back", "momo freezes in place", "momo holds her breath", "momo and kiki hug", "they hug",
      "momo jumps up and down", "momo spins around", "momo jumps with joy", "momo laughs out loud", "momo shakes with fear", "momo bows her head", "momo claps for kiki", "momo stands still"]],
  ];
  for (const [place, list] of taught) for (const s of list) {
    const c = compile(place, s);
    t(`prompt: "${s}" is understood`, !c.wanted.length && !!c.episode, c.wanted.join(" | ") || c.error);
    t(`prompt: "${s}" is taught in story.md`, md.includes(s));
  }
  const tinted = compile("park", "momo holds yellow umbrella; kiki holds a blue balloon").episode as any;
  t("colour words paint the thing", tinted?.tints?.umbrella === "honey_yellow" && tinted?.tints?.balloon === "sky_blue", JSON.stringify(tinted?.tints));
  t("prompt: colours are taught", md.includes("a yellow umbrella"));
  t("prompt: the opening is taught (trouble now, the stake by line 3)", md.includes("something going wrong RIGHT NOW") && md.includes("By line 3 the viewer knows what will be lost") && md.includes("opens close on the face of whoever says line 1"));
  const full = { schemaVersion: "1.0", series: { title: "G", slug: "g" }, cast: ["momo", "kiki"].map(id => ({ id, displayName: id, species: "bunny", colors: { main: "mint" } })), locations: [{ id: "park", backdrop: "park" }] };
  const g = compileScripts("EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo, kiki\nmomo: For me?\nSEE: momo opens gift_box\nkiki: Look inside.\nSEE: momo takes flower out of gift_box", full)[0]!;
  const ev: any[] = g.episode.scenes[0].events;
  t("gift: opened once, then the flower comes out", ev.filter(e => e.type === "change" && e.to === "open").length === 1 && ev.some(e => e.type === "reveal" && e.item === "flower"), JSON.stringify(ev));
  t("gift: the episode is valid", validate(full, g.episode).errors.length === 0, validate(full, g.episode).errors.slice(0, 3).join(" | "));
} catch (err) { fails++; console.log(`FAIL  prompt self-test crashed: ${(err as Error).message}`); }

// ---- two pictures, neither is the fixed first one (creator 2026-12-26)
try {
  const at = (tos: any[], time: number) => openAt(tos.map(([T, to]) => ({ T, item: "box", to })), "box", time);
  t("states: first opened means it was closed", !at([[5, "open"]], 0) && at([[5, "open"]], 6));
  t("states: first closed means it was open", at([[5, "closed"]], 0) && !at([[5, "closed"]], 6));
  t("states: the story can say how it starts", at([[1, "starts_open"]], 0) && !at([[1, "starts_closed"], [5, "closed"]], 0));
  t("states: eating or fixing does not imply a start", !at([[5, "normal"]], 0));
} catch (err) { fails++; console.log(`FAIL  states self-test crashed: ${(err as Error).message}`); }

// ---- everyday wording around a move (2026-12-24): never a made-up thing, never dropped
try {
  const run = (see: string) => compileScripts(`EPISODE 1: T\nSCENE: burrow_village | day | cozy_slow\nHERE: momo, kiki\nmomo: One.\nSEE: ${see}`, { cast: [{ id: "momo" }, { id: "kiki" }] })[0]!;
  for (const s of ["momo takes a bow", "momo takes a nap", "momo takes a seat", "momo takes a deep breath", "momo nods slowly", "momo suddenly jumps for joy", "momo leaves the village", "momo leaves home"]) {
    const c = run(s), made = JSON.stringify(c.episode.scenes[0]);
    t(`wording: "${s}"`, !c.wanted.length && !made.includes("new:") && !made.includes("pick_up"), c.wanted.join(" | ") || made);
  }
  const park = (see: string) => compileScripts(`EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo, kiki\nmomo: One.\nSEE: ${see}`, { cast: [{ id: "momo" }, { id: "kiki" }] })[0]!;
  for (const s of ["momo gives kiki a hug", "momo holds kiki's hand", "momo hides behind the bench", "momo is very happy", "momo starts to cry", "momo follows kiki", "momo gives a nod", "momo glares at kiki"]) {
    const c = park(s), made = JSON.stringify(c.episode.scenes[0]);
    t(`wording: "${s}"`, !c.wanted.length && !made.includes("new:"), c.wanted.join(" | ") || made);
  }
} catch (err) { fails++; console.log(`FAIL  wording self-test crashed: ${(err as Error).message}`); }

// ---- acting moves (2026-12-25): cover mouth, lie down, high five, candle. Each sentence is in story.md AND does what it says
try {
  const md = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../prompts/src/story.md"), "utf8");
  const full = { schemaVersion: "1.0", series: { title: "M", slug: "m" }, cast: ["momo", "kiki"].map(id => ({ id, displayName: id, species: "bunny", colors: { main: "mint" } })), locations: [{ id: "home", backdrop: "home_living" }] };
  const run = (see: string) => compileScripts(`EPISODE 1: T\nSCENE: home | night | cozy_slow\nHERE: momo, kiki\nkiki: Look at this.\nSEE: ${see}`, full)[0]!;
  const acts = (c: any, name: string) => c.episode.scenes.flatMap((s: any) => s.events).filter((e: any) => e.type === "action" && e.name === name).length;
  const moves: [string, string, number, boolean][] = [
    ["momo covers mouth", "cover_mouth", 1, true], ["momo lies down", "lie_down", 1, true], ["momo lies down on the bed", "lie_down", 1, true],
    ["momo high fives kiki", "high_five", 2, true], ["momo and kiki high five", "high_five", 2, true], ["momo gives kiki a high five", "high_five", 2, false],
    ["momo blows out candle", "blow", 1, true], ["momo lights candle", "lean_in", 1, true],
    ["momo stretches", "stretch", 1, true], ["momo looks up", "look_up", 1, true], ["momo looks up at the sky", "look_up", 1, false],
  ];
  for (const [s, name, n, inPrompt] of moves) {
    const c = run(s), made = JSON.stringify(c.episode.scenes);
    t(`move: "${s}"`, !c.wanted.length && !made.includes("new:") && !made.includes("new_") && acts(c, name) === n && validate(full, c.episode).errors.length === 0, c.wanted.join(" | ") || validate(full, c.episode).errors.slice(0, 3).join(" | ") || made);
    if (inPrompt) t(`prompt: "${s}" is taught in story.md`, md.includes(s));
  }
  const out = run("momo blows out candle").episode.scenes[0].events;
  t("candle: momo has it in hand and the flame goes out", out.some((e: any) => (e.type === "reveal" || e.type === "pick_up") && e.item === "candle") && out.some((e: any) => e.type === "change" && e.to === "out"), JSON.stringify(out));
  t("candle: it can go out by itself, and only a candle can", !run("candle goes out").wanted.length && run("cake goes out").wanted.length === 1);
  t("prompt: getting up and the candle going out are taught", md.includes("momo gets up") && md.includes("candle goes out") && acts(run("momo lies down; momo gets up"), "idle") === 1);
  const woke = run("momo lies down; momo falls asleep; momo gets up").episode.scenes[0].events;
  t("prompt: waking and getting up are taught", md.includes("momo wakes up") && md.includes("getting up opens them"));
  t("waking up: momo rises and the eyes open", woke.some((e: any) => e.type === "action" && e.name === "idle") && woke.filter((e: any) => e.type === "expression").at(-1)?.value === "neutral", JSON.stringify(woke));
  t("opening line \"lies down on the bed\": starts in the bed", run("momo lies down on the bed; momo falls asleep").episode.scenes[0].actors.some((a: any) => a.character === "momo" && a.at === "bed"));
  // one bed (2026-12-30): the second one there dozes sitting beside it
  const two = run("momo lies down on the bed; kiki lies down on the bed");
  t("one bed: the second sleeper sits beside it", acts(two, "lie_down") === 1 && acts(two, "sit") === 1 && validate(full, two.episode).errors.length === 0, JSON.stringify(two.episode.scenes[0].events));
  t("prompt: one bed is taught", md.includes("there is one bed"));
  const { getUpFx } = await import("../src/effects");
  t("get up: starts lying, ends standing", getUpFx(5, 0).rot === -90 && Math.abs(getUpFx(5, 1).rot) < 1e-9 && Math.abs(getUpFx(5, 1).sy - 1) < 1e-9 && getUpFx(5, 0.5).rot > -90);
  const sleepy = run("momo waves\nkiki: Sleep now.\nSEE: momo lies down on the bed; momo falls asleep").episode, ev = sleepy.scenes[0].events;
  const lie = ev.find((e: any) => e.name === "lie_down"), shut = ev.find((e: any) => e.type === "expression" && e.value === "sleepy");
  t("lie down: a far bed holds the silence until momo is there, then the eyes close", !!lie && !!shut && sleepy.voiceover.at(-1).pause >= 1.8 && (shut.at.offsetMs ?? 0) >= (lie.at.offsetMs ?? 0), JSON.stringify([sleepy.voiceover.at(-1), lie, shut]));
  const bedtime = compileScripts("EPISODE 1: T\nSCENE: home | night | cozy_slow\nHERE: momo, kiki\nkiki: Hello.\nmomo: Good night.\nSEE: momo lies down on the bed; momo falls asleep\nkiki: Sleep well.\nSEE: kiki waves", { cast: [{ id: "momo" }, { id: "kiki" }], locations: [{ id: "home", backdrop: "home_living" }] })[0]!;
  const beds = (bedtime.episode as any).scenes[0].events.filter((e: any) => e.type === "move" && e.character === "kiki" && e.to === "bed");
  t("bed: the friend who answers stands beside the sleeper, not on the same bed", !beds.length, JSON.stringify(beds));
} catch (err) { fails++; console.log(`FAIL  moves self-test crashed: ${(err as Error).message}`); }

// ---- camera and staging (2026-12-25): the camera keeps filming through a silence, and a split conversation comes back together
try {
  const { buildCameras, camX } = await import("../src/camera");
  const sw: any = { location: "home", width: 2160, t0: 0, t1: 2, legacy: false, talk: [], tracks: [{ character: "momo", x0: 580, facing0: "right", spawnT: 0, segs: [{ t0: 0, t1: 4.3, x0: 580, x1: 1950, how: "walk", kind: "move", origin: "spot" }] }] };
  const at6 = camX(buildCameras([sw], () => "momo")[0]!, 6);
  t("camera: still follows a walk after the last spoken word", at6 > 900, String(at6));
  const c = compileScripts("EPISODE 1: T\nSCENE: home | day | cozy_slow\nHERE: momo, kiki\nkiki: Hello.\nSEE: momo goes to bed\nmomo: Come here.\nkiki: Why?", { cast: [{ id: "momo" }, { id: "kiki" }], locations: [{ id: "home", backdrop: "home_living" }] })[0]!;
  const moves = c.episode.scenes[0].events.filter((e: any) => e.type === "move" && e.character === "kiki");
  t("staging: the one who answers next comes over when too far to share the picture", moves.length === 1, JSON.stringify(c.episode.scenes[0].events));
} catch (err) { fails++; console.log(`FAIL  camera self-test crashed: ${(err as Error).message}`); }

// ---- walk first, then act; the camera goes with the walker in a silence and keeps the listener (2026-12-25)
try {
  const cast = { cast: [{ id: "momo" }, { id: "kiki" }], locations: [{ id: "home", backdrop: "home_living" }] };
  const run = (see: string) => compileScripts(`EPISODE 1: T\nSCENE: home | day | cozy_slow\nHERE: momo, kiki\nkiki: Hello.\nSEE: ${see}\nmomo: Bye.`, cast)[0]!.episode;
  for (const [then, type] of [["momo waves", "action"], ["momo puts flower down", "put_down"], ["momo opens gift_box", "change"]] as const) {
    const ep = run(`momo goes to bed; ${then}`), evs: any[] = ep.scenes[0].events;
    const walk = evs.find(e => e.type === "move" && e.character === "momo"), did = evs.find(e => e.type === type);
    const tl = estimate(ep), when = (did.at.edge === "end" ? tl.lines.L1!.end : 0) + (did.at.offsetMs ?? 0) / 1000;
    t(`walk first: "${then}" waits until momo is at the bed`, !!walk && when >= 4 && tl.lines.L2!.start >= when, JSON.stringify([did.at, tl.lines.L2]));
  }
  const sw = (tracks: any[], talk: any[]): any => ({ location: "home", width: 2160, t0: 0, t1: 6, legacy: false, talk, tracks });
  const stay = (character: string, x: number) => ({ character, x0: x, facing0: "right", spawnT: 0, segs: [] });
  const walker = { character: "momo", x0: 580, facing0: "right", spawnT: 0, segs: [{ t0: 1, t1: 5.3, x0: 580, x1: 1950, how: "walk", kind: "move", origin: "spot" }] };
  const gone = camX(buildCameras([sw([walker, stay("kiki", 300)], [])], () => "kiki", u => u > 1)[0]!, 6);
  t("camera: in a silence it goes with the walker, not the last talker", gone > 800, String(gone));
  const talk = [{ t0: 0, speaker: "kiki" }, { t0: 2, speaker: "momo" }];
  const three = camX(buildCameras([sw([stay("momo", 900), stay("kiki", 1650), stay("lulu", 150)], talk)], () => "momo")[0]!, 5);
  t("camera: speaker and listener both stay in the picture", 900 - three >= 110 && 1650 - three <= 970, String(three));
} catch (err) { fails++; console.log(`FAIL  walk-first self-test crashed: ${(err as Error).message}`); }

// ---- nothing has happened before it happens (creator 2026-12-25): bread and presents are seen first, shakes end, a door exit holds the camera
try {
  const cast = { cast: [{ id: "momo" }, { id: "kiki" }], locations: [{ id: "b", backdrop: "bakery_inside" }] };
  const run = (see: string) => compileScripts(`EPISODE 1: T\nSCENE: b | day | cozy_slow\nHERE: momo, kiki\nmomo: Is that for me?\nSEE: ${see}`, cast)[0]!.episode.scenes[0];
  for (const [see, item] of [["momo buys bread", "bread"], ["momo opens gift_box", "gift_box"], ["momo drinks tea", "cup"], ["momo blows out candle", "candle"]] as const) {
    const sc: any = run(see);
    t(`seen first: "${see}"`, sc.props.some((p: any) => p.name === item) && !sc.events.some((e: any) => e.type === "reveal" && e.item === item), JSON.stringify([sc.props, sc.events]));
  }
  const lid = (run("momo opens gift_box") as any).events.find((e: any) => e.to === "open");
  t("present: still closed while the question is asked", lid.at.edge === "start" && lid.at.offsetMs >= lineSeconds("Is that for me?") * 1000 - 1, JSON.stringify(lid.at));
  t("a shake ends by itself", lookAt([{ T: 1, item: "phone", to: "shaking" }], "phone", 2).look === "shaking" && lookAt([{ T: 1, item: "phone", to: "shaking" }], "phone", 4).look === "normal");
  t("a huge thing stays huge while it glows", sizeAt([{ T: 1, item: "sand_castle", to: "huge" }, { T: 2, item: "sand_castle", to: "glowing" }], "sand_castle", 3) === 1.7 && sizeAt([{ T: 1, item: "sand_castle", to: "huge" }, { T: 2, item: "sand_castle", to: "normal" }], "sand_castle", 3) === 1);
  const offCrown = (compileScripts("EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo\nmomo: A crown for me.\nSEE: momo takes out crown; momo wears a crown\nmomo: Not for me.\nSEE: momo takes off the crown; momo puts crown on sand_castle\n", { cast: [{ id: "momo" }] })[0]!.episode as any).scenes[0].events;
  t("a crown taken off the head is seen again", offCrown.some((e: any) => e.type === "change" && e.item === "crown" && e.to === "normal") && offCrown.filter((e: any) => e.type === "put_down" && e.item === "crown").length === 2, JSON.stringify(offCrown));
  const shows = showCues({ voiceover: [{ id: "L1", speaker: "narrator", text: "One very asleep friend." }, { id: "L2", speaker: "momo", text: "He is asleep." }], scenes: [{ events: [{ type: "action", name: "lie_down", character: "bo", at: "L1" }] }] }, { lines: { L1: { start: 0, end: 4 }, L2: { start: 5, end: 7 } }, anchor: () => 0 });
  t("the narrator speaks of a sleeper: the camera goes to them", shows.length === 1 && shows[0]!.who === "bo" && shows[0]!.t0 > 3, JSON.stringify(shows));
  const doorEv = (see: string) => (compileScripts(`EPISODE 1: T\nSCENE: burrow_village | day | cozy_slow\nHERE: momo\nmomo: Home.\nSEE: ${see}\n`, { cast: [{ id: "momo" }] })[0]!.episode as any).scenes[0].events.find((e: any) => e.type === "door");
  t("opens / closes the door reach the picture", doorEv("momo opens the door")?.open === true && doorEv("momo closes the door")?.open === false, JSON.stringify(doorEv("momo opens the door")));
  t("a candle that gets lit is not burning before", unlitAt([{ T: 5, item: "candle", to: "lit" }], "candle", 1) && !unlitAt([{ T: 5, item: "candle", to: "lit" }], "candle", 6) && !unlitAt([{ T: 5, item: "candle", to: "out" }], "candle", 1));
  const sw: any = { location: "market", width: 2160, t0: 0, t1: 6, legacy: false, talk: [{ t0: 0, speaker: "momo" }], tracks: [
    { character: "momo", x0: 1331, facing0: "right", spawnT: 0, segs: [{ t0: 1, t1: 2.1, x0: 1331, x1: 1670, how: "walk", kind: "exit", origin: "door" }] },
    { character: "kiki", x0: 900, facing0: "right", spawnT: 0, segs: [] }] };
  const left = camX(buildCameras([sw], () => "momo")[0]!, 6);
  t("camera: stays on the door after someone goes through it", left < 1670 && left + 1080 > 1670, String(left));
  // only just walked in, then takes it: it was lying there, not popped out of a pocket
  for (const [see, item] of [["kiki picks up cake", "cake"], ["kiki grabs cookie", "cookie"], ["kiki eats cake", "cake"], ["kiki takes flower", "flower"]] as const) {
    const sc: any = compileScripts(`EPISODE 1: T\nSCENE: b | day | cozy_slow\nHERE: momo\nmomo: Come in.\nSEE: kiki enters; ${see}`, cast)[0]!.episode.scenes[0];
    t(`walked in, seen first: "${see}"`, sc.props.some((p: any) => p.name === item) && !sc.events.some((e: any) => e.type === "reveal"), JSON.stringify([sc.props, sc.events]));
  }
  for (const see of ["kiki walks over", "kiki turns back", "kiki hands cookie back", "kiki takes a sip of tea", "kiki takes a coin out of her pocket", "kiki takes a step closer", "kiki takes a moment"]) {
    const c = compileScripts(`EPISODE 1: T\nSCENE: b | day | cozy_slow\nHERE: momo, kiki\nmomo: Well?\nSEE: ${see}`, cast)[0]!;
    t(`wording: "${see}"`, !c.wanted.length && !/new[:_](sip|pocket|moment|step)/.test(JSON.stringify(c.episode)), c.wanted.join(" | ") || JSON.stringify(c.episode.scenes[0]));
  }
} catch (err) { fails++; console.log(`FAIL  seen-first self-test crashed: ${(err as Error).message}`); }

// ---- every trip through a door is SEEN (creator 2026-12-25): the walker is inside the picture while going in and coming out, and no scene cuts them off
try {
  const { buildWorld } = await import("../src/world");
  const { anchorTime } = await import("../src/timing");
  const full = { schemaVersion: "1.0", series: { title: "D", slug: "d" }, cast: ["momo", "kiki"].map(id => ({ id, displayName: id, species: "bunny", colors: { main: "mint" } })), locations: [{ id: "market", backdrop: "market" }, { id: "bakery", backdrop: "bakery_inside" }] };
  const ep: any = compileScripts("EPISODE 1: T\nSCENE: market | day | cozy_slow\nHERE: momo, kiki\nmomo: I smell warm bread.\nSEE: momo goes into the bakery\nSCENE: bakery | day\nmomo: One loaf, please!\nSEE: momo buys bread\nmomo: Thank you so much.\nSEE: momo goes outside\nSCENE: market | day\nkiki: That was quick.\nSEE: kiki waves", full)[0]!.episode;
  const tl = estimate(ep), tm = { lines: tl.lines, anchor: (a: any) => anchorTime(ep, tl, a) };
  const worlds = buildWorld(full as any, ep, tm);
  const talking = (u: number) => [...ep.voiceover].reverse().find((l: any) => tl.lines[l.id]!.start <= u)?.speaker as string | undefined;
  const quiet = (u: number) => !Object.values(tl.lines).some(l => u >= l.start - 0.8 && u < l.end + 0.25);
  const cams = buildCameras(worlds, talking, quiet);
  let trips = 0;
  worlds.forEach((w, i) => {
    const next = worlds[i + 1];
    for (const tr of w.tracks) for (const s of tr.segs) {
      if (s.origin !== "door") continue;
      trips++;
      const what = `${w.id} ${tr.character} ${s.kind} through a door`;
      for (const part of s.kind === "exit" ? [0.1, 0.5, 0.75] : [0.15, 0.5, 0.9]) {
        const u = s.t0 + (s.t1 - s.t0) * part, p = sample(w, u, talking(u)).find(q => q.character === tr.character)!;
        const x = p.x - camX(cams[i]!, u);
        t(`door seen: ${what} at ${part}`, p.visible && x >= 60 && x <= 1020, `x ${Math.round(x)} at ${u.toFixed(1)} s`);
      }
      if (next) t(`door finished: ${what} before the next scene`, s.t1 <= next.t0 - 0.3, `walk ends ${s.t1.toFixed(1)}, next scene ${next.t0.toFixed(1)}`);
    }
  });
  t("door seen: in, inside, out, back", trips === 4, String(trips));

  // the repair step must not drag a compiled entrance back under the fade (she also handles bread on that line)
  const kept = (repair(full as any, ep) as any).episode.scenes[1].events.find((e: any) => e.type === "enter");
  t("door: repair keeps the entrance after the fade", kept?.at.offsetMs === 500, JSON.stringify(kept?.at));

  // the one talking stays in the picture; a friend leaving far away is shown after the words
  const far: any = compileScripts("EPISODE 1: T\nSCENE: bakery | day | cozy_slow\nHERE: momo, kiki\nmomo: I will wait right here for you.\nSEE: kiki leaves", full)[0]!.episode;
  const ft = estimate(far), fw = buildWorld(full as any, far, { lines: ft.lines, anchor: (a: any) => anchorTime(far, ft, a) })[0]!;
  const L = Object.values(ft.lines)[0]!;
  const fc = buildCameras([fw], () => "momo", u => !(u >= L.start - 0.8 && u < L.end + 0.25), u => u >= L.start && u < L.end)[0]!;
  const inFrame = (who: string, u: number) => { const p = sample(fw, u, "momo").find(q => q.character === who)!, x = p.x - camX(fc, u); return p.visible && x >= 60 && x <= 1020; };
  t("camera: the talker stays in the picture while a friend leaves", [0.1, 0.5, 0.95].every(k => inFrame("momo", L.start + (L.end - L.start) * k)), "");
  const out = fw.tracks.find(tr => tr.character === "kiki")!.segs.find(s => s.kind === "exit")!;
  t("camera: the friend is then seen going out", out.t0 >= L.end - 0.05 && [0.5, 0.75].every(k => inFrame("kiki", out.t0 + (out.t1 - out.t0) * k)), `walk ${out.t0.toFixed(1)}-${out.t1.toFixed(1)}, line ends ${L.end.toFixed(1)}`);
} catch (err) { fails++; console.log(`FAIL  door-camera self-test crashed: ${(err as Error).message}`); }

// ---- second batch of phrases (2026-12-26): plural verbs, catch, pop, close
try {
  const full = { schemaVersion: "1.0", series: { title: "P", slug: "p" }, cast: ["momo", "kiki"].map(id => ({ id, displayName: id, species: "bunny", colors: { main: "mint" } })), locations: [{ id: "park", backdrop: "park" }] };
  const run = (body: string) => compileScripts(`EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo, kiki\nmomo: Look at this.\n${body}`, full)[0]!;
  const all = (c: any): any[] => c.episode.scenes.flatMap((s: any) => s.events);
  const ok = (c: any) => !c.wanted.length && !/new[:_]/.test(JSON.stringify(c.episode.scenes)) && validate(full, c.episode).errors.length === 0;
  const why = (c: any) => c.wanted.join(" | ") || validate(full, c.episode).errors.slice(0, 3).join(" | ") || JSON.stringify(all(c));
  for (const see of ["momo and kiki leave", "they go to the bench", "momo and kiki walk to the pond", "they look at momo", "momo and kiki hold hands"]) {
    const c = run(`SEE: ${see}`);
    t(`plural: "${see}"`, ok(c), why(c));
  }
  const thrown = run("SEE: momo throws cookie to kiki; kiki catches cookie");
  t("catch: a thrown thing is caught once", ok(thrown) && all(thrown).filter(e => e.type === "give").length === 1, why(thrown));
  const pop = run("SEE: momo pops balloon");
  t("balloon: bursts with a pop, not a thud", ok(pop) && all(pop).some(e => e.type === "change" && e.to === "broken") && !all(pop).some(e => e.name === "thud"), why(pop));
  const lid = run("SEE: momo opens box\nkiki: Shut it.\nSEE: momo closes box\nmomo: Once more.\nSEE: momo takes flower out of box");
  t("box: closed again, so it opens again for the flower", ok(lid) && all(lid).filter(e => e.type === "change" && e.to === "open").length === 2, why(lid));
} catch (err) { fails++; console.log(`FAIL  second-batch self-test crashed: ${(err as Error).message}`); }

// ---- game-feel sounds are added by the app, apart from the story's own
try {
  const { mixPlan: plan } = await import("../src/mix");
  const c = compileScripts("EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo\nmomo: Hello there, friend.\nSEE: momo goes to the bench\nkiki: Hi.\nSEE: kiki enters", { cast: [{ id: "momo" }, { id: "kiki" }] })[0]!;
  const auto = plan(c.episode).auto ?? [], names = auto.map(h => h.name);
  t("sound: voices, steps and birds come by themselves, quietly", ["talk_mid", "talk_high", "steps", "birds"].every(n => names.includes(n)) && auto.every(h => (h.gain ?? 1) < 1), JSON.stringify(auto));
  t("sound: no babble when there is a recorded voice", !(plan(c.episode, { file: "v.wav", seconds: 9 }).auto ?? []).some(h => h.name.startsWith("talk_")));
  const chat = compileScripts("EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo\nmomo: One.", { cast: [{ id: "momo" }] })[0]!;
  const babbleOf = (face?: string) => {
    const ep: any = JSON.parse(JSON.stringify(chat.episode));
    if (face) ep.scenes[0].actors[0].expression = face;
    return (plan(ep).auto ?? []).find(h => h.name.startsWith("talk_"))!;
  };
  t("sound: the babble follows the face", babbleOf().name === "talk_mid" && babbleOf("cry").name === "talk_mid_sad" && babbleOf("angry").name === "talk_mid_angry", [babbleOf().name, babbleOf("cry").name].join());
  const one = babbleOf(), line = estimate(chat.episode).lines.L1!;
  t("sound: the babble lasts as long as the line", near(one.dur ?? 0, line.end - line.start, 1e-6), `${one.dur} vs ${line.end - line.start}`);
  const cut = mixArgs("raw.mp4", "final.mp4", { sfx: [{ f: "a.wav", start: 1, dur: 2 }], music: [] }, 10, false, false, 1, "measure");
  t("sound: the mix cuts the babble there", !!cut && graph(cut).includes("atrim=duration=2.000"));
  const room = plan(c.episode, undefined, undefined, [{ id: c.episode.scenes[0].location, backdrop: "home_living" }]).auto ?? [];
  t("sound: no birds in a room, whatever the room is called", !room.some(h => h.name === "birds"), JSON.stringify(room));
} catch (err) { fails++; console.log(`FAIL  auto-sound self-test crashed: ${(err as Error).message}`); }

// ---- several zooms in a row are one camera move (creator 2026-12-25: it snapped back to wide before zooming in again)
try {
  const { closeupAt, heldZooms, originAt, cleanFrame } = await import("../src/zoom");
  // close-up on a thing at the picture's edge, a friend on one side: every face in or out (2026-12-31)
  const faces = [{ d: -175, half: 165, need: true }, { d: -615, half: 165, need: false }];
  const f = cleanFrame(faces, 100, -1085, -5, 0.9);
  t("zoom: a close-up never slices a face", !!f && faces.every(q => { const half = 540 / (1 + f.most), d = Math.abs(q.d - f.dx); return d <= half - q.half + 1 || d >= half + q.half - 1; }), JSON.stringify(f));
  const { cameraFx } = await import("../src/effects");
  const cues = [{ t0: 1, len: 2, x: 200 }, { t0: 2.5, len: 2, x: 800 }, { t0: 5, len: 2, x: 400 }];
  const at = (u: number) => closeupAt(cues, u, c => ({ x: c.x, y: 900, most: 0.9 }));
  let dips = 0, jump = 0, was = at(1.4)!.aim.x;
  for (let u = 1.4; u < 6.6; u += 1 / 30) { const s = at(u); if (!s || s.k < 0.999) dips++; else { jump = Math.max(jump, Math.abs(s.aim.x - was)); was = s.aim.x; } }
  t("zoom: close-ups in a row stay zoomed in", dips === 0, `${dips} frames zoomed out`);
  t("zoom: the picture glides from one thing to the next", jump > 0 && jump < 80, `biggest step ${jump.toFixed(0)} px`);
  t("zoom: zooms out at the end", at(6.99)!.k < 0.05 && at(7.01) === undefined);
  const evs = [{ move: "push_to_face", t0: 1, dur: 1.8, intensity: 1, x: 300 }, { move: "push_to_face", t0: 3, dur: 1.8, intensity: 1, x: 800 }];
  let low = 9, high = 0, step = 0, o = 540;
  for (let u = 0; u < 7; u += 1 / 30) {
    const z = cameraFx(evs, u).zoom, x = originAt(heldZooms(evs), u, e => e.x);
    if (u > 1.7 && u < 4.7) { low = Math.min(low, z); high = Math.max(high, z); }
    step = Math.max(step, Math.abs(x - o)); o = x;
  }
  t("zoom: face to face without zooming out or stacking", low > 1.17 && high < 1.19, `${low.toFixed(3)}..${high.toFixed(3)}`);
  t("zoom: the face zoom glides", step < 60, `biggest step ${step.toFixed(0)} px`);
  t("zoom: punch_out lets go without a second jump", Math.abs(cameraFx([{ move: "punch_in", t0: 0, intensity: 2 }, { move: "punch_out", t0: 2, intensity: 2 }], 2).zoom - 1.16) < 0.01);
} catch (err) { fails++; console.log(`FAIL  zoom self-test crashed: ${(err as Error).message}`); }

// ---- say it = see it (creator 2026-12-26): a thing that is talked about and never drawn gets a thought bubble, not a warning
try {
  const full = { schemaVersion: "1.0", series: { title: "S", slug: "s" }, cast: ["momo", "kiki"].map(id => ({ id, displayName: id, species: "bunny", colors: { main: "mint" } })), locations: [{ id: "park", backdrop: "park" }] };
  const run = (body: string) => compileScripts(`EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo, kiki\n${body}`, full)[0]!;
  const c = run("narrator: Momo has one coin.\nkiki: What is in the box?\nSEE: kiki confused"), ev: any[] = c.episode.scenes[0].events;
  const thinks = ev.filter(e => e.type === "think").map(e => `${e.character}:${e.item}`).join();
  t("say it, see it: a bubble for the coin and the box", thinks === "momo:coin,kiki:box", thinks);
  t("say it, see it: no warning is left for the writer", !c.fix!.some(x => /no SEE line/.test(x)), c.fix!.join(" | "));
  t("say it, see it: the episode is valid", validate(full, c.episode).errors.length === 0, validate(full, c.episode).errors.slice(0, 3).join(" | "));
  const gift = run("momo: The box is mine.\nSEE: momo opens gift_box").episode.scenes[0].events;
  t("say it, see it: a gift_box on screen answers 'box'", !gift.some((e: any) => e.type === "think"), JSON.stringify(gift));
  const md = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../prompts/src/story.md"), "utf8");
  for (const s of ["momo shows coin", "momo thinks of key", "big box"]) {
    const x = run(`momo: One.\nSEE: ${s}`);
    t(`prompt: "${s}" is understood and taught`, !x.wanted.length && md.includes(s), x.wanted.join(" | "));
  }
} catch (err) { fails++; console.log(`FAIL  say-it-see-it self-test crashed: ${(err as Error).message}`); }

// ---- slips the app mends itself (creator 2026-12-26): two moves in one, feeling words, a third special transition, too few silences, a nod that stood a sleeper up
try {
  const full = { schemaVersion: "1.0", series: { title: "F", slug: "f" }, cast: ["momo", "kiki"].map(id => ({ id, displayName: id, species: "bunny", colors: { main: "mint" } })), locations: [{ id: "park", backdrop: "park" }] };
  const run = (body: string) => compileScripts(`EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo, kiki\n${body}`, full)[0]!;
  const all = (c: any): any[] => c.episode.scenes.flatMap((s: any) => s.events);
  const two = run("momo: Oh.\nSEE: momo looks guilty at the floor; kiki gasps and covers mouth; momo walks to kiki and hugs her");
  t("two moves in one, and feeling words, are read", !two.wanted.length && all(two).some(e => e.value === "shy") && all(two).some(e => e.name === "cover_mouth") && all(two).some(e => e.name === "hug") && validate(full, two.episode).errors.length === 0, two.wanted.join(" | ") || JSON.stringify(all(two)));
  const fancy = run("momo: A.\nSCENE: park | day | star_wipe\nmomo: B.\nSCENE: park | day | pop_wipe\nmomo: C.\nSCENE: park | day | flip_card\nmomo: D.");
  t("a third special transition is made plain", fancy.episode.scenes.map((s: any) => s.transitionOut).join() === "star_wipe,pop_wipe,cut,cut" && !fancy.fix!.some(x => x.includes("special transitions")), fancy.episode.scenes.map((s: any) => s.transitionOut).join());
  const quiet = run(Array.from({ length: 10 }, (_, i) => `momo: Line ${i}.`).join("\n"));
  t("too few silences are added", quiet.episode.voiceover.filter((l: any) => l.pause).length >= 2 && !quiet.fix!.some(x => x.includes("PAUSE lines") || x.includes("nothing new happens") || x.includes("Line 1 has no SEE")), quiet.fix!.join(" | "));
  const nap = run("momo: Night.\nSEE: momo lies down\nmomo: Mm.\nmomo: Zz.\nmomo: Zz.");
  t("a sleeper is not stood up by a filler motion", all(nap).filter(e => e.type === "action" && e.character === "momo").map(e => e.name).join() === "lie_down", JSON.stringify(all(nap)));
} catch (err) { fails++; console.log(`FAIL  self-mending self-test crashed: ${(err as Error).message}`); }

// ---- a feeling in the brackets gives the face; a SEE line the app cannot read is listed as fixed, not as a warning (2026-12-26)
try {
  const script = "EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo, kiki\nmomo (crying): It is gone.\nkiki (not happy): Oh.\nSEE: kiki juggles the moon";
  const c = compileScripts(script, { cast: [{ id: "momo" }, { id: "kiki" }] })[0]!;
  const faces = c.episode.scenes[0].events.filter((e: any) => e.type === "expression").map((e: any) => `${e.character}:${e.value}`).join();
  t("brackets: crying gives the face, 'not happy' gives none", faces === "momo:cry", faces);
  // the paste carries its own cast: without it, a speaker with one line is not known
  const r = checkEvery(`{"schemaVersion":"1.0","series":{"title":"T"},"cast":[{"id":"momo"},{"id":"kiki"}],"locations":[{"id":"park","backdrop":"park"}]}\n${script}`)[0]!;
  const kit = postKit("POST\n**Caption:** He tried\nHashtags: #a #b\nCover text:\n");
  const two = "EPISODE 1: A\nCaption: first\n## **EPISODE 2: B**\nCaption: second\nEPISODE 3: C\nnarrator: no post lines";
  t("posting text follows the picked episode", [1, 2, 3].map(n => postKit(two, n).map(p => p.value).join()).join("|") === "first|second|", JSON.stringify([1, 2, 3].map(n => postKit(two, n))));
  t("posting text is read, an empty line is skipped", kit.map(p => `${p.label}=${p.value}`).join("|") === "Caption=He tried|Hashtags=#a #b", JSON.stringify(kit));
  t("left out SEE: listed as fixed, not as a warning", r.fixed.some(x => x.includes("juggles")) && !r.warnings.some(x => x.includes("juggles")), JSON.stringify([r.fixed, r.warnings]));
} catch (err) { fails++; console.log(`FAIL  brackets/left-out self-test crashed: ${(err as Error).message}`); }

// ---- every name story.md lists is one the app reads (2026-12-26: it offered "blow out a candle", the app only read "blows out")
try {
  const md = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../prompts/src/story.md"), "utf8").split(/\r?\n/);
  const at = (label: string) => md.findIndex(l => l.startsWith(label));
  const list = (line: string) => line.replace(/\([^)]*\)/g, "").split(",").map(x => x.trim().replace(/\.$/, "")).filter(Boolean);
  const after = (label: string) => list((md[at(label)] ?? "").slice(label.length));
  const things = list(md[at("THINGS (use these exact names)") + 1] ?? "");
  const all: string[] = [
    ...["FACES:", "MOTIONS:", "ICONS beside the head:"].flatMap(l => after(l).map(x => `momo ${x}`)),
    ...after("SOUNDS:").map(x => `sound ${x}`), ...after("MUSIC:").map(x => `music ${x}`),
    ...after("SCREEN effects:").map(x => (x === "spotlight" ? "screen spotlight on momo" : `screen ${x}`)),
    ...things.map(x => `big ${x}`),
  ];
  t("prompt lists were found", all.length > 120 && things.length > 30, `${all.length} names, ${things.length} things`);
  for (const see of all) {
    const c = compileScripts(`EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo, kiki\nmomo: One.\nSEE: ${see}`, { cast: [{ id: "momo" }, { id: "kiki" }] })[0]!;
    t(`prompt list: "${see}"`, !c.wanted.length && !/new[:_]/.test(JSON.stringify(c.episode.scenes)), c.wanted.join(" | "));
  }
} catch (err) { fails++; console.log(`FAIL  prompt-list self-test crashed: ${(err as Error).message}`); }

// ---- how the app thinks + natural wordings (2026-12-26): what the prompt promises is what happens
try {
  const md = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../prompts/src/story.md"), "utf8");
  const run = (body: string) => compileScripts(`EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo, kiki\n${body}`, { cast: [{ id: "momo" }, { id: "kiki" }] })[0]!;
  const evs = (c: any): any[] => c.episode.scenes.flatMap((s: any) => s.events);
  for (const s of ["momo sad", "momo looks at kiki", "kiki looks at momo", "momo goes to kiki", "momo stands up", "momo hides cookie", "momo gives cookie to kiki", "momo splits cookie", "big cookie", "momo thinks of cookie", "momo takes out cookie", "momo eats cookie"]) {
    t(`prompt: "${s}" is understood (want -> write)`, !run(`momo: One.\nSEE: ${s}`).wanted.length, run(`momo: One.\nSEE: ${s}`).wanted.join(" | "));
    t(`prompt: "${s}" is taught in story.md (want -> write)`, md.includes(s));
  }
  t("prompt: one of each thing is explained", md.includes("There is only ONE of each thing") && evs(run("momo: Mine.\nSEE: momo takes out cookie\nkiki: Mine.\nSEE: kiki takes out cookie")).some(e => e.type === "give" && e.to === "kiki"));
  for (const [s, face] of [["momo shows a sad face", "sad"], ["momo happy face", "happy"], ["momo turns angry", "angry"], ["momo expression: shy", "shy"]] as const) {
    const c = run(`momo: One.\nSEE: ${s}`);
    t(`reworded: "${s}" is a face, not a new thing`, !c.wanted.length && evs(c).some(e => e.type === "expression" && e.value === face) && !/new[:_]/.test(JSON.stringify(c.episode.scenes)), c.wanted.join(" | "));
  }
  for (const s of ["close up cookie", "show cookie", "camera zooms on momo", "sfx ding", "music: tender_sad", "screen: rain", "momo thought bubble cookie", "momo pockets the cookie", "momo puts the cookie away", "momo returns the cookie to kiki", "momo and kiki look at each other"])
    t(`reworded: "${s}" is understood`, !run(`momo: One.\nSEE: ${s}`).wanted.length, run(`momo: One.\nSEE: ${s}`).wanted.join(" | "));
} catch (err) { fails++; console.log(`FAIL  how-the-app-thinks self-test crashed: ${(err as Error).message}`); }

// ---- a quiet question does not lean forward (2026-12-27: creator saw characters leaning as if nodding off)
{
  const c = compileScripts(`EPISODE 1: T\nSCENE: park | day\nHERE: momo, kiki\nmomo: Are you there?\nkiki: Is it you?\nmomo: Who is it?`, { cast: [{ id: "momo" }, { id: "kiki" }] })[0]! as any;
  const acts = c.episode.scenes.flatMap((s: any) => s.events).filter((e: any) => e.type === "action").map((e: any) => e.name);
  t("automatic motion on a question is a look up, never a forward lean", acts.includes("look_up") && !acts.includes("lean_in"), acts.join(","));
}

// ---- hiding is a motion, not a jump (2026-12-27: "momo hides coin looks awful")
{
  const marks = [{ T: 2, item: "coin", to: "hidden" as const }, { T: 5, item: "coin", to: "unhidden" as const }];
  const at = [1.9, 2.17, 3, 5.17, 6].map(x => tuckAt(marks, "coin", x));
  t("a hidden thing travels behind the back and comes out again", at[0] === 0 && at[1]! > 0.2 && at[1]! < 0.8 && at[2] === 1 && at[3]! > 0.2 && at[3]! < 0.8 && at[4] === 0, at.join(","));
}

// ---- two characters in one instruction, and curly apostrophes (2026-12-26)
try {
  const run = (see: string) => compileScripts(`EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo, kiki\nmomo: One.\nSEE: ${see}`, { cast: [{ id: "momo" }, { id: "kiki" }] })[0]!;
  for (const see of ["momo smiles, kiki waves", "momo waves. kiki nods", "momo jumps and kiki laughs", "momo and kiki smile", "momo looks at kiki and kiki waves", "zoom on momo\u2019s face"]) {
    const c = run(see);
    t(`one line, two people: "${see}"`, !c.wanted.length, c.wanted.join(" | "));
  }
  const card = run("card SORRY, momo waits").episode.scenes[0];
  t("a card keeps its comma", card.onScreenText.some((o: any) => o.text === "SORRY, MOMO WAITS"), JSON.stringify(card.onScreenText));
} catch (err) { fails++; console.log(`FAIL  two-people self-test crashed: ${(err as Error).message}`); }

// ---- cute extras the app adds by itself (2026-12-26): the prompt must say so
try {
  const md = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../prompts/src/story.md"), "utf8");
  t("prompt: hug hearts, high-five star, ear flick", ["hearts floating up from a hug", "a star pop when a high five lands", "an ear flick", "a heart when a treat or a present is given", "the body following the face", "z's drifting off a sleepy one"].every(s => md.includes(s)), "sentence missing in story.md");
} catch (err) { fails++; console.log(`FAIL  cute-extras self-test crashed: ${(err as Error).message}`); }

// ---- old things are tidied away after a time jump (2026-12-26)
try {
  const full = { schemaVersion: "1.0", series: { title: "S", slug: "s" }, cast: ["momo"].map(id => ({ id, displayName: id, species: "bunny", colors: { main: "mint" } })), locations: [{ id: "park", backdrop: "park" }] };
  const left = (after: string) => {
    const ep: any = compileScripts(`EPISODE 1: T\nSCENE: park | day\nHERE: momo\nmomo: A box.\nSEE: momo opens gift_box\nmomo: And a flower.\nSEE: momo takes flower out of gift_box\nmomo: Down it goes.\nSEE: momo puts down flower\nSCENE: park | night | time_skip\nHERE: momo\nmomo: Night now.\n${after}`, full)[0]!.episode;
    return trackThings(full as any, ep, (a: any) => ep.voiceover.findIndex((l: any) => l.id === a.line), AREAS).scenes[1]!.start.map(s => s.item).sort().join();
  };
  t("tidy: unused things are gone after a time jump", left("SEE: momo waves") === "", left("SEE: momo waves"));
  t("tidy: a thing used again stays", left("SEE: momo picks up flower") === "flower", left("SEE: momo picks up flower"));
  const md = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../prompts/src/story.md"), "utf8");
  const { speakerAct, listenerAct } = await import("../src/acting");
  t("prompt: acting from punctuation is taught", md.includes("The app acts out your punctuation"));
  t("acting: each punctuation moves differently, and the listener nods", speakerAct("Go!", 0.17, 2).lift < -20 && speakerAct("Why?", 1, 2).head < 0 && speakerAct("Oh...", 1, 2).head > 0 && speakerAct("Yes.", 1, 2).head === 0 && listenerAct("Yes.", 2.28, 2).head > 8 && listenerAct("Yes.", 5, 2).head === 0 && listenerAct("Go!", 0.3, 2).lift < -8 && listenerAct("Go!", 0.3, 2, 1).lift === 0 && listenerAct("Yes.", 1, 2).gaze > 6);
  const slips = compileScripts("EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo, kiki\nmommo: Hi.\nSEE mommo starts to dance\nkiki: Yay.\n(kiki smiles happily)\nmomo: Ha.\nSEE: momo and kiki laugh together", { cast: [{ id: "momo" }, { id: "kiki" }], locations: [{ id: "park", backdrop: "park" }] })[0]!;
  t("slips: name typo, SEE without colon, bracketed direction, start / adverb / together are all read", !slips.wanted.length && (slips.episode as any).voiceover.length === 3 && (slips.episode as any).scenes[0].events.some((e: any) => e.name === "dance"), slips.wanted.join(" | "));
  t("prompt: tidying after a time jump is taught", md.includes("are tidied away"));
} catch (err) { fails++; console.log(`FAIL  tidy self-test crashed: ${(err as Error).message}`); }

// ---- a trip gets up by itself, a hug comforts (2026-12-26)
try {
  const full = { schemaVersion: "1.0", series: { title: "S", slug: "s" }, cast: ["momo", "kiki"].map(id => ({ id, displayName: id, species: "bunny", colors: { main: "mint" } })), locations: [{ id: "park", backdrop: "park" }] };
  const run = (body: string) => compileScripts(`EPISODE 1: T\nSCENE: park | day\nHERE: momo, kiki\n${body}`, full)[0]!.episode.scenes[0].events as any[];
  const acts = (ev: any[]) => ev.filter(e => e.type === "action" && e.character === "momo").map(e => e.name).join();
  t("trip: they get up by themselves", acts(run("momo: Oops.\nSEE: momo trips")) === "fall_over,idle", acts(run("momo: Oops.\nSEE: momo trips")));
  t("fall over: stays down", acts(run("momo: Oh.\nSEE: momo falls over")) === "fall_over");
  const faces = run("momo: No.\nSEE: momo cries\nkiki: Come here.\nSEE: kiki hugs momo").filter(e => e.type === "expression" && e.character === "momo").map(e => e.value).join();
  t("hug: a crying friend cheers up", faces === "cry,happy", faces);
  const md = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../prompts/src/story.md"), "utf8");
  t("prompt: trip and hug are taught", md.includes("they get up by themselves") && md.includes("cheering up when hugged"));
} catch (err) { fails++; console.log(`FAIL  trip and hug self-test crashed: ${(err as Error).message}`); }

// ---- a thing on the floor never slides when another is put down or picked up (creator 2026-12-27)
try {
  const room = { schemaVersion: "1.0", series: { title: "F", slug: "f" }, cast: ["momo", "kiki"].map(id => ({ id, displayName: id, species: "bunny", colors: { main: "mint" } })), locations: [{ id: "park", backdrop: "park" }] };
  const sees = ["momo takes out cookie", "momo puts cookie down", "momo takes out bread", "momo puts bread down", "kiki takes out apple", "kiki puts apple down", "momo takes cookie", "kiki takes bread"];
  const made = compileScripts("EPISODE 1: T\nSCENE: park | night | cozy_slow\nHERE: momo, kiki\n" + sees.map(x => `momo: Look at this one now.\nSEE: ${x}`).join("\n"), room as any)[0]!.episode;
  const tm = estimate(made), w = buildWorld(room as any, made, { lines: tm.lines, anchor: (a: any) => anchorTime(made, tm, a) })[0]!;
  const rest = new Map<string, number>(), moved: string[] = [];
  let most = 0;
  for (let u = 0; u < tm.total; u += 0.1) {
    const down = sampleThings(w, u).filter(q => q.shown && !q.holder && q.x !== undefined);
    most = Math.max(most, down.length);
    for (const q of down) { const x = q.x! + (q.dx ?? 0), was = rest.get(`${q.item}|${q.since}`); if (was !== undefined && was !== x) moved.push(q.item); rest.set(`${q.item}|${q.since}`, x); }
    const xs = down.map(q => q.x! + (q.dx ?? 0)).sort((a, b) => a - b);
    if (xs.some((x, i) => i > 0 && x - xs[i - 1]! < 170)) moved.push("overlap");
  }
  t("floor things: none slides or overlaps as others come and go", most >= 2 && !moved.length, `${most} at once; ${[...new Set(moved)].join()}`);
} catch (err) { fails++; console.log(`FAIL  floor things self-test crashed: ${(err as Error).message}`); }

// ---- motion audit on the prompt's example: nobody teleports, the camera stays comfortable (creator 2026-12-27)
try {
  const md = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../prompts/src/story.md"), "utf8");
  const ex = md.slice(md.indexOf("=== EXAMPLE START ===") + 22, md.indexOf("=== EXAMPLE END ==="));
  const got = (k: "series" | "episode") => (pick(ex, k, undefined) as any).value;
  const { r } = checkStory(got("series"), got("episode"), []), ep = r.episode!, tm = estimate(ep);
  const ws = buildWorld(r.series as any, ep, { lines: tm.lines, anchor: (a: any) => anchorTime(ep, tm, a) });
  const cams = buildCameras(ws, u => ep.voiceover.find(l => u >= tm.lines[l.id]!.start && u < tm.lines[l.id]!.end)?.speaker);
  let jump = 0, pan = 0;
  ws.forEach((w, i) => {
    let c0: number | undefined, last = new Map<string, number>();
    for (let u = w.t0; u < Math.min(w.t1, tm.total); u += 1 / 30) {
      const c = camX(cams[i]!, u), ps = sample(w, u).filter(p => p.visible);
      if (c0 !== undefined) pan = Math.max(pan, Math.abs(c - c0) * 30);
      for (const p of ps) jump = Math.max(jump, Math.abs(p.x - (last.get(p.character) ?? p.x)));
      c0 = c; last = new Map(ps.map(p => [p.character, p.x]));
    }
  });
  t("motion: nobody jumps and the camera pans at 1100 px/s at most", jump < 40 && pan <= 1101, `jump ${Math.round(jump)} px/frame, pan ${Math.round(pan)} px/s`);
} catch (err) { fails++; console.log(`FAIL  motion audit self-test crashed: ${(err as Error).message}`); }

// ---- reader: the ways an AI writer words and lays out a reply (2026-12-27 probe)
try {
  const S = { cast: [{ id: "momo" }, { id: "kiki" }] }, head = "EPISODE 1: T\nSCENE: bakery_inside | day | cozy_slow\nHERE: momo, kiki\n";
  const lost = ["momo nods yes", "momo shakes her head no", "momo's jaw drops", "momo facepalms", "momo does a happy dance", "momo dozes off", "momo wakes with a start", "momo gives the cookie back to kiki", "momo hides from kiki", "the cake wobbles", "the lights go out", "they both gasp", "momo pretends to sleep", "momo gives a thumbs up", "momo throws her arms up"]
    .filter(see => { const c = compileScripts(`${head}momo: One.\nSEE: ${see}`, S)[0]; return !c?.episode || c.wanted.length || /new:/.test(JSON.stringify(c.episode.scenes[0])); });
  t("reader: everyday flourishes are understood", !lost.length, lost.join(" | "));
  const spoken = (body: string) => compileScripts(head + body, S)[0]?.episode?.voiceover.length ?? 0;
  const layouts = ["\u{1F430} momo: One.\nSEE: momo nods\nkiki: Two.", "momo\uff1a One.\nkiki\uff1a Two.", "momo: One.\n{SEE: momo nods}\nkiki: Two."].map(spoken);
  t("reader: emoji, wide colons and braces lose no line", layouts.every(n => n === 2), layouts.join());
} catch (err) { fails++; console.log(`FAIL  reader self-test crashed: ${(err as Error).message}`); }

// ---- one thing cannot sit on another (2027-01-02: "puts flower on crown" dropped the flower and the turn never showed)
try {
  const md = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../prompts/src/story.md"), "utf8");
  const run = (see: string) => compileScripts(`EPISODE 1: T\nSCENE: burrow_village | day | cozy_slow\nHERE: momo, kiki\nmomo: One.\nSEE: momo takes out flower; ${see}`, { cast: [{ id: "momo" }, { id: "kiki" }] })[0]!.fix!.filter(f => f.includes("nothing can be put on"));
  t("prompt: one thing cannot be put on another, and the app says so", md.includes("Things cannot be joined") && run("momo puts flower on crown").length === 1 && run("momo puts flower on well").length === 0, JSON.stringify(run("momo puts flower on crown")));
} catch (err) { fails++; console.log(`FAIL  stacking self-test crashed: ${(err as Error).message}`); }

// ---- chore sounds are their own (2026-12-27)
try {
  const c = compileScripts("EPISODE 1: T\nSCENE: bakery_inside | day | cozy_slow\nHERE: momo, kiki\nmomo: One.\nSEE: momo takes out cookie; momo eats cookie\nkiki: Two.\nSEE: kiki sweeps\nmomo: Three.\nSEE: fireworks", { cast: [{ id: "momo" }, { id: "kiki" }] })[0]!;
  const got = (c.episode!.scenes.flatMap((s: any) => s.events) as any[]).filter(e => e.type === "sfx").map(e => e.name);
  const md = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../prompts/src/story.md"), "utf8");
  t("sounds: eating, sweeping and fireworks have their own, and the prompt lists them", ["munch", "swish", "firework"].every(n => got.includes(n)) && md.includes("munch, swish, tap_tap, firework"), got.join());
} catch (err) { fails++; console.log(`FAIL  chore sound self-test crashed: ${(err as Error).message}`); }

// ---- carrot, "behind his back", "waters the plant", a colour the app lacks (2026-12-28)
try {
  const cast = { cast: [{ id: "momo" }, { id: "kiki" }] };
  const c = compileScripts("EPISODE 1: T\nSCENE: home_living | day | cozy_slow\nHERE: momo, kiki\nmomo: One.\nSEE: momo holds carrot behind his back\nkiki: Two.\nSEE: kiki waters the plant", cast)[0]!;
  const ev = c.episode!.scenes.flatMap((s: any) => s.events) as any[];
  const md = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../prompts/src/story.md"), "utf8");
  t("carrot is a thing, hidden behind a back and listed in the prompt", !c.wanted?.length && ev.some(e => e.item === "carrot" && e.to === "hidden") && md.includes("banana, carrot,"), JSON.stringify([c.wanted, ev.filter(e => e.item)]));
  t("waters the plant waters a flower", ev.some(e => e.item === "flower" && e.type === "change"), JSON.stringify(ev.filter(e => e.item)));
  const r = repair({ cast: [{ id: "pip", colors: { main: "cloud_gray" } }] }, {});
  t("an unknown colour takes the nearest one and says so", (r.series as any).cast[0].colors.main === "silver" && r.fixed.some(x => x.includes("cloud_gray")), JSON.stringify(r));
} catch (err) { fails++; console.log(`FAIL  carrot/colour self-test crashed: ${(err as Error).message}`); }

// ---- an umbrella opened in the rain is picked up, so it can go over the head (2026-12-28)
try {
  const c = compileScripts("EPISODE 1: T\nSCENE: burrow_village | day | cozy_slow\nHERE: momo, kiki\nmomo: One.\nSEE: rain\nkiki: Two.\nSEE: momo opens umbrella", { cast: [{ id: "momo" }, { id: "kiki" }] })[0]!;
  const ev = c.episode!.scenes.flatMap((s: any) => s.events) as any[];
  t("opens umbrella: it is in the hand, not left on the ground", ev.some(e => e.type === "pick_up" && e.item === "umbrella" && e.character === "momo"), JSON.stringify(ev.filter(e => e.item)));
} catch (err) { fails++; console.log(`FAIL  umbrella self-test crashed: ${(err as Error).message}`); }

// ---- a look at a listener always comes back to the speaker (2026-12-31)
try {
  const names: [string, string][] = [["momo", "Momo"], ["kiki", "Kiki"]];
  let seed = 7; const rnd = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  const bad: string[] = [];
  for (let run = 0; run < 500; run++) {
    let at = 0;
    const lines = Array.from({ length: 6 }, (_, i) => { const start = at, end = start + 1 + rnd(80) / 10; at = end + 0.5; return { start, end, speaker: i % 2 ? "kiki" : "momo", text: "Look." }; });
    const reactions = Array.from({ length: 5 }, () => ({ t: rnd(Math.floor(at * 10)) / 10, who: rnd(2) ? "kiki" : "momo" }));
    const shots = shotsOf(lines, reactions, names, at);
    for (const l of lines) {
      // the line must not END on a picture without its speaker
      const last = shots.filter(s => s.start < l.end && s.end > l.start).at(-1);
      if (last?.subject && !last.subject.includes(l.speaker) && last.start >= l.start) bad.push(`${run}: ${l.speaker} ${l.start}-${l.end}, ${last.subject} from ${last.start}`);
    }
  }
  t("a look at a listener comes back to the speaker before the line ends", !bad.length, `${bad.length} e.g. ${bad[0]}`);
} catch (err) { fails++; console.log(`FAIL  shot self-test crashed: ${(err as Error).message}`); }

// a drooping or fainting friend does not keep an earlier happy face
{
  const cast = [{ id: "momo", displayName: "Momo", species: "bunny", colors: { main: "mint" } }];
  const made = compileScripts("EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo\nmomo: Yay.\nSEE: momo happy\nmomo: Oh no.\nSEE: momo droops", { cast, locations: [] })[0]!;
  const ev = repair({ schemaVersion: "1.0", series: { title: "F", slug: "f" }, cast, locations: [] }, made.episode).episode as any;
  const faces = ev.scenes[0].events.filter((e: any) => e.type === "expression").map((e: any) => e.value);
  t("face: a droop ends a happy face", faces.includes("sad"), faces.join());
}

// after a balloon popped, "takes out balloon" gives a new one (not the scrap on the floor)
{
  const sees = ["bo takes out balloon", "bo puts balloon down", "bo pops balloon", "bo takes out balloon"];
  const got = compileScripts("EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: bo\n" + sees.map(x => `bo: Look at this one now.\nSEE: ${x}`).join("\n"), { cast: [{ id: "bo" }], locations: [] })[0]!.episode;
  const ev = got.scenes[0]!.events.filter((e: any) => e.item === "balloon" && e.at.line === got.voiceover[3]!.id).map((e: any) => e.type);
  t("take out: a popped balloon is replaced", ev.includes("reveal") && !ev.includes("pick_up"), ev.join());
}

// ds-10..12 (session 168): a memory carries nobody in, a hidden thing stays hidden, "held" beside accessories is kept
{
  const cast = { cast: [{ id: "momo" }, { id: "kiki" }, { id: "bo" }] };
  const mem = compileScripts("EPISODE 1: T\nSCENE: park | sunset | cozy_slow\nHERE: momo, kiki\nmomo: One.\nSCENE: park | day | cozy_slow | fade_white\nHERE: momo, bo\nbo: Two.", cast)[0]!.episode.scenes[1];
  t("memory: only those in its HERE, even when the sky changes", mem.actors.map((a: any) => a.character).sort().join() === "bo,momo", JSON.stringify(mem.actors));
  const hid = compileScripts("EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo, kiki\nmomo: One.\nSEE: momo takes out cup; momo hides cup\nmomo: Two.\nSEE: momo takes out flower\nmomo: Three.\nSEE: momo takes cup", cast)[0]!.episode;
  const marks = hid.scenes[0].events.filter((e: any) => e.type === "change" && e.item === "cup").map((e: any) => `${e.to}@${e.at.line}`).join();
  t("hide: still hidden after the hand takes something else, seen again when picked up", marks === "hidden@L1,unhidden@L3", marks);
  const kept = repair({ cast: [{ id: "momo", held: "magnifier" }] }, { scenes: [], voiceover: [] }).series as any;
  t("held beside accessories is moved inside, not deleted", kept.cast[0].accessories?.held === "magnifier", JSON.stringify(kept));
}

// ds-12 (session 170): a found thing is not on screen before it is found
{
  const got = compileScripts("EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo, kiki\nmomo: It is gone.\nkiki: Look!\nSEE: momo finds cake", { cast: [{ id: "momo" }, { id: "kiki" }] })[0]!.episode.scenes[0];
  t("finds: nothing lies there beforehand, it appears at that moment", !got.props.length && got.events.some((e: any) => e.type === "reveal" && e.item === "cake" && e.at.line === "L2"), JSON.stringify([got.props, got.events]));
}

// session 176: a speaker trips AFTER the words they say under it, not at the first one
{
  const fall = (line: string) => { const ep = compileScripts(`EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo\nmomo: ${line}\nSEE: momo trips`, { cast: [{ id: "momo" }] })[0]!.episode, tl = estimate(ep); const e = ep.scenes[0].events.find((x: any) => x.name === "fall_over"); return (anchorTime(ep, tl, e.at) - tl.lines.L1!.start) / (tl.lines.L1!.end - tl.lines.L1!.start); };
  t("trip: after a calm line, during a cry", fall("Easy does it, easy does it...") > 0.6 && fall("Whoa, this is very slippery!") < 0.1, `${fall("Easy does it, easy does it...")} ${fall("Whoa, this is very slippery!")}`);
}

// session 174: a dropped thing breaks as it falls (not seconds later); one set down gently is not a drop
{
  const run = (see: string) => compileScripts(`EPISODE 1: T\nSCENE: home_living | day | cozy_slow\nHERE: momo\nmomo: My cup.\nSEE: momo takes out cup\nmomo: I will carry it very carefully now.\nSEE: ${see}`, { cast: [{ id: "momo" }] })[0]!.episode;
  const times = (see: string) => { const ep = run(see), tl = estimate(ep), at = (f: (e: any) => boolean) => { const e = ep.scenes[0].events.find((x: any) => x.at.line === "L2" && f(x)); return e ? anchorTime(ep, tl, e.at) : NaN; }; return { fall: at(e => e.name === "fall_over"), down: at(e => e.type === "put_down"), broke: at(e => e.type === "change" && e.to === "broken") }; };
  for (const see of ["momo trips; momo drops cup; cup breaks", "momo trips; cup breaks"]) { const x = times(see); t(`breaks while falling: ${see}`, x.down === x.broke && x.broke - x.fall < 0.5, JSON.stringify(x)); }
  const y = times("momo puts down cup; cup breaks"); t("a thing set down gently breaks later, not in a fall", y.broke > y.down + 0.3, JSON.stringify(y));
}

// session 183: only the story's own thing is shown big, first and last time
{
  const a = [{ item: "carrot", t: 4 }, { item: "balloon", t: 38 }, { item: "balloon", t: 48 }, { item: "balloon", t: 67 }];
  const k = [...keptInserts(a, "One Red Balloon", ["A carrot!", "Red!"], [])].sort();
  t("inserts: only the title's thing, first and last", String(k) === "1,3", String(k));
  t("inserts: nothing asked, nothing shown", keptInserts([], "T", [], []).size === 0);
}

console.log(fails ? `\n${fails} self-test(s) FAILED. Paste the FAIL lines to the agent.` : "Self-tests: all passed.");
process.exit(fails ? 1 : 0);
