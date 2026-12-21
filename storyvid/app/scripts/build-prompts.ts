// prompts/src/*.md -> prompts/dist/*.md with {{MENUS}}, {{EXAMPLE_SERIES}}, {{EXAMPLE_EPISODE}} filled in.
// `--check`: writes nothing; exits 1 if prompts/dist is out of date (or has a file with no source), so `npm run verify` can tell you to rebuild.
import fs from "node:fs";
import path from "node:path";
import { root } from "./load";
import * as M from "../src/menus";
import { PALETTE, isDark } from "../../assets/src/palette";
import { AREAS } from "../../assets/src/backdrops/spots";
import { SPEED } from "../src/world";
import { budgetPrompt } from "../src/budget";
import { IMPLEMENTED_BACKDROPS, IMPLEMENTED_HELD, IMPLEMENTED_ITEMS, IMPLEMENTED_SFX, IMPLEMENTED_MUSIC, IMPLEMENTED_EMOTES, IMPLEMENTED_ACCESSORIES, IMPLEMENTED_SPECIES } from "../../assets/src/implemented";
import { IMPLEMENTED_ACTIONS, IMPLEMENTED_CAMERA, IMPLEMENTED_SCREEN } from "../src/effects";
import { IMPLEMENTED_TRANSITIONS } from "../src/transitions";
import { ALIASES } from "../src/aliases";
import { catalogText, LIMITS, PLACES, PREMISE_LOCK, DECIDE, ENTERTAIN, KAWAII, KAWAII_STAGING, BEAT_MIX } from "../src/catalog";
import type { Group } from "../src/catalog";
import { craftText } from "../src/craft";

// WAM is offered the full menus. Unbuilt or missing things become the BUILD LIST (src/needs.ts).
type Menu = string[] | Record<string, string[]>;
const offered: Record<string, Menu> = {
  ...(M as unknown as Record<string, Menu>),
  // dark fur makes faces unreadable (looked like monkeys): WAM picks a MAIN color from this shorter list
  MAIN_COLORS: M.COLORS.filter(c => !isDark(PALETTE[c as keyof typeof PALETTE])),
};
// Every list says WHICH FIELD it belongs to (creator 2026-12-20: the WAM took `walk`, a move "how", for an action name because all lists were dumped flat).
const NOTE: Record<string, string> = {
  ACTIONS: " [event type action. Walking is NOT here: use a move event]", EMOTES: " [event type emote]", EXPRESSIONS: " [expression of an actor or an expression event]", PROPS: " [prop names: props, pick_up, put_down, give, reveal]",
  MOVE_HOW: " [ONLY the \"how\" field of a move event. NOT an action, NOT a palette name, NEVER a wish stand-in]", REVEAL_FROM: " [ONLY the \"from\" field of a reveal event]",
  MAGIC_IN: " [ONLY the \"from\" of an enter event]", MAGIC_OUT: " [ONLY the \"to\" of a move event]", SLOTS: " [ONLY the old way (a backdrop with no spots)]", ENTER: " [ONLY the old way]", PROP_ENTER: " [ONLY the old way]",
  SFX: " [event type sfx]", MUSIC: " [scene music track]", CAMERA_MOVES: " [camera move]", SCREEN_EFFECTS: " [event type screen]", TRANSITIONS: " [transitionOut]", TEXT_STYLES: " [onScreenText style]", EMPHASIS_STYLES: " [emphasis style]", TIME_OF_DAY: " [scene timeOfDay]",
};
const menus = Object.entries(offered).flatMap(([name, v]) =>
  Array.isArray(v) ? [`${name}${NOTE[name] ?? ""}: ${v.join(", ")}`]
    : Object.entries(v).filter(([, xs]) => xs.length > 0).map(([slot, xs]) => `${name} (${slot}): ${xs.join(", ")}`)).join("\n");
// Only what a prompt needs (a smaller menu cannot be misread): the bible/series prompts need looks and places; the palette needs the 8 palette groups.
const only = (names: string[]) => names.flatMap(n => { const v = offered[n]; return Array.isArray(v) ? [`${n}${NOTE[n] ?? ""}: ${v.join(", ")}`] : Object.entries(v).filter(([, xs]) => xs.length > 0).map(([slot, xs]) => `${n} (${slot}): ${xs.join(", ")}`); }).join("\n");
const paletteMenus = [["props", M.PROPS], ["emotes", M.EMOTES], ["actions", M.ACTIONS], ["sfx", M.SFX], ["music", M.MUSIC], ["camera_moves", M.CAMERA_MOVES], ["screen_effects", M.SCREEN_EFFECTS], ["transitions", M.TRANSITIONS]] as const;
const builtBy: Partial<Record<Group, readonly string[]>> = {
  props: IMPLEMENTED_ITEMS, actions: IMPLEMENTED_ACTIONS, emotes: IMPLEMENTED_EMOTES, sfx: IMPLEMENTED_SFX, music: IMPLEMENTED_MUSIC, camera_moves: IMPLEMENTED_CAMERA, screen_effects: IMPLEMENTED_SCREEN, transitions: IMPLEMENTED_TRANSITIONS,
};
const cat = (gs: Group[]) => catalogText(gs, builtBy);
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
  MENUS_BIBLE: only(["SPECIES", "MAIN_COLORS", "COLORS", "ACCESSORIES", "BACKDROPS"]),
  MENUS_SERIES: only(["SPECIES", "MAIN_COLORS", "COLORS", "ACCESSORIES", "BACKDROPS", "CAPTION_STYLES"]),
  // the small lists the catalog does not explain (p08): magic entrances/exits, reveal sources, emphasis styles, time of day and the old slot way
  MENUS_OTHER: only(["MAGIC_IN", "MAGIC_OUT", "REVEAL_FROM", "EMPHASIS_STYLES", "TIME_OF_DAY", "SLOTS", "ENTER", "PROP_ENTER"]),
  MENUS_PALETTE: paletteMenus.map(([n, xs]) => `${n}: ${xs.join(", ")}`).join("\n"),
  // what the app can and cannot show, and what each name looks like (src/catalog.ts): taught to every prompt that designs or names things
  LIMITS, PLACES,
  // craft rules (src/catalog.ts): the creator owns the premise, how to decide the open things, what is entertaining, what is kawaii
  PREMISE_LOCK, DECIDE, ENTERTAIN, KAWAII, KAWAII_STAGING, BEAT_MIX,
  // proven showable gag/twist/cliffhanger patterns made only of built names (src/craft.ts; `npm run catalog-check` guards the names)
  CRAFT: craftText(),
  CATALOG_GAGS: cat(["props", "actions"]), // p01, p03, p04: what a story idea or a running gag can be made of
  CATALOG_STORY: cat(["props", "actions", "emotes", "text_styles"]),
  CATALOG_PALETTE: cat(["props", "actions", "emotes", "sfx", "music", "camera_moves", "screen_effects", "transitions"]),
  CATALOG_ALL: cat(["props", "actions", "emotes", "expressions", "move_how", "sfx", "music", "camera_moves", "screen_effects", "transitions", "text_styles"]),
  // what already has art: p07's ART BRIEF asks only about places and held items NOT in these lists (they grow as I build, so `npm run prompts` keeps them true)
  BUILT_BACKDROPS: IMPLEMENTED_BACKDROPS.join(", "), BUILT_HELD: IMPLEMENTED_HELD.join(", "),
  // the same for every other kind of thing, so the ART BRIEF can say which built thing is CLOSEST to a new one (REUSE FIRST, src/aliases.ts). Names that an alias already covers count as built.
  BUILT_PROPS: IMPLEMENTED_ITEMS.join(", "), BUILT_SFX: IMPLEMENTED_SFX.join(", "), BUILT_MUSIC: IMPLEMENTED_MUSIC.filter(m => m !== "silence").join(", "),
  BUILT_EMOTES: IMPLEMENTED_EMOTES.join(", "), BUILT_SPECIES: IMPLEMENTED_SPECIES.join(", "),
  BUILT_ACCESSORIES: Object.entries(IMPLEMENTED_ACCESSORIES).flatMap(([slot, xs]) => xs.map(x => `${slot}:${x}`)).join(", "),
  BUILT_MOTION: `actions: ${IMPLEMENTED_ACTIONS.join(", ")}\n  camera moves: ${IMPLEMENTED_CAMERA.join(", ")}\n  screen effects: ${IMPLEMENTED_SCREEN.join(", ")}\n  transitions: ${IMPLEMENTED_TRANSITIONS.join(", ")}`,
  ALIASES: Object.entries(ALIASES).flatMap(([kind, m]) => Object.entries(m).map(([from, to]) => `${kind}: ${from} = ${to}`)).join("; ") || "none yet",
  // the adaptive new-thing budget (src/budget.ts): it shrinks by itself as the asset library grows, so run `npm run prompts` again before each new season
  NEW_BUDGET_CAST: budgetPrompt(["place", "cast"]), NEW_BUDGET_PALETTE: budgetPrompt(["things", "motion", "look", "sound"]), EXAMPLE_SERIES: ex("series.world.example.json"), EXAMPLE_EPISODE: ex("episode.world.example.json"),
  WORLD_EXAMPLE_SERIES: ex("series.world.example.json"), WORLD_EXAMPLE_EPISODE: ex("episode.world.example.json"),
};

const checkOnly = process.argv.includes("--check");
const src = path.join(root, "../prompts/src"), dist = path.join(root, "../prompts/dist");
if (!checkOnly) fs.mkdirSync(dist, { recursive: true });
let failed = false;
const stale: string[] = [];
const sources = fs.readdirSync(src).filter(f => f.endsWith(".md"));
for (const f of sources) {
  const out = fs.readFileSync(path.join(src, f), "utf8").replace(/\{\{(\w+)\}\}/g, (all, k: string) => {
    if (k in fill) return fill[k];
    console.log(`${f}: unknown marker ${all}`); failed = true; return all;
  });
  const file = path.join(dist, f);
  if (checkOnly) {
    if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== out) stale.push(f);
    continue;
  }
  fs.writeFileSync(file, out);
  console.log(`wrote prompts/dist/${f}`);
}
if (checkOnly) {
  const orphans = fs.existsSync(dist) ? fs.readdirSync(dist).filter(f => f.endsWith(".md") && !sources.includes(f)) : [];
  if (stale.length) console.log(`OUT OF DATE in prompts/dist: ${stale.join(", ")}\n  -> run: npm run prompts   (then use the NEW prompts in your WAM chats)`);
  if (orphans.length) console.log(`prompts/dist has files with no source in prompts/src: ${orphans.join(", ")} (move them to ../trashbin/)`);
  if (!stale.length && !orphans.length && !failed) console.log("prompts/dist is up to date.");
  process.exit(failed || stale.length || orphans.length ? 1 : 0);
}
process.exit(failed ? 1 : 0);
