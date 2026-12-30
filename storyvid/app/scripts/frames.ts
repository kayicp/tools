// Contact sheet of a whole story: one small frame every N seconds, so motion can be looked over without rendering a video.
//   npx tsx scripts/frames.ts --file scripts/showcase.txt        (EVERY=2 seconds, FROM=0, TO=end, SCALE=0.25; output: out/frames-<n>.jpg)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, ensureBrowser, openBrowser, type ChromeMode } from "@remotion/renderer";
import { load, root } from "./load";
import { webpackOverride } from "./webpack";
import type { Props } from "../src/Episode";

const { series, episode, out } = load();
const scale = Number(process.env.SCALE ?? 0.25), every = Number(process.env.EVERY ?? 2), from = Number(process.env.FROM ?? 0), to = Number(process.env.TO ?? Infinity);
const browserExecutable = process.env.STORYVID_BROWSER || null;
const chromeMode = (process.env.STORYVID_CHROME_MODE || "headless-shell") as ChromeMode;
await ensureBrowser({ browserExecutable, chromeMode });
const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.tsx"), webpackOverride });
const inputProps: Props = { series, episode };
const composition = await selectComposition({ serveUrl, id: "Episode", inputProps, browserExecutable, chromeMode });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frames-"));
// jpeg frames share one pixel format: mixed png formats restarted ffmpeg's tile filter and frames were silently lost
const browser = await openBrowser("chrome", { browserExecutable, chromeMode });
const times: number[] = [];
for (let t = from; t < Math.min(to, composition.durationInFrames / composition.fps); t += every) times.push(t);
for (const [i, t] of times.entries())
  await renderStill({ serveUrl, composition, inputProps, frame: Math.min(composition.durationInFrames - 1, Math.round(t * composition.fps)), output: path.join(tmp, `${String(i).padStart(4, "0")}.jpg`), imageFormat: "jpeg", scale, puppeteerInstance: browser });
await browser.close({ silent: true });
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (/^frames-\d+\.jpg$/.test(f)) fs.rmSync(path.join(out, f));
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", path.join(tmp, "%04d.jpg"), "-vf", "tile=6x3:padding=8:color=black", "-fps_mode", "passthrough", path.join(out, "frames-%d.jpg")]);
fs.rmSync(tmp, { recursive: true, force: true });
fs.rmSync(serveUrl, { recursive: true, force: true });
console.log(`${times.length} frames, one every ${every} s (left to right, top to bottom, 18 per sheet): ${out}/frames-*.jpg`);
