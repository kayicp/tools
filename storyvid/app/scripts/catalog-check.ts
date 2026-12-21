// `npm run catalog-check` (also a step of `npm run verify`): every menu name has a plain-words line in src/catalog.ts, and no line names something that is not in a menu.
// Also: every name that is BUILT must not be described as "NOT BUILT", and every spot of every built place is named in the PLACES text (so the WAM is told what stands there).
// Also (s22): every CRAFT PATTERN in src/craft.ts uses only names that exist in a menu AND are built.
import { catalogProblems, PLACES } from "../src/catalog";
import type { Group } from "../src/catalog";
import { craftProblems } from "../src/craft";
import { AREAS } from "../../assets/src/backdrops/spots";
import { IMPLEMENTED_ITEMS, IMPLEMENTED_SFX, IMPLEMENTED_MUSIC, IMPLEMENTED_EMOTES } from "../../assets/src/implemented";
import { IMPLEMENTED_ACTIONS, IMPLEMENTED_CAMERA, IMPLEMENTED_SCREEN } from "../src/effects";
import { IMPLEMENTED_TRANSITIONS } from "../src/transitions";

const builtBy: Partial<Record<Group, readonly string[]>> = {   // same lists as build-prompts.ts
  props: IMPLEMENTED_ITEMS, actions: IMPLEMENTED_ACTIONS, emotes: IMPLEMENTED_EMOTES, sfx: IMPLEMENTED_SFX, music: IMPLEMENTED_MUSIC, camera_moves: IMPLEMENTED_CAMERA, screen_effects: IMPLEMENTED_SCREEN, transitions: IMPLEMENTED_TRANSITIONS,
};
const problems = [...catalogProblems(), ...craftProblems(builtBy)];
for (const [place, a] of Object.entries(AREAS))
  for (const s of a.spots) if (!PLACES.includes(s.name)) problems.push(`catalog.ts PLACES: the spot "${s.name}" of ${place} is not described. Add what stands there.`);
for (const p of problems) console.log("  ERROR  " + p);
console.log(problems.length ? `${problems.length} catalog problem(s).` : "OK: every menu name and every spot has a description, and every craft pattern uses only built things.");
process.exit(problems.length ? 1 : 0);
