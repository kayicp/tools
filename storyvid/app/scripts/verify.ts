// `npm run verify`: ONE command that says whether the project is healthy. Run it after any change (mine or yours).
// Steps: typecheck, self-tests (voice, sound-mix and voice-clip building blocks), backdrop style rules, the prompt's example episode plays,
// every listed sound has its file, prompts/dist matches prompts/src.
// It does NOT rebuild sounds or prompts (`npm run audio`, `npm run prompts` do that). Exit code 0 = all PASS.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { checkPasted } from "../src/check";
import { root } from "./load";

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
run("reader copes with other layouts of the same story", "npx", ["tsx", "scripts/messy.ts"]);

// The example episode the WAM learns from must itself play: no errors, nothing to build, and it passes the same self-check the WAM's scripts get.
for (const file of ["story.md", "story-lean.md"]) try {
  const prompt = fs.readFileSync(path.join(root, "../prompts/src", file), "utf8");
  const example = prompt.split("=== EXAMPLE START ===")[1]?.split("=== EXAMPLE END ===")[0] ?? "";
  // The example carries its own series JSON, so it needs no fixture file.
  const r = checkPasted(example, 1);
  step(`${file}: the example episode plays as written`, r.errors.length === 0 && !!r.episode && !r.buildList && !r.warnings.length);
  if (file === "story.md") step("thought bubble and eating reach the video", ["think", "eat"].every(t => !!r.episode?.scenes.some(s => s.events.some(e => e.type === t))));
  for (const x of [...r.errors, ...r.warnings]) console.log("        - " + x);
  if (r.buildList) console.log(r.buildList);
} catch (err) {
  step(`${file}: the example episode plays as written`, false, (err as Error).stack ?? (err as Error).message);
}

run("every listed sound has its file", "npx", ["tsx", "scripts/audio-check.ts"]);
run("prompts/dist matches prompts/src", "npx", ["tsx", "scripts/build-prompts.ts", "--check"]);

console.log(failed ? `\n${failed} step(s) FAILED. Paste the output above to the agent.` : "\nAll PASS.");
process.exit(failed ? 1 : 0);
