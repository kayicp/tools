// `npm run style-check`: keeps NEW backdrops in the house style (STATE.md "STYLE CONTRACT", SPEC/02). `npm run verify` runs it.
// It reads assets/src/backdrops/*Strip.tsx as text. VillageStrip and BakeryStrip are the creator-approved references (own helpers), so only the purity rules apply to them.
// ERRORS (exit 1): a strip that does not build with kit() from ./style; Math.random / Date.now / React hooks in a strip (every render worker must draw the identical picture).
// WARNINGS (exit 0): a raw "#hex" colour inside a kit shape call (box, circ, ell, poly, path). Those take RAMP names (wood, leaf, cream, ...) so shapes get the offset shadow + light strip.
//   Raw hex is right for glass views, tiny details and light effects: use the flat helpers (frect, fcirc, fell, fpath, line) for those.
// It cannot judge whether art LOOKS right: that is still a render + a look (side by side with the approved strips).
import fs from "node:fs";
import path from "node:path";
import { root } from "./load";

const dir = path.join(root, "../assets/src/backdrops");
const LEGACY = new Set(["VillageStrip.tsx", "BakeryStrip.tsx"]);
const errors: string[] = [], warnings: string[] = [];
const files = fs.readdirSync(dir).filter(f => /Strip\.tsx$/.test(f)).sort();

for (const f of files) {
  const lines = fs.readFileSync(path.join(dir, f), "utf8").split("\n");
  const src = lines.join("\n");
  lines.forEach((line, i) => {
    if (line.trim().startsWith("//")) return;
    if (/Math\.random\(|Date\.now\(|\buse(State|Effect|Ref|Memo|Layout\w*)\(/.test(line)) errors.push(`${f}:${i + 1}: not pure (Math.random / Date.now / hook). Strips must be pure functions of their props.`);
  });
  if (LEGACY.has(f)) continue;
  if (!/from "\.\/style"/.test(src) || !/\bkit\(/.test(src)) { errors.push(`${f}: does not build with kit() from ./style. New backdrops must use the house recipe (assets/src/backdrops/style.ts).`); continue; }
  lines.forEach((line, i) => {
    if (line.trim().startsWith("//")) return;
    for (const stmt of line.split(";")) {
      const m = /(^|[\s{(])(box|circ|ell|poly|path)\(/.exec(stmt); // not fcirc( / fpath( : those are the flat helpers
      if (m && /"#[0-9a-fA-F]{3,8}"/.test(stmt.slice(m.index))) warnings.push(`${f}:${i + 1}: raw hex colour in ${m[2]}(...): use a RAMP name, or the flat helper (f${m[2]}) for a tiny detail.`);
    }
  });
}

console.log(`Style check: ${files.length} backdrop strip(s) (${files.filter(f => !LEGACY.has(f)).length} on the kit, ${files.filter(f => LEGACY.has(f)).length} approved references).`);
for (const w of warnings) console.log("  warning  " + w);
for (const e of errors) console.log("  ERROR    " + e);
console.log(errors.length ? `${errors.length} error(s).` : warnings.length ? `OK, with ${warnings.length} advisory warning(s).` : "OK.");
process.exit(errors.length ? 1 : 0);
