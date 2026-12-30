// One checking routine for the terminal (scripts/load.ts) and the browser page (web/main.tsx). No node-only code here.
import { validate } from "./validate";
import type { Result } from "./validate";
import { takeNeeds, buildList } from "./needs";
import { pick, episodesIn, allOf } from "./extract";
import { compileScripts, headingNum } from "./compile";
import { timelineOf, anchorTime } from "./timing";
import { buildWorld, thingProblems, speakerAt } from "./world";
import { buildCameras, thingOnShow } from "./camera";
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
    const onShow = ep.scenes.flatMap(sc => sc.events.flatMap(ev => (ev.type === "closeup" ? [{ t0: tm.anchor(ev.at), len: 2, item: ev.item }] : [])));
    r.warnings.push(...framingWarnings(worlds, buildCameras(worlds, t => speakerAt(ep, tm, t), undefined, undefined, thingOnShow(onShow)), ep, tm));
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

/** Scripts have NO build list (creator 2026-12-26: the writer uses only what the app has). What it cannot do is a note back to the writer: see checkPasted. */
export function buildEvery(text: string): { list: string; undescribed: string[]; scripts: number } {
  const scripts = compileScripts(text, allOf(text, "series")[0]).filter(c => c.episode).length;
  return { list: "", undescribed: [], scripts };
}

/** ONE paste back to the WAM: every episode's problems, and the new things it forgot to describe. "" if there is nothing to say. */
export function notesEvery(all: { num: number; errors: string[]; warnings: string[] }[], undescribed: string[]): string {
  const eps = all.filter(a => a.errors.length + a.warnings.length > 0);
  if (!eps.length && !undescribed.length) return "";
  return "Fix all of this and send your whole reply again, in the same format. Change nothing else."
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

/** The posting text the writer puts after the script, ready to copy. The newest copy of each line wins. */
export function postKit(text: string, ep?: number): { label: string; value: string }[] {
  // Each episode has its own posting lines: read only the ones under this episode's heading (every EP used to get the last one's caption).
  let now: number | undefined, headed = false;
  const own: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const n = headingNum(line);
    if (n !== undefined) { now = n; headed = true; }
    if (now === ep) own.push(line);
  }
  const plain = (ep !== undefined && headed ? own.join("\n") : text).replace(/\*\*/g, "");
  return ["Caption", "Hashtags", "Pinned comment", "Cover text"].flatMap(label => {
    const hit = [...plain.matchAll(new RegExp(`^[\\s>#*\\-•]*${label}[ \\t]*:[ \\t]*(.+)$`, "gim"))].at(-1);
    return hit ? [{ label, value: hit[1]!.trim() }] : [];
  });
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
  // A script was compiled: a SEE the app cannot read is left out of the video. Nobody has to act on that, so it is listed as fixed, not as a warning.
  // A thing with no art is visible in the video (a labelled card), so that one stays a warning.
  const script = compileScripts(text, allOf(text, "series")[0]).find(c => c.num === (e as any)?.episode?.number);
  const leftOut = (script?.wanted ?? []).map(w => {
    const l = script?.lines?.find(x => x.see.includes(w));
    return `${l ? `Line ${l.id.slice(1)}: ` : ""}the app cannot do "${w}", so it was left out.`;
  });
  const noArt = script ? t.needs.map(n => `The app has no ${n.kind} "${n.name}". Use one from the list, or leave it out.`) : [];
  return {
    buildList: !script && t.needs.length ? buildList(t.needs) : "",
    // a script's own timing and filler bubbles are the app tidying after itself: nothing the writer did, so not listed
    fixed: [...new Set([...(script?.notes ?? []), ...(script ? fixed.filter(f => !/^scenes\[\d+\]/.test(f)) : fixed), ...leftOut])],
    // For a script, the JSON-level notes mean nothing to the WAM: it gets the script's own self-check instead (compile.ts).
    warnings: script?.fix ? [...script.fix, ...noArt] : r.warnings,
    errors: r.errors,
    series: r.errors.length ? undefined : r.series,
    episode: r.errors.length ? undefined : r.episode,
  };
}
