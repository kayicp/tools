// prompts/src/*.md -> prompts/dist/*.md with {{MENUS}}, {{EXAMPLE_SERIES}}, {{EXAMPLE_EPISODE}} filled in.
import fs from "node:fs";
import path from "node:path";
import { root } from "./load";
import * as M from "../src/menus";

const menus = Object.entries(M).flatMap(([name, v]) =>
  Array.isArray(v) ? [`${name}: ${v.join(", ")}`]
    : Object.entries(v).map(([slot, xs]) => `${name} (${slot}): ${(xs as string[]).join(", ")}`)).join("\n");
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
