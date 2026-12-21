// `npm run verify`: ONE command that says whether the project is healthy. Run it after any change (mine or yours).
// Steps: typecheck, self-tests (voice, sound-mix and voice-clip building blocks), backdrop style rules, every test fixture in SPEC/examples still passes the story checker,
// every listed sound has its file, prompts/dist matches prompts/src.
// It does NOT rebuild sounds or prompts (`npm run audio`, `npm run prompts` do that). Exit code 0 = all PASS.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { checkStory } from "../src/check";
import { root } from "./load";

const ex = path.join(root, "../SPEC/examples");
// series file, episode file. TEST FIXTURES (not stories: nothing here is shown to the creator or used by the WAM, except the *.world.example.json few-shot pair that p04/p08 show as a format sample).
// The old slot-format pair first, then world-mode episodes (they all use the world series).
const PAIRS: [string, string][] = [
  ["series.legacy.test.json", "episode.legacy.test.json"],
  ["series.world.example.json", "episode.world.example.json"],
  ["series.world.example.json", "episode.bakery.test.json"],
  ["series.world.example.json", "episode.fx.test.json"],
  ["series.world.example.json", "episode.fx2.test.json"],
  ["series.world.example.json", "episode.sound.test.json"],
];

let failed = 0;
const step = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  " + detail : ""}`);
  if (!ok) failed++;
};
const run = (label: string, cmd: string, args: string[]) => {
  const r = spawnSync(cmd, args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const ok = r.status === 0;
  step(label, ok);
  if (!ok) console.log(((r.stdout ?? "") + (r.stderr ?? "")).trim().split("\n").slice(-30).join("\n"));
};

run("typecheck (tsc --noEmit)", "npx", ["tsc", "--noEmit"]);
run("self-tests (voice + sound mix)", "npx", ["tsx", "scripts/selftest.ts"]);
run("backdrop style rules (kit, pure)", "npx", ["tsx", "scripts/style-check.ts"]);
run("catalog describes every menu name and spot", "npx", ["tsx", "scripts/catalog-check.ts"]);
run("saved season still builds (story names kept)", "npx", ["tsx", "scripts/season-saved.ts"]);

for (const [s, e] of PAIRS) {
  try {
    const read = (f: string) => JSON.parse(fs.readFileSync(path.join(ex, f), "utf8"));
    const { r } = checkStory(read(s), read(e), []);
    step(`fixture ${e}`, r.errors.length === 0, `(${r.warnings.length} warnings)`);
    for (const x of r.errors) console.log("        - " + x);
  } catch (err) {
    step(`fixture ${e}`, false, (err as Error).message);
  }
}

run("every listed sound has its file", "npx", ["tsx", "scripts/audio-check.ts"]);
run("prompts/dist matches prompts/src", "npx", ["tsx", "scripts/build-prompts.ts", "--check"]);

console.log(failed ? `\n${failed} step(s) FAILED. Paste the output above to the agent.` : "\nAll PASS.");
process.exit(failed ? 1 : 0);
