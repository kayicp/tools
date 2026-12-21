// `npm run catalog-check` (also a step of `npm run verify`): every menu name has a plain-words line in src/catalog.ts, and no line names something that is not in a menu.
// Also: every name that is BUILT must not be described as "NOT BUILT", and every spot of every built place is named in the PLACES text (so the WAM is told what stands there).
import { catalogProblems, PLACES } from "../src/catalog";
import { AREAS } from "../../assets/src/backdrops/spots";

const problems = catalogProblems();
for (const [place, a] of Object.entries(AREAS))
  for (const s of a.spots) if (!PLACES.includes(s.name)) problems.push(`catalog.ts PLACES: the spot "${s.name}" of ${place} is not described. Add what stands there.`);
for (const p of problems) console.log("  ERROR  " + p);
console.log(problems.length ? `${problems.length} catalog problem(s).` : "OK: every menu name and every spot has a description.");
process.exit(problems.length ? 1 : 0);
