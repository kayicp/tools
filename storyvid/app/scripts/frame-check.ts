// What is really on screen, zoom included: `npx tsx scripts/frame-check.ts [stories=30] [story files...]`.
// Plays each story in a headless browser and measures the drawn faces, bodies, things and bubbles (data-who/-face/-thing/-bubble).
// Agent sandbox only: needs a global playwright. STORYVID_BROWSER = path of a chromium executable, if playwright has none.
// SHOTS=<folder> saves a picture of every fault. LOOK at them: some are harmless (something leaving the picture).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { build } from "esbuild";
import { root } from "./load";
import { compileScripts } from "../src/compile";
import { checkStory } from "../src/check";
import { allOf } from "../src/extract";
import { timelineOf, FPS } from "../src/timing";

const require = createRequire(import.meta.url);
const { chromium } = require(path.join(execFileSync("npm", ["root", "-g"]).toString().trim(), "playwright"));

const ids = ["momo", "kiki", "pip"], places = ["park", "market", "home_living", "burrow_village", "bakery_inside"];
const series: any = { schemaVersion: "1.0", series: { title: "F", slug: "f" }, cast: ids.map((id, i) => ({ id, displayName: id, species: "bunny", colors: { main: ["mint", "pink", "sky_blue"][i] } })), locations: places.map(id => ({ id, backdrop: id })) };
const acts = ["X waves", "X hugs Y", "X leaves", "X comes back", "X runs away", "X walks to Y", "X takes out cookie", "X takes out bread", "X puts cookie down", "X takes cookie", "X gives cookie to Y", "X drops cookie", "X sits", "X stands up", "X lies down", "X gets up", "X trips", "X jumps", "X chases Y", "X pats Y", "X goes to bed", "X stirs the soup", "X sweeps", "X shows cookie", "X opens the door", "X dances", "X faints", "X takes out balloon", "balloon floats away", "X catches balloon", "X takes out umbrella", "X opens umbrella", "closeup cookie"];
let seed = 1; const rnd = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
function random(r: number): string {
  seed = r * 7919 + 13;
  const here = ids.slice(0, 2 + rnd(2)), l = places[rnd(5)]!;
  const lines = Array.from({ length: 8 }, (_, i) => {
    const x = here[rnd(here.length)]!, o = here.filter(h => h !== x), a = acts[rnd(acts.length)]!.replace("X", x).replace("Y", o[rnd(o.length)]!);
    return `${i % 4 === 3 ? "narrator" : here[i % here.length]}: ${i % 3 === 1 ? "Oh no, look at that!" : "Look at this little one over here now."}\nSEE: ${a}`;
  });
  return `EPISODE 1: T\nSCENE: ${l} | day | cozy_slow\nHERE: ${here.join(", ")}\n` + lines.join("\n");
}

const [count = "30", ...files] = process.argv.slice(2);
const stories: { name: string; series: any; episode: any }[] = [];
const add = (name: string, src: string, s: any) => {
  const c = compileScripts(src, s).at(-1); if (!c) return;
  const { r } = checkStory(s, c.episode, []);
  if (r.series && r.episode && !r.errors.length) stories.push({ name, series: r.series, episode: r.episode });
  else console.log(`not built: ${name}: ${r.errors[0]}`);
};
for (const f of files) { const text = fs.readFileSync(f, "utf8"); add(path.basename(f), text, allOf(text, "series")[0]); }
for (let i = Number(process.env.START ?? 0), end = i + Number(count); i < end; i++) add(`random ${i}`, random(i), series);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fc-"));
await build({
  stdin: { resolveDir: root, loader: "tsx", contents: `
    import React from "react"; import { createRoot } from "react-dom/client"; import { flushSync } from "react-dom"; import { Player } from "@remotion/player"; import { Episode } from "./src/Episode";
    const host = createRoot(document.getElementById("r")); const ref = React.createRef(); let n = 0;
    window.show = (props, frames) => flushSync(() => host.render(<Player key={n++} ref={ref} component={Episode} inputProps={props} durationInFrames={frames} fps={${FPS}} compositionWidth={1080} compositionHeight={1920} style={{ width: 1080, height: 1920 }} numberOfSharedAudioTags={0} initiallyMuted />));
    window.seek = f => new Promise(done => { ref.current.seekTo(f); requestAnimationFrame(() => requestAnimationFrame(done)); });` },
  bundle: true, outfile: path.join(dir, "b.js"), jsx: "automatic", nodePaths: [path.join(root, "node_modules")], define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error",
  plugins: [{ name: "font", setup: b => { b.onLoad({ filter: /src\/fonts\.ts$/ }, () => ({ contents: `export const KAWAII = "system-ui, sans-serif";`, loader: "ts" })); } }],
});
fs.writeFileSync(path.join(dir, "i.html"), `<!doctype html><body style="margin:0"><div id="r"></div><script src="b.js"></script>`);
const browser = await chromium.launch(process.env.STORYVID_BROWSER ? { executablePath: process.env.STORYVID_BROWSER } : {});
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto("file://" + path.join(dir, "i.html"));
await page.evaluate(() => { (window as any).stats = { company: 0, single: 0, frames: 0, faces: 0, bubbles: 0, things: 0 }; });
const shots = process.env.SHOTS; if (shots) fs.mkdirSync(shots, { recursive: true });

// runs in the page: every fault visible in this one frame
const probe = `(speaker) => {
  const W = 1080, out = [];
  const seen = e => { for (; e && e.id !== "r"; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden" || +s.opacity < 0.3) return false; } return true; };
  const union = list => { let l = 1e9, t = 1e9, r = -1e9, b = -1e9; for (const e of list) { const q = e.getBoundingClientRect(); if (!q.width || !q.height) continue; l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); } return r > l ? { l, t, r, b } : null; };
  const over = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
  const shownShare = a => Math.max(0, Math.min(a.r, W) - Math.max(a.l, 0)) / (a.r - a.l);
  const faces = [];
  for (const who of document.querySelectorAll("[data-who]")) {
    if (!seen(who)) continue;
    const face = union(who.querySelectorAll("[data-face] *")), body = union(who.querySelectorAll("path,ellipse,circle,rect")), id = who.dataset.who;
    if (!body || !face) continue;
    faces.push({ id, face });
    const s = shownShare(body), fs = shownShare(face);
    if (id === speaker && fs < 0.5) out.push("speaker's face out of the picture");
    else if (id === speaker && fs < 0.98) out.push("speaker's face cut at the side");
    else if (fs > 0.15 && fs < 0.85) out.push("a face sliced by the edge");
  }
  const bubble = document.querySelector("[data-bubble]");
  if (bubble && seen(bubble)) { const q = union([bubble]); if (q) for (const f of faces) if (over(q, f.face) > 0.2 * (f.face.r - f.face.l) * (f.face.b - f.face.t)) out.push(f.id === speaker ? "bubble over the speaker's face" : "bubble over a listener's face"); }
  if (bubble && seen(bubble)) { const b = bubble.getBoundingClientRect(); for (const tg of document.querySelectorAll("[data-tag] span")) { if (!seen(tg)) continue; const r = tg.getBoundingClientRect(); if (r.right > b.left && r.left < b.right && r.bottom > b.top && r.top < b.bottom - 4) out.push("name tag under the bubble"); } }
  for (const th of document.querySelectorAll("[data-thing]")) {
    if (!seen(th)) continue;
    const q = union(th.querySelectorAll("path,ellipse,circle,rect,line,polygon")); if (!q) continue;
    const s = shownShare(q);
    if (s > 0.05 && s < 0.7) out.push("thing cut at the side");
    for (const f of faces) if (over(q, f.face) > 0.35 * (f.face.r - f.face.l) * (f.face.b - f.face.t)) out.push("thing over a face");
  }
  if (window.stats) { const all = [...document.querySelectorAll("[data-who] [data-face]")].map(e => union(e.querySelectorAll("*"))).filter(Boolean); if (all.length > 1) { window.stats.company++; if (all.filter(q => shownShare(q) > 0.5).length === 1) window.stats.single++; } }
  if (window.stats) { window.stats.frames++; window.stats.faces += faces.length; if (bubble && seen(bubble)) window.stats.bubbles++; window.stats.things += document.querySelectorAll("[data-thing]").length; }
  return [...new Set(out)];
}`;

const STEP = 0.25, LASTS = 4; // a fault counts once it stays 1 s
const found = new Map<string, { at: string[]; stories: Set<string> }>();
// SAME PICTURE TOO LONG: the same faces at about the same size (12%) for over STILL seconds. Not a broken frame, but a dull one.
const STILL = 8, faceSizes = `[...document.querySelectorAll("[data-who]")].flatMap(w => { let l = 1e9, r = -1e9; for (const e of w.querySelectorAll("[data-face] *")) { const q = e.getBoundingClientRect(); if (q.width) { l = Math.min(l, q.left); r = Math.max(r, q.right); } } return r > l && Math.min(r, 1080) - Math.max(l, 0) > 0.5 * (r - l) ? [{ id: w.dataset.who, w: r - l }] : []; })`;
const dull: string[] = []; let still = 0, total = 0;
for (const s of stories) {
  const tl = timelineOf(s.episode, undefined, undefined), frames = Math.ceil(tl.total * FPS);
  await page.evaluate(([p, n]: any) => (window as any).show(p, n), [{ series: s.series, episode: s.episode }, frames]);
  const run = new Map<string, number>();
  let pic = "", size = 0, from = 0;
  const held = (to: number) => { const d = to - from; total += d; if (d > 6) still += d; if (d > STILL) dull.push(`${s.name} @${from.toFixed(0)} for ${d.toFixed(0)} s`); };
  for (let t = 0; t < tl.total; t += STEP) {
    await page.evaluate((f: number) => (window as any).seek(f), Math.min(frames - 1, Math.round(t * FPS)));
    const speaker = s.episode.voiceover.find((v: any) => t >= tl.lines[v.id]!.start && t < tl.lines[v.id]!.end)?.speaker ?? "";
    const now: string[] = await page.evaluate(`(${probe})(${JSON.stringify(speaker)})`);
    const faces: { id: string; w: number }[] = await page.evaluate(faceSizes);
    const who = faces.map(f => f.id).sort().join("+"), w = faces.reduce((a, f) => a + f.w, 0) / (faces.length || 1);
    if (who !== pic || Math.abs(w - size) > 0.12 * size) { held(t); pic = who; size = w; from = t; }
    for (const k of run.keys()) if (!now.includes(k)) run.delete(k);
    for (const k of now) {
      run.set(k, (run.get(k) ?? 0) + 1);
      if (run.get(k) === LASTS) { const f = found.get(k) ?? { at: [], stories: new Set() }; f.at.push(`${s.name} @${(t - STEP * (LASTS - 1)).toFixed(1)}`); f.stories.add(s.name); found.set(k, f);
        if (shots) await page.screenshot({ path: path.join(shots, `${k.replace(/\W+/g, "_")}--${s.name.replace(/\W+/g, "_")}--${Math.round(t)}.jpg`), type: "jpeg", quality: 70 }); }
    }
  }
  held(tl.total);
}
console.log(`time in a picture unchanged over 6 s: ${Math.round(100 * still / total)}%; over ${STILL} s: ${dull.length} times\n   ${dull.slice(0, 8).join(" | ")}`);
console.log("measured:", JSON.stringify(await page.evaluate(() => (window as any).stats)));
await browser.close();
fs.rmSync(dir, { recursive: true, force: true });
for (const [k, v] of [...found].sort((a, b) => b[1].stories.size - a[1].stories.size)) console.log(`${k}: ${v.stories.size} stories, ${v.at.length} times\n   ${v.at.slice(0, 6).join(" | ")}`);
console.log(`checked ${stories.length} stories`);
