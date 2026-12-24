import path from "node:path";
import os from "node:os";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition, ensureBrowser, type ChromeMode } from "@remotion/renderer";
import { load, root } from "./load";
import { webpackOverride } from "./webpack";
import { timelineOf } from "../src/timing";
import type { Clip } from "../src/timing";
import { mixPlan, planText, parseLevels } from "../src/mix";
import { mixInto } from "./mix-audio";
import { readClips } from "./clips";
import type { Props } from "../src/Episode";

const { needs, series, episode, audio: audioPath, clips: clipsDir, out, preview, bench } = load();
if (needs.length && !preview && !bench) {
  console.log("Not rendering the final video: the things on the BUILD LIST above would be placeholders.\nTo watch it anyway, run the same command with --preview.");
  process.exit(3);
}
fs.mkdirSync(out, { recursive: true });
const browserExecutable = process.env.STORYVID_BROWSER || null;
const chromeMode = (process.env.STORYVID_CHROME_MODE || "headless-shell") as ChromeMode;
const concurrency = Math.min(2, os.availableParallelism());

let audio: Props["audio"];
const publicDir = fs.mkdtempSync(path.join(os.tmpdir(), "storyvid-"));
process.on("exit", () => fs.rmSync(publicDir, { recursive: true, force: true }));
// Per-line voice clips (page upload or --clips): the video's timing follows them, exactly like the page preview. Lines without a clip keep estimated timing.
let clips: Clip[] | undefined;
if (clipsDir) {
  const r = readClips(clipsDir, episode.voiceover.map(l => l.id), publicDir);
  for (const n of r.notes) console.log(n);
  if (r.clips.length) { clips = r.clips; console.log(`Voice clips: ${r.clips.length} of ${episode.voiceover.length} lines. The video's timing follows them.`); }
  else console.log("No usable voice clips in that folder, so the timing is estimated.");
}
if (audioPath) {
  let seconds = NaN;
  try {
    seconds = parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audioPath]).toString());
  } catch { /* handled below */ }
  if (!(seconds > 0)) { console.log(`I could not read the length of ${audioPath}. Is it an audio file, and is ffmpeg installed?`); process.exit(2); }
  const file = "voiceover" + path.extname(audioPath);
  fs.copyFileSync(audioPath, path.join(publicDir, file));
  audio = { file, seconds };
  console.log(`Voiceover: ${seconds.toFixed(1)} s. Caption timing is approximate until Whisper sync (M1).`);
}

// Remotion can report a failed download as a rejection or as an uncaught error, so catch both.
const noBrowser = (e: unknown) => {
  if (!String(e).includes("Could not download")) { console.error(e); process.exit(1); }
  console.log(`\nI could not get the browser that draws the video. The first render needs internet to download it.\nConnect to the internet and run the same command again.\n\nDetails: ${String(e).split("\n")[0]}`);
  process.exit(2);
};
process.on("uncaughtException", noBrowser).on("unhandledRejection", noBrowser);
await ensureBrowser({ browserExecutable, chromeMode });
process.off("uncaughtException", noBrowser).off("unhandledRejection", noBrowser);
console.log("Preparing...");
const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.tsx"), publicDir, webpackOverride });
process.on("exit", () => fs.rmSync(serveUrl, { recursive: true, force: true }));
const inputProps: Props = { series, episode, audio, clips };
const composition = await selectComposition({ serveUrl, id: "Episode", inputProps, browserExecutable, chromeMode });
const base = `${series.series.slug}-ep${String(episode.episode.number).padStart(2, "0")}`;

async function run(label: string, scale: number, frames?: number, sound = false) {
  const file = path.join(out, `${base}-${label}.mp4`);
  const raw = sound ? path.join(out, `${base}-${label}.silent.mp4`) : file; // the picture first, the sound is mixed in afterwards (scripts/mix-audio.ts); deleted when done
  const n = frames ? Math.min(frames, composition.durationInFrames) : composition.durationInFrames;
  const t0 = Date.now();
  let shown = -10;
  await renderMedia({
    serveUrl, composition, inputProps, codec: "h264", outputLocation: raw, scale, concurrency, browserExecutable, chromeMode,
    frameRange: [0, n - 1],
    onProgress: ({ progress }) => { const p = Math.floor(progress * 100); if (p >= shown + 10) { shown = p; console.log(`  ${label}: ${p}%`); } },
  });
  if (sound) {
    const plan = mixPlan(episode, audio, clips, series.locations);
    console.log(`Sound: ${planText(plan)}. Mixing...`);
    for (const note of mixInto(raw, file, plan, n / composition.fps, parseLevels(process.env.STORYVID_LEVELS))) console.log(note);
    fs.rmSync(raw, { force: true });
  }
  const wall = (Date.now() - t0) / 1000, video = n / composition.fps;
  return { label, file, wall, video, ratio: wall / video };
}

if (bench) {
  const rows = [await run("bench-540p", 0.5, 300), await run("bench-1080p", 1, 300)];
  const report = [
    "storyvid benchmark (placeholder art, so real episodes will be slower)",
    `cpu: ${os.cpus()[0]?.model} x${os.cpus().length}, ram: ${Math.round(os.totalmem() / 2 ** 30)} GB, node ${process.version}, ${os.platform()} ${os.release()}, concurrency ${concurrency}`,
    ...rows.map(r => `${r.label}: ${r.wall.toFixed(1)} s to render ${r.video.toFixed(0)} s of video = ${r.ratio.toFixed(1)}x  ->  a 60 s episode takes about ${Math.ceil(r.ratio)} min`),
  ].join("\n");
  fs.writeFileSync(path.join(out, "benchmark.txt"), report + "\n");
  console.log("\n" + report + `\n\nSaved to ${path.join(out, "benchmark.txt")}`);
} else {
  const r = await run(preview ? "preview" : "final", preview ? 0.5 : 1, undefined, true);
  const cover = episode.episode.coverLine;
  if (cover) {
    // one second into the cover line: the title and the close-up have popped in by then (at the very start they are still invisible)
    const at = timelineOf(episode, audio, clips).lines[cover];
    const frame = Math.min(composition.durationInFrames - 1, Math.ceil(Math.min(at.start + 1, Math.max(at.start, at.end - 0.1)) * composition.fps));
    const png = path.join(out, `${base}-cover.png`);
    await renderStill({ serveUrl, composition, inputProps, frame, output: png, scale: preview ? 0.5 : 1, browserExecutable, chromeMode });
    console.log(`Cover: ${png}`);
  }
  console.log(`\nDone in ${Math.round(r.wall)} s. Open: ${r.file}`);
}
