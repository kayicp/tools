// What can HAPPEN to any thing, with no new art (SPEC/06): each look is only CSS on the drawn item, so it works on every item, present and future.
// Pure (Remotion renders frames out of order): the look at time t is the latest change before t.
export const LOOKS = ["broken", "glowing", "shaking", "tiny", "huge", "upside_down", "faded", "dirty", "normal", "hidden", "unhidden", "open", "out", "lit"] as const; // hidden/unhidden = behind the holder's back, open = lid off, out/lit = candle flame (none of these is a look: a broken thing stays broken)
export type Look = (typeof LOOKS)[number];
/** Things that have an opened picture (items.tsx OPEN_ART). */
export const OPENABLE = ["gift_box", "box"];
/** Open from the latest "open" until something says it is normal again. A shaking or glowing box stays open. */
export function openAt(marks: readonly Mark[], item: string, t: number): boolean {
  let on = false, since = -Infinity;
  for (const m of marks) if (m.item === item && m.T <= t && m.T >= since && (m.to === "open" || m.to === "normal")) { on = m.to === "open"; since = m.T; }
  return on;
}

/** The words a script may use after a thing ("cookie breaks"). */
export const LOOK_WORDS: Record<string, Look> = {
  breaks: "broken", "is broken": "broken", cracks: "broken", snaps: "broken", pops: "broken", tears: "broken", rips: "broken",
  glows: "glowing", shines: "glowing", "lights up": "glowing",
  shakes: "shaking", rattles: "shaking", wiggles: "shaking",
  shrinks: "tiny", "gets small": "tiny", grows: "huge", "gets big": "huge",
  flips: "upside_down", "turns over": "upside_down", fades: "faded", "turns grey": "faded", "turns gray": "faded",
  "gets dirty": "dirty", "is fixed": "normal", "is normal": "normal", opens: "open", closes: "normal", "goes out": "out", "is lit": "lit",
};

export type Mark = { T: number; item: string; to: Look };
export function lookAt(marks: readonly Mark[], item: string, t: number): { look: Look; since: number } {
  let look: Look = "normal", since = -Infinity;
  for (const m of marks) if (m.item === item && m.T <= t && m.T >= since && m.to !== "hidden" && m.to !== "unhidden" && m.to !== "open" && m.to !== "out" && m.to !== "lit") { look = m.to; since = m.T; }
  // a shake is a moment, not a state: it used to rattle on for the rest of the video (a rung phone, an opened present)
  if (look === "shaking" && (t - since > 1.6 || marks.some(m => m.item === item && m.to === "open" && m.T >= since && m.T <= t))) return { look: "normal", since: -Infinity };
  return { look, since };
}
/** A candle stays blown out until something lights it again. */
export function unlitAt(marks: readonly Mark[], item: string, t: number): boolean {
  // a candle that the story LIGHTS has no flame before that (it used to be burning already)
  const flame = marks.filter(m => m.item === item && (m.to === "out" || m.to === "lit")).sort((a, b) => a.T - b.T);
  let on = flame[0]?.to === "lit";
  for (const m of flame) if (m.T <= t) on = m.to === "out";
  return on;
}
export function hiddenAt(marks: readonly Mark[], item: string, t: number): boolean {
  let on = false, since = -Infinity;
  for (const m of marks) if (m.item === item && m.T <= t && m.T >= since && (m.to === "hidden" || m.to === "unhidden")) { on = m.to === "hidden"; since = m.T; }
  return on;
}

/** CSS for one look. `age` = seconds since it happened, `f` = frame. `halves` (broken) = the item drawn twice, each cut and nudged apart. */
export type LookCss = { transform?: string; filter?: string; opacity?: number; halves?: { clipPath: string; transform: string }[] };
const LEFT = "polygon(0% 0%, 52% 0%, 42% 30%, 58% 55%, 44% 78%, 52% 100%, 0% 100%)";
const RIGHT = "polygon(52% 0%, 100% 0%, 100% 100%, 52% 100%, 44% 78%, 58% 55%, 42% 30%)";
export function lookCss(look: Look, age: number, f: number): LookCss {
  const k = Math.min(1, Math.max(0, age / 0.25)); // every change takes a quarter second, so it is seen happening
  switch (look) {
    case "broken": return { halves: [{ clipPath: LEFT, transform: `translate(${-9 * k}%, ${3 * k}%) rotate(${-10 * k}deg)` }, { clipPath: RIGHT, transform: `translate(${9 * k}%, ${3 * k}%) rotate(${10 * k}deg)` }] };
    case "glowing": { const p = 14 + 6 * Math.sin(f / 4); return { filter: `drop-shadow(0 0 ${p * k}px #fff3a0) drop-shadow(0 0 ${2 * p * k}px #ffc81f)` }; }
    case "shaking": return { transform: `rotate(${10 * k * Math.sin(f * 1.4)}deg)` };
    case "tiny": return { transform: `scale(${1 - 0.5 * k})` };
    case "huge": return { transform: `scale(${1 + 0.7 * k})` };
    case "upside_down": return { transform: `rotate(${180 * k}deg)` };
    case "faded": return { filter: `grayscale(${k})`, opacity: 1 - 0.4 * k };
    default: return {};
  }
}
