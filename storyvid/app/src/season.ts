// Season-level BUILD LIST (SPEC/04, creator idea 2026-12-19): the p07 PALETTE block (+ the series JSON, + any episode JSON already pasted)
// -> everything the 8 episodes need, BEFORE the episodes exist. It reuses takeNeeds (needs.ts) by turning the palette into a throw-away
// fake episode, so "what is built" lives in one place. The NEW-THING BUDGET (budget.ts) is checked on the same list.
// Pure, no node-only code: the browser page and the terminal both use it.
import * as M from "./menus";
import { takeNeeds, buildList } from "./needs";
import type { Need } from "./needs";
import { pick, allOf } from "./extract";
import { budgetReport } from "./budget";
import { parseWishes, WISH_CAP, kindOfMenuName } from "./wishes";
import type { WishBatch } from "./wishes";

// palette line name -> its menu (used to report typos; takeNeeds silently ignores names it cannot place)
const MENU: Record<string, readonly string[]> = {
  props: M.PROPS, emotes: M.EMOTES, actions: M.ACTIONS, sfx: M.SFX, music: M.MUSIC,
  camera_moves: M.CAMERA_MOVES, screen_effects: M.SCREEN_EFFECTS, transitions: M.TRANSITIONS,
};

/** The last PALETTE block in the text as { line name -> names }, or undefined if there is none. `notes` = the over_budget sentence(s). `wishes` = the raw text of the wishes: line(s). */
export function paletteOf(text: string): { lines: Record<string, string[]>; problems: string[]; notes: string[]; wishes: string[]; moved: string[] } | undefined {
  const blocks = [...text.matchAll(/=== HANDOFF START: PALETTE ===([\s\S]*?)=== HANDOFF END ===/g)];
  const body = blocks.at(-1)?.[1];
  if (body === undefined) return undefined;
  const lines: Record<string, string[]> = {}, problems: string[] = [], notes: string[] = [], wishes: string[] = [];
  for (const raw of body.split(/\r?\n/)) {
    const m = /^\s*([A-Za-z_]+)\s*:\s*(.*)$/.exec(raw);
    if (!m) continue;
    const key = m[1].toLowerCase();
    if (key === "over_budget") { if (m[2].trim() && !/^none\.?$/i.test(m[2].trim())) notes.push(m[2].trim()); continue; }
    if (key === "wishes") { wishes.push(m[2]); continue; }
    if (!(key in MENU)) { problems.push(`The palette has a line "${m[1]}:" that I do not know. Allowed lines: ${Object.keys(MENU).join(", ")}, wishes, over_budget.`); continue; }
    const names = m[2].toLowerCase().replace(/new:\s+/g, "new:").split(/[\s,]+/).map(s => s.replace(/^[`'"]+|[`'".;]+$/g, "")).filter(s => s && s !== "none");
    lines[key] = [...(lines[key] ?? []), ...names];
  }
  // A real name on the wrong line (dutch_tilt under screen_effects) is moved to its own line, with a note. A name that fits two other lines is not guessed: it stays and is reported.
  const moved: string[] = [];
  for (const [key, names] of Object.entries(lines)) {
    lines[key] = names.filter(n => {
      if (MENU[key].includes(n)) return true;
      const homes = Object.keys(MENU).filter(k => MENU[k].includes(n));
      if (homes.length !== 1) return true;
      (lines[homes[0]] ??= []).push(n);
      moved.push(`"${n}" was on the ${key} line; counted as ${homes[0]}.`);
      return false;
    });
  }
  return { lines, problems, notes, wishes, moved };
}

const KIND_OF_LINE: Record<string, string> = {
  props: "prop", emotes: "emote", actions: "action", sfx: "sfx", music: "music",
  camera_moves: "camera move", screen_effects: "screen effect", transitions: "transition",
};

/** The wishes in a pasted text: the palette's wishes: line and the bible's WISHES: line (the last BIBLE or BIBLE-2 block). Each source is one batch. */
export function wishBatchesOf(text: string): WishBatch[] {
  const out: WishBatch[] = [];
  const pal = paletteOf(text);
  if (pal) {
    const inPalette = (s: string) => Object.values(pal.lines).some(xs => xs.includes(s));
    const b = parseWishes(pal.wishes, "palette", s => { const k = Object.keys(pal.lines).find(key => pal.lines[key].includes(s)); return k ? KIND_OF_LINE[k] : undefined; });
    for (const w of b.wishes) {
      const k = w.standIn === "none" ? undefined : kindOfMenuName(w.standIn);
      if (k && !Object.values(KIND_OF_LINE).includes(k)) continue; // a backdrop or species stand-in belongs to the bible, not to the palette lines
      if (w.standIn !== "none" && !inPalette(w.standIn)) b.problems.push(`wishes: "${w.name}=${w.standIn}": the stand-in ${w.standIn} must also be written in the palette (the group line where it belongs), or it will not be counted or built.`);
      if (Object.values(pal.lines).some(xs => xs.includes(`new:${w.name}`))) b.problems.push(`wishes: "${w.name}" is both a wish and a new:${w.name} in the palette. Choose one: keep the new: name, or keep the wish.`);
    }
    out.push(b);
  }
  const bible = [...text.matchAll(/=== HANDOFF START: BIBLE(?:-2)? ===([\s\S]*?)=== HANDOFF END ===/g)].at(-1)?.[1];
  if (bible !== undefined) out.push(parseWishes([...bible.matchAll(/^\s*WISHES\s*:\s*(.*)$/gim)].map(m => m[1]), "bible"));
  return out;
}

const keyOf = (n: Need) => `${n.kind}:${n.name}`;
// the kinds a palette line can carry; an episode need of another kind (an old-way entrance, say) is never an "extra"
const PALETTE_KINDS = new Set(["prop", "emote", "action", "sfx", "music", "screen effect", "camera move", "transition"]);
function merge(all: Need[]): Map<string, Need> {
  const merged = new Map<string, Need>();
  for (const n of all) {
    const old = merged.get(keyOf(n));
    merged.set(keyOf(n), old ? { ...old, uses: [...old.uses, ...n.uses.filter(u => !old.uses.includes(u))] } : { ...n, uses: [...n.uses] });
  }
  return merged;
}

/** text = any pasted text: it may hold the series JSON, the PALETTE block and/or episode JSONs (typically the whole p07 chat, plus p08 replies if you have them). */
export function checkSeason(text: string) {
  const problems: string[] = [];
  const sp = pick(text, "series");
  const series = "error" in sp ? undefined : sp.value;
  const fromSeries: Need[] = series !== undefined ? takeNeeds(series, {}).needs : [];

  const pal = paletteOf(text);
  const fromPalette: Need[] = [];
  if (pal) {
    problems.push(...pal.problems);
    const props: unknown[] = [], events: unknown[] = [], scenes: unknown[] = [{ props, events }];
    for (const [key, names] of Object.entries(pal.lines)) for (const n of names) {
      if (!MENU[key].includes(n) && !/^new:[a-z0-9_]+$/.test(n)) { problems.push(`${key}: "${n}" is not in the menu. Ask the WAM to fix it (a new thing is written new:name).`); continue; }
      if (key === "props") props.push({ name: n });
      else if (key === "emotes") events.push({ type: "emote", name: n });
      else if (key === "actions") events.push({ type: "action", name: n });
      else if (key === "sfx") events.push({ type: "sfx", name: n });
      else if (key === "screen_effects") events.push({ type: "screen", name: n });
      else if (key === "camera_moves") events.push({ type: "camera", move: n, target: "scene" });
      else if (key === "music") scenes.push({ music: { track: n } });
      else if (key === "transitions") scenes.push({ transitionOut: n });
    }
    for (const need of takeNeeds(undefined, { scenes }).needs) fromPalette.push({ ...need, uses: ["season palette"] });
  }

  // Episodes that were already pasted: their needs join the list; anything the palette did not announce is an EXTRA (listed apart).
  const fromEpisodes: Need[] = [];
  const episodes = series !== undefined ? allOf(text, "episode") : [];
  for (const ep of episodes) {
    const num = (ep as { episode?: { number?: unknown } } | null)?.episode?.number;
    for (const need of takeNeeds(series, ep).needs) fromEpisodes.push({ ...need, uses: need.uses.map(u => `episode ${typeof num === "number" ? num : "?"}: ${u}`) });
  }
  const announced = new Set([...fromSeries, ...fromPalette].map(keyOf));
  const extras = pal ? [...merge(fromEpisodes).values()].filter(n => PALETTE_KINDS.has(n.kind) && !announced.has(keyOf(n))) : [];

  const merged = [...merge([...fromSeries, ...fromPalette, ...fromEpisodes]).values()];
  const budget = budgetReport(merged);
  return {
    buildList: buildList(merged), count: merged.length, problems, moved: pal?.moved ?? [], notes: pal?.notes ?? [], budget, extras,
    hasSeries: series !== undefined, hasPalette: !!pal, episodes: episodes.length,
    needKeys: merged.map(keyOf).sort(), series,
  };
}

/** The inside of the last `=== HANDOFF START: <title> ===` block in a pasted text (a copy that lost the first `=== ` or the END line still works), or undefined. */
export function blockOf(text: string, title: string): string | undefined {
  const re = new RegExp(`(?:===\\s*)?HANDOFF START:\\s*${title}\\s*===([\\s\\S]*?)(?:=== HANDOFF END ===|$)`, "g");
  return [...text.matchAll(re)].at(-1)?.[1]?.trim() || undefined;
}

/** One readable report for the terminal and the page. `fix` (may be "") is a ready paste for the WAM. */
export function seasonReport(text: string) {
  const r = checkSeason(text), out: string[] = [], hand: string[] = []; // out = what the creator reads; hand = the same facts without the creator's how-to lines, for Claude
  const both = (s: string) => { out.push(s); hand.push(s); };
  // a bible alone (p01/p02 reply): only its WISHES line is of interest (so the creator can save it with --save-wishes)
  const onlyBible = !r.hasSeries && !r.hasPalette && /=== HANDOFF START: BIBLE(?:-2)? ===/.test(text);
  if (onlyBible) out.push("This text is a bible (p01/p02), not a season: I only read its WISHES line.");
  else {
  if (!r.hasSeries) out.push("I found no series JSON in this text, so cast and places are not counted. (Paste the whole p07 chat: it carries the series JSON.)");
  if (!r.hasPalette) out.push("I found no PALETTE block in this text. It is written at the end of p07 (turn 2). Without it only the series JSON is counted.");
  if (r.problems.length) both("PROBLEMS IN THE PALETTE (ask the p07 chat to fix and write the whole PALETTE again):\n" + r.problems.map((p, i) => `${i + 1}. ${p}`).join("\n"));
  if (r.moved.length) both("FIXED FOR YOU (nothing to do):\n" + r.moved.map(m => `- ${m}`).join("\n"));
  both(r.buildList || "BUILD LIST: nothing to build: everything this season needs already exists.");
  if (r.extras.length) both(
    "NOT IN THE PALETTE (the episodes needed these extra things; the palette should have listed them):\n"
    + r.extras.map(n => `- ${n.kind}: ${n.isNew ? "new:" : ""}${n.name}`).join("\n"));
  if (r.notes.length) both("The WAM says it needs more than the budget because:\n" + r.notes.map(n => `- ${n}`).join("\n"));
  both(r.budget.text);
  }
  const batches = wishBatchesOf(text), wishProblems = batches.flatMap(b => b.problems);
  const wished = batches.flatMap(b => b.wishes);
  if (wishProblems.length) both("PROBLEMS IN THE WISHES (ask the chat that wrote them to fix the line and write the whole block again):\n" + wishProblems.map((p, i) => `${i + 1}. ${p}`).join("\n"));
  if (wished.length) {
    const list = wished.map(w => `- ${w.kind} ${w.name} -> drawn as ${w.standIn}`).join("\n");
    hand.push("WISHES (nice to have, NOT to be built unless the creator grants them: the picture uses the stand-in instead):\n" + list);
    out.push(
      "WISHES (nice to have, NOT built: the picture uses the stand-in instead; the creator decides):\n" + list
      + (batches.some(b => b.wishes.length > WISH_CAP) ? `\n(One list has more than ${WISH_CAP} wishes: the prompt asks for the ${WISH_CAP} the WAM wants most.)` : "")
      + "\nCheck the scripts: a line that names the wished thing will not match the stand-in on screen. Edit that line (you record it yourself), or grant the wish."
      + "\nTo grant a wish this season: in the PALETTE write new:<name> instead of the stand-in and delete the wish from the wishes: line (the budget above then counts it), then build it."
      + "\nTo keep the wishes for the long run (the most-wished things are built first): npm run season -- --clip --save-wishes   then   npm run wishes");
  }
  // The ONE block to paste to Claude: facts above + the ART BRIEF + the PALETTE (the names the written story uses, which must never be renamed).
  const artBrief = blockOf(text, "ART BRIEF"), palette = blockOf(text, "PALETTE");
  const handoff = onlyBible ? "" : [
    "Read /home/t430/Projects/tools/storyvid/START.md and continue.",
    "SEASON HANDOFF (from the Season check). The story is ALREADY WRITTEN: build what is listed so its names work exactly as written. Never rename a name the PALETTE uses.",
    ...hand,
    artBrief ? "ART BRIEF (written by the p07 chat):\n" + artBrief
      : r.count ? "NO ART BRIEF was in the pasted text, but there are things to build. The p07 chat writes the ART BRIEF after you paste it the message that asks for it; add it to the pasted text." : "",
    palette ? "PALETTE (the names the story uses):\n" + palette : "",
  ].filter(Boolean).join("\n\n");
  return { text: out.join("\n\n"), fix: r.budget.fix, needsBuilding: r.count > 0, over: r.budget.over, problems: r.problems, handoff, artBrief, palette, needKeys: r.needKeys, series: r.series, hasBrief: !!artBrief };
}
