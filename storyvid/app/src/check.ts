// One checking routine for the terminal (scripts/load.ts) and the browser page (web/main.tsx). No node-only code here.
import { validate } from "./validate";
import type { Result } from "./validate";
import { takeNeeds, buildList } from "./needs";
import { pick, episodesIn, allOf } from "./extract";
import { compileScripts, newThings } from "./compile";
import { timelineOf, anchorTime } from "./timing";
import { buildWorld, thingProblems, speakerAt } from "./world";
import { buildCameras } from "./camera";
import { framingWarnings } from "./framing";
import { pacingWarnings } from "./pacing";
import { repair } from "./repair";

/** s, e = the series / episode JSON (or undefined if it could not be found). `bad` = problems found while finding them. `fixed` = mechanical slips repair.ts fixed by itself (src/repair.ts): shown to the creator as "auto-fixed", never sent back to the WAM. */
export function checkStory(s: any, e: any, bad: string[]) {
  const t = takeNeeds(s, e);
  const fx = bad.length ? { series: t.series, episode: t.episode, fixed: [] as string[] } : repair(t.series, t.episode);
  const r: Result = bad.length ? { errors: bad, warnings: [] } : validate(fx.series, fx.episode);
  if (!r.errors.length && r.series && r.episode) {
    // Checks that need times (is the character next to the thing when it snaps into the hand?) run on the ESTIMATED timeline.
    const ep = r.episode, tl = timelineOf(ep, undefined, undefined);
    const tm = { lines: tl.lines, anchor: (at: any) => anchorTime(ep, tl, at) }, worlds = buildWorld(r.series, ep, tm);
    r.warnings.push(...thingProblems(worlds));
    // Is the speaker in view? Same camera as the renderer. A warning only: the video still renders.
    r.warnings.push(...framingWarnings(worlds, buildCameras(worlds, t => speakerAt(ep, tm, t)), ep, tm));
    // How long it runs, how long scenes hold, how often place / time of day change, and whether sound is used (src/pacing.ts).
    r.warnings.push(...pacingWarnings(ep, tl));
  }
  return { t, r, fixed: fx.fixed };
}

export const warningsText = (warnings: string[]) =>
  "WARNINGS (it will still render):\n" + warnings.map((w, i) => `${i + 1}. ${w}`).join("\n") + "\n";
export const fixText = (errors: string[]) =>
  "FIX THESE PROBLEMS IN YOUR JSON. WRITE THIS EPISODE'S WHOLE JSON AGAIN, WITH THE PROBLEMS FIXED:\n" + errors.map((x, i) => `${i + 1}. ${x}`).join("\n");
/** Everything for the WAM in ONE paste: the errors (must fix) and the warnings (should fix). */
export const fixAllText = (errors: string[], warnings: string[]) =>
  (errors.length ? "CHANGE THESE IN YOUR JSON. WRITE THIS EPISODE'S WHOLE JSON AGAIN.\nMUST FIX (the program cannot build the video until these are fixed):\n" + errors.map((x, i) => `${i + 1}. ${x}`).join("\n") : "OPTIONAL NOTES. The video builds as it is: nothing has to be sent to the WAM.") + (warnings.length ? (errors.length ? "\nSHOULD FIX (the video builds, but it is weaker):\n" : "\n") + warnings.map((x, i) => `${errors.length + i + 1}. ${x}`).join("\n") : "");

/** ONE build list for every episode script in the text. The builder has never read the story, so each item carries the WAM's description and the lines that use it. */
export function buildEvery(text: string): { list: string; undescribed: string[]; scripts: number } {
  const series = allOf(text, "series")[0];
  const scripts = compileScripts(text, series).filter(c => c.episode), described = newThings(text);
  const found = new Map<string, { name: string; uses: Set<string> }>();
  const add = (key: string, name: string, use: string) => {
    const n = found.get(key) ?? { name, uses: new Set<string>() };
    n.uses.add(use);
    found.set(key, n);
  };
  for (const c of scripts) {
    const quote = (l: NonNullable<typeof c.lines>[number]) => `EP${c.num} ${l.id} ${l.who}: "${l.text}"${l.see.length ? ` | SEE: ${l.see.join("; ")}` : ""}`;
    for (const n of takeNeeds(series, c.episode).needs)
      for (const where of n.uses) {
        const l = c.lines?.find(x => x.id === where.match(/\bL\d+$/)?.[0]);
        add(`${n.kind}: ${n.name}`, n.name, l ? quote(l) : where);
      }
    for (const w of c.wanted) {
      const l = c.lines?.find(x => x.see.includes(w));
      add(`move or effect: ${w}`, w, l ? quote(l) : `EP${c.num}`);
    }
  }
  const undescribed: string[] = [];
  const items = [...found].map(([title, n]) => {
    const key = `_${n.name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_`;
    const about = [...described].find(([k]) => key.includes(`_${k}_`) || key.includes(`_${k}s_`))?.[1];
    if (!about) undescribed.push(n.name);
    return `${title}\n  ${about ?? "(the writer gave no description)"}\n` + [...n.uses].slice(0, 4).map(u => `  ${u}`).join("\n");
  });
  const list = items.length ? `BUILD LIST for ${scripts.length} episode(s) (paste this to Claude. Not errors: the videos build without these.)\n\n${items.join("\n\n")}\n` : "";
  return { list, undescribed, scripts: scripts.length };
}

/** ONE paste back to the WAM: every episode's problems, and the new things it forgot to describe. "" if there is nothing to say. */
export function notesEvery(all: { num: number; errors: string[]; warnings: string[] }[], undescribed: string[]): string {
  const eps = all.filter(a => a.errors.length + a.warnings.length > 0);
  if (!eps.length && !undescribed.length) return "";
  return "Fix all of this in one reply, in the same format. Write each episode named below again, whole. Change nothing else."
    + eps.map(a => `\n\nEPISODE ${a.num}\n` + [...a.errors, ...a.warnings].map(x => `- ${x}`).join("\n")).join("")
    + (undescribed.length ? `\n\nAlso add a NEW THINGS block with one line for each of: ${undescribed.join(", ")}.` : "");
}

/** Everything the page found, as plain text the creator can copy: to the WAM, or to Claude. `part` picks one kind. */
export function reportEvery(all: { num?: number; errors: string[]; warnings: string[]; fixed: string[] }[], part: "errors" | "warnings" | "all"): string {
  const sec = (title: string, xs: string[]) => (xs.length ? `\n${title}\n` + xs.map(x => `- ${x}`).join("\n") : "");
  return all.map(a => {
    const body = (part !== "warnings" ? sec("ERRORS", a.errors) : "") + (part !== "errors" ? sec("WARNINGS", a.warnings) : "") + (part === "all" ? sec("AUTO-FIXED (nothing to do)", a.fixed) : "");
    return body ? (a.num === undefined ? "THE PASTE" : `EPISODE ${a.num}`) + body : "";
  }).filter(Boolean).join("\n\n");
}

/** Every episode in the text, each checked on its own (one p08 reply holds all 8). Empty if there is no numbered episode. */
export const checkEvery = (text: string) => episodesIn(text).map(num => ({ num, ...checkPasted(text, num) }));

/** ONE paste for the WAM covering every episode that has errors (their warnings too). "" if none has errors. */
export function fixEveryText(all: { num: number; errors: string[]; warnings: string[] }[]): string {
  const bad = all.filter(a => a.errors.length);
  if (!bad.length) return "";
  const head = `CHANGE THESE. WRITE THE WHOLE JSON AGAIN FOR ${bad.map(a => `EPISODE ${a.num}`).join(", ")} ONLY, ALL IN ONE REPLY, WITH THE SERIES JSON ONCE AT THE TOP.`;
  // fixAllText starts with its own one-line header: drop it, keep the numbered lists
  return head + bad.map(a => `\n\nEPISODE ${a.num}\n` + fixAllText(a.errors, a.warnings).split("\n").slice(1).join("\n")).join("");
}

/** Whole WAM replies pasted as they are (prose, code fences, several episodes). `ep` picks one episode number. */
export function checkPasted(text: string, ep?: number) {
  const bad: string[] = [];
  const get = (kind: "series" | "episode"): unknown => {
    const r = pick(text, kind, ep);
    if ("error" in r) { bad.push(r.error); return undefined; }
    return r.value;
  };
  const s = get("series"), e = get("episode");
  const { t, r, fixed } = checkStory(s, e, bad);
  // A script (p07) was compiled: show what was left out, and what it wanted to show that the app cannot (yet).
  const script = compileScripts(text, allOf(text, "series")[0]).find(c => c.num === (e as any)?.episode?.number);
  const wanted = script?.wanted.length
    ? "\nWANTED TO SHOW, but the app cannot yet (paste to Claude: built if buildable, otherwise the video goes without it)\n" + script.wanted.map(w => `- ${w}`).join("\n") + "\n"
    : "";
  return {
    buildList: (t.needs.length ? buildList(t.needs) : wanted ? "BUILD LIST (not errors. The video builds without these.)\n" : "") + wanted,
    fixed: [...(script?.notes ?? []), ...fixed],
    // For a script, the JSON-level notes mean nothing to the WAM: it gets the script's own self-check instead (compile.ts).
    warnings: script?.fix ?? r.warnings,
    errors: r.errors,
    series: r.errors.length ? undefined : r.series,
    episode: r.errors.length ? undefined : r.episode,
  };
}
