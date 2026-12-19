// The adaptive NEW-THING BUDGET (creator idea 2026-12-19): early on the library is small, so the story may ask for many new things;
// as more art/code gets built, the number of new things WAM may ask for per season shrinks by itself.
// "New thing" = a name written new:something (NOT in any menu). Using a menu name is always free; a menu name that is not drawn yet
// is not counted here (it is on the BUILD LIST and it is the creator's backlog, but it does not make the menu bigger).
// The budget is a promise the WAM makes and the app CHECKS (season check). Going over is never an error: the story comes first.
// It shows up as "OVER BUDGET" so the creator decides: accept it, or ask the WAM to swap some for menu names.
// Pure, no node-only code: the page, the checker and build-prompts.ts all use it.
import { IMPLEMENTED_SPECIES, IMPLEMENTED_ACCESSORIES, IMPLEMENTED_BACKDROPS, IMPLEMENTED_EMOTES, IMPLEMENTED_ITEMS, IMPLEMENTED_HELD } from "../../assets/src/implemented";
import type { Need } from "./needs";

export type Stage = "open" | "growing" | "mature";
export type Cls = "place" | "cast" | "things" | "motion" | "look" | "sound";

/** Force a stage by writing its name here (the stage is then not computed). Leave `undefined` for automatic. */
export const STAGE_OVERRIDE = undefined as Stage | undefined;
// The automatic stage comes from a "library score" (see maturity()). These two limits are GUESSES made before any real season existed:
// change them when the numbers feel wrong. Score at the time of writing: 53 (2 backdrops, 2 species, 18 items, 12 emotes, 4 held, 5 accessories).
export const OPEN_BELOW = 100;     // score < 100 -> open
export const GROWING_BELOW = 170;  // score < 170 -> growing, else mature

/** How many NEW names the WAM may use in one whole season, per group, per stage. Edit freely. */
export const CAPS: Record<Stage, Record<Cls, number>> = {
  open:    { place: 4, cast: 4, things: 12, motion: 8, look: 6, sound: 10 },
  growing: { place: 2, cast: 2, things: 6,  motion: 4, look: 3, sound: 5 },
  mature:  { place: 1, cast: 1, things: 3,  motion: 2, look: 1, sound: 2 },
};
const ORDER: Cls[] = ["place", "cast", "things", "motion", "look", "sound"];
const LABEL: Record<Cls, string> = {
  place: "places (new backdrops)",
  cast: "cast looks (new species, accessories, held items)",
  things: "props",
  motion: "motions (new actions, camera moves, entrances, transitions)",
  look: "faces and effects (new emotes, expressions, screen effects)",
  sound: "sounds (new sfx names, music tracks)",
};

/** Which group a need.kind (from needs.ts) belongs to. */
export function classOf(kind: string): Cls {
  if (kind === "backdrop") return "place";
  if (kind === "species" || kind.startsWith("accessory") || kind === "held item") return "cast";
  if (kind === "prop") return "things";
  if (kind === "emote" || kind === "expression" || kind === "screen effect") return "look";
  if (kind === "sfx" || kind === "music") return "sound";
  return "motion"; // action, camera move, camera (aim at prop), entrance, prop entrance, transition
}

/** The library score: places and characters weigh more because they cost the most art. */
export function maturity(): { score: number; stage: Stage; auto: Stage } {
  const acc = Object.values(IMPLEMENTED_ACCESSORIES).reduce((n, xs) => n + xs.length, 0);
  const score = 4 * IMPLEMENTED_BACKDROPS.length + 3 * IMPLEMENTED_SPECIES.length + IMPLEMENTED_ITEMS.length
    + IMPLEMENTED_EMOTES.length + IMPLEMENTED_HELD.length + acc;
  const auto: Stage = score < OPEN_BELOW ? "open" : score < GROWING_BELOW ? "growing" : "mature";
  return { score, stage: STAGE_OVERRIDE ?? auto, auto };
}

const MOOD: Record<Stage, string> = {
  open: "Our library is still small, so new things are welcome, but each one must earn its place.",
  growing: "Our library is growing, so most needs are already covered. New things are for what the story cannot do without.",
  mature: "Our library is big. Almost everything exists, so new things are rare: look hard at the menus first.",
};

// Which reasons let a NEW name through, per stage (creator idea 2026-12-19: when the library is mature only CRITICAL things may be new).
// Anything else is a WISH (wishes.ts): the closest menu name is drawn and the wish is written down. Reasons are checkable on purpose (a weak WAM follows those best).
const WHEN: Record<Stage, string[]> = {
  open: [
    "A. The twist, the finale or a cliffhanger cannot be understood without it.",
    "B. It is the season's VISUAL SIGNATURE (the thing viewers will remember).",
    "C. It is used in 3 or more episodes.",
    "D. A joke or a clue in a scene is clearly weaker without it.",
  ],
  growing: [
    "A. The twist, the finale or a cliffhanger cannot be understood without it.",
    "B. It is the season's VISUAL SIGNATURE (the thing viewers will remember).",
    "C. It is used in 3 or more episodes.",
  ],
  mature: [
    "A. The twist, the finale or a cliffhanger cannot be understood without it.",
    "B. It is the season's VISUAL SIGNATURE (the thing viewers will remember).",
  ],
};

/** The budget as plain words for a prompt, for the given groups ({{NEW_BUDGET_CAST}} and {{NEW_BUDGET_PALETTE}} in prompts/src). */
export function budgetPrompt(classes: Cls[]): string {
  const { stage } = maturity(), caps = CAPS[stage];
  return [
    `NEW-THING BUDGET for the WHOLE season (our asset library is at stage ${stage.toUpperCase()}). A "new thing" is a name written new:something. A menu name is always free.`,
    MOOD[stage],
    ...classes.map(c => `- ${LABEL[c]}: at most ${caps[c]}`),
    "A new: name is allowed ONLY if at least ONE of these is true:",
    ...WHEN[stage],
    'Test before you write any new: name. Ask: "If I use the closest menu name, does the story still work and does the viewer still get the twist?" If yes, it is a WISH, not a new: name.',
    "A WISH is free. Use the closest menu name in the story, and write the wish on the WISHES line as wanted_name=menu_name_you_used (example: crystal_ball=gem). At most 8 wishes: keep the ones you want most. If you have none, write the word none.",
    "A thing that passes A is never refused, even above the numbers (say why in one short sentence). A thing that passes only B, C or D must fit inside the numbers; if the numbers are full, keep the ones nearest to A and make wishes of the rest.",
  ].join("\n");
}

/** Counts the new things in `needs` against the budget. `text` is for the creator (always); `fix` is a ready paste for the WAM (only when over). */
export function budgetReport(needs: Need[]) {
  const m = maturity(), caps = CAPS[m.stage];
  const rows = ORDER.map(cls => ({ cls, cap: caps[cls], used: needs.filter(n => n.isNew && classOf(n.kind) === cls) }));
  const over = rows.filter(r => r.used.length > r.cap);
  const names = (r: (typeof rows)[number]) => r.used.map(n => `new:${n.name}`).join(", ");
  const lines = rows.filter(r => r.used.length || r.cap).map(r =>
    `- ${LABEL[r.cls]}: ${r.used.length} of ${r.cap}` + (r.used.length > r.cap ? `   <-- OVER by ${r.used.length - r.cap}` : "") + (r.used.length ? `\n    ${names(r)}` : ""));
  const head = `NEW-THING BUDGET (library stage: ${m.stage.toUpperCase()}, score ${m.score}${m.stage !== m.auto ? `, forced by STAGE_OVERRIDE; automatic would be ${m.auto}` : ""})`;
  const text = [head, ...lines].join("\n") + (over.length ? "\nOVER BUDGET is not an error: the story comes first. You decide: accept it, or ask the WAM to swap some for menu names (see below)." : "");

  let fix = "";
  const later = over.filter(r => r.cls !== "place" && r.cls !== "cast"); // these are chosen at the palette (p07) / episode (p08) stage: the WAM can still change them
  const early = over.filter(r => r.cls === "place" || r.cls === "cast"); // chosen in the bible / series JSON: changing them means redoing p04 onward
  if (later.length) {
    fix += "PASTE THIS TO THE CHAT THAT WROTE THE PALETTE (p07, turn 2):\n"
      + "TOO MANY NEW THINGS. The season allows at most this many new: names per group, and the palette has more:\n"
      + later.map(r => `- ${LABEL[r.cls]}: allowed ${r.cap}, you used ${r.used.length} (${names(r)})`).join("\n")
      + "\nKeep the ones the story needs most (the twist, the finale, the visual signature). Replace each of the others with the closest menu name (do not change the scripts) and add it to the wishes: line as wanted_name=menu_name. "
      + "If something truly cannot be replaced, keep it and explain in the over_budget line. Write the WHOLE PALETTE block again and nothing else.\n";
  }
  if (early.length) {
    fix += (fix ? "\n" : "") + "NOT FOR THE WAM: these were chosen early (bible / series JSON), so changing them means redoing the chats after it:\n"
      + early.map(r => `- ${LABEL[r.cls]}: allowed ${r.cap}, used ${r.used.length} (${names(r)})`).join("\n")
      + "\nEasiest: accept them for this season. Or raise CAPS / set STAGE_OVERRIDE in app/src/budget.ts.\n";
  }
  return { stage: m.stage, score: m.score, rows, over: over.length > 0, text, fix };
}
