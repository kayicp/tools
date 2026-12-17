// prompts/src/*.md -> prompts/dist/*.md with {{MENUS}}, {{EXAMPLE_SERIES}}, {{EXAMPLE_EPISODE}} filled in.
import fs from "node:fs";
import path from "node:path";
import { root } from "./load";
import * as M from "../src/menus";
import { PALETTE, isDark } from "../../assets/src/palette";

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
const fill: Record<string, string> = { MENUS: menus, EXAMPLE_SERIES: ex("series.example.json"), EXAMPLE_EPISODE: ex("episode.example.json") };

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
