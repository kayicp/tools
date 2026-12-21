// One checking routine for the terminal (scripts/load.ts) and the browser page (web/main.tsx). No node-only code here.
import { validate } from "./validate";
import type { Result } from "./validate";
import { takeNeeds, buildList } from "./needs";
import { pick } from "./extract";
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
    r.errors.push(...thingProblems(worlds));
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
  "CHANGE THESE IN YOUR JSON. WRITE THIS EPISODE'S WHOLE JSON AGAIN." + (errors.length ? "\nMUST FIX (the program cannot build the video until these are fixed):\n" + errors.map((x, i) => `${i + 1}. ${x}`).join("\n") : "") + (warnings.length ? "\nSHOULD FIX (the video builds, but it is weaker):\n" + warnings.map((x, i) => `${errors.length + i + 1}. ${x}`).join("\n") : "");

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
  return {
    buildList: t.needs.length ? buildList(t.needs) : "",
    fixed,
    warnings: r.warnings,
    errors: r.errors,
    series: r.errors.length ? undefined : r.series,
    episode: r.errors.length ? undefined : r.episode,
  };
}
