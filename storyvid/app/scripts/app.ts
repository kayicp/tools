// `npm run app`: a local page for the whole workflow (SPEC/03 G). Only this computer can reach it (127.0.0.1).
// The page is rebuilt on every browser refresh, so code changes show up without restarting this command.
// Renders: the page posts the checked story, a child process runs scripts/render.ts in an OS temp folder, the page polls progress and downloads the files.
// Nothing story-shaped is written into the project; the temp folders are deleted when the next render starts and when this command stops.
// A render still running when this command stops is stopped too (it runs in its own process group, so Chrome and ffmpeg go with it).
import http from "node:http";
import path from "node:path";
import os from "node:os";
import fs from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { build } from "esbuild";
import { root } from "./load";
import { AUDIO_DIR } from "./mix-audio";
import { clampDb } from "../src/mix";
import { wavSeconds } from "./clips";
import { saveSeason } from "./season-io";

async function bundle(): Promise<string> {
  const r = await build({
    entryPoints: [path.join(root, "web/main.tsx")], bundle: true, write: false, format: "iife", platform: "browser", target: "es2020",
    jsx: "automatic",
    // ../assets has no node_modules of its own: let it find react in app/ (same idea as scripts/webpack.ts)
    nodePaths: [path.join(root, "node_modules")],
    define: { "process.env.NODE_ENV": '"development"' },
    banner: { js: "window.process = window.process || { env: { NODE_ENV: 'development' } };" },
    logLevel: "silent",
  });
  return r.outputFiles![0].text;
}

const HTML = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>storyvid</title></head>
<body><div id="root"></div><script src="/app.js"></script></body></html>`;

// ---- render jobs (one at a time: the T430 is slow) ----
type Job = { id: string; dir: string; out: string; status: "running" | "done" | "failed"; progress: number; log: string[]; files: string[]; pid?: number };
const jobs = new Map<string, Job>();
const cleanup = () => {
  for (const j of jobs.values()) {
    // a render that is still running: stop the whole process group (tsx, node, Chrome, ffmpeg), not only the first process
    if (j.status === "running" && j.pid) { try { process.kill(-j.pid, "SIGTERM"); } catch { /* already gone */ } }
    fs.rmSync(j.dir, { recursive: true, force: true });
  }
  jobs.clear();
};
process.on("exit", cleanup);
// Voice clips uploaded by the page wait here (one folder per upload) until a render takes them. Only the newest upload is kept.
const uploads = path.join(os.tmpdir(), `storyvid-clips-${process.pid}`);
process.on("exit", () => fs.rmSync(uploads, { recursive: true, force: true }));
for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => process.exit(0));

function startJob(series: unknown, episode: unknown, preview: boolean, levels?: { sfxDb?: unknown; musicDb?: unknown }, clipsId?: string): Job {
  cleanup(); // only called when nothing is running: drop the previous render's temp folder
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "storyvid-job-"));
  const sf = path.join(dir, "in-series.json"), ef = path.join(dir, "in-episode.json"), out = path.join(dir, "out");
  fs.writeFileSync(sf, JSON.stringify(series)); fs.writeFileSync(ef, JSON.stringify(episode));
  // the uploaded voice clips move into the job folder (deleted with it)
  let clipsArg: string[] = [];
  const upDir = clipsId ? path.join(uploads, clipsId) : undefined;
  if (upDir && fs.existsSync(upDir)) {
    const dst = path.join(dir, "clips");
    try { fs.renameSync(upDir, dst); } catch { fs.cpSync(upDir, dst, { recursive: true }); fs.rmSync(upDir, { recursive: true, force: true }); }
    clipsArg = ["--clips", dst];
  }
  const job: Job = { id: randomUUID(), dir, out, status: "running", progress: 0, log: [], files: [] };
  jobs.set(job.id, job);
  // `tsx` is on PATH because npm adds node_modules/.bin when it runs `npm run app`.
  const env = levels ? { ...process.env, STORYVID_LEVELS: `${clampDb(levels.sfxDb)},${clampDb(levels.musicDb)}` } : process.env; // the page's Effects / Music sliders
  // detached = its own process group, so cleanup() can stop the render and everything it started
  const child = spawn("tsx", ["scripts/render.ts", "--series", sf, "--episode", ef, "--out", out, ...clipsArg, ...(preview ? ["--preview"] : [])], { cwd: root, env, detached: true });
  job.pid = child.pid;
  const feed = (d: Buffer) => {
    for (const line of d.toString().split(/\r?\n/)) {
      if (!line.trim()) continue;
      job.log.push(line); if (job.log.length > 200) job.log.shift();
      const m = /(\d+)%/.exec(line);
      if (m) job.progress = Number(m[1]);
    }
  };
  child.stdout.on("data", feed); child.stderr.on("data", feed);
  child.on("error", e => { job.status = "failed"; job.log.push(`Could not start the renderer: ${e.message}. Is tsx installed (npm install in storyvid/app)?`); });
  child.on("close", code => {
    if (job.status === "failed") return;
    if (code === 0) {
      job.files = fs.existsSync(out) ? fs.readdirSync(out).filter(f => /\.(mp4|png)$/.test(f)).sort() : [];
      job.status = job.files.length ? "done" : "failed";
      if (!job.files.length) job.log.push("The renderer finished but made no file.");
    } else { job.status = "failed"; job.log.push(`The renderer stopped with code ${code}.`); }
  });
  return job;
}

function readBody(req: http.IncomingMessage, max = 5_000_000): Promise<string> {
  return new Promise((resolve, reject) => {
    let n = 0; const parts: Buffer[] = [];
    req.on("data", (c: Buffer) => { n += c.length; if (n > max) { reject(new Error("too big")); req.destroy(); } else parts.push(c); });
    req.on("end", () => resolve(Buffer.concat(parts).toString("utf8")));
    req.on("error", reject);
  });
}
const json = (res: http.ServerResponse, code: number, body: unknown) => { res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify(body)); };
function readBytes(req: http.IncomingMessage, max: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    let n = 0; const parts: Buffer[] = [];
    req.on("data", (c: Buffer) => { n += c.length; if (n > max) { reject(new Error("too big")); req.destroy(); } else parts.push(c); });
    req.on("end", () => resolve(Buffer.concat(parts)));
    req.on("error", reject);
  });
}

async function api(req: http.IncomingMessage, res: http.ServerResponse, url: string) {
  // Only pages served from this computer may call the API (blocks other websites and DNS-rebinding tricks).
  if (!/^(127\.0\.0\.1|localhost):\d+$/.test(req.headers.host ?? "")) return json(res, 403, { error: "Not allowed." });
  if (url === "/api/prompts" && req.method === "GET") {
    // Rebuild prompts/src -> prompts/dist (fills the live menus and spots), then hand the files to the page.
    const r = spawnSync("tsx", ["scripts/build-prompts.ts"], { cwd: root, encoding: "utf8" });
    const dist = path.join(root, "../prompts/dist");
    const files = fs.existsSync(dist) ? fs.readdirSync(dist).filter(f => f.endsWith(".md")).sort().map(name => ({ name, text: fs.readFileSync(path.join(dist, name), "utf8") })) : [];
    const error = r.status !== 0 ? `Building the prompts reported a problem${files.length ? " (showing the last good copies)" : ""}. Copy this to Claude:\n${((r.stdout ?? "") + (r.stderr ?? "")).slice(-800)}` : undefined;
    return json(res, 200, { files, error });
  }
  // The page's "Save season for Claude" button: writes season/current (see scripts/season-io.ts).
  if (url === "/api/season/save" && req.method === "POST") {
    let b: { text?: unknown };
    try { b = JSON.parse(await readBody(req)); } catch { return json(res, 400, { error: "The text could not be read." }); }
    if (typeof b.text !== "string" || !b.text.trim()) return json(res, 400, { error: "There is no text to save." });
    try { return json(res, 200, saveSeason(b.text)); } catch (e) { return json(res, 500, { error: `Could not save: ${(e as Error).message}` }); }
  }
  // The page sends each recorded voice clip (a WAV) before it starts a render; a render then takes them by upload id.
  const up = /^\/api\/clips\/([A-Za-z0-9-]{8,64})\/([A-Za-z0-9_-]{1,40})$/.exec(url);
  if (up && req.method === "PUT") {
    if ([...jobs.values()].some(j => j.status === "running")) return json(res, 409, { error: "A render is already running. Wait for it to finish." });
    let body: Buffer;
    try { body = await readBytes(req, 40_000_000); } catch { return json(res, 413, { error: "That voice clip is too big." }); }
    if (!(wavSeconds(body) > 0)) return json(res, 400, { error: "That voice clip is not a readable WAV file." });
    fs.mkdirSync(uploads, { recursive: true });
    for (const d of fs.readdirSync(uploads)) if (d !== up[1]) fs.rmSync(path.join(uploads, d), { recursive: true, force: true }); // an older upload is dropped
    fs.mkdirSync(path.join(uploads, up[1]), { recursive: true });
    fs.writeFileSync(path.join(uploads, up[1], `${up[2]}.wav`), body);
    return json(res, 200, { ok: true });
  }
  if (url === "/api/render" && req.method === "POST") {
    if (!(req.headers["content-type"] ?? "").startsWith("application/json")) return json(res, 415, { error: "Expected JSON." });
    if ([...jobs.values()].some(j => j.status === "running")) return json(res, 409, { error: "A render is already running. Wait for it to finish." });
    let b: { series?: unknown; episode?: unknown; preview?: unknown; levels?: { sfxDb?: unknown; musicDb?: unknown }; clips?: unknown };
    try { b = JSON.parse(await readBody(req)); } catch { return json(res, 400, { error: "The story could not be read." }); }
    if (!b.series || !b.episode) return json(res, 400, { error: "series and episode are required." });
    const clipsId = typeof b.clips === "string" && /^[A-Za-z0-9-]{8,64}$/.test(b.clips) ? b.clips : undefined;
    const job = startJob(b.series, b.episode, b.preview === true, b.levels && typeof b.levels === "object" ? b.levels : undefined, clipsId);
    return json(res, 200, { id: job.id });
  }
  // Sounds page: list the .wav files that exist and stream them (with Range, so the player's seek bar works). Names are whitelisted by the regex: no path tricks.
  if (url === "/api/sound" && req.method === "GET") {
    const names = (kind: string) => {
      const d = path.join(AUDIO_DIR, kind);
      return fs.existsSync(d) ? fs.readdirSync(d).filter(f => /^[a-z0-9_]+\.wav$/.test(f) && fs.statSync(path.join(d, f)).size > 1000).map(f => f.slice(0, -4)).sort() : [];
    };
    return json(res, 200, { sfx: names("sfx"), music: names("music") });
  }
  const snd = /^\/api\/sound\/(sfx|music)\/([a-z0-9_]+)\.wav$/.exec(url);
  if (snd && req.method === "GET") {
    const file = path.join(AUDIO_DIR, snd[1], snd[2] + ".wav");
    if (!fs.existsSync(file)) return json(res, 404, { error: "No such sound." });
    const size = fs.statSync(file).size, rg = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "");
    let start = 0, end = size - 1;
    if (rg && (rg[1] || rg[2])) {
      if (rg[1]) { start = Number(rg[1]); if (rg[2]) end = Math.min(end, Number(rg[2])); }
      else start = Math.max(0, size - Number(rg[2]));
    }
    if (start > end || start >= size) { res.writeHead(416, { "content-range": `bytes */${size}` }); res.end(); return; }
    res.writeHead(rg ? 206 : 200, { "content-type": "audio/wav", "accept-ranges": "bytes", "content-length": end - start + 1, "cache-control": "no-store", ...(rg ? { "content-range": `bytes ${start}-${end}/${size}` } : {}) });
    fs.createReadStream(file, { start, end }).pipe(res);
    return;
  }
  const m = /^\/api\/job\/([\w-]+)$/.exec(url);
  if (m && req.method === "GET") {
    const j = jobs.get(m[1]);
    if (!j) return json(res, 404, { error: "Unknown render. Start a new one." });
    return json(res, 200, { status: j.status, progress: j.progress, log: j.log.slice(-12), files: j.files });
  }
  const f = /^\/api\/file\/([\w-]+)\/([\w.-]+)$/.exec(url);
  if (f && req.method === "GET") {
    const j = jobs.get(f[1]);
    if (!j || !j.files.includes(f[2])) return json(res, 404, { error: "No such file." });
    const file = path.join(j.out, f[2]);
    res.writeHead(200, { "content-type": f[2].endsWith(".mp4") ? "video/mp4" : "image/png", "content-length": fs.statSync(file).size, "content-disposition": `attachment; filename="${f[2]}"` });
    fs.createReadStream(file).pipe(res);
    return;
  }
  json(res, 404, { error: "not found" });
}

const server = http.createServer(async (req, res) => {
  const url = (req.url ?? "/").split("?")[0];
  if (url.startsWith("/api/")) {
    try { await api(req, res, url); } catch (e) { if (!res.headersSent) json(res, 500, { error: (e as Error).message }); else res.end(); }
    return;
  }
  if (url === "/") { res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); res.end(HTML); return; }
  if (url === "/app.js") {
    let js: string;
    try { js = await bundle(); }
    catch (e) {
      const msg = (e as Error).message;
      console.log("PAGE BUILD FAILED:\n" + msg);
      js = `document.body.innerText = ${JSON.stringify("The page could not be built. Copy this to Claude:\n\n" + msg)}; document.body.style.whiteSpace = "pre-wrap";`;
    }
    res.writeHead(200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-store" });
    res.end(js);
    return;
  }
  res.writeHead(404); res.end("not found");
});

function tryListen(port: number): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const onError = (e: NodeJS.ErrnoException) => { server.off("listening", onOk); if (e.code === "EADDRINUSE") resolve(false); else reject(e); };
    const onOk = () => { server.off("error", onError); resolve(true); };
    server.once("error", onError);
    server.once("listening", onOk);
    server.listen(port, "127.0.0.1");
  });
}

/** Sounds are built files (not in git). After a change to the tunes or effects they used to stay old until `npm run audio` was typed:
 *  now `npm run app` rebuilds a kind whose scripts are newer than its .wav files (about a minute). A failure never stops the page. */
function refreshSounds(): void {
  const tools = path.join(AUDIO_DIR, "tools");
  const changed = (f: string) => { try { return fs.statSync(path.join(tools, f)).mtimeMs; } catch { return 0; } };
  for (const [kind, script] of [["sfx", "make_sfx.py"], ["music", "make_music.py"]] as const) {
    const dir = path.join(AUDIO_DIR, kind);
    // the OLDEST wav counts: a rebuild that stopped halfway is then tried again next time
    const times = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith(".wav")).map(f => fs.statSync(path.join(dir, f)).mtimeMs) : [];
    const built = times.length ? Math.min(...times) : 0;
    if (built >= Math.max(...[script, "midi.py", "dsp.py"].map(changed))) continue;
    console.log(`The ${kind === "sfx" ? "sound effects" : "music"} changed: rebuilding, about a minute...`);
    const r = spawnSync("python3", [path.join(tools, script)], { stdio: "inherit" });
    if (r.status !== 0) console.log("Rebuilding did not work, so the old sounds stay. Copy the lines above to Claude.");
  }
}

console.log("Building the page (first time takes a few seconds)...");
refreshSounds();
try { await bundle(); }
catch (e) { console.log("PAGE BUILD FAILED. Copy this to Claude:\n" + (e as Error).message); process.exit(1); }
for (let port = 4310; port < 4330; port++) {
  if (await tryListen(port)) {
    const url = `http://127.0.0.1:${port}`;
    console.log(`Ready. Open ${url} in your browser (I will try to open it for you).\nAfter a code change, just refresh the page. Press Ctrl+C here to stop.`);
    spawn("xdg-open", [url], { stdio: "ignore", detached: true }).on("error", () => {}).unref();
    break;
  }
}
