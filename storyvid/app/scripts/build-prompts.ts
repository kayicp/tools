// prompts/src/*.md -> prompts/dist/*.md with {{MENUS}}, {{EXAMPLE_SERIES}}, {{EXAMPLE_EPISODE}} filled in.
import fs from "node:fs";
import path from "node:path";
import { root } from "./load";
import * as M from "../src/menus";
import { PALETTE, isDark } from "../../assets/src/palette";
import { AREAS } from "../../assets/src/backdrops/spots";
import { SPEED } from "../src/world";
import { budgetPrompt } from "../src/budget";

// WAM is offered the full menus. Unbuilt or missing things become the BUILD LIST (src/needs.ts).
type Menu = string[] | Record<string, string[]>;
const offered: Record<string, Menu> = {
  ...(M as unknown as Record<string, Menu>),
  // dark fur makes faces unreadable (looked like monkeys): WAM picks a MAIN color from this shorter list
  MAIN_COLORS: M.COLORS.filter(c => !isDark(PALETTE[c as keyof typeof PALETTE])),
};
const menus = Object.entries(offered).flatMap(([name, v]) =>
  Array.isArray(v) ? [`${name}: ${v.join(", ")}`]
    : Object.entries(v).filter(([, xs]) => xs.length > 0).map(([slot, xs]) => `${name} (${slot}): ${xs.join(", ")}`)).join("\n");
const ex = (f: string) => fs.readFileSync(path.join(root, "../SPEC/examples", f), "utf8").trim();
// SPOTS: the backdrops that have named spots (world mode), with walking seconds between them (no pixel numbers: the WAM never sees coordinates, SPEC/03 principle 1).
const OFF = 220; // same waiting distance beyond the strip edge as world.ts
const sec = (px: number, how: keyof typeof SPEED = "walk") => (Math.abs(px) / SPEED[how]).toFixed(1);
const spotsText = Object.entries(AREAS).map(([name, a]) => {
  const dest = (from: number) => [
    ...a.spots.filter(s => s.x !== from).map(s => `${s.name} ${sec(s.x - from)}`),
    `exit_left ${sec(from + OFF)}`, `exit_right ${sec(a.width + OFF - from)}`,
  ].join(", ");
  return [
    `${name}: ${a.spots.map(s => `${s.name} (${s.kind})`).join(", ")}.`,
    `Walking seconds from each spot (walk speed). Entering from the left or right edge takes the same time as walking out to that edge.`,
    ...a.spots.map(s => `  from ${s.name}: ${dest(s.x)}`),
    `Other ways to travel, as a multiple of the walking seconds: run x${(SPEED.walk / SPEED.run).toFixed(2)}, hop x${(SPEED.walk / SPEED.hop).toFixed(2)}, sneak x${(SPEED.walk / SPEED.sneak).toFixed(2)}.`,
  ].join("\n");
}).join("\n\n");
const fill: Record<string, string> = {
  MENUS: menus, SPOTS: spotsText,
  // the adaptive new-thing budget (src/budget.ts): it shrinks by itself as the asset library grows, so run `npm run prompts` again before each new season
  NEW_BUDGET_CAST: budgetPrompt(["place", "cast"]), NEW_BUDGET_PALETTE: budgetPrompt(["things", "motion", "look", "sound"]), EXAMPLE_SERIES: ex("series.example.json"), EXAMPLE_EPISODE: ex("episode.example.json"),
  WORLD_EXAMPLE_SERIES: ex("series.world.example.json"), WORLD_EXAMPLE_EPISODE: ex("episode.world.example.json"),
};

const src = path.join(root, "../prompts/src"), dist = path.join(root, "../prompts/dist");
fs.mkdirSync(dist, { recursive: true });
let failed = false;
for (const f of fs.readdirSync(src).filter(f => f.endsWith(".md"))) {
  const out = fs.readFileSync(path.join(src, f), "utf8").replace(/\{\{(\w+)\}\}/g, (all, k: string) => {
    if (k in fill) return fill[k];
    console.log(`${f}: unknown marker ${all}`); failed = true; return all;
  });
  fs.writeFileSync(path.join(dist, f), out);
  console.log(`wrote prompts/dist/${f}`);
}
process.exit(failed ? 1 : 0);
