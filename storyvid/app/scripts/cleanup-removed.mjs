// One-off (2026-12-23): deletes the removed drawings from items.tsx and the removed sounds from make_sfx.py.
// Originals are copied to ../trashbin first. Safe to run twice.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const trash = path.join(root, "../trashbin");
const ITEMS = "phone sign_question ledger chime rope jar thread bowl chair switch broom stamp slips tag slip_stack page_one big_ledger smudge".split(" ");
const SOUNDS = "boom_soft cash_register click_snap crash_big crash_small crunch cymbal_hit door_open drum_roll dull_low_pair footstep_soft gasp heartbeat munch rapid_taps record_scratch slide_and_thud splash squeak sting_dark_hit sting_sliding_down tada tiptoe_steps trombone_wah_down twang whoosh_long whoosh_short zip".split(" ");
let bad = 0;

function edit(rel, change) {
  const file = path.join(root, rel), old = fs.readFileSync(file, "utf8"), next = change(old.split("\n")).join("\n");
  if (next === old) return console.log(`${rel}: nothing left to remove`);
  fs.mkdirSync(trash, { recursive: true });
  fs.copyFileSync(file, path.join(trash, `${path.basename(file)}.before-cleanup`));
  fs.writeFileSync(file, next);
  console.log(`${rel}: cleaned`);
}

edit("assets/src/items.tsx", lines => {
  for (const name of ITEMS) {
    let a = lines.findIndex(l => l.startsWith(`  ${name}: () => <g`));
    if (a < 0) continue;
    const b = lines.findIndex((l, i) => i > a && l === "  </g>,");
    if (b < 0) { console.log(`PROBLEM: no end found for ${name}`); bad++; continue; }
    while (lines[a - 1]?.startsWith("  //")) a--;
    lines.splice(a, b - a + 1);
    if (lines[a] === "" && lines[a - 1] === "") lines.splice(a, 1);
  }
  return lines.filter(l => !/^const (BELL|LEDGER_SPINE) =/.test(l));
});

edit("assets/audio/tools/make_sfx.py", lines => {
  for (const name of SOUNDS) {
    const a = lines.findIndex(l => l.startsWith(`@sfx("${name}"`));
    if (a < 0) continue;
    let b = a + 2;
    while (b < lines.length && lines[b].startsWith("    ")) b++;
    lines.splice(a, b - a);
  }
  return lines.map(l => !/^(TRIM|SOFT) = /.test(l) ? l
    : l.replace(/"(\w+)": [\d.]+,? ?/g, (m, n) => SOUNDS.includes(n) ? "" : m).replace(/, }/, "}"));
});
edit("app/src/catalog.ts", lines => { // the story-teaching notes at the end: no prompt uses them
  const a = lines.findIndex(l => l.startsWith("// ---------- craft rules shared"));
  return a < 0 ? lines : [...lines.slice(0, a)];
});
process.exit(bad ? 1 : 0);
