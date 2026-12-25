// `npm run report`: the checks the agent is waiting on, in one command (about half a minute). The results go to app/out/report.txt, which the agent reads
// by itself: no pasting. A failing step does not stop the others. Plain node (no tsx), so it still runs when the TypeScript is broken.
// NO video (creator 2026-12-25: too slow): paste scripts/showcase.txt into the page (`npm run app`) to watch. `npm run report -- --sounds` rebuilds and measures the sounds.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(app, "out"), file = path.join(out, "report.txt");
const sounds = process.argv.includes("--sounds"); // needed after a change to make_sfx.py / make_music.py
const steps = [
  ...(sounds ? [["sounds", "npm", ["run", "audio"]]] : []),
  ["prompts", "npm", ["run", "prompts"]],
  ["verify (typecheck + tests)", "npm", ["run", "verify"]],
  ...(sounds ? [["sound numbers", "npm", ["run", "audio-measure"]]] : []),
  ["phrase probe (a to-do list, always passes)", "npx", ["tsx", "scripts/phrases.ts"]],
  ["changed files", "git", ["status", "--short", "--", ".."]],
];
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(file, `REPORT ${new Date().toISOString()}  node ${process.version}\n`);
const summary = [];
for (const [name, cmd, args] of steps) {
  console.log(`... ${name}`);
  const t0 = Date.now();
  const r = spawnSync(cmd, args, { cwd: app, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 15 * 60 * 1000, env: { ...process.env, INIT_CWD: app } });
  const ok = r.status === 0;
  const text = [r.stdout, r.stderr, r.error?.message].filter(Boolean).join("\n").trim().split("\n");
  const line = `${ok ? "PASS" : "FAIL"}  ${name}  (${Math.round((Date.now() - t0) / 1000)} s)`;
  summary.push(line);
  // a failure keeps more of its output; written step by step, so a cut-off run still leaves something to read
  fs.appendFileSync(file, `\n===== ${line}\n${text.slice(ok ? -80 : -120).join("\n")}\n`);
}
fs.appendFileSync(file, `\n===== SUMMARY\n${summary.join("\n")}\nDONE\n`);
console.log("\n" + summary.join("\n") + `\n\nSaved to ${file}. Just tell the agent "continue".`);
process.exit(summary.every(l => l.startsWith("PASS")) ? 0 : 1);
