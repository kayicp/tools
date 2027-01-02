import { Fragment } from "react";
import { AbsoluteFill, Html5Audio, Sequence, staticFile, useCurrentFrame, spring, interpolate } from "remotion";
import { Character, GripPaw, PALETTE, Backdrop, IMPLEMENTED_BACKDROPS, Emote, Item, ITEM_FLOOR, IMPLEMENTED_ITEMS } from "../../assets/src";
import type { CharacterProps } from "../../assets/src";
import { timelineOf, anchorTime, FPS } from "./timing";
import type { Clip } from "./timing";
import type { EpisodeT, SeriesT } from "./schema";
import { KAWAII } from "./fonts";
import { buildWorld, sample, sampleThings, speakerAt } from "./world";
import type { SceneWorld, Timing, ThingPose } from "./world";
import { buildCameras, camX, thingOnShow, showCues } from "./camera";
import type { CamPath } from "./camera";
import { actionFx, getUpFx, cameraFx, screenFx, NO_FX } from "./effects";
import type { Fx } from "./effects";
import { Particles, TransitionOverlay } from "./fxlayers";
import { transitionAt, transitionContent } from "./transitions";
import { SITS_ON, looseHeld } from "./things";
import { captionPages } from "./phrasing";
import { lookAt, sizeAt, lookCss, tuckAt, hiddenAt, openAt, unlitAt, OPENABLE } from "./looks";
import type { Look, Mark } from "./looks";
import { Ambient } from "./ambient";
import { OpenDoor, DOORS } from "./door";
import { shotsOf, frameShot, keptInserts, SHOT, type Who } from "./shots";
import { closeupAt, cleanFrame, slices, smooth, heldZooms, originAt, lineWeight, lerp } from "./zoom";
import type { Aim } from "./zoom";
import { speakerAct, listenerAct } from "./acting";

const CLOSEUP_FLOOR = 1000; // lowest screen y for a close-up thing (its foot), clear of the words

export type Props = { series: SeriesT; episode: EpisodeT; audio?: { file: string; seconds: number }; clips?: Clip[] };
const SKY = { day: "#87cdee", sunset: "#f5a873", night: "#2f3a66", rainy: "#8c9bab" } as Record<string, string>;
const X = { far_left: 130, left: 267, center_left: 403, center: 540, center_right: 677, right: 813, far_right: 950 } as Record<string, number>;
// Characters get the same colour grade as the buildings (VillageStrip GRADE), about 30% weaker so they stay readable. r,g,b multipliers; day = none.
const CHAR_GRADE: Record<string, [number, number, number] | undefined> = { sunset: [1, 0.88, 0.78], night: [0.8, 0.83, 0.98], rainy: [0.88, 0.92, 0.96] };
const GROUND = 1250;
const TRIO = 0.85; // character size when three share a scene
const NAME_TOP = 90; // screen px: a close-up never pushes a name tag past this, so it is not cut off at the top edge
// Creator's mark, so a re-upload still says whose it is. CHANGE THE TEXT to your channel name; "" turns it off.
// Drawn centred just under the feet: cropping it out costs the floor, and it sits above most apps' caption area.
const WATERMARK = "\u00a9 anonfiniti";
const SEASON_EPISODES = 8; // the last one says "The End", not "Part 9"
const FLAP = ["open_small", "open_wide", "open_small", "closed"] as const;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
// Walk cycle speed (radians per frame) and size of the bounce / lean, per way of travelling. Whole-body motion, the rig itself is untouched.
const GAIT = { idle: [0, 0, 0], walk: [0.21, 14, 3], run: [0.3, 22, 6], hop: [0.16, 46, 0], sneak: [0.12, 5, 1.5] } as Record<string, number[]>;
/** A flex row may break between any two words: a number and the word after it go in as one. */
const keepNumbers = (spans: React.ReactElement[], words: string[]) => spans.reduce<React.ReactElement[]>((out, el, i) => {
  if (i > 0 && /^\d+$/.test(words[i - 1]!)) out[out.length - 1] = <span key={`n${i}`} style={{ display: "inline-flex", alignItems: "baseline", columnGap: 14 }}>{out[out.length - 1]}{el}</span>;
  else out.push(el);
  return out;
}, []);

// Hand motion in rig units (the rig is 400x500; a hand is ~40 wide). Tune here if hands look too stiff or too floppy: swing/lift = walking, idle = slow float, talkOut/talkUp (right hand) + talkUpL (left) = gesture while talking.
const HAND = { swing: 18, lift: 7, idle: 3, talkOut: 9, talkUp: 24, talkUpL: 9 };

// Slots are closer together than a character is wide, so keep the order but push neighbors apart.
function layout(actors: { character: string; slot: string }[]) {
  const height = [560, 560, 560, 500, 420][actors.length] ?? 420;
  const gap = height * 0.6, min = height * 0.33, max = 1080 - min;
  const placed = actors.map(a => ({ id: a.character, x: X[a.slot] })).sort((a, b) => a.x - b.x);
  placed.forEach((p, i) => { p.x = Math.max(p.x, i ? placed[i - 1].x + gap : min); });
  for (let i = placed.length - 1; i >= 0; i--) placed[i].x = Math.min(placed[i].x, i < placed.length - 1 ? placed[i + 1].x - gap : max);
  return { height, x: Object.fromEntries(placed.map(p => [p.id, p.x])) };
}

// World + camera are simulations over the whole episode: build once, look up per frame (Remotion calls this component for every frame).
// Cached per episode object; the key changes when timing changes (new clips). If props were re-created every frame this would be slow but still correct.
type Plan = { worlds: SceneWorld[]; cams: CamPath[] };
const PLANS = new WeakMap<object, { key: string; plan: Plan }>();
function planOf(series: SeriesT, episode: EpisodeT, tm: Timing): Plan {
  const key = JSON.stringify(tm.lines);
  const hit = PLANS.get(episode);
  if (hit && hit.key === key) return hit.plan;
  const worlds = buildWorld(series, episode, tm);
  // quiet = a real silence, not the short breath between two lines
  const quiet = (t: number) => !Object.values(tm.lines).some(l => t >= l.start - 0.8 && t < l.end + 0.25);
  const talking = (t: number) => Object.values(tm.lines).some(l => t >= l.start && t < l.end);
  const plan = { worlds, cams: buildCameras(worlds, t => speakerAt(episode, tm, t), quiet, talking, thingOnShow(showCues(episode, tm))) };
  PLANS.set(episode, { key, plan });
  return plan;
}

// A puff of smoke (poof entrances/exits). `p` = 0..1 progress.
const Puff: React.FC<{ x: number; y: number; p: number }> = ({ x, y, p }) => (
  <svg style={{ position: "absolute", left: x - 300, top: y - 300, width: 600, height: 600, pointerEvents: "none" }} viewBox="-300 -300 600 600">
    {[0, 1, 2, 3, 4, 5].map(j => {
      const a = j * Math.PI / 3 + 0.4, r = 40 + p * 110;
      return <circle key={j} cx={Math.cos(a) * r * 0.9} cy={Math.sin(a) * r * 0.7} r={50 + p * 50} fill="#fff6e8" opacity={0.9 * (1 - p)} />;
    })}
    <circle r={60 + p * 90} fill="#fff6e8" opacity={0.8 * (1 - p)} />
  </svg>
);

// Placeholder art for a thing until real item art exists: a labelled chip. `pop` = scale (the snap cue). A new_<name> placeholder (needs.ts) shows as plain words.
const nice = (n: string) => n.replace(/^new_/, "").replace(/_/g, " ");
const Chip: React.FC<{ name: string; x: number; y: number; pop: number }> = ({ name, x, y, pop }) => (
  <div style={{ position: "absolute", left: x - 70, top: y - 32, width: 140, height: 64, borderRadius: 20, background: "#fff6d8", border: "5px solid #f4c542", fontSize: 28, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${pop})`, zIndex: 5 }}>{nice(name)}</div>
);
// The item art with what has happened to it (looks.ts): broken in two, glowing, shrunk, flipped, faded, dirty...
type Seen = { look: Look; age: number; f: number; size?: number; open?: boolean; unlit?: boolean; tint?: string; held?: boolean };
const NORMAL: Seen = { look: "normal", age: 0, f: 0 };
const Looked: React.FC<{ name: string; size: number; seen: Seen }> = ({ name, size, seen }) => {
  // a popped balloon is a limp scrap, not two halves (two red halves read as a broken heart)
  if (name === "balloon" && seen.look === "broken") seen = { ...seen, look: "normal", open: true };
  const css = lookCss(seen.look, seen.age, seen.f);
  const spilt = name === "cup" && seen.look === "broken"; // no steam from a broken cup, and what was in it is on the floor
  return (
    <div style={{ position: "relative", width: size, height: size, transform: (seen.size ?? 1) === 1 ? css.transform : `scale(${seen.size}) ${css.transform ?? ""}`, filter: css.filter, opacity: css.opacity, transformOrigin: "50% 70%" }}>
      {spilt && !seen.held && (
        <svg viewBox="0 0 200 200" width={size} height={size} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <path d="M20 176 Q30 158 70 164 Q100 150 132 164 Q188 160 184 178 Q190 194 140 190 Q100 202 62 190 Q14 194 20 176 Z" fill="#9a5a2e" stroke="#6b3a1c" strokeWidth={4} opacity={0.9 * Math.min(1, seen.age / 0.25)} />
        </svg>
      )}
      {css.halves
        ? css.halves.map((h, i) => <div key={i} style={{ position: "absolute", left: 0, top: 0, width: size, height: size, transform: h.transform }}><div style={{ width: size, height: size, clipPath: h.clipPath }}><Item name={name} size={size} open={seen.open} unlit={seen.unlit || spilt} tint={seen.tint} /></div></div>)
        : <Item name={name} size={size} open={seen.open} unlit={seen.unlit} tint={seen.tint} />}
      {seen.look === "dirty" && (
        <svg viewBox="0 0 200 200" width={size} height={size} style={{ position: "absolute", left: 0, top: 0 }}>
          {[[78, 92, 20], [126, 122, 15], [92, 150, 11], [140, 84, 8]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.75} fill="#4a3426" opacity={0.7} />)}
        </svg>
      )}
    </div>
  );
};

// A thing: real art when the item is drawn (assets items.tsx), else the labelled chip. (x, y) = the chip centre from thingXY: on the ground y = GROUND - 36 (floor line = GROUND + 4), in a hand y = the hand.
const BALLOON_STRING = 300; // px of extra string between the hand and a floating balloon
// `over` = the holder's centre line: an open umbrella goes up over that head (it sat at the hip, so rain looked ignored).
const ThingArt: React.FC<{ name: string; x: number; y: number; pop: number; held: boolean; seen: Seen; z?: number; op?: number; over?: number; friend?: number }> = ({ name, x, y, pop, held, seen, z = 5, op = 1, over, friend }) => {
  if (!IMPLEMENTED_ITEMS.includes(name)) return <Chip name={name} x={x} y={y} pop={pop} />;
  if (name === "umbrella" && held && over !== undefined && seen.open && (seen.look === "normal" || seen.look === "upside_down")) {
    // blown inside out it stays up there, the canopy turned into a cup (turned around in the hand it became a little bowl at the feet)
    const flip = seen.look === "upside_down" ? Math.min(1, seen.age / 0.25) : 0;
    // with a friend close by, a wider canopy sits between them and the shaft goes on the friend's side, so both are under it
    const two = friend !== undefined, S = two ? 500 : 340, rim = y - 385, side = two ? (friend < over ? -1 : 1) : x < over ? -1 : 1, pole = over + side * 112, cx = two ? (over + friend) / 2 : over + side * 40; // rim = canopy's lower edge, above the ears; the shaft runs beside the head, never across the face
    const top = rim - S * 0.52; // the canopy ends at 104 of the art's 200
    return (
      <>
        {/* the canopy: only the top part of the art (its own short handle is cut off; the long shaft is drawn below) */}
        <div style={{ position: "absolute", left: cx - S / 2, top, width: S, height: S, clipPath: "inset(0 0 48% 0)", transform: `scale(${pop})`, transformOrigin: "50% 52%", zIndex: z, opacity: op }}>
          <div style={{ width: S, height: S, transform: `scaleY(${1 - 2 * flip})`, transformOrigin: "50% 31%" }}>
            <Looked name={name} size={S} seen={{ ...seen, look: "normal" }} />
          </div>
        </div>
        <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", zIndex: z, opacity: op }}>
          <path d={`M${pole} ${rim - 14} L${pole} ${y - 110} Q${pole} ${y} ${x} ${y + 6}`} fill="none" stroke="#6b4a36" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </>
    );
  }
  // a balloon in a hand floats: bigger, with the end of its string in the hand
  const afloat = held && name === "balloon" && seen.look === "normal" && !seen.open;
  const S = afloat ? 230 : held ? 140 : 190;
  const lift = afloat ? BALLOON_STRING : 0; // high enough that it does not cover the holder's face
  // the string leans away from the holder: straight up from the hand it crossed the face
  const lean = afloat && over !== undefined ? (x < over ? -115 : 115) : 0;
  const top = afloat ? y - lift - S * ITEM_FLOOR : held ? y - S * 0.68 : y + 40 - S * ITEM_FLOOR;
  return (
    <>
    {afloat && (
      <svg width={40} height={lift} style={{ position: "absolute", left: x - 20, top: y - lift, overflow: "visible", zIndex: z, opacity: op }}>
        <path d={`M${20 + lean} 0 C${20 + lean} ${lift * 0.45} ${20 + lean} ${lift * 0.85} 20 ${lift}`} fill="none" stroke="#6b5646" strokeWidth={3} strokeLinecap="round" />
      </svg>
    )}
    <div data-thing={name} style={{ position: "absolute", left: x + lean - S / 2, top, width: S, height: S, transform: `scale(${pop})`, transformOrigin: `50% ${afloat ? ITEM_FLOOR * 100 : held ? 55 : ITEM_FLOOR * 100}%`, zIndex: z, opacity: op }}>
      <Looked name={name} size={S} seen={{ ...seen, held }} />
    </div>
    </>
  );
};
// The sparkle that says "this snap is intended" (pick_up / put_down / give / reveal). `p` = 0..1.
const Sparkle: React.FC<{ x: number; y: number; p: number }> = ({ x, y, p }) => (
  <svg style={{ position: "absolute", left: x - 150, top: y - 150, width: 300, height: 300, pointerEvents: "none", zIndex: 6 }} viewBox="-150 -150 300 300">
    {[0, 1, 2, 3, 4, 5].map(j => {
      const a = j * Math.PI / 3, r = 30 + p * 90, s = 22 * (1 - p) + 4;
      return <path key={j} transform={`translate(${Math.cos(a) * r} ${Math.sin(a) * r})`} d={`M0 ${-s} L${s * 0.3} ${-s * 0.3} L${s} 0 L${s * 0.3} ${s * 0.3} L0 ${s} L${-s * 0.3} ${s * 0.3} L${-s} 0 L${-s * 0.3} ${-s * 0.3} Z`} fill="#ffe27a" opacity={1 - p} />;
    })}
  </svg>
);

// Something breaks: a white starburst and pieces thrown up and out. `p` = 0..1.
const FALL = 0.3, SMASH = 0.7; // seconds
const Smash: React.FC<{ x: number; y: number; p: number }> = ({ x, y, p }) => (
  <svg style={{ position: "absolute", left: x - 250, top: y - 250, width: 500, height: 500, pointerEvents: "none", zIndex: 7 }} viewBox="-250 -250 500 500">
    {[-170, -130, -90, -50, -10].map(d => {
      const a = d * Math.PI / 180, r0 = 70 + p * 70, r1 = r0 + 55 * (1 - p);
      return <line key={d} x1={Math.cos(a) * r0} y1={Math.sin(a) * r0} x2={Math.cos(a) * r1} y2={Math.sin(a) * r1} stroke="#ffffff" strokeWidth={13} strokeLinecap="round" opacity={1 - p} />;
    })}
    {[-2, -1, 1, 2].map(j => <path key={j} transform={`translate(${j * (30 + p * 55)} ${-150 * Math.sin(Math.PI * Math.min(1, p * 1.1)) / Math.abs(j) + p * 30}) rotate(${j * p * 240})`} d="M-17 10 L0 -18 L18 8 Z" fill="#fffaf0" stroke="#7a5a48" strokeWidth={4} strokeLinejoin="round" opacity={Math.min(1, 2.5 * (1 - p))} />)}
  </svg>
);

// Little clouds kicked up behind the feet (running, hopping) or around them (landing). `p` = 0..1.
const Dust: React.FC<{ x: number; p: number; dir: number }> = ({ x, p, dir }) => (
  <svg style={{ position: "absolute", left: x - 200, top: GROUND - 80, width: 400, height: 120, pointerEvents: "none" }} viewBox="-200 -80 400 120">
    {(dir ? [0, 1, 2] : [-2, -1, 1, 2]).map(j => <circle key={j} cx={dir ? -dir * (60 + j * 38 + p * 50) : j * (55 + p * 55)} cy={-6 - p * (14 + Math.abs(j) * 8)} r={(dir ? 22 - j * 4 : 20) * (1 - 0.4 * p)} fill="#fff1d6" opacity={0.8 * (1 - p)} />)}
  </svg>
);
// Turning light rays behind a thing that was just taken out or opened: "look what it is". `p` = 0..1.
const Rays: React.FC<{ x: number; y: number; p: number; z: number }> = ({ x, y, p, z }) => (
  <svg style={{ position: "absolute", left: x - 180, top: y - 180, width: 360, height: 360, pointerEvents: "none", zIndex: z }} viewBox="-180 -180 360 360">
    <g transform={`rotate(${p * 50}) scale(${Math.min(1, p * 5)})`} opacity={0.75 * Math.min(1, (1 - p) * 3)}>
      {Array.from({ length: 10 }, (_, j) => <path key={j} transform={`rotate(${j * 36})`} d="M0 0 L-20 -165 L20 -165 Z" fill="#ffe27a" />)}
    </g>
  </svg>
);

// Crumbs that fall from the mouth when something is eaten. `p` = 0..1.
const Crumbs: React.FC<{ x: number; y: number; p: number }> = ({ x, y, p }) => (
  <svg style={{ position: "absolute", left: x - 200, top: y - 100, width: 400, height: 400, pointerEvents: "none", zIndex: 6 }} viewBox="-200 -100 400 400">
    {[0, 1, 2, 3, 4, 5, 6].map(j => <circle key={j} cx={(j - 3) * 24 * (1 + p)} cy={p * p * (150 + (j % 3) * 40) - (j % 2) * 30} r={14 - (j % 3) * 3} fill="#c98b4a" stroke="#7a4a22" strokeWidth={3} opacity={1 - p} />)}
  </svg>
);

// A mood that lingers shows by the head: z's (sleepy), tiny hearts (love), twinkles (excited), steam puffs (angry). `f` = frame, `side` = which way the face looks.
const LOVE_HOLD = 6; // seconds
const BITS: Record<string, string> = { sleepy: "zzz", love: "heart", excited: "sparkle", angry: "anger_mark" }; // mood -> the emote that already says it
const STAR = "M0 -18 Q3 -3 18 0 Q3 3 0 18 Q-3 3 -18 0 Q-3 -3 0 -18 Z";
const MoodBits: React.FC<{ mood: string; x: number; y: number; side: number; f: number }> = ({ mood, x, y, side, f }) => (
  <svg style={{ position: "absolute", left: x - 150, top: y - 200, width: 300, height: 260, pointerEvents: "none", zIndex: 5 }} viewBox="-150 -200 300 260">
    {[0, 1, 2].map(j => {
      const u = ((f + j * 24) % 72) / 72;
      const at = `translate(${side * (20 + u * 70) + Math.sin(u * 5 + j) * 10} ${-u * 140}) scale(${1 + u * 0.9})`;
      const show = Math.min(1, u * 5, (1 - u) * 2.5);
      if (mood === "excited") return <path key={j} d={STAR} fill="#ffd54a" stroke="#d98a12" strokeWidth={3} opacity={Math.sin(u * Math.PI)}
        transform={`translate(${(j - 1) * 105} ${-20 - (j === 1 ? 75 : 0) - u * 30}) scale(${0.9 + Math.sin(u * Math.PI) * 1.1})`} />;
      if (mood === "angry") return <circle key={j} cx={(j % 2 ? 1 : -1) * (60 + u * 60)} cy={-u * 90} r={15 + u * 22} fill="#fffaf0" stroke="#8f7690" strokeWidth={5} opacity={show * 0.9} />;
      if (mood === "love") return <path key={j} transform={at} opacity={show} d={HEART} fill="#ff7fa8" stroke="#fffaf0" strokeWidth={4} />;
      const z = { d: "M-14 -14 H14 L-14 14 H14", fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
      return <g key={j} transform={at} opacity={show}><path {...z} stroke="#fffaf0" strokeWidth={15} /><path {...z} stroke="#3b2a50" strokeWidth={7} /></g>;
    })}
  </svg>
);

// Two characters together: little hearts float up out of a hug, a star pops where the hands of a high five meet. x = between the two, `age` = seconds since the move began.
const HEART = "M0 14 C-28 -4 -15 -28 0 -11 C15 -28 28 -4 0 14 Z";
const GIFTS = ["flower", "cake", "cookie", "pie", "bread", "gift_box", "ice_cream", "balloon", "apple", "banana", "carrot"]; // handing one of these to a friend gets a heart (a coin or a key does not)
const TOOLS: Record<string, string> = { stir: "tool_spoon", sweep: "tool_broom", scrub: "tool_sponge", draw: "tool_brush", hammer: "tool_hammer" };
const PairFx: React.FC<{ name: string; x: number; age: number }> = ({ name, x, age }) => {
  const hit = (age - 0.45) / 0.5; // the hands meet at 0.45 s (effects.ts high_five)
  const got = (age - 0.35) / 1.1; // the gift has landed
  return (
    <svg style={{ position: "absolute", left: x - 200, top: GROUND - 800, width: 400, height: 700, pointerEvents: "none", zIndex: 6 }} viewBox="-200 -800 400 700">
      {(name === "hug" || name === "hold_hands") && [0, 1, 2].map(j => {
        const u = (age - 0.35 - j * 0.3) / 1.2;
        if (u < 0 || u >= 1) return null;
        return <path key={j} d={HEART} fill="#ff7fa8" stroke="#fffaf0" strokeWidth={4} opacity={Math.min(1, (1 - u) * 3)}
          transform={`translate(${(j - 1) * 42 + Math.sin(u * 6 + j * 2) * 20} ${-420 - u * 160}) scale(${1.7 * Math.min(1, u * 5)})`} />;
      })}
      {name === "gift" && got >= 0 && got < 1 && <path d={HEART} fill="#ff7fa8" stroke="#fffaf0" strokeWidth={4} opacity={Math.min(1, (1 - got) * 3)}
        transform={`translate(${Math.sin(got * 6) * 14} ${-250 - got * 180}) scale(${2 * Math.min(1, got * 5)})`} />}
      {name === "high_five" && hit >= 0 && hit < 1 && [0, 1, 2, 3, 4, 5, 6, 7].map(j => {
        const a = j * Math.PI / 4, r = 35 + hit * 95;
        return <circle key={j} cx={Math.cos(a) * r} cy={-265 + Math.sin(a) * r} r={21 * (1 - hit) + 5} fill={j % 2 ? "#fff6d8" : "#ffd23f"} stroke="#d98a00" strokeWidth={3} opacity={Math.min(1, (1 - hit) * 2)} />;
      })}
    </svg>
  );
};

// The bed's own cover, pulled up to the chin of whoever sleeps in it (the bed: HomeStrip.tsx, mattress 1806..2090, floor 1208).
const BedCover: React.FC<{ left: number; top: number; breathe: number; opacity: number; z?: number; grade?: string }> = ({ left, top, breathe, opacity, z, grade }) => (
  <svg style={{ position: "absolute", left, top, width: 300, height: 180, overflow: "visible", pointerEvents: "none", zIndex: z, opacity, filter: grade }} viewBox="0 0 300 180">
    <g transform={`translate(150 170) scale(1 ${1 + breathe * 0.6}) translate(-150 -170)`}>
      <rect x={8} y={34} width={282} height={140} rx={34} fill="#6fb9e0" />
      <rect x={4} y={28} width={282} height={138} rx={34} fill="#9fd4f5" />
      <rect x={14} y={20} width={264} height={34} rx={17} fill="#d9c8a4" />
      <rect x={10} y={16} width={264} height={32} rx={16} fill="#fff3d6" />
      {[[48, 90], [106, 124], [152, 82], [204, 128], [244, 88], [58, 146]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          {[0, 1, 2, 3, 4].map(i => <circle key={i} cx={Math.cos(i * 1.2566) * 7} cy={Math.sin(i * 1.2566) * 7} r={6.5} fill="#fff3d6" />)}
          <circle r={5} fill="#ffd54a" />
        </g>
      ))}
    </g>
  </svg>
);

// Tuck-in blanket in the house style (assets/src/backdrops/style.ts): no outlines; offset darker copy, base, light top, cream turned-down edge, the bed's little flowers.
const BLANKET = "M22 158C6 158 6 140 12 126C22 96 52 92 90 90C130 88 152 52 206 46C254 42 280 74 284 120C286 146 278 158 262 158Z";
const Blanket: React.FC<{ cx: number; bottom: number; headSide: 1 | -1; breathe: number; opacity: number; z?: number; grade?: string }> = ({ cx, bottom, headSide, breathe, opacity, z, grade }) => (
  <svg style={{ position: "absolute", left: cx - 150, top: bottom - 160, width: 300, height: 180, overflow: "visible", pointerEvents: "none", zIndex: z, opacity, filter: grade }} viewBox="0 0 300 180">
    <g transform={`translate(150 160) scale(${headSide * 1.08} ${1.3 * (1 + breathe)}) translate(-150 -160)`}>
      <clipPath id="tuck-clip"><path d={BLANKET} /></clipPath>
      <path d={BLANKET} fill="#6fb9e0" transform="translate(5 8)" />
      <path d={BLANKET} fill="#9fd4f5" />
      <g clipPath="url(#tuck-clip)">
        <path d="M0 122C30 90 60 92 92 88C132 84 154 46 210 42C246 40 270 56 282 84C250 62 222 60 196 72C160 90 140 108 92 108C54 108 26 112 0 140Z" fill="#bfeaff" />
        {[[62, 132], [118, 122], [164, 96], [150, 144], [208, 128]].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            {[0, 1, 2, 3, 4].map(i => <circle key={i} cx={Math.cos(i * 1.2566) * 7} cy={Math.sin(i * 1.2566) * 7} r={6.5} fill="#fff3d6" />)}
            <circle r={5} fill="#ffd54a" />
          </g>
        ))}
        <path d="M232 30C262 70 270 118 262 170L300 170L300 30Z" fill="#d9c8a4" />
        <path d="M240 30C270 70 278 118 270 170L300 170L300 30Z" fill="#fff3d6" />
      </g>
    </g>
  </svg>
);

// What the chore is done TO, so the tool is not waving at nothing: a soup pot, a little easel. House style: no outlines.
const WorkProp: React.FC<{ name: "stir" | "draw"; x: number; z?: number; grade?: string }> = ({ name, x, z, grade }) => (
  <svg style={{ position: "absolute", left: x - 100, top: GROUND - 215, width: 200, height: 250, pointerEvents: "none", zIndex: z, filter: grade }} viewBox="0 0 160 200">
    <ellipse cx={80} cy={188} rx={62} ry={9} fill="#000" opacity={0.14} />
    {name === "stir" ? <>
      <rect x={17} y={118} width={136} height={26} rx={13} fill="#1d5f70" />
      <rect x={31} y={121} width={108} height={70} rx={28} fill="#1d5f70" />
      <rect x={25} y={115} width={108} height={70} rx={28} fill="#2f8f9d" />
      <rect x={38} y={128} width={18} height={40} rx={9} fill="#67c3c9" />
      <ellipse cx={79} cy={118} rx={60} ry={14} fill="#67c3c9" /><ellipse cx={79} cy={119} rx={48} ry={9} fill="#ffb25c" />
      <circle cx={66} cy={118} r={4} fill="#ffe3bd" /><circle cx={94} cy={120} r={3} fill="#ffe3bd" />
    </> : <>
      <path d="M38 190L66 60H80L54 190ZM122 190L94 60H80L106 190Z" fill="#8a5a3c" />
      <rect x={33} y={63} width={104} height={84} rx={10} fill="#b87a4b" />
      <rect x={27} y={57} width={104} height={84} rx={10} fill="#d9a066" />
      <rect x={36} y={66} width={86} height={66} rx={6} fill="#fffaf0" />
      <circle cx={103} cy={83} r={10} fill="#ffd54a" /><path d="M42 126Q64 92 86 126Z" fill="#8fd04f" /><path d="M70 126Q94 100 116 126Z" fill="#5fa83b" />
    </>}
  </svg>
);

// Art comes from assets/. Species that aren't drawn yet show up as a bunny in their own colors.
export const Episode: React.FC<Props> = ({ series, episode, audio, clips }) => {
  const f = useCurrentFrame(), t = f / FPS;
  const tl = timelineOf(episode, audio, clips);
  // a dash standing alone ("Oh — and") is a breath, not a word: the highlight stays on the word before it
  const word = [...tl.words].reverse().find(w => w.start <= t && (w.index === 0 || /[\p{L}\p{N}]/u.test(w.text))) ?? tl.words[0];
  const line = episode.voiceover.find(l => l.id === word.line)!;
  const said = line as { tone?: "whisper" | "shout" };
  // The scene is the latest one that has started: a pause between two scenes belongs to the scene before it (it used to fall back to the LAST scene = the black flash before a time_skip).
  const scene = [...episode.scenes].reverse().find(s => t >= tl.lines[s.from].start) ?? episode.scenes[0];
  const s0 = tl.lines[scene.from].start, s1 = tl.lines[scene.to].end;
  // How long an event with durationMs / durationLines lasts (undefined = not given; each effect then has its own default).
  const durOf = (o: { at: { line: string }; durationMs?: number; durationLines?: number }, T0: number): number | undefined => {
    if (o.durationMs) return o.durationMs / 1000;
    if (!o.durationLines) return undefined;
    const i = episode.voiceover.findIndex(l => l.id === o.at.line);
    const last = episode.voiceover[Math.max(0, Math.min(i + o.durationLines - 1, episode.voiceover.length - 1))];
    return Math.max(0.8, tl.lines[last.id].end - T0);
  };
  const zoomBase = scene.camera.move === "slow_zoom_in" ? interpolate(t, [s0, s1], [1, 1.08], { extrapolateRight: "clamp" })
    : scene.camera.move === "slow_zoom_out" ? interpolate(t, [s0, s1], [1.08, 1], { extrapolateRight: "clamp" }) : 1;
  // a rainy scene outdoors must SHOW rain (only the sky turned grey and the sound played; indoors it is seen through the windows)
  const skyRain = scene.timeOfDay === "rainy" && !["bakery_inside", "home_living"].includes(series.locations.find(l => l.id === scene.location)?.backdrop ?? "") && !scene.events.some(e => e.type === "screen" && e.name === "rain");
  const sf = screenFx([...(skyRain ? [{ name: "rain", t0: s0 - 1, dur: undefined, target: undefined }] : []), ...scene.events.flatMap(e => { if (e.type !== "screen" || (e.name === "night_tint" && scene.timeOfDay === "night")) return []; const T0 = anchorTime(episode, tl, e.at); return [{ name: e.name, t0: T0, dur: durOf(e, T0), target: e.target }]; })], t);
  const loc = series.locations.find(l => l.id === scene.location)!;
  const expr: Record<string, string> = Object.fromEntries(scene.actors.map(a => [a.character, a.expression]));
  const exprSince: Record<string, number> = {};
  for (const e of scene.events) {
    if (e.type !== "expression") continue;
    if (anchorTime(episode, tl, e.at) <= t) { expr[e.character] = e.value; exprSince[e.character] = anchorTime(episode, tl, e.at); }
  }
  // Heart eyes are a moment, not a new face: after a few seconds they settle into a smile (also when carried into the next place).
  for (const id in expr) {
    if (expr[id] !== "love") continue;
    // Carried into this place: the hold counts from when the hearts first showed, not from the new scene (they started over at every scene).
    const earlier = exprSince[id] ?? episode.scenes.slice(0, episode.scenes.indexOf(scene)).flatMap(sc => sc.events)
      .reduce<number | undefined>((since, e) => e.type === "expression" && e.character === id ? (e.value === "love" ? anchorTime(episode, tl, e.at) : undefined) : since, undefined);
    if (t - (earlier ?? s0) > LOVE_HOLD) expr[id] = "happy";
  }
  const lineWords = tl.words.filter(w => w.line === line.id);
  const page = captionPages(lineWords.map(w => w.text)).find(pg => pg.some(i => lineWords[i]!.index === word.index)) ?? [];
  const caption = page.map(i => lineWords[i]!);
  const end = episode.episode.endCard.show && t >= tl.total - 1.5;
  const stage = layout(scene.actors);

  // World mode (SPEC/03 E): a scene that uses at/move/enter is drawn from the world model + camera; others keep the slot layout above.
  const tm: Timing = { lines: tl.lines, anchor: (at: any) => anchorTime(episode, tl, at) };
  const idx = episode.scenes.indexOf(scene);
  const plan = planOf(series, episode, tm);
  const sw = plan.worlds[idx], cp = plan.cams[idx];
  const world = !!sw && !sw.legacy;
  let cam = world ? camX(cp, t) : undefined;
  // A punch-in stops before it would cut a character off at the sides (but still jumps at least 1.06x, so it reads). 175 = half a character (about 160, measured on stills) and a little air; the slow zoom of the scene counts too.
  // Averaged over the last half second: someone walking into the picture used to make the zoom jump in one frame.
  const capAt = (u: number): number => {
    if (!world) return 1.5;
    const c = camX(cp, u), off = sample(sw, u, speakerAt(episode, tm, u)).filter(p => p.visible && p.x - c >= 0 && p.x - c <= 1080).map(p => Math.abs(p.x - c - 540));
    return off.length ? Math.min(1.5, Math.max(1.06, 540 / (Math.max(...off) + 175) / zoomBase)) : 1.5;
  };
  let capSum = 0;
  for (let j = 0; j < 15; j++) capSum += capAt(Math.max(s0, t - j / FPS));
  const maxPunch = capSum / 15;
  // The bed stands at the very end of the set, so any zoom cuts the sleeper in half: no punch-in around going to bed.
  const bedAt = !world || loc.backdrop !== "home_living" ? undefined : scene.events.flatMap(e => e.type === "action" && e.name === "lie_down" ? [{ who: e.character, T: anchorTime(episode, tl, e.at) }] : [])
    .find(a => sample(sw, a.T + 0.1).some(p => p.character === a.who && Math.abs(p.x - 1950) < 140))?.T;
  // No punch-in while the camera is travelling: the two moves fight, and the cap above lets the zoom swell and shrink back as friends slide past.
  const panning = (T0: number) => world && Math.abs(camX(cp, T0 + 1) - camX(cp, T0)) > 100;
  const punchOk = (move: string, T0: number) => !(move === "punch_in" && panning(T0)) && (bedAt === undefined || T0 < bedAt - 8 || (move !== "punch_in" && move !== "push_to_face"));
  // Camera events (effects.ts); a scene-level move such as punch_in counts as an event at the scene start.
  const cf = cameraFx([
    { move: scene.camera.move, t0: s0, intensity: scene.camera.intensity },
    ...scene.events.flatMap(e => { if (e.type !== "camera") return []; const T0 = anchorTime(episode, tl, e.at); return [{ move: e.move, t0: T0, dur: durOf(e, T0), intensity: e.intensity }]; }),
  ].filter(c => punchOk(c.move, c.t0)), t, maxPunch);
  // Shot rhythm (shots.ts): cuts between wide and closer framings, capped so that whoever is in the picture stays whole. A punch-in wins when it is stronger.
  const down = new Map<string, [number, number][]>(); // who is off their feet, from when to when (fall, faint, lie down; the next action gets them up)
  const acts = scene.events.flatMap(e => e.type === "action" ? [{ who: e.character, name: e.name as string, T: anchorTime(episode, tl, e.at) }] : []).sort((x, y) => x.T - y.T);
  acts.forEach((a, i) => { if (["fall_over", "faint", "lie_down"].includes(a.name)) down.set(a.who, [...(down.get(a.who) ?? []), [a.T, acts.slice(i + 1).find(n => n.who === a.who)?.T ?? Infinity]]); });
  const trio = new Set([...scene.actors.map(x => x.character), ...scene.events.flatMap(e => (e.type === "enter" ? [e.character] : []))]).size >= 3 ? TRIO : 1;
  const whoAt = (u: number): Who[] => {
    if (!world) return [];
    const c = camX(cp, u), all = sample(sw, u, speakerAt(episode, tm, u)), stuff = sampleThings(sw, u);
    const brolly = stuff.find(q => q.item === "umbrella" && q.shown && q.holder)?.holder;
    const doing = new Set(scene.events.flatMap(e => e.type === "action" && ["hug", "pat", "feed", "hold_hands", "high_five", "give", "share", "bow"].includes(e.name) ? [{ e, T: anchorTime(episode, tl, e.at) }] : [])
      .filter(a => u >= a.T - 0.3 && u < a.T + 1.8).flatMap(a => [(a.e as { character?: string }).character, (a.e as { target?: string }).target]));
    return [
      // lying, fallen or in bed = a body much wider than a standing one; an umbrella overhead is wider too
      ...all.filter(p => p.visible).map((p): Who => ({
        id: p.character, x: p.x - c, busy: p.how !== "idle" || p.appear !== "none" || p.leave !== "none" || doing.has(p.character),
        reach: p.lies || down.get(p.character)?.some(([from, to]) => u >= from - 0.4 && u < to) ? 420 : loc.backdrop === "home_living" && p.x > 1800 ? 270 : p.character === brolly ? 260 : 165 * trio,
      })),
      // a thing stuck up high (drawn left of its spot, looks.ts up_high) belongs in the WIDE shots; a single leaves it out
      ...stuff.flatMap((q): Who[] => q.shown && q.x !== undefined && !q.holder && scene.events.some(e => e.type === "change" && e.item === q.item && e.to === "up_high" && anchorTime(episode, tl, e.at) <= u)
        ? [{ id: "thing:" + q.item, x: q.x + (q.dx ?? 0) - c - 120, reach: 110, busy: false }] : []),
    ];
  };
  // the cuts of this scene; a pause at its end belongs to its last shot
  const nextStart = episode.scenes[idx + 1] ? tl.lines[episode.scenes[idx + 1]!.from]!.start : tl.total;
  const sceneLines = episode.voiceover.slice(episode.voiceover.findIndex(l => l.id === scene.from), episode.voiceover.findIndex(l => l.id === scene.to) + 1).map(l => ({ start: tl.lines[l.id]!.start, end: tl.lines[l.id]!.end, speaker: l.speaker, text: l.text }));
  const reactions = scene.events.flatMap(e => e.type === "expression" || (e.type === "action" && ["fall_over", "faint", "jump"].includes(e.name)) ? [{ t: anchorTime(episode, tl, e.at), who: (e as { character: string }).character }] : []);
  const overheadUp = world && sampleThings(sw, t).some(q => q.item === "umbrella" && q.shown && !!q.holder);
  // whose face opens the video: the speaker, else someone the first line names, else whoever does something first, else the first one here
  const here = scene.actors.map(x => x.character), first = sceneLines[0];
  const lead = idx !== 0 || !first ? undefined : [first.speaker,
    ...series.cast.filter(x => new RegExp(`\\b${(x.displayName || x.id).replace(/[^\p{L}\p{N} ]/gu, "")}\\b`, "iu").test(first.text)).map(x => x.id),
    ...acts.map(a => a.who), ...here].find(id => here.includes(id));
  const framed = frameShot(shotsOf(sceneLines, reactions, series.cast.map(x => [x.id, x.displayName || x.id]), nextStart, lead), idx === 0, t, whoAt, u => [-camX(cp!, u), (sw?.width ?? 1080) - camX(cp!, u)], overheadUp ? 1.18 : undefined, SHOT.faceEdge * trio);
  // Only the thing the story turns on is shown big, judged over the whole video (shots.ts keptInserts).
  const asked = episode.scenes.flatMap(sc => sc.events.flatMap(e => (e.type === "closeup" ? [{ e, item: e.item, t: anchorTime(episode, tl, e.at) }] : [])));
  const kept = keptInserts(asked, episode.episode.title, episode.voiceover.map(l => l.text), episode.scenes.flatMap(sc => sc.events.flatMap(e => (e.type === "change" || e.type === "give" ? [e.item] : []))));
  const inserts = new Set<unknown>(asked.filter((_, i) => kept.has(i)).map(a => a.e));
  // `tooFar` = not to be played. A thing lying too far from the one talking to share a picture with them gets no close-up (it zoomed out, or on to a listener, and showed nothing).
  const tooFar = (e: (typeof scene.events)[number]) => {
    if (e.type !== "closeup") return false;
    if (!inserts.has(e)) return true;
    if (!world) return false;
    const T0 = anchorTime(episode, tl, e.at), q = sampleThings(sw, T0).find(z => z.item === e.item && z.shown);
    if (!q || q.holder || q.x === undefined) return false;
    const p = sample(sw, T0).find(z => z.character === episode.voiceover.find(l => l.id === e.at.line)?.speaker && z.visible);
    return !!p && Math.abs(q.x + (q.dx ?? 0) - p.x) > 860;
  };
  // a close-up of a thing does its own zoom on top: the rhythm steps back for it (and for a push_to_face, which grows around a face)
  const lensK = closeupAt(scene.events.flatMap(e => { if (e.type !== "closeup" || tooFar(e)) return []; const T0 = anchorTime(episode, tl, e.at); return [{ t0: T0, len: Math.max(2.8, durOf(e, T0) ?? 2) }]; }), t, () => ({ x: 0, y: 0, most: 0 }))?.k ?? 0;
  const faceAim = originAt(heldZooms(scene.events.flatMap(e => e.type === "camera" ? [{ move: e.move, t0: anchorTime(episode, tl, e.at), dur: durOf(e, anchorTime(episode, tl, e.at)), target: e.target }] : [])), t,
    e => world && e.target && e.target !== "scene" ? (sample(sw, t).find(p => p.character === e.target && p.visible)?.x ?? (cam! + 540)) - cam! : 540);
  const calm = (1 - lensK) * (1 - smooth(Math.abs(faceAim - 540) / 80));
  const rhythm = world ? 1 + (Math.min(framed.zoom, idx === 0 ? SHOT.open : 2) - 1) * calm : 1;
  const zoom = zoomBase * Math.max(cf.zoom, rhythm / zoomBase); // the scene's own slow zoom does not stack on top of it
  // A closer shot takes the camera TO its subject (a cut, then it follows). Zooming alone could not centre someone near the side of the
  // wider view, and the neighbour stayed in the picture with half a face.
  let shotMid = framed.mid;
  if (world) {
    const to = Math.min(Math.max(cam! + (framed.mid - 540) * calm * clamp01((rhythm - 1) / 0.25), 0), Math.max(0, sw.width - 1080));
    shotMid -= to - cam!;
    cam = to;
  }
  const poses = world ? sample(sw, t, speakerAt(episode, tm, t)) : [];
  const things = world ? sampleThings(sw, t) : [];
  // what has happened to each thing so far (the whole video: a broken thing stays broken; an eaten one that comes back is whole again)
  // A lid never comes off before the words of its line are said ("is that for me?"). compile.ts times it from an ESTIMATE; a recorded voice can be longer.
  const afterWords = (T: number, line: string, to: string, item: string) => to === "open" && OPENABLE.includes(item) ? Math.max(T, tl.lines[line]!.end) : T;
  const marks: Mark[] = episode.scenes.flatMap(sc => sc.events.flatMap((e): Mark[] => e.type === "change" ? [{ T: afterWords(anchorTime(episode, tl, e.at), e.at.line, e.to, e.item), item: e.item, to: e.to as Look }] : e.type === "eat" ? [{ T: anchorTime(episode, tl, e.at) + 0.01, item: e.item, to: "normal" }] : []));
  // dropped and broken at the same moment: it falls from the paws first and breaks when it lands
  const drops = (world ? sw.ops : []).filter(o => o.kind === "put_down" && marks.some(m => m.item === o.item && m.to === "broken" && Math.abs(m.T - o.T) < 0.05));
  for (const m of marks) if (m.to === "broken" && drops.some(o => o.item === m.item && Math.abs(m.T - o.T) < 0.05)) m.T += FALL;
  for (const q of things) if (!q.holder && hiddenAt(marks, q.item, t)) q.shown = false; // set aside while still hidden: stays out of sight
  // an umbrella in the rain is up, unless the story says anything about it
  const rainy = scene.timeOfDay === "rainy" || scene.events.some(e => e.type === "screen" && e.name === "rain");
  const rainUp = (item: string) => item === "umbrella" && rainy && !marks.some(m => m.item === item && ["open", "closed", "starts_open", "starts_closed"].includes(m.to));
  const seenAs = (item: string): Seen => { const s = lookOf(item); return { ...s, size: s.look === "huge" || s.look === "tiny" ? 1 : sizeAt(marks, item, t), tint: episode.tints?.[item] }; };
  const lookOf = (item: string): Seen => { const s = lookAt(marks, item, t), open = openAt(marks, item, t) || rainUp(item), unlit = unlitAt(marks, item, t); return s.look === "normal" ? { ...NORMAL, open, unlit } : { look: s.look, age: t - s.since, f, open, unlit }; };
  // impact: a crash or a thud jolts the whole picture for a quarter second, dying away
  let jolt = 0;
  for (const T of [...marks.filter(m => m.to === "broken").map(m => m.T), ...scene.events.flatMap(e => e.type === "sfx" && e.name === "thud" ? [anchorTime(episode, tl, e.at)] : [])]) {
    const u = (t - T) / 0.25;
    if (u >= 0 && u < 1) jolt = Math.sin(u * Math.PI * 5) * 14 * (1 - u);
  }
  // a face zoom (push_to_face on a character) grows around that character, not around the middle of the screen; from face to face it glides
  const zooms = heldZooms<{ move: string; t0: number; dur?: number; target?: string }>(scene.events.flatMap(e => { if (e.type !== "camera") return []; const T0 = anchorTime(episode, tl, e.at); return [{ move: e.move, t0: T0, dur: durOf(e, T0), target: e.target }]; }));
  const faceX = originAt(zooms, t, e => {
    if (!e.target || e.target === "scene") return 540;
    const p = world ? poses.find(q => q.character === e.target) : undefined;
    const x = world ? (p?.visible ? p.x - (cam ?? 0) : undefined) : stage.x[e.target];
    return x === undefined ? undefined : Math.min(880, Math.max(200, x));
  });
  // The shot grows around the middle of what it shows; a punch-in or a face zoom keeps its own centre.
  // a closer shot grows from lower down, so that the face comes up towards the upper part of the screen
  const originY = 800 + 230 * clamp01((rhythm - 1) / 0.9);
  const shotX = rhythm > 1.001 ? Math.min(1080, Math.max(0, (shotMid * rhythm - 540) / (rhythm - 1))) : 540;
  const originX = lerp(faceX, shotX, calm * (1 - smooth(clamp01((zoomBase * cf.zoom - rhythm + 0.04) / 0.08))));
  // The spotlight follows the character it was asked for (it used to light the middle of the screen, whoever was named).
  const lit = [...scene.events].reverse().find(e => e.type === "screen" && e.name === "spotlight" && !!e.target && anchorTime(episode, tl, e.at) <= t);
  const litId = lit?.type === "screen" ? lit.target : undefined;
  const litPose = world ? poses.find(q => q.character === litId && q.visible) : undefined;
  const litX = litPose ? litPose.x - (cam ?? 0) : !world && litId ? stage.x[litId] : undefined;
  const loose = looseHeld(series, episode); // held accessories that are real things in this episode: drawn as things, not on the body
  // Emotes: a symbol beside the head for its duration (default 1.6 s; durationMs / durationLines on the event override it).
  const emotes: { key: number; name: string; p: number; x: number; y: number }[] = [];
  scene.events.forEach((e, i) => {
    if (e.type !== "emote") return;
    const T0 = anchorTime(episode, tl, e.at);
    const last = episode.voiceover[Math.max(0, Math.min(episode.voiceover.findIndex(l => l.id === e.at.line) + (e.durationLines ?? 1) - 1, episode.voiceover.length - 1))];
    const dur = e.durationMs ? e.durationMs / 1000 : e.durationLines ? Math.max(0.8, tl.lines[last.id].end - T0) : 1.6;
    if (t < T0 || t >= T0 + dur) return;
    const pose = world ? poses.find(q => q.character === e.character) : undefined;
    const actor = scene.actors.find(a => a.character === e.character);
    const sx = world ? (pose?.visible ? pose.x - (cam ?? 0) : undefined) : stage.x[e.character];
    if (sx === undefined) return;
    // a lying sleeper gets the z's over their own head (MoodBits below), not this upright-placed one
    if (e.name === "zzz" && expr[e.character] === "sleepy" && scene.events.some(o => o.type === "action" && o.character === e.character && o.name === "lie_down" && anchorTime(episode, tl, o.at) <= t)) return;
    const dir = world ? (pose?.facing === "left" ? -1 : 1) : (actor?.facing ? actor.facing === "left" : sx > 540) ? -1 : 1;
    const hh = world ? 560 : stage.height;
    emotes.push({ key: i, name: e.name, p: (t - T0) / dur, x: Math.min(980, Math.max(100, sx - dir * 165)), y: GROUND - hh * 0.96 + 10 });
  });
  // Action events (effects.ts): the latest action that has started wins; "idle" ends the one before it.
  // A pose that stays (sitting, lying, floating) also stays through a `cut` in the same place: same moment, so nobody pops back up.
  const HELD = ["sit", "fall_over", "faint", "float_up", "lie_down"];
  // Lying down on the very first word by someone who starts at the bed = already lying there when the scene opens (no tipping over on screen).
  const timeOfAction = (sc: any, e: any): number => {
    const T = anchorTime(episode, tl, e.at);
    return e.name === "lie_down" && e.at.line === sc.from && e.at.edge === "start" && !e.at.offsetMs && sc.actors.some((a: any) => a.character === e.character && a.at === "bed") ? T - 5 : T;
  };
  // Small movements by someone lying down leave them lying ("bo stretches" in bed stood him up beside it).
  const IN_BED = ["stretch", "nod", "shake_head", "tremble"];
  const actionOf = (id: string): { T0: number; name: string } | undefined => {
    for (let k = idx; k >= 0; k--) {
      const sc = episode.scenes[k];
      if (k < idx && (sc.transitionOut !== "cut" || sc.location !== scene.location)) break;
      let best: { T0: number; name: string } | undefined;
      for (const e of sc.events) {
        if (e.type !== "action" || e.character !== id) continue;
        const T0 = timeOfAction(sc, e);
        if (best?.name === "lie_down" && IN_BED.includes(e.name)) continue;
        if (T0 <= t && (!best || T0 >= best.T0)) best = { T0, name: e.name };
      }
      if (!best) continue;
      if (k === idx) return best;
      const T0 = best.T0, walked = plan.worlds.slice(k, idx + 1).some(w => w.tracks.find(tr => tr.character === id)?.segs.some(s => s.t0 > T0 && s.t0 <= t));
      return HELD.includes(best.name) && !walked ? best : undefined;
    }
    return undefined;
  };
  // Lying down, and getting up again: T0 = when they lay down, up = when they started to rise ("gets up", or a walk), dur = how long the rise takes.
  const lieOf = (id: string): { T0: number; up?: number; dur: number } | undefined => {
    let k0 = idx;
    while (k0 > 0 && episode.scenes[k0 - 1].transitionOut === "cut" && episode.scenes[k0 - 1].location === scene.location) k0--;
    const acts = episode.scenes.slice(k0, idx + 1).flatMap((sc: any) => sc.events.flatMap((e: any) => e.type === "action" && e.character === id ? [{ T0: timeOfAction(sc, e), name: e.name as string }] : [])).filter(a => a.T0 <= t).sort((a, b) => a.T0 - b.T0);
    let lie: number | undefined, up: number | undefined, dur = 0.7;
    for (const a of acts) {
      if (a.name === "lie_down") { lie = a.T0; up = undefined; }
      else if (a.name !== "idle" && !(lie !== undefined && IN_BED.includes(a.name))) lie = undefined; // another motion replaces the lying pose at once
      else if (lie !== undefined) up ??= a.T0;
    }
    if (lie === undefined) return undefined;
    const from = lie, walk = plan.worlds.slice(k0, idx + 1).flatMap(w => w.tracks.find(tr => tr.character === id)?.segs ?? []).find(s => s.t0 > from && s.t0 <= t);
    if (walk && (up === undefined || walk.t0 < up)) { up = walk.t0; dur = 0.35; } // already walking: rise quickly
    return { T0: lie, up, dur };
  };
  // where a riser was lying (they may be walking already)
  const xAt = (id: string, u: number) => sample(sw, Math.max(s0, u - 0.01), speakerAt(episode, tm, Math.max(s0, u - 0.01))).find(q => q.character === id)?.x;
  const rising = (id: string) => { const l = lieOf(id); return l?.up !== undefined && t - l.up < l.dur ? { T0: l.T0, up: l.up, u: (t - l.up) / l.dur } : undefined; };
  // getting up from a fall: "idle" right after fall_over / faint. The body swings back up instead of snapping upright.
  const standing = (id: string): { name: string; T0: number; u: number } | undefined => {
    const up = actionOf(id);
    if (up?.name !== "idle" || t - up.T0 >= 0.5) return undefined;
    const was = scene.events.flatMap(e => e.type === "action" && e.character === id ? [{ name: e.name, T0: anchorTime(episode, tl, e.at) }] : []).filter(a => a.T0 < up.T0).sort((a, b) => b.T0 - a.T0)[0];
    return was && (was.name === "fall_over" || was.name === "faint") ? { ...was, u: (t - up.T0) / 0.5 } : undefined;
  };
  const fxOf = (id: string): Fx => {
    const r = world ? rising(id) : undefined;
    if (r) return getUpFx(r.up - r.T0, r.u);
    const s = standing(id);
    if (s) { const a = actionFx(s.name, 10), k = 1 - s.u * s.u * (3 - 2 * s.u); return { ...NO_FX, rot: a.rot * k, dx: a.dx * k, dy: a.dy * k }; }
    const best = actionOf(id);
    if (!best) return NO_FX;
    // a pose (sitting, lying, fallen, a look to one side) ends for good once the character has started to walk somewhere: else they slide along in it or walk backwards
    if ((HELD.includes(best.name) || best.name.startsWith("look_")) && world && sw.tracks.find(tr => tr.character === id)?.segs.some(s => s.t0 > best.T0 && s.t0 <= t)) return NO_FX;
    return actionFx(best.name, t - best.T0);
  };
  const steady = new Map<string, number>(); // that hand's height at rest: what the camera aims at (following the gestures shook a close-up up and down)
  const hands = new Map<string, { x: number; y: number }>(); // where each character's hand is on screen (filled while drawing them)
  const middles = new Map<string, number>(); // each character's centre line on screen
  const backs = new Map<string, { x: number; y: number }>(); // just behind each character: where a hidden thing peeks out
  const grips = new Map<string, { x: number; y: number; k: number }>(); // where to draw the paw over a held thing
  const seeThrough = new Map<string, number>(); // how solid each character is (doors, poofs): what they carry fades with them
  const layerOf = new Map<string, number>(); // drawing layer of each body (who is in front): what they hold is drawn on the same one
  // A reach (0.4 s before a pick_up / put_down / give / reveal snaps): the character turns to and leans toward what they reach for.
  // k: 0 -> 1 over the 0.4 s before the snap (eased), then back to 0 over 0.3 s (the hand returns with the item). ext = how far the hand stretches forward (px), down = how far it drops (px).
  const reach = new Map<string, { dir: number; k: number; ext: number; down: number }>();
  const sm = (v: number) => { const c = clamp01(v); return c * c * (3 - 2 * c); };
  if (world) for (const o of sw.ops) {
    if (t < o.T - 0.4 || t >= o.T + 0.3) continue;
    const me = poses.find(q => q.character === o.character);
    if (!me) continue;
    const target = o.kind === "give" ? poses.find(q => q.character === o.to)?.x : o.kind === "pick_up" ? things.find(q => q.item === o.item)?.x : undefined;
    const far = target !== undefined ? Math.min(110, Math.abs(target - me.x)) : 40;
    reach.set(o.character, {
      dir: target !== undefined && target !== me.x ? (target > me.x ? 1 : -1) : me.facing === "left" ? -1 : 1,
      k: t < o.T ? sm((t - (o.T - 0.4)) / 0.4) : 1 - sm((t - o.T) / 0.3),
      ext: far, down: o.kind === "pick_up" || o.kind === "put_down" ? 55 : 0,
    });
  }
  // Fades through black: fade_black (short) and time_skip (holds longer: time passed). They are timed to END where the next scene starts, so a reaction in the pause before it is seen.
  const dark = (x?: string) => x === "fade_black" || x === "time_skip";
  const nextScene = episode.scenes[idx + 1], nextAt = nextScene ? tl.lines[nextScene.from].start : Infinity;
  const prevOut = episode.scenes[idx - 1]?.transitionOut, skip = prevOut === "time_skip";
  const outAt = nextScene ? Math.max(s1 + 0.1, nextAt - (scene.transitionOut === "time_skip" ? 0.9 : 0.7)) : s1 + 0.1;
  const fadeOut = dark(scene.transitionOut) ? clamp01((t - outAt) / 0.6) : 0;
  const fadeIn = dark(prevOut) ? 1 - clamp01((t - s0 - (skip ? 0.5 : 0)) / (skip ? 0.6 : 0.4)) : 0;
  const fade = Math.max(fadeOut, fadeIn);
  // A turn takes a few frames (the body goes thin and comes back mirrored) instead of flipping in one: average the facing over the last 0.16 s.
  const turns = new Map<string, number>();
  if (world) for (let k = 0; k <= 4; k++) {
    const u = Math.max(s0, t - k * 0.04);
    for (const p of sample(sw, u, speakerAt(episode, tm, u))) turns.set(p.character, (turns.get(p.character) ?? 0) + (p.facing === "left" ? -0.2 : 0.2));
  }
  // Cover transitions (transitions.ts): pop_wipe, slide_*, whip_pan, zoom_through, fade_white, star_wipe, flip_card. `tc` moves the picture itself, `tr` draws the cover.
  const tr = transitionAt(scene.transitionOut, prevOut, t, s0, nextAt, !nextScene);
  const tc = tr ? transitionContent(tr.name, tr.u) : undefined;
  const blurPx = Math.max(cf.blur, tc?.blur ?? 0);
  const pictureFilter = [sf.filter, blurPx > 0.3 ? `blur(${blurPx.toFixed(1)}px)` : ""].filter(Boolean).join(" ") || undefined;
  const labelOp = idx === 0 ? 0 : !world ? 1 : cp.establishing ? 1 - clamp01((t - s0 - 1.6) / 0.8) : 0; // place name only while the first-visit pan teaches the place

  // whoever stands in front of an occupied bed eases a step to the left, so the sleeper can be seen (done here: body, name tag and bubble all follow)
  if (world && loc.backdrop === "home_living") {
    // 0..1: how much the bed is taken. When the sleeper walks off, it drains over 0.6 s, so friends drift back instead of jumping
    const bedK = Math.max(0, ...poses.map(q => {
      const l = q.visible ? lieOf(q.character) : undefined;
      if (!l) return 0;
      const x = l.up === undefined ? q.x : xAt(q.character, l.up);
      if (x === undefined || Math.abs(x - 1950) >= 140) return 0;
      if (l.up === undefined) return Math.min(1, -fxOf(q.character).rot / 90);
      // after "gets up" the friends stay back (moving home would cover the riser) until that one walks off; then they drift home
      const up = l.up, off = l.dur > 0.5 ? sw.tracks.find(tr => tr.character === q.character)?.segs.find(g => g.t0 >= up && g.t0 <= t)?.t0 : up;
      return off === undefined ? 1 : 1 - sm((t - off) / 0.6);
    }));
    // each friend gets their own place (1450, 1220, ...), keeping their left-to-right order
    if (bedK > 0) poses.filter(q => q.visible && q.x > 1450 - 230 && !lieOf(q.character)).sort((a, b) => b.x - a.x).forEach((q, n) => { q.x += (Math.min(q.x, 1450 - n * 230) - q.x) * bedK; });
  }
  // Every body gets its own layer, even two who set off together: a thing shares its holder's layer, so whoever is in front covers both.
  // Three heads of ~315 px in a 1080 frame touch each other, so a scene with three friends draws them a little smaller (one size for the whole scene: nobody grows or shrinks mid-scene).
  const rankOf = new Map([...poses].sort((a, b) => a.depth - b.depth).map((p, i) => [p.character, i]));
  // the time-of-day tint goes on each body: one tint around all of them made a single flat layer, and held things were painted over passers-by
  const grade = CHAR_GRADE[scene.timeOfDay] ? "url(#chargrade)" : undefined;
  const worldBits = poses.map((p, i) => {
    const c = series.cast.find(c => c.id === p.character);
    const sx = p.x - (cam ?? 0);
    if (!c || !p.visible || sx < -450 || sx > 1530) return null;
    const h = 560, w = h * 0.8, feet = h * 0.96;
    const talking = line.speaker === c.id && t < tl.lines[line.id].end;
    const ph = clamp01(p.phase), ease = ph * ph * (3 - 2 * ph);
    let op = 1, sc = trio, dy = 0, sy = 1, shade = 1, puff = -1, mound = -1, clip = false;
    if (p.appear === "door" || p.appear === "window") { op = clamp01(ph / 0.25); sc = trio * (0.85 + 0.15 * op); }
    else if (p.appear === "poof") { sc = trio * ease; shade = ease; puff = ph; }
    else if (p.appear === "drop") { dy = -1500 * (1 - ph * ph); shade = ph * ph; }
    else if (p.appear === "dig") { dy = (1 - ease) * h * 0.95; shade = ease; mound = ph; clip = true; }
    if (p.leave === "poof") { sc = trio * (1 - ease); shade = 1 - ease; puff = ph; }
    else if (p.leave === "zoom_up") { dy = -ph * ph * 2400; sy = 1 + 0.2 * ph; shade = 1 - ph; }
    else if (p.leave === "dig") { dy = ease * h * 0.95; shade = 1 - ease; mound = ph; clip = true; }
    else if (p.leave === "door") { const k = clamp01((ph - 0.7) / 0.3); op = 1 - k; sc = trio * (1 - 0.15 * k); shade = 1 - k; } // steps into the doorway: the reverse of coming out of it
    // walking past someone: a small step toward the viewer, so it reads as passing in front, not through
    const front = Math.max(0, p.pass), near = 28 * front;
    sc *= 1 + 0.04 * front;
    const [rate, amp, lean] = GAIT[p.how] ?? GAIT.idle;
    const step = Math.sin(f * rate + i * 1.3), bounce = Math.abs(step) * amp;
    const rc = reach.get(p.character);
    let afx = fxOf(p.character);
    // a hug or a high five turns to the partner (else the nearest neighbour) and closes (or opens) the gap: 320 px for a hug (closer, and one face covered the other), 390 px so two raised hands meet
    const paired = actionOf(p.character)?.name, gapWant = paired === "hug" ? 320 : paired === "high_five" ? 390 : paired === "pat" || paired === "hold_hands" ? 325 : 0;
    let meet: number | undefined; // between the two, for PairFx (only one of the pair draws it)
    if (!rc && gapWant) {
      const rank = (q: { character: string; x: number }) => (actionOf(q.character)?.name === paired ? 0 : 10000) + Math.abs(q.x - p.x);
      const other = poses.filter(q => q.character !== p.character && q.visible && Math.abs(q.x - p.x) <= 460).sort((a, b) => rank(a) - rank(b))[0];
      const k = afx.dx / 34; // 0..1, the pose's own ease in and out
      if (other) afx = { ...afx, face: other.x > p.x ? 1 : -1, dx: k * (Math.abs(other.x - p.x) - gapWant) / 2 };
      if (other && (p.x < other.x || actionOf(other.character)?.name !== paired)) meet = (p.x + other.x) / 2 - (cam ?? 0);
    }
    // covering the mouth with something in the hand would put the thing over the face: that hand stays down
    if ((paired === "cover_mouth" || paired === "cover_eyes") && things.some(q => q.holder === p.character && q.shown)) afx = { ...afx, rdx: 0, rdy: 0 };
    // someone lying down keeps the side they fell to: turning to whoever talks next flipped the whole body across the floor
    let flat: number | undefined;
    const up = world ? rising(p.character) : undefined;
    const down = up ? { T0: up.T0, name: "lie_down" } : standing(p.character) ?? actionOf(p.character);
    if (world && !rc && afx.rot !== 0 && down && ["lie_down", "fall_over", "faint"].includes(down.name)) {
      const u = Math.max(s0, down.T0 + 0.01), was = sample(sw, u, speakerAt(episode, tm, u)).find(q => q.character === p.character);
      if (was) flat = was.facing === "left" ? -1 : 1;
      // a fall goes head-first AWAY from a friend beside them (never onto them). Alone: the way they face, unless the head would leave the picture.
      if (flat !== undefined && down.name !== "lie_down") {
        const then = sample(sw, u, speakerAt(episode, tm, u)), me = then.find(q => q.character === p.character)!, x = me.x - camX(cp, down.T0 + 1);
        const near = then.filter(q => q !== me && q.visible && Math.abs(q.x - me.x) <= 460).sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x))[0];
        if (near) flat = near.x > me.x ? 1 : -1;
        else if (x - flat * 330 < 0 || x - flat * 330 > 1080) flat = -flat;
        const head = x - flat * 420, over = head < 240 ? 240 - head : head > 840 ? 840 - head : 0; // a head is about 150 to each side: the body slides in until all of it shows
        afx = { ...afx, dx: afx.dx + Math.max(-190, Math.min(190, over)) * flat * Math.min(1, -afx.rot / 90) };
      }
    }
    // in bed (2026-12-27): propped up on the pillow. Laid flat like on the floor, the body was bigger than the bed and hid it: it read as lying on the floor. The cover only shows when tucked in.
    const inBed = world && down?.name === "lie_down" && Math.abs((up ? xAt(p.character, up.up) ?? p.x : p.x) - 1950) < 140 && loc.backdrop === "home_living";
    const abed = inBed ? clamp01(-afx.rot / 90) : 0; // 0..1: how far into bed
    if (inBed) { flat = -1; afx = { ...afx, rot: -15 * abed, dx: 20 * abed, dy: -100 * abed }; sc *= 1 - 0.12 * abed; }
    // LOOK INTO THE PICTURE (creator 2027-01-02): on the left half facing left, or on the right half facing right, reads as disorienting.
    // It happened when the friend they turned to was left out of the shot. Someone visible on that side may still be looked at.
    const screenX = (x: number) => originX + (x - (cam ?? 0) - originX) * zoom + cf.ox, myX = screenX(p.x);
    const inward = !world || p.how !== "idle" || rc || flat !== undefined || afx.face !== undefined ? 0 : myX < 500 ? 1 : myX > 580 ? -1 : 0;
    const turnIn = inward !== 0 && !poses.some(q => { const x = screenX(q.x); return q !== p && q.visible && x > 0 && x < 1080 && (inward > 0 ? x < myX : x > myX); });
    const dir = turnIn ? inward : rc ? rc.dir : flat ?? afx.face ?? (p.facing === "left" ? -1 : 1);
    // the feeling shows in the whole body: a sleeper breathes slowly and nods, sad hangs the head, scared quivers, excited can't stand still
    // ASLEEP is more than a sleepy face (tired, yawning, bored keep their eyes heavy but stay upright, no z's): lying down, or "falls asleep" / "zzz" since the last other face.
    const mood = expr[p.character];
    const lastAt = (hit: (e: EpisodeT["scenes"][number]["events"][number]) => boolean) => Math.max(-1, ...scene.events.filter(e => hit(e)).map(e => anchorTime(episode, tl, e.at)).filter(x => x <= t));
    const dozed = lastAt(e => e.type === "emote" && e.character === p.character && e.name === "zzz");
    const sleepy = mood === "sleepy" && (down?.name === "lie_down" || (dozed >= 0 && dozed >= lastAt(e => e.type === "expression" && e.character === p.character && e.value !== "sleepy")));
    const free = !rate && !rc && afx.rot === 0 && afx.dy === 0 && afx.sy === 1; // not walking, reaching, jumping, sitting or lying
    const droop = !free ? 0 : sleepy ? 8 : mood === "sad" || mood === "cry" ? 6 : mood === "shy" ? 7 + Math.sin(f / 11 + i) * 3 : 0;
    const perk = !free || talking ? 0 : mood === "excited" ? Math.abs(Math.sin(f / 5 + i)) * 10 : mood === "laugh" ? Math.abs(Math.sin(f / 2.5 + i)) * 5 : 0; // laughing jiggles
    const quiver = !free ? 0 : mood === "scared" ? Math.sin(f * 2.1 + i) * 2.5 : mood === "love" ? Math.sin(f / 16 + i) * 7 : 0; // love sways
    const blinkAt = (f + i * 37 + 20) % 105, // +20: nobody has their eyes shut on the first frame (it is the thumbnail)
       blinking = blinkAt < 4 || (blinkAt >= 8 && blinkAt < 11 && Math.floor((f + i * 37 + 20) / 105) % 3 === 0); // every third time a double blink
    const breathe = Math.sin(f / (sleepy ? 26 : 14) + i * 2) * (sleepy ? 0.028 : 0.015), bob = talking ? Math.sin(f / 3) : 0;
    const tick = (f + i * 53) % 131, flick = !talking && tick < 12 ? Math.sin(tick / 12 * Math.PI * 2) * 10 : 0; // a quiet character flicks one ear now and then
    const said0 = tl.lines[line.id], age = t - said0.start, len = said0.end - said0.start;
    const act = !free || afx.calm || sleepy || age < 0 || !series.cast.some(x => x.id === line.speaker) ? undefined
      : line.speaker === c.id ? (age < len ? speakerAct(line.text, age, len) : undefined) : listenerAct(line.text, age, len, series.cast.filter(x => x.id !== line.speaker).findIndex(x => x.id === c.id));
    const shadowW = w * 0.7 * Math.max(0, shade) * (1 - bounce / 200);
    // Hands (viewBox units of the rig, forward = +x): swing while travelling, a small gesture while talking, a slow float when idle, a reach toward an item.
    const U = 1.12, sway = rate ? step : 0, still = !rate;
    let rdx = sway * HAND.swing, rdy = -Math.abs(sway) * HAND.lift, ldx = -sway * HAND.swing, ldy = -Math.abs(sway) * HAND.lift;
    if (still) { rdy += Math.sin(f / 14 + i * 2) * HAND.idle; ldy += Math.sin(f / 14 + i * 2 + 1) * HAND.idle; }
    if (still && talking && !afx.calm) { rdx += HAND.talkOut; rdy -= HAND.talkUp * Math.abs(Math.sin(f / 9)); ldy -= HAND.talkUpL * Math.abs(Math.sin(f / 9 + 1)); }
    if (rc) { rdx += rc.ext * rc.k / U; rdy += rc.down * rc.k / U; }
    if (act) { rdx += act.rdx; rdy += act.rdy; ldy += act.ldy; }
    rdx += afx.rdx; rdy += afx.rdy; ldx += afx.ldx; ldy += afx.ldy;
    // hiding something: both hands go round behind, taking it along
    const tuck = Math.max(0, ...things.filter(q => q.holder === p.character).map(q => tuckAt(marks, q.item, t)));
    rdx = lerp(rdx, -118, tuck); rdy = lerp(rdy, 14, tuck); ldx = lerp(ldx, -14, tuck); ldy = lerp(ldy, 10, tuck);
    // Where the right hand really is on screen (the rig has it at 255,402 of a 400x500 box drawn at 1.12x, pivot = the feet), so held items sit IN the hand.
    const lean2 = step * lean * dir + (rc ? dir * rc.k * 12 : 0) + afx.rot * dir, shift = (rc ? dir * rc.k * 24 : 0) + afx.dx * dir + quiver, lift = dy - bounce - perk + afx.dy + near + (act?.lift ?? 0);
    const facing = turnIn ? dir : turns.get(p.character) ?? dir;
    // half way up, turn smoothly from the side they lay on to the way they face now
    const turnDir = up && !rc ? dir + (facing - dir) * sm(up.u * 5 - 4) : rc || afx.face !== undefined || flat !== undefined ? dir : facing; // -1..1: in between = half way through a turn
    const bodyDir = (Math.sign(turnDir) || dir) * Math.max(0.88, Math.abs(turnDir)); // never squeezed (0.6 showed a thin, odd face): a turning body stays readable in any single frame
    const th = lean2 * Math.PI / 180;
    const vx = dir * sc * (255 + rdx - 200) * U, vy = (402 + rdy) * U * sc * sy - feet * sc * sy;
    hands.set(p.character, {
      x: sx + shift + vx * Math.cos(th) - vy * Math.sin(th),
      y: GROUND + lift + vx * Math.sin(th) + vy * Math.cos(th),
    });
    // in bed, whatever was in the hand rests on the floor at the foot of the bed, not on top of the blanket
    const hand = hands.get(p.character)!;
    steady.set(p.character, lerp(GROUND + (402 * U - feet) * sc, GROUND - 36, abed));
    if (abed > 0) hands.set(p.character, { x: lerp(hand.x, sx - 430, abed), y: lerp(hand.y, GROUND - 36, abed) });
    seeThrough.set(p.character, Math.min(op, shade));
    if (abed === 0) grips.set(p.character, { x: hands.get(p.character)!.x, y: hands.get(p.character)!.y, k: U * sc }); // not in bed: there the thing rests on the floor
    layerOf.set(p.character, paired === "pat" ? 5 : rankOf.get(p.character)!); // the patting paw is in front of the friend's head
    middles.set(p.character, sx + shift);
    backs.set(p.character, { x: sx + shift - dir * 102 * sc, y: GROUND - 108 + lift }); // half of the thing peeks out past the hip (tuned on stills)
    const acc = c.accessories as Record<string, string>;
    const worn: Record<string, string> = { ...(loose.get(acc.held) === c.id ? Object.fromEntries(Object.entries(acc).filter(([slot]) => slot !== "held")) : acc) };
    // what was put on or taken off so far (it stays for the rest of the video); a blanket lasts for its scene
    let covered = false;
    for (const sc2 of episode.scenes.slice(0, idx + 1)) for (const e of sc2.events) {
      if (e.type !== "wear" || e.character !== p.character || anchorTime(episode, tl, e.at) > t) continue;
      if (e.slot === "blanket") covered ||= sc2 === scene;
      else if (e.item) worn[e.slot] = e.item; else delete worn[e.slot];
    }
    // busy hands: the tool is in the right paw while the work lasts
    const doing = actionOf(p.character), tool = doing ? TOOLS[doing.name] : undefined;
    if (tool && t >= doing!.T0 && t - doing!.T0 < 2.4) worn.held = tool;
    // a changed face gets a quick stretch (bigger for a big feeling), and a landing from above gets a squash: the reaction is felt, not only drawn
    let pop = 0;
    for (const e of scene.events) {
      if (e.type !== "expression" || e.character !== p.character) continue;
      const u = (t - anchorTime(episode, tl, e.at)) / 0.28;
      if (u > 0 && u < 1) pop = Math.sin(Math.PI * u) * (/surprised|excited|scared|angry|laugh/.test(e.value) ? 0.1 : 0.05);
    }
    if (p.appear === "drop" && ph > 0.8) pop = -0.16 * Math.sin(Math.PI * (ph - 0.8) / 0.2);
    const body = (
      <div data-who={c.id} style={{ position: "absolute", left: sx - w / 2, top: GROUND - feet + 0, width: w, height: h, opacity: op,
        transformOrigin: `50% ${feet}px`,
        transform: `translate(${shift}px, ${lift}px) rotate(${lean2}deg) scale(${bodyDir * sc * afx.sx * (1 - pop * 0.7)}, ${sc * sy * afx.sy * (1 + pop)})`, zIndex: layerOf.get(p.character), filter: grade }}>
        <Character species={c.species as CharacterProps["species"]} colors={c.colors as CharacterProps["colors"]} accessories={worn as CharacterProps["accessories"]}
          expression={(expr[p.character] ?? "neutral") as CharacterProps["expression"]}
          mouth={afx.mouth ?? (talking ? FLAP[Math.floor(f / 3) % FLAP.length] : "auto")}
          blink={blinking || sleepy}
          pose={{ squashX: 1 - breathe, squashY: 1 + breathe, headRot: bob * 3 + afx.head + droop + (act?.head ?? 0), gaze: act?.gaze, earLRot: bob * 4, earRRot: bob * -4 + flick, handRDx: rdx, handRDy: rdy, handLDx: ldx, handLDy: ldy, handsBack: tuck > 0.5 }} />
      </div>
    );
    return {
      key: p.character,
      shadow: <div style={{ position: "absolute", left: sx - shadowW / 2, top: GROUND - 20 + near, width: shadowW, height: 40, borderRadius: "50%", background: "rgba(60,40,30,0.22)", opacity: op }} />,
      // digging: only the part above the ground is visible, so clip at the ground line
      body: clip ? <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: GROUND, overflow: "hidden" }}>{body}</div> : body,
      fx: (
        <Fragment>
          {mood !== undefined && mood in BITS && (mood !== "sleepy" || sleepy) && p.visible && !rc && p.appear === "none" && p.leave === "none" && !scene.events.some(e => !(mood === "sleepy" && down?.name === "lie_down") && e.type === "emote" && e.character === p.character && e.name === BITS[mood] && t - anchorTime(episode, tl, e.at) >= 0 && t - anchorTime(episode, tl, e.at) < (durOf(e, anchorTime(episode, tl, e.at)) ?? 1.6)) &&
            <MoodBits mood={mood} x={sx + shift + Math.sin(th) * feet * sc * 0.7 + dir * 60 * sc - (inBed ? 150 : 0)} y={GROUND + lift - Math.cos(th) * feet * sc * sy * afx.sy * 0.7 - (afx.rot === 0 ? 30 : 130) + (inBed ? 90 : 0)} side={dir} f={f + i * 17} />}
          {inBed && covered && <BedCover left={sx - p.x + 1800} top={GROUND - 195 + Math.round((1 - abed) * 40)} breathe={breathe} opacity={clamp01(abed * 3 - 1) * (up ? clamp01(1 - up.u * 3) : 1)} z={layerOf.get(p.character)} grade={grade} />}
          {!inBed && covered && down?.name === "lie_down" && afx.rot !== 0 && (
            // tucked in: a little blanket lying over the body, rising and falling with the breath
            <Blanket cx={sx + shift + (dir < 0 ? 30 : -30)} bottom={GROUND + 4} headSide={dir > 0 ? -1 : 1} breathe={breathe} z={layerOf.get(p.character)} grade={grade}
              opacity={clamp01(-afx.rot / 90 * 3 - 2) * (up ? clamp01(1 - up.u * 3) : 1)} />
          )}
          {(doing?.name === "stir" || doing?.name === "draw") && t >= doing.T0 && t - doing.T0 < 2.4 &&
            <WorkProp name={doing.name} x={sx + shift + dir * 135} z={6} grade={grade} />}
          {meet !== undefined && paired && <PairFx name={paired} x={meet} age={t - (actionOf(p.character)?.T0 ?? t)} />}
          {puff >= 0 && puff < 1 && <Puff x={sx} y={GROUND - h * 0.4} p={puff} />}
          {(p.how === "run" || p.how === "hop") && p.appear === "none" && p.leave === "none" && <Dust x={sx} p={((f + i * 5) % 10) / 10} dir={dir} />}
          {p.appear === "drop" && ph > 0.8 && ph < 1 && <Dust x={sx} p={(ph - 0.8) / 0.2} dir={0} />}
          {mound >= 0 && mound < 1 && <div style={{ position: "absolute", left: sx - w * 0.3, top: GROUND - 22, width: w * 0.6, height: 44, borderRadius: "50%", background: "#8a5a3c", opacity: Math.sin(Math.PI * mound) }} />}
        </Fragment>
      ),
    };
  });

  const cg = CHAR_GRADE[scene.timeOfDay];
  // Name above every head (creator 2026-12-22). Screen position before the camera zoom: [x, top of the tag].
  const tags: { id: string; x: number; y: number; op: number }[] = world
    ? poses.flatMap(p => {
        const x = p.x - (cam ?? 0);
        return p.visible && x > 0 && x < 1080 && p.appear === "none" && p.leave === "none" ? [{ id: p.character, x, y: GROUND - 560 * 0.96 * trio - 56 - 60 * Math.max(0, -p.pass), op: 1 }] : []; // the one being passed lifts their name out of the way
      })
    : scene.actors.map(a => ({ id: a.character, x: stage.x[a.character], y: GROUND - stage.height * 0.96 - 56, op: 1 }));
  const nameOf = (id: string) => series.cast.find(c => c.id === id)?.displayName ?? id;
  const colorOf = (id: string): string => (PALETTE as any)[series.cast.find(c => c.id === id)?.colors.main ?? ""]?.base ?? "#fff6d8";
  // A cast member talks in a speech box; the narrator stays as plain on-screen text.
  // The last line stays up until the video ends, so a slow reader can finish it.
  const stillUp = line.id === episode.voiceover[episode.voiceover.length - 1]!.id || t <= tl.lines[line.id].end + 0.3;
  const talker = !end && stillUp && series.cast.some(c => c.id === line.speaker) ? line.speaker : undefined;
  const tag = tags.find(g => g.id === talker);
  // Under an open umbrella the tags leave, once the opening two lines have named everyone (creator 2026-12-30). The bubble then carries the name.
  const brolly = things.find(q => q.item === "umbrella" && q.shown && q.holder), brollyAt = brolly && seenAs("umbrella").open ? middles.get(brolly.holder!) : undefined;
  const second = episode.voiceover[Math.min(1, episode.voiceover.length - 1)]!.id, known = clamp01((t - tl.lines[second].end) / 0.5);
  const covered = (x: number) => (brollyAt !== undefined && Math.abs(x - brollyAt) < 340 ? known : 0);
  // While a character talks, the other name tags fade to half, so the viewer sees who it is (creator 2026-12-27). Nobody (or the narrator) talking: all full.
  const voice = (id: string) => Math.max(0, ...episode.voiceover.filter(l => l.speaker === id).map(l => clamp01(Math.min((t - tl.lines[l.id].start) / 0.15, (tl.lines[l.id].end + 0.2 - t) / 0.15))));
  // The opening title has the top to itself: name tags wait until it is gone (title + caption + tags + place name were four things to read at once).
  const titled = idx !== 0 ? 0 : Math.max(0, ...scene.onScreenText.map(o => { const T0 = anchorTime(episode, tl, o.at); return o.style === "title" && T0 < 0.05 ? T0 + (durOf(o, T0) ?? 2.2) : 0; }));
  const tagsIn = clamp01((t - titled) / 0.3);
  const loud = new Map(tags.map(g => [g.id, voice(g.id)]));
  const nameDim = (id: string) => 1 - 0.5 * Math.max(0, Math.max(0, ...[...loud].filter(([other]) => other !== id).map(([, v]) => v)) - (loud.get(id) ?? 0));
  // the speech bubble springs up from the speaker on every new line (not on the very first frame: that one is what a scroller sees)
  const lineAge = t - tl.lines[line.id].start, popK = tl.lines[line.id].start > 0.05 ? clamp01(lineAge / 0.2) : 1;
  const bubblePop = 0.7 + 0.3 * popK + 0.09 * Math.sin(Math.PI * popK);
  const BUBBLE_W = Math.min(720, Math.max(340, line.text.length * 29 + 100));
  const headX = tag ? originX + (tag.x - originX) * zoom + cf.ox : 540;
  const headY = tag ? originY + (tag.y - originY) * zoom + cf.oy : 640;
  const bubbleLeft = Math.min(960 - BUBBLE_W, Math.max(120, headX - BUBBLE_W / 2));
  const bubbleBottom = Math.max(560, headY - 34);
  // A name tag the speech bubble would half cover is hidden (it poked out from under the box). The bubble's height is an estimate on the generous side.
  const underBubble = (g: { x: number; y: number }) => {
    if (!talker) return false;
    const h = Math.ceil(line.text.length / ((BUBBLE_W - 72) / 28)) * 64 + 56;
    const top = held ? 370 : bubbleBottom - h, left = held ? 540 - BUBBLE_W / 2 : bubbleLeft;
    const x = originX + (g.x - originX) * zoom + cf.ox, y = originY + (Math.max(g.y, originY + (NAME_TOP - originY - cf.oy) / zoom) - originY) * zoom + cf.oy;
    return x + 70 * zoom > left && x - 70 * zoom < left + BUBBLE_W && y + 56 * zoom > top && y < (held ? top + h : bubbleBottom) - 4;
  };
  const look = (w: (typeof tl.words)[number]) => {
    // emphasis (episode.emphasis): the word is bigger / coloured / shaking while it is on screen
    const nw = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
    const occ = tl.words.filter(x => x.line === w.line && x.index <= w.index && nw(x.text) === nw(w.text)).length;
    const em = episode.emphasis.find(e => e.line === w.line && nw(e.word) === nw(w.text) && (e.occurrence ?? 1) === occ);
    const big = !!em && (em.style === "red_big" || em.style === "yellow_big");
    const move = em?.style === "shake_word" ? `translate(${Math.sin(f * 1.7) * 5}px, ${Math.cos(f * 2.3) * 4}px)` : em?.style === "wobble" ? `rotate(${Math.sin(f / 3) * 6}deg)` : undefined;
    return { em, big, move };
  };
  // LAYERS: a thing in a hand is on its holder's layer, so whoever passes in front covers both (never in between the two).
  // A thing on the ground is on top, except while somebody walks right over it (not to or from it): then it is under that walker.
  const walkerOver = (q: ThingPose): number | undefined => {
    if (q.holder || q.x === undefined) return undefined;
    const x = q.x + fan(q)[0];
    const over = poses.filter(p => p.visible && sw.tracks.find(tr => tr.character === p.character)?.segs.some(g => g.t0 <= t && t < g.t1 && (x - g.x0) * (x - g.x1) < 0 && Math.min(Math.abs(x - g.x0), Math.abs(x - g.x1)) > 200));
    return over.length ? Math.min(...over.map(p => layerOf.get(p.character) ?? 4)) : undefined;
  };
  // on the floor = the front-most body's layer, and earlier in the page than held things: a cup on the floor never covers the candle in the hand
  const topLayer = Math.max(0, ...layerOf.values());
  const layer = (q: ThingPose): number => (q.holder ? layerOf.get(q.holder) ?? topLayer : walkerOver(q) ?? topLayer);
  const thingXY = (q: ThingPose) => q.holder ? hands.get(q.holder) : q.x !== undefined ? { x: q.x - (cam ?? 0), y: GROUND - 36 } : undefined;
  const tucking = (q: ThingPose) => (q.holder ? tuckAt(marks, q.item, t) : 0);
  const tucked = (q: ThingPose) => tucking(q) > 0.5; // past half way it is drawn behind the body
  const onWay = (q: ThingPose, hand: { x: number; y: number }) => { const b = backs.get(q.holder ?? ""), k = tucking(q); return b && k ? { x: lerp(hand.x, b.x, k), y: lerp(hand.y, b.y, k) } : hand; };
  // Where a lying thing rests beside its spot was decided when it landed (world.ts placeThings), so it never slides.
  // A small thing that lies at the same spot as its base (SITS_ON) is drawn ON the base; if the base is taken, it drops to the floor.
  const baseOf = (q: ThingPose): ThingPose | undefined => q.holder || q.x === undefined || !SITS_ON[q.item] ? undefined : things.find(n => n !== q && n.shown && !n.holder && n.x !== undefined && Math.abs(n.x - q.x!) < 500 && SITS_ON[q.item][n.item]);
  // [sideways px, up px] of a thing
  const fan = (q: ThingPose): [number, number] => {
    if (q.holder || q.x === undefined) return [0, 0];
    const b = baseOf(q);
    if (!b) return [q.dx ?? 0, 0];
    const [dx, dy] = SITS_ON[q.item][b.item];
    return [b.x! - q.x! + (b.dx ?? 0) + dx * 0.95, -dy * 0.95 * sizeAt(marks, b.item, t)];
  };
  // What lies where somebody has fallen or is lying is UNDER them, not painted across their face.
  const downed = poses.filter(p => ["lie_down", "fall_over", "faint"].includes((standing(p.character) ?? actionOf(p.character))?.name ?? "")).map(p => p.x);
  const under = (q: ThingPose) => !q.holder && q.x !== undefined && downed.some(x => Math.abs(q.x! + fan(q)[0] - x) < 430);
  // closeup events: the camera pushes in on the thing where it is (hand or floor). Several close together are ONE move: in, glide, out (zoom.ts).
  // A thing that is not in the picture yet (about to be handed over) is aimed at where it will appear; one that never does, at whoever spoke.
  let shot: { x: number; y: number; k: number; own: number; item: string; count: number; aimX: number; aimY: number; most: number } | undefined;
  if (!end) {
    const cues: { t0: number; len: number; item: string; count: number; line: string }[] = scene.events.flatMap(e => { if (e.type !== "closeup" || tooFar(e)) return []; const T0 = anchorTime(episode, tl, e.at); return [{ t0: T0, len: Math.max(2.8, durOf(e, T0) ?? 2), item: e.item, count: e.count ?? 1, line: e.at.line }]; });
    const from = episode.voiceover.findIndex(l => l.id === scene.from), to = episode.voiceover.findIndex(l => l.id === scene.to);
    // who is talking, and how much it counts right now
    const talk = episode.voiceover.slice(from, to + 1).flatMap(l => {
      const p = poses.find(q => q.character === l.speaker && q.visible), w = p && tl.lines[l.id] ? lineWeight(t, tl.lines[l.id].start, tl.lines[l.id].end) : 0;
      return p && w > 0 ? [{ x: p.x - (cam ?? 0), w, who: p.character }] : [];
    });
    const overhead = (c: (typeof cues)[number]) => c.item === "umbrella" && things.some(z => z.item === c.item && z.shown && z.holder) && seenAs(c.item).open === true;
    const pointOf = (c: (typeof cues)[number]) => {
      let q = things.find(z => z.item === c.item && z.shown);
      for (let u = Math.max(t, c.t0); !q && world && u <= c.t0 + c.len; u += 0.1) q = sampleThings(sw, u).find(z => z.item === c.item && z.shown);
      const at = q && thingXY(q);
      // an open umbrella is over the holder's head, far above the hand: aim between, or the close-up cuts the canopy off
      if (q && at) return { x: at.x + fan(q)[0], y: ((q.holder && steady.get(q.holder)) || at.y) - fan(q)[1] - (overhead(c) ? 300 : 0) };
      const me = poses.find(p => p.character === episode.voiceover.find(l => l.id === c.line)?.speaker && p.visible);
      return me ? { x: me.x - (cam ?? 0), y: GROUND - 300 } : { x: 540, y: 960 };
    };
    // The window stops at the picture's edges, so the plain close-up on a thing can leave a face half in it. Only THEN is another
    // framing looked for (zoom.ts cleanFrame). Judged on the frame being drawn.
    const clean = (c: (typeof cues)[number], at: number, u: number) => { // at = where the thing is DRAWN (a held thing is off to one side of its holder)
      if (!world) return undefined;
      const holder = sampleThings(sw, t).find(z => z.item === c.item && z.shown)?.holder;
      const speaker = episode.voiceover.find(l => l.id === c.line)?.speaker, base = overhead(c) ? 0.3 : c.count > 1 ? 0.6 : 0.9, wide = c.count > 1 || overhead(c);
      const all = u === t ? poses : sample(sw, u, speakerAt(episode, tm, u));
      const moved = (all.find(p => p.character === holder)?.x ?? 0) - (poses.find(p => p.character === holder)?.x ?? 0); // a held thing travels
      const faces = all.filter(p => p.visible).map(p => ({ d: p.x - (cam ?? 0) - at - moved, half: p.lies ? 300 : 165 * trio, need: p.character === holder || p.character === speaker || p.character === speakerAt(episode, tm, u) }));
      if (!slices(faces, -at, 1080 - at, base)) return undefined;
      return cleanFrame(faces, wide ? 210 : 100, -at, 1080 - at, base, overhead(c) ? 0.1 : 0.3, wide ? base : 1.5);
    };
    // A close-up never pushes the one who is TALKING out of the picture: aim between the two and push in less. Eases into the full close-up after the words.
    const move = closeupAt(cues, t, (c): Aim | undefined => {
      const point = pointOf(c), base = overhead(c) ? 0.3 : c.count > 1 ? 0.6 : 0.9;
      if (point.x < 0 || point.x > 1080) return undefined; // the thing is outside the picture: no close-up can show it, stay on the speaker
      let x = point.x, y = point.y, most = base;
      // A friend next to the thing (lying there, or in someone else's hand) is never sliced by the frame edge: the close-up widens to take them in.
      const holder = things.find(z => z.item === c.item && z.shown)?.holder;
      // A pile is wide, so there the FARTHEST friend near it sets the width; one thing: the nearest.
      const near = overhead(c) ? [] : poses.filter(p => p.visible && p.character !== holder).map(p => ({ d: p.x - (cam ?? 0) - point.x, lies: !!p.lies })).filter(q => Math.abs(q.d) < 520).sort((a, b) => Math.abs(a.d) - Math.abs(b.d));
      const beside = c.count > 1 ? near[near.length - 1] : near[0];
      if (beside) {
        // someone stretched out reaches much further than someone standing, and can be cut even when centred on the thing
        const apart = Math.abs(beside.d), side = beside.d < 0 ? -1 : 1, reach = beside.lies ? 320 : 175;
        const w = (beside.lies ? 1 : clamp01((apart - 120) / 80)) * clamp01((520 - apart) / 80);
        const held = poses.find(p => p.character === holder && p.visible);
        const pile = c.count > 1 ? 210 : 90;
        const other = held ? Math.max(pile, 175 - side * (held.x - (cam ?? 0) - point.x)) : pile; // room on the far side of the thing: for it, or for who holds it
        x = lerp(x, point.x + side * (apart + reach - other) / 2, w);
        most = lerp(most, Math.min(base, Math.max(0, 540 / ((apart + reach + other) / 2 + 20) - 1)), w);
      }
      // Height is set once, by whose line asked for the close-up: following each new line tilted a held picture up and down.
      const asker = poses.find(p => p.visible && p.character === episode.voiceover.find(l => l.id === c.line)?.speaker);
      if (asker) y = lerp(y, (point.y + GROUND - 300) / 2, clamp01((Math.abs(point.x - (asker.x - (cam ?? 0))) - 60) / 120));
      for (const s of talk) {
        const apart = Math.abs(point.x - s.x), w = s.w * clamp01((apart - 60) / 120); // full by 180: from about 155 the talker's face was cut at full zoom
        x = lerp(x, (point.x + s.x) / 2, w);
        most = lerp(most, Math.min(base, Math.max(0, 540 / (apart / 2 + 140) - 1)), w);
      }
      // A SECOND friend left half in the picture at the edge: push in a little more, so they are out of it cleanly (the hook showed half a face).
      if (c.count <= 1 && !overhead(c)) for (const p of poses) {
        if (!p.visible || p.character === holder || p.character === episode.voiceover.find(l => l.id === c.line)?.speaker) continue; // never push the talker out (an off-picture thing did: the opening cut to a listener)
        const d = Math.abs(p.x - (cam ?? 0) - x), half = 540 / (1 + most), tighter = d > 185 ? 540 / (d - 165) - 1 : 0;
        const says = Math.max(0, ...talk.filter(s => s.who === p.character).map(s => s.w)); // talking NOW counts too, not only whoever asked for the close-up
        if (d - 165 < half && d + 150 > half && tighter > most && tighter <= 1.4) most = lerp(tighter, most, says);
      }
      // averaged over a second, so the framing glides when friends move instead of jumping
      const around = [-0.4, -0.2, 0, 0.2, 0.4].map(o => { const f = clean(c, point.x, o ? t + o : t); return f ? { x: point.x + f.dx, most: f.most } : { x, most }; });
      x = around.reduce((n, f) => n + f.x, 0) / around.length;
      most = around.reduce((n, f) => n + f.most, 0) / around.length;
      // Three friends stand apart: judge the framing actually USED (the aim above may have moved off the thing) and push in until no face is half in.
      if (trio < 1 && c.count <= 1 && !overhead(c)) {
        const cut = (m: number) => { const half = 540 / (1 + m), mid = Math.min(Math.max(x, half), 1080 - half); return poses.some(p => { const d = Math.abs(p.x - (cam ?? 0) - mid), h = 165 * trio * 0.7, talks = p.character === episode.voiceover.find(l => l.id === c.line)?.speaker || p.character === speakerAt(episode, tm, t); return p.visible && d > half - h && (talks || d < half + h); }); }; // the talker is never pushed out
        for (let m = most; m <= 1.5; m += 0.05) if (!cut(m)) { most = m; break; }
      }
      return { x, y, most };
    });
    if (move) shot = { x: pointOf(move.cue).x, y: pointOf(move.cue).y + (overhead(move.cue) ? 300 : 0), k: move.k, own: move.own, item: move.cue.item, count: move.cue.count, aimX: move.aim.x, aimY: move.aim.y, most: move.aim.most };
  }
  // One line, ONE place for its bubble: a line with a close-up in it holds the bubble high, under the title, from start to end (it used to fly down to the feet and back mid-read).
  const said0 = tl.lines[line.id].start, said1 = tl.lines[line.id].end;
  const held = !end && scene.events.some(e => { if (e.type !== "closeup" || tooFar(e)) return false; const T0 = anchorTime(episode, tl, e.at); return Math.min(said1, T0 + (durOf(e, T0) ?? 2)) - Math.max(said0, T0) > 0.15; });
  // a title or chapter ribbon sits at the top: while one belongs to this line, the words of a close-up line go under the picture instead
  const ribbon = scene.onScreenText.some(o => { if (o.style !== "title" && o.style !== "chapter") return false; const T0 = anchorTime(episode, tl, o.at); return T0 < said1 && T0 + (durOf(o, T0) ?? 2.2) > said0; });
  // Where that point is on screen after the other camera moves; grow around it, slide it toward the middle, never past the picture's edge.
  let lens: React.CSSProperties | undefined;
  if (shot) {
    const S = zoom * (tc?.scale ?? 1);
    const qx = Math.min(1080, Math.max(0, originX + (shot.aimX - originX) * S + cf.ox + (tc?.tx ?? 0)));
    const qy = Math.min(1920, Math.max(0, originY + (shot.aimY - originY) * S + cf.oy));
    const z = 1 + shot.most * shot.k;
    const slide = (want: number, p: number, size: number) => Math.min(p * (z - 1), Math.max(-(size - p) * (z - 1), want));
    // the words drop to 1275 in a close-up (their top is near 1100): lift the picture until the thing itself is above them
    const ty = Math.min(1920, Math.max(0, originY + (shot.y - originY) * S + cf.oy));
    const up = Math.min((960 - qy) * shot.k, CLOSEUP_FLOOR - (qy + (ty - qy) * z));
    lens = { transform: `translate(${slide((540 - qx) * shot.k, qx, 1080)}px, ${slide(lerp((960 - qy) * shot.k, up, shot.k), qy, 1920)}px) scale(${z})`, transformOrigin: `${qx}px ${qy}px` };
  }

  return (
    <AbsoluteFill style={{ background: SKY[scene.timeOfDay], fontFamily: KAWAII }}>
      {audio && !clips?.length && <Html5Audio src={staticFile(audio.file)} />}
      {clips?.filter(c => tl.lines[c.id]).map(c => (
        <Sequence key={c.id} from={Math.round(tl.lines[c.id].start * FPS)} durationInFrames={Math.ceil(c.seconds * FPS) + 1}>
          {/* every recording is levelled to the same loudness (voice.ts), so a whispered line is turned down here: about -6 dB */}
          <Html5Audio src={/^(blob:|data:|https?:|\/)/.test(c.src) ? c.src : staticFile(c.src)} volume={(episode.voiceover as { id: string; tone?: string }[]).find(l => l.id === c.id)?.tone === "whisper" ? 0.5 : 1} />
        </Sequence>
      ))}
      <AbsoluteFill style={lens}>
      <AbsoluteFill style={{ transform: `translate(${cf.ox + (tc?.tx ?? 0)}px, ${cf.oy + jolt}px) rotate(${cf.rot}deg) scale(${zoom * (tc?.scale ?? 1) * (tc?.scaleX ?? 1)}, ${zoom * (tc?.scale ?? 1)})`, transformOrigin: `${originX}px ${originY}px`, filter: pictureFilter }}>
        {IMPLEMENTED_BACKDROPS.includes(loc.backdrop)
          ? <Backdrop name={loc.backdrop} timeOfDay={scene.timeOfDay as "day" | "sunset" | "night" | "rainy"} frame={f} camX={cam} />
          : <div style={{ position: "absolute", left: 0, right: 0, top: 1180, bottom: 0, background: "#69b34c" }} />}
        <Ambient backdrop={loc.backdrop} timeOfDay={scene.timeOfDay} f={f} camX={cam} />
        {world && scene.events.map((ev, i) => {
          if (ev.type !== "door") return null;
          const T0 = anchorTime(episode, tl, ev.at), me = t >= T0 ? sample(sw, T0).find(p => p.character === ev.character) : undefined;
          // the door they stand at (the nearest drawn one within reach); the latest word on it wins
          const near = me && Object.keys(DOORS).filter(d => d.startsWith(`${loc.backdrop}:`)).map(d => ({ d, far: Math.abs(DOORS[d]![0] + DOORS[d]![2] / 2 - me.x) })).sort((a, b) => a.far - b.far)[0];
          if (!near || near.far > 500) return null;
          const k = clamp01((t - T0) / 0.35);
          return <OpenDoor key={"door" + i} door={near.d} k={ev.open ? k : 1 - k} camX={cam ?? 0} />;
        })}
        {labelOp > 0 && <div style={{ position: "absolute", left: 120, top: 180, fontSize: 38, color: "#fff", opacity: labelOp }}>{loc.label}</div>}
        {world ? (
          <>
            {cg && (
              <svg width={0} height={0} style={{ position: "absolute" }}>
                <defs>
                  <filter id="chargrade" x="-50%" y="-50%" width="200%" height="200%" colorInterpolationFilters="sRGB">
                    <feColorMatrix type="matrix" values={`${cg[0]} 0 0 0 0  0 ${cg[1]} 0 0 0  0 0 ${cg[2]} 0 0  0 0 0 1 0`} />
                  </filter>
                </defs>
              </svg>
            )}
            <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }}>
              {worldBits.map(b => b && <Fragment key={"s" + b.key}>{b.shadow}</Fragment>)}
              {/* hidden things come before the bodies in the page, so the body covers them */}
              {things.filter(q => q.shown && tucked(q)).map(q => { const hand = hands.get(q.holder!), at = hand && onWay(q, hand); return at ? <ThingArt key={"h" + q.item} name={q.item} x={at.x} y={at.y} pop={1 - 0.2 * tucking(q)} held seen={seenAs(q.item)} z={0} op={seeThrough.get(q.holder!)} /> : null; })}
              {things.filter(q => q.shown && under(q)).map(q => { const at = thingXY(q), [fx, up] = fan(q); return at ? <ThingArt key={"u" + q.item} name={q.item} x={at.x + fx} y={at.y - up} pop={1} held={false} seen={seenAs(q.item)} z={0} /> : null; })}
              {things.filter(q => q.shown && !under(q) && walkerOver(q) !== undefined).map(q => { const at = thingXY(q), [fx, up] = fan(q); return at ? <ThingArt key={"w" + q.item} name={q.item} x={at.x + fx} y={at.y - up} pop={1} held={false} seen={seenAs(q.item)} z={walkerOver(q)} /> : null; })}
              {worldBits.map(b => b && <Fragment key={"b" + b.key}>{b.body}</Fragment>)}
              {worldBits.map(b => b && <Fragment key={"f" + b.key}>{b.fx}</Fragment>)}
            </div>
            {/* something just came out of a pocket or a box, or a lid came off: rays behind it */}
            {[...sw.ops.filter(o => o.kind === "reveal").map(o => ({ item: o.item, T: o.T })), ...marks.filter(m => m.to === "open" && ["gift_box", "box", "coin_bag", "egg"].includes(m.item)).map(m => ({ item: m.item, T: m.T }))].map((o, i) => {
              const u = (t - o.T) / 1.1, q = u >= 0 && u < 1 ? things.find(z => z.item === o.item && z.shown) : undefined, at = q && !tucked(q) ? thingXY(q) : undefined;
              return q && at ? <Rays key={"r" + i} x={at.x + fan(q)[0]} y={at.y - fan(q)[1]} p={u} z={layer(q)} /> : null;
            })}
            {[...things.filter(q => q.shown && !tucked(q) && !under(q) && walkerOver(q) === undefined)].sort((a, b) => (a.holder ? 2 : baseOf(a) ? 1 : 0) - (b.holder ? 2 : baseOf(b) ? 1 : 0)).map(q => {
              const at = thingXY(q);
              if (!at) return null;
              const age = t - q.since, [fx, up] = fan(q);
              // about to be eaten: it goes up to the mouth and gets smaller
              const bite = q.holder ? sw.ops.find(o => o.kind === "eat" && o.item === q.item && t >= o.T - 0.6 && t < o.T) : undefined;
              const k = bite ? sm((t - (bite.T - 0.6)) / 0.45) : 0;
              // thrown: for a moment it flies from the thrower's hand to the catcher's, in an arc
              let spotAt = onWay(q, at), flying = false;
              for (const e of scene.events) {
                if (e.type !== "give" || !e.toss || e.item !== q.item) continue;
                const u = (t - anchorTime(episode, tl, e.at)) / 0.5, from = hands.get(e.character), to = hands.get(e.to);
                if (u >= 0 && u < 1 && from && to) { flying = true; spotAt = { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u - Math.sin(Math.PI * u) * 260 }; }
              }
              const drop = drops.find(o => o.item === q.item && t >= o.T && t < o.T + FALL), fell = drop ? (t - drop.T) / FALL : 1;
              return <ThingArt key={"t" + q.item} name={q.item} x={spotAt.x + fx} y={spotAt.y - up - k * 170 - 190 * (1 - fell * fell)} pop={(age >= 0 && age < 0.3 ? 1 + 0.5 * (1 - age / 0.3) : 1) * (1 - 0.4 * k)} held={!!q.holder} over={q.holder && !flying ? middles.get(q.holder) : undefined} friend={q.holder ? [...middles].filter(([id, m]) => id !== q.holder && Math.abs(m - middles.get(q.holder!)!) < 340).map(([, m]) => m)[0] : undefined} seen={seenAs(q.item)} z={flying ? 5 : layer(q)} op={q.holder ? seeThrough.get(q.holder) : 1} />;
            })}
            {/* the paw closes over what it holds (drawn after the things, on the holder's layer) */}
            {[...grips].map(([id, g]) => {
              const c = series.cast.find(m => m.id === id);
              if (!c || !things.some(q => q.holder === id && q.shown && !tucked(q) && IMPLEMENTED_ITEMS.includes(q.item))) return null;
              return <div key={"g" + id} style={{ position: "absolute", left: g.x - 24 * g.k, top: g.y - 26 * g.k, lineHeight: 0, zIndex: layerOf.get(id), opacity: seeThrough.get(id), filter: grade }}>
                <GripPaw species={c.species as CharacterProps["species"]} colors={c.colors as CharacterProps["colors"]} k={g.k} />
              </div>;
            })}
            {/* "3 coins": the others appear beside the first while the camera is on them, so they can be counted */}
            {shot && shot.count > 1 && Array.from({ length: shot.count - 1 }, (_, n) => (
              <ThingArt key={"n" + n} name={shot!.item} x={shot!.x + Math.ceil((n + 1) / 2) * 90 * (n % 2 ? -1 : 1)} y={shot!.y} pop={shot!.own} held={!!things.find(q => q.item === shot!.item)?.holder} seen={seenAs(shot!.item)} z={layerOf.get(things.find(q => q.item === shot!.item)?.holder ?? "") ?? 5} />
            ))}
            {sw.ops.filter(o => o.kind === "eat" && t >= o.T && t < o.T + 0.7).map((o, i) => {
              const h = hands.get(o.character);
              return h ? <Crumbs key={"m" + i} x={h.x} y={h.y - 170} p={(t - o.T) / 0.7} /> : null;
            })}
            {/* a treat or a present changes paws: one heart between the two. A snatch (the victim jolts back) gets none. */}
            {sw.ops.map((o, i) => {
              if (o.kind !== "give" || !o.to || !GIFTS.includes(o.item) || t < o.T || t >= o.T + 1.5) return null;
              if (scene.events.some(e => e.type === "action" && e.name === "jolt_back" && e.character === o.character && Math.abs(anchorTime(episode, tl, e.at) - o.T) < 0.3)) return null;
              const from = hands.get(o.character), to = hands.get(o.to);
              return from && to ? <PairFx key={"g" + i} name="gift" x={(from.x + to.x) / 2} age={t - o.T} /> : null;
            })}
            {/* the moment of breaking: a flash and bits flying, where the thing is */}
            {marks.filter(m => m.to === "broken" && m.item !== "balloon" && t >= m.T && t < m.T + SMASH).map((m, i) => {
              const q = things.find(z => z.item === m.item && z.shown), at = q && thingXY(q);
              return q && at ? <Smash key={"x" + i} x={at.x + fan(q)[0]} y={at.y - fan(q)[1]} p={(t - m.T) / SMASH} /> : null;
            })}
            {sw.ops.filter(o => t >= o.T && t < o.T + 0.45 && !drops.includes(o)).map((o, i) => {
              const q = things.find(z => z.item === o.item), at = q && thingXY(q);
              return at ? <Sparkle key={"k" + i} x={at.x} y={at.y} p={(t - o.T) / 0.45} /> : null;
            })}
          </>
        ) : scene.actors.map((a, i) => {
          const c = series.cast.find(c => c.id === a.character)!;
          const talking = line.speaker === c.id && t < tl.lines[line.id].end;
          const pop = a.enter === "none" ? 1 : spring({ frame: f - s0 * FPS, fps: FPS });
          const x = stage.x[a.character];
          const left = a.facing ? a.facing === "left" : x > 540;
          const breathe = Math.sin(f / 14 + i * 2) * 0.015;
          const bob = talking ? Math.sin(f / 3) : 0;
          const h = stage.height, w = h * 0.8, feet = h * 0.96;
          const afx = fxOf(a.character), sgn = afx.face ? (afx.face === -1 ? -1 : 1) : left ? -1 : 1;
          return (
            <div key={a.character} style={{ position: "absolute", left: x - w / 2, top: GROUND - feet, width: w, height: h,
              transformOrigin: `50% ${feet}px`, transform: `translate(${afx.dx * sgn}px, ${afx.dy}px) rotate(${afx.rot * sgn}deg) scale(${pop * sgn * afx.sx}, ${pop * afx.sy})`, zIndex: talking ? 1 : 0 }}>
              <Character species={c.species as CharacterProps["species"]} colors={c.colors as CharacterProps["colors"]} accessories={c.accessories as CharacterProps["accessories"]}
                expression={expr[a.character] as CharacterProps["expression"]}
                mouth={talking ? FLAP[Math.floor(f / 3) % FLAP.length] : "auto"}
                blink={(f + i * 37 + 20) % 105 < 4}
                pose={{ squashX: 1 - breathe, squashY: 1 + breathe, headRot: bob * 3 + afx.head, earLRot: bob * 4, earRRot: bob * -4, handRDx: afx.rdx, handRDy: afx.rdy, handLDx: afx.ldx, handLDy: afx.ldy }} />
            </div>
          );
        })}
        {tags.map(g => ({ g, y: originY + (Math.max(g.y, originY + (NAME_TOP - originY - cf.oy) / zoom) - originY) * zoom + cf.oy })).map(({ g, y }) => (
          // Always dark text on a cream label (the character's colour is only the ring), above the screen tints (50) so night or vignette never dim it.
          <div key={"n" + g.id} data-tag={g.id} style={{ position: "absolute", left: g.x - 150, top: Math.max(g.y, originY + (NAME_TOP - originY - cf.oy) / zoom), width: 300, textAlign: "center", zIndex: 55, opacity: g.op * nameDim(g.id) * (1 - Math.min(1, (shot?.k ?? 0) * 3)) * (1 - covered(g.x)) * tagsIn * (!talker && stillUp && !held && caption.length && y > 180 && y < 640 ? 0 : 1) * (underBubble(g) ? 0 : 1) }}>
            <span style={{ display: "inline-block", padding: "2px 18px", borderRadius: 20, border: `6px solid ${colorOf(g.id)}`, boxShadow: "0 0 0 4px #3b2a50", background: "#fffaf0", color: "#3b2a50", fontSize: 32, fontWeight: 700 }}>{nameOf(g.id)}</span>
          </div>
        ))}
        {emotes.map(m => <div key={"e" + m.key} style={{ position: "absolute", left: m.x - 95, top: m.y - 95, zIndex: 7 }}><Emote name={m.name} p={m.p} size={190} /></div>)}
        {/* think event: a bubble with one thing, behind the thinker's back so it does not cover the partner */}
        {!end && scene.events.map((e, i) => {
          if (e.type !== "think") return null;
          const T0 = anchorTime(episode, tl, e.at), len = durOf(e, T0) ?? 2.2;
          if (t < T0 || t >= T0 + len) return null;
          const pose = world ? poses.find(q => q.character === e.character) : undefined;
          const sx = world ? (pose?.visible ? pose.x - (cam ?? 0) : undefined) : stage.x[e.character];
          if (sx === undefined) return null;
          let back = world ? (pose?.facing === "left" ? 1 : -1) : sx > 540 ? 1 : -1;
          // in a close shot the bubble comes in smaller and nearer, or the edge of the picture cut it in half
          const k = Math.max(0.62, Math.min(1, 1.3 / zoom)), far = Math.min(280, 540 / zoom - 120 * k - 12), near = far / 280;
          if (sx + back * far < 240 || sx + back * far > 840) back = -back; // no room there
          const cx = sx + back * far, top = GROUND - 560; // near edge 160 px from the thinker's middle: a body is about 175 to each side
          const a = clamp01((t - T0) / 0.2), op = Math.min(a, clamp01((T0 + len - t) / 0.2));
          const dot = (dx: number, dy: number, d: number) => <div style={{ position: "absolute", left: sx + back * dx * near - d / 2, top: top + dy, width: d, height: d, borderRadius: "50%", background: "#fffaf0", border: "5px solid #3b2a50", opacity: op, zIndex: 24 }} />;
          return (
            <Fragment key={"h" + i}>
              {dot(172, 262, 40)}{dot(146, 310, 24)}
              <div style={{ position: "absolute", left: cx - 120, top, width: 240, height: 240, borderRadius: "50%", background: "#fffaf0", border: "8px solid #3b2a50", opacity: op, transform: `scale(${k * (0.7 + 0.3 * a)})`, zIndex: 24, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 700, color: "#3b2a50", textAlign: "center" }}>
                {IMPLEMENTED_ITEMS.includes(e.item) ? <Item name={e.item} size={190} tint={episode.tints?.[e.item]} /> : nice(e.item)}
              </div>
            </Fragment>
          );
        })}
        {scene.props.filter(p => p.slot).map((p, i) => (
          <div key={i} style={{ position: "absolute", left: X[p.slot!] - 90, top: 1280, width: 180, padding: "30px 0", borderRadius: 30, background: PALETTE.cream.base, textAlign: "center", fontSize: 32 }}>{nice(p.name)}</div>
        ))}
        {sf.layers.map(l => <div key={l.key} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, background: litX !== undefined && l.key.startsWith("spotlight@") ? `radial-gradient(circle at ${Math.round(litX)}px 970px, rgba(0,0,0,0) 300px, rgba(0,0,0,0.78) 700px)` : l.background, opacity: l.opacity, zIndex: 50, pointerEvents: "none" }} />)}
        {sf.parts.map(p => {
          const on = p.target ? poses.find(q => q.character === p.target && q.visible) : undefined; // a butterfly rests on somebody's head
          return <Particles key={p.key} name={p.name} age={p.age} len={p.len} k={p.k} spot={on ? { x: originX + (on.x - (cam ?? 0) - originX) * zoom + cf.ox, y: originY + (GROUND - 440 - originY) * zoom + cf.oy } : undefined} />;
        })}
        {sf.bars > 0 && (
          <>
            <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 200 * sf.bars, background: "#000", zIndex: 60 }} />
            <div style={{ position: "absolute", left: 0, top: 1920 - 200 * sf.bars, width: 1080, height: 200 * sf.bars, background: "#000", zIndex: 60 }} />
          </>
        )}
        {fade > 0 && <AbsoluteFill style={{ background: "#000", opacity: fade, zIndex: 100 }} />}
      </AbsoluteFill>
      </AbsoluteFill>
      {!end && !talker && stillUp && (
        <div style={{ position: "absolute", left: 130, right: 130, top: held ? (ribbon ? 1060 : 250) : 450, display: "flex", justifyContent: "center" }}>
          {/* one line, one place: a close-up in the line holds the words above the face, or under the picture when a ribbon has the top */}
          <div style={{ textAlign: "center", textWrap: "balance", padding: "6px 30px 12px", borderRadius: 44, background: caption.length ? "rgba(59,42,80,0.34)" : "transparent" }}>
          {caption.map(w => {
            const { em, big, move } = look(w);
            const color = em?.style === "red_big" ? "#ff4d4d" : em?.style === "yellow_big" ? "#ffd23f" : w.index === word.index ? "#f4c542" : "#fff";
            return <Fragment key={w.index}><span style={{ fontSize: big ? 92 : 68, fontWeight: 700, color, transform: move, margin: "0 3px", display: "inline-block", WebkitTextStroke: "11px #3b2a50", paintOrder: "stroke fill", textShadow: "0 5px 0 rgba(59,42,80,0.45)" }}>{w.text}</span>{" "}</Fragment>;
          })}
          </div>
        </div>
      )}
      {talker && (
        <div data-bubble={talker} style={{ position: "absolute", left: held ? 540 - BUBBLE_W / 2 : bubbleLeft, top: held ? 370 : undefined, bottom: held ? undefined : 1920 - bubbleBottom, width: BUBBLE_W, boxSizing: "border-box", padding: "22px 30px", borderRadius: said.tone === "shout" ? 18 : 44, background: "#fffaf0", border: said.tone === "shout" ? "11px solid #d92d2d" : said.tone === "whisper" ? "5px dashed #8d86a0" : "6px solid #3b2a50", zIndex: 30, transformOrigin: "50% 100%", transform: `translateX(${said.tone === "shout" && lineAge < 0.4 ? Math.sin(f * 2.4) * 9 : 0}px) scale(${bubblePop})` }}>
          {(!tag || headX <= 0 || headX >= 1080 || held || shot || fade >= 0.5 || covered(tag.x) > 0.5 || tagsIn < 0.5 || underBubble(tag)) && <div style={{ textAlign: "center", fontSize: 32, fontWeight: 700, color: "#8a6fb0" }}>{nameOf(talker)}</div>}
          <div style={{ display: "flex", justifyContent: "center", alignItems: "baseline", columnGap: 14, flexWrap: "wrap" }}>
            {keepNumbers(lineWords.map(w => {
              const { em, big, move } = look(w);
              const color = em?.style === "red_big" ? "#d92d2d" : em?.style === "yellow_big" ? "#c2620a" : said.tone === "whisper" ? "#4e4766" : "#3b2a50";
              return <span key={w.index} style={{ fontSize: big ? 68 : said.tone === "shout" ? 62 : said.tone === "whisper" ? 48 : 52, fontWeight: 700, fontStyle: said.tone === "whisper" ? "italic" : undefined, textTransform: said.tone === "shout" ? "uppercase" : undefined, color, transform: move, display: "inline-block", borderRadius: 12, background: w.index === word.index ? "#ffe27a" : "transparent" }}>{w.text}</span>;
            }), lineWords.map(w => w.text))}
          </div>
          {tag && headX > 0 && headX < 1080 && !held && (!shot || shot.k < 0.15) && fade < 0.5 && <div style={{ position: "absolute", left: Math.min(BUBBLE_W - 90, Math.max(40, headX - bubbleLeft - 30)), bottom: -34, width: 0, height: 0, borderLeft: "24px solid transparent", borderRight: "24px solid transparent", borderTop: "34px solid #3b2a50" }} />}
        </div>
      )}
      {!end && scene.onScreenText.map((o, i) => {
        // On-screen text (title / chapter / aside / sfx_comic). Pops in over 0.2 s, fades out over 0.25 s; default length 2.2 s.
        const T0 = anchorTime(episode, tl, o.at), len = durOf(o, T0) ?? 2.2;
        if (t < T0 || t >= T0 + len) return null;
        // The title is there on the very first frame (it is what a scroller sees); everything else pops in.
        const a = o.style === "title" && T0 < 0.05 ? 1 : clamp01((t - T0) / 0.2), op = Math.min(a, clamp01((T0 + len - t) / 0.25)) * (o.style === "title" ? 1 - (shot?.k ?? 0) * clamp01((shot?.most ?? 0) / 0.3) : 1); // the title steps aside for a close-up: it sat on the face
        const base: React.CSSProperties = { position: "absolute", left: 120, right: 120, textAlign: "center", opacity: op, transform: `scale(${0.85 + 0.15 * a})`, zIndex: 20 };
        if (o.style === "chapter") return <div key={i} style={{ ...base, top: talker ? 240 : 300 }}><span style={{ display: "inline-block", padding: "10px 36px", borderRadius: 30, background: PALETTE[series.series.themeColors.primary as keyof typeof PALETTE].base, color: "#fff", fontSize: 54, fontWeight: 700, letterSpacing: 4 }}>{o.text}</span></div>;
        if (o.style === "aside") return <div key={i} style={{ ...base, top: 1120 }}><span style={{ display: "inline-block", padding: "12px 34px", borderRadius: 28, background: "#fff6d8", color: "#5a4632", fontSize: 44, fontStyle: "italic" }}>{o.text}</span></div>;
        if (o.style === "sfx_comic") return <div key={i} style={{ ...base, top: 1330, transform: `scale(${0.7 + 0.3 * a}) rotate(-8deg)` }}><span style={{ fontSize: 130, fontWeight: 900, color: "#f4c542", WebkitTextStroke: "6px #c0392b", paintOrder: "stroke fill" }}>{o.text}</span></div>;
        return <div key={i} style={{ ...base, top: talker ? 240 : 290 }}><span style={{ display: "inline-block", padding: talker ? "6px 30px" : "12px 36px", borderRadius: 36, background: PALETTE[series.series.themeColors.primary as keyof typeof PALETTE].base, border: "6px solid #fffaf0", boxShadow: "0 8px 0 rgba(59,42,80,0.35)", fontSize: Math.min(talker ? 58 : 72, Math.floor(1350 / o.text.length)), whiteSpace: "nowrap", fontWeight: 700, color: "#fff", WebkitTextStroke: "8px #3b2a50", paintOrder: "stroke fill" }}>{o.text}</span></div>; // title: on its own ribbon, so it never reads as one block with the first caption
      })}
      {tr && <TransitionOverlay name={tr.name} u={tr.u} color={PALETTE[series.series.themeColors.primary as keyof typeof PALETTE].base} />}
      {end && (
        <div style={{ position: "absolute", left: 120, right: 120, top: 330, padding: 40, borderRadius: 40, background: PALETTE[series.series.themeColors.primary as keyof typeof PALETTE].base, color: "#fff", textAlign: "center", transform: `scale(${spring({ frame: f - Math.ceil((tl.total - 1.5) * FPS), fps: FPS, config: { damping: 11 } })})` }}>
          <div style={{ fontSize: 70, fontWeight: 700 }}>{episode.episode.number >= SEASON_EPISODES ? "The End" : `Part ${episode.episode.number + 1}`}</div>
          <div style={{ fontSize: 42 }}>{series.series.title}</div>
          {episode.episode.number < SEASON_EPISODES && <div style={{ fontSize: 42 }}>{episode.episode.endCard.nextTeaser}</div>}
        </div>
      )}
      {/* last in the page and outside the camera, so zooms, fades and transitions never move or cover it */}
      {WATERMARK && <div style={{ position: "absolute", left: 0, right: 0, top: 1290, textAlign: "center", fontSize: 36, fontWeight: 700, color: "#fff", opacity: 0.55, WebkitTextStroke: "6px #3b2a50", paintOrder: "stroke fill", zIndex: 110, pointerEvents: "none" }}>{WATERMARK}</div>}
    </AbsoluteFill>
  );
};
