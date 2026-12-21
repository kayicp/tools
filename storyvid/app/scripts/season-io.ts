// The saved season (creator idea 2026-12-20): the names and looks the WRITTEN story depends on, kept on disk so a later Claude session can read them and change anything
// (art, names, menus) WITHOUT breaking the story. Only the checkable parts are saved: the series JSON (cast, places), the PALETTE (names only), the ART BRIEF (looks), and the handoff text.
// No scripts, no episode text. Folder: <project>/season/current ONLY (creator 2026-12-20: no archive, old seasons live in the WAM chats; saving again overwrites). Not in git unless the creator adds it.
// `checkSaved()` re-runs the season check on the saved text: every name the story uses must still be built, EXCEPT the ones that were still unbuilt when it was saved.
import fs from "node:fs";
import path from "node:path";
import { root } from "./load";
import { seasonReport, checkSeason } from "../src/season";

export const SEASON_DIR = path.join(root, "../season/current");
const at = (name: string) => path.join(SEASON_DIR, name);

export type SaveResult = { error: string } | { dir: string; files: string[]; unbuilt: number; warnings: string[] };

/** Saves the season found in a pasted text (the whole p07 chat). Needs a clean PALETTE; the series JSON and the ART BRIEF are saved when present. */
export function saveSeason(text: string): SaveResult {
  const rep = seasonReport(text);
  if (!rep.palette) return { error: "I found no PALETTE block in this text, so there is nothing to save. The PALETTE is written at the end of the p07 chat (turn 2)." };
  if (rep.problems.length) return { error: "The palette still has problems (see the report above). Fix them with the p07 chat first, so I never save a story that cannot be built." };
  const warnings: string[] = [];
  if (!rep.series) warnings.push("No series JSON was in the text, so cast and places are not saved (a later rename of a place or species could not be checked against the story).");
  if (!rep.artBrief && rep.needsBuilding) warnings.push("There is no ART BRIEF in the text, but there are things to build. Add it and save again.");
  fs.mkdirSync(SEASON_DIR, { recursive: true });
  for (const stale of ["art-brief.txt", "series.json"]) fs.rmSync(at(stale), { force: true }); // generated files only: a save with no ART BRIEF / series must not keep the old season's copy
  const files: string[] = [];
  const put = (name: string, body: string) => { fs.writeFileSync(at(name), body.endsWith("\n") ? body : body + "\n"); files.push(name); };
  put("palette.txt", `=== HANDOFF START: PALETTE ===\n${rep.palette}\n=== HANDOFF END ===`);
  if (rep.artBrief) put("art-brief.txt", `=== HANDOFF START: ART BRIEF ===\n${rep.artBrief}\n=== HANDOFF END ===`);
  if (rep.series) put("series.json", JSON.stringify(rep.series, null, 1));
  put("handoff.md", rep.handoff);
  put("unbuilt.json", JSON.stringify({ savedAt: new Date().toISOString(), unbuilt: rep.needKeys }, null, 1));
  return { dir: SEASON_DIR, files, unbuilt: rep.needKeys.length, warnings };
}

/** Re-checks the saved season against what is built now. exists=false when nothing is saved. */
export function checkSaved(): { exists: boolean; problems: string[]; stillUnbuilt: string[]; savedAt?: string } {
  if (!fs.existsSync(at("palette.txt")) || !fs.existsSync(at("unbuilt.json"))) return { exists: false, problems: [], stillUnbuilt: [] };
  const text = [fs.existsSync(at("series.json")) ? fs.readFileSync(at("series.json"), "utf8") : "", fs.readFileSync(at("palette.txt"), "utf8")].join("\n");
  let was: { savedAt?: string; unbuilt: string[] };
  try { was = JSON.parse(fs.readFileSync(at("unbuilt.json"), "utf8")); } catch { return { exists: true, problems: ["season/current/unbuilt.json is not readable JSON. Save the season again from the page."], stillUnbuilt: [] }; }
  const r = checkSeason(text), known = new Set(was.unbuilt), problems = r.problems.map(p => `palette: ${p}`);
  for (const k of r.needKeys) if (!known.has(k)) problems.push(`The saved season uses ${k}. It was built when the season was saved, but it is not built now (renamed or removed?). The written story's names win: bring the name back.`);
  return { exists: true, problems, stillUnbuilt: r.needKeys, savedAt: was.savedAt };
}
