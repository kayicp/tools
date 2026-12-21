// `npm run season-saved`: re-checks the SAVED season (season/current, saved from the page's Season check) against what is built now. `npm run verify` runs it.
// Fails when a name the written story uses was built when the season was saved and is not built any more (a rename or removal): the story's names win, so bring the name back.
import { checkSaved, SEASON_DIR } from "./season-io";

const r = checkSaved();
if (!r.exists) { console.log("No saved season yet (fine). Save one from the page: Season check -> Save season for Claude."); process.exit(0); }
console.log(`Saved season (${SEASON_DIR}${r.savedAt ? `, saved ${r.savedAt}` : ""}): ${r.stillUnbuilt.length} thing(s) still to build${r.stillUnbuilt.length ? ": " + r.stillUnbuilt.join(", ") : ""}.`);
for (const p of r.problems) console.log("  ERROR  " + p);
console.log(r.problems.length ? `${r.problems.length} problem(s): the saved story would no longer work.` : "OK: every name the saved story uses is still built or was still to build when it was saved.");
process.exit(r.problems.length ? 1 : 0);
