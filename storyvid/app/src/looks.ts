// What can HAPPEN to any thing, with no new art (SPEC/06): each look is only CSS on the drawn item, so it works on every item, present and future.
// Pure (Remotion renders frames out of order): the look at time t is the latest change before t.
export const LOOKS = ["broken", "glowing", "shaking", "tiny", "huge", "upside_down", "faded", "dirty", "normal", "hidden", "unhidden", "open", "closed", "starts_open", "starts_closed", "out", "lit", "gone", "float_away", "up_high"] as const; // hidden/unhidden = behind the holder's back, open = lid off, out/lit = candle flame (none of these is a look: a broken thing stays broken)
export type Look = (typeof LOOKS)[number];
/** Things that have an opened picture (items.tsx OPEN_ART). */
export const OPENABLE = ["gift_box", "box", "letter", "map", "book", "coin_bag", "padlock"];
/** Is the SECOND picture showing ("open")? Neither picture is the fixed first one: the story says how it starts ("box starts open"),
 *  or its first change tells (something that gets closed was open before). "normal" (fixed, eaten) goes back to the usual picture. */
export function openAt(marks: readonly Mark[], item: string, t: number): boolean {
  const mine = marks.filter(m => m.item === item).sort((a, b) => a.T - b.T);
  const start = mine.find(m => m.to === "starts_open" || m.to === "starts_closed");
  let on = start ? start.to === "starts_open" : mine.find(m => m.to === "open" || m.to === "closed")?.to === "closed";
  for (const m of mine) if (m.T <= t && (m.to === "open" || m.to === "closed" || m.to === "normal")) on = m.to === "open";
  return on;
}

/** Things with a second picture besides the OPENABLE ones. "open" = that second picture, "closed" = the usual one. */
type StateDef = { on: string[]; off?: string[]; itOn: string[]; itOff?: string[]; sound: string };
export const STATES: Record<string, StateDef> = {
  umbrella:   { on: ["opens", "unfolds", "puts up"], off: ["closes", "shuts", "folds", "folds up"], itOn: ["opens"], itOff: ["closes"], sound: "pop" },
  flashlight: { on: ["turns on", "switches on", "clicks on", "lights"], off: ["turns off", "switches off", "clicks off"], itOn: ["turns on", "clicks on", "lights up"], itOff: ["turns off", "goes out"], sound: "blip_up" },
  flower:     { on: [], off: ["waters", "revives"], itOn: ["wilts", "droops"], itOff: ["blooms", "perks up"], sound: "plop" },
  ice_cream:  { on: [], itOn: ["melts"], sound: "plop" },
  banana:     { on: ["peels"], itOn: [], sound: "pop" },
  egg:        { on: [], itOn: ["hatches"], sound: "pop" },
  cake:       { on: ["cuts", "slices"], itOn: [], sound: "plop" },
  balloon:    { on: ["deflates"], off: ["inflates", "blows up"], itOn: ["deflates"], itOff: ["inflates"], sound: "wind" },
  cup:        { on: ["empties"], off: ["fills", "refills"], itOn: [], sound: "bubble" },
  basket:     { on: ["fills"], off: ["empties"], itOn: [], sound: "plop" },
};
const DET = "(?:(?:the|a|an|his|her|their) )?";
/** "opens the umbrella" (who = "verb", a character does it) or "egg hatches" (who = "thing", by itself). `thing` turns a written noun into the menu name. */
export function parseState(clause: string, who: "verb" | "thing", thing: (raw: string) => string): { item: string; on: boolean } | undefined {
  const text = clause.replace(/^(turns|switches|clicks) (.+) (on|off)$/, "$1 $3 $2");
  for (const [item, d] of Object.entries(STATES)) for (const on of [true, false]) {
    for (const verb of (who === "verb" ? (on ? d.on : d.off) : (on ? d.itOn : d.itOff)) ?? []) {
      const m = text.match(new RegExp(who === "verb" ? `^${verb} ${DET}(\\w+(?:[ _]\\w+)?)$` : `^${DET}(\\w+(?:[ _]\\w+)?) ${verb}$`));
      if (m && thing(m[1]!) === item) return { item, on };
    }
  }
  return undefined;
}
/** The words for the two states of a thing: [second picture, usual picture]. */
const ADJ: Record<string, [string[], string[]]> = {
  umbrella: [["open"], ["closed", "shut", "folded"]], flashlight: [["on"], ["off"]], flower: [["wilted", "droopy"], ["fresh"]], ice_cream: [["melted"], ["frozen"]],
  banana: [["peeled"], ["unpeeled"]], egg: [["hatched"], ["whole"]], cake: [["cut", "sliced"], ["whole"]], balloon: [["flat", "deflated"], ["inflated"]],
  cup: [["empty"], ["full"]], basket: [["full"], ["empty"]], padlock: [["open", "unlocked"], ["closed", "locked"]],
};
const OPEN_SHUT: [string[], string[]] = [["open"], ["closed", "shut"]];
/** "umbrella starts open" (from the very beginning) or "the box is closed" (it changes now). */
export function parseAdj(clause: string, thing: (raw: string) => string, openable: readonly string[]): { item: string; on: boolean; start: boolean } | undefined {
  const m = clause.match(new RegExp(`^${DET}(\\w+(?:[ _]\\w+)?) (is|starts(?: out)?) (\\w+)$`));
  if (!m) return undefined;
  const item = thing(m[1]!), pair = ADJ[item] ?? (openable.includes(item) ? OPEN_SHUT : undefined);
  const on = pair?.[0].includes(m[3]!), off = pair?.[1].includes(m[3]!);
  return on || off ? { item, on: !!on, start: m[2] !== "is" } : undefined;
}

/** The words a script may use after a thing ("cookie breaks"). */
export const LOOK_WORDS: Record<string, Look> = {
  breaks: "broken", "is broken": "broken", cracks: "broken", snaps: "broken", pops: "broken", tears: "broken", rips: "broken",
  glows: "glowing", shines: "glowing", "lights up": "glowing",
  shakes: "shaking", rattles: "shaking", wiggles: "shaking",
  shrinks: "tiny", "gets small": "tiny", grows: "huge", "gets big": "huge",
  flips: "upside_down", "turns over": "upside_down", fades: "faded", "turns grey": "faded", "turns gray": "faded",
  "gets dirty": "dirty", "is fixed": "normal", "is normal": "normal", opens: "open", closes: "closed", "goes out": "out", "is lit": "lit",
};

export type Mark = { T: number; item: string; to: Look };
export function lookAt(marks: readonly Mark[], item: string, t: number): { look: Look; since: number } {
  let look: Look = "normal", since = -Infinity;
  for (const m of marks) if (m.item === item && m.T <= t && m.T >= since && m.to !== "hidden" && m.to !== "unhidden" && m.to !== "open" && m.to !== "closed" && m.to !== "starts_open" && m.to !== "starts_closed" && m.to !== "out" && m.to !== "lit") { look = m.to; since = m.T; }
  // a shake is a moment, not a state: it used to rattle on for the rest of the video (a rung phone, an opened present)
  if (look === "shaking" && (t - since > 1.6 || marks.some(m => m.item === item && m.to === "open" && m.T >= since && m.T <= t))) return { look: "normal", since: -Infinity };
  return { look, since };
}
/** Grown or shrunk is a size, not a passing look: it stays while the thing glows or shakes (a huge castle shrank when it began to glow). */
export function sizeAt(marks: readonly Mark[], item: string, t: number): number {
  let k = 1, since = -Infinity;
  for (const m of marks) if (m.item === item && m.T <= t && m.T >= since && (m.to === "huge" || m.to === "tiny" || m.to === "normal")) { k = m.to === "huge" ? 1.7 : m.to === "tiny" ? 0.5 : 1; since = m.T; }
  return k;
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

/** 0 = in the hand in front, 1 = fully behind the back. The hand takes it there (and brings it out) over a third of a second: it never jumps. */
export function tuckAt(marks: readonly Mark[], item: string, t: number): number {
  let on = false, since = -Infinity;
  for (const m of marks) if (m.item === item && m.T <= t && m.T >= since && (m.to === "hidden" || m.to === "unhidden")) { on = m.to === "hidden"; since = m.T; }
  const k = Math.min(1, Math.max(0, (t - since) / 0.35)), e = k * k * (3 - 2 * k);
  return on ? e : since === -Infinity ? 0 : 1 - e;
}

/** CSS for one look. `age` = seconds since it happened, `f` = frame. `halves` (broken) = the item drawn twice, each cut and nudged apart. */
export type LookCss = { transform?: string; filter?: string; opacity?: number; halves?: { clipPath: string; transform: string }[] };
const LEFT = "polygon(0% 0%, 52% 0%, 42% 30%, 58% 55%, 44% 78%, 52% 100%, 0% 100%)";
const RIGHT = "polygon(52% 0%, 100% 0%, 100% 100%, 52% 100%, 44% 78%, 58% 55%, 42% 30%)";
export function lookCss(look: Look, age: number, f: number): LookCss {
  const k = Math.min(1, Math.max(0, age / 0.25)); // every change takes a quarter second, so it is seen happening
  switch (look) {
    case "broken": return { halves: [{ clipPath: LEFT, transform: `translate(${-27 * k}%, ${8 * k}%) rotate(${-48 * k}deg)` }, { clipPath: RIGHT, transform: `translate(${24 * k}%, ${5 * k}%) rotate(${30 * k}deg)` }] };
    case "glowing": { const p = 14 + 6 * Math.sin(f / 4); return { filter: `drop-shadow(0 0 ${p * k}px #fff3a0) drop-shadow(0 0 ${2 * p * k}px #ffc81f)` }; }
    case "shaking": return { transform: `rotate(${10 * k * Math.sin(f * 1.4)}deg)` };
    case "tiny": return { transform: `scale(${1 - 0.5 * k})` };
    case "huge": return { transform: `scale(${1 + 0.7 * k})` };
    case "upside_down": return { transform: `rotate(${180 * k}deg)` };
    case "gone": return { opacity: 0 }; // it is somewhere else now (a crown that went onto a head)
    // stuck up there (a balloon in a tree): rises from about hand height and STAYS in the picture, swaying, until someone gets it
    case "up_high": return { transform: `translate(${-60 * Math.min(1, age) + Math.sin(age * 2) * 9}%, ${-Math.min(250, 150 + age * 90)}%) rotate(${Math.sin(age * 1.6) * 6}deg)` };
    case "float_away": return { transform: `translate(${Math.sin(age * 3) * 12}%, ${-age * age * 110 - age * 60}%)`, opacity: Math.max(0, 1 - Math.max(0, age - 1.8) / 0.7) };
    case "faded": return { filter: `grayscale(${k})`, opacity: 1 - 0.4 * k };
    default: return {};
  }
}
