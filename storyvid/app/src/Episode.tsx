import { Fragment } from "react";
import { AbsoluteFill, Html5Audio, Sequence, staticFile, useCurrentFrame, spring, interpolate } from "remotion";
import { Character, PALETTE, Backdrop, IMPLEMENTED_BACKDROPS, Emote, Item, ITEM_FLOOR, IMPLEMENTED_ITEMS } from "../../assets/src";
import type { CharacterProps } from "../../assets/src";
import { timelineOf, anchorTime, FPS } from "./timing";
import type { Clip } from "./timing";
import type { EpisodeT, SeriesT } from "./schema";
import { KAWAII } from "./fonts";
import { buildWorld, sample, sampleThings, speakerAt } from "./world";
import type { SceneWorld, Timing, ThingPose } from "./world";
import { buildCameras, camX } from "./camera";
import type { CamPath } from "./camera";
import { actionFx, cameraFx, screenFx, NO_FX } from "./effects";
import type { Fx } from "./effects";
import { Particles, TransitionOverlay } from "./fxlayers";
import { transitionAt, transitionContent } from "./transitions";

export type Props = { series: SeriesT; episode: EpisodeT; audio?: { file: string; seconds: number }; clips?: Clip[] };
const SKY = { day: "#87cdee", sunset: "#f5a873", night: "#2f3a66", rainy: "#8c9bab" } as Record<string, string>;
const X = { far_left: 130, left: 267, center_left: 403, center: 540, center_right: 677, right: 813, far_right: 950 } as Record<string, number>;
// Characters get the same colour grade as the buildings (VillageStrip GRADE), about 30% weaker so they stay readable. r,g,b multipliers; day = none.
const CHAR_GRADE: Record<string, [number, number, number] | undefined> = { sunset: [1, 0.88, 0.78], night: [0.62, 0.68, 0.92], rainy: [0.88, 0.92, 0.96] };
const GROUND = 1250;
const FLAP = ["open_small", "open_wide", "open_small", "closed"] as const;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
// Walk cycle speed (radians per frame) and size of the bounce / lean, per way of travelling. Whole-body motion, the rig itself is untouched.
const GAIT = { idle: [0, 0, 0], walk: [0.21, 14, 3], run: [0.3, 22, 6], hop: [0.16, 46, 0], sneak: [0.12, 5, 1.5] } as Record<string, number[]>;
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
  const plan = { worlds, cams: buildCameras(worlds, t => speakerAt(episode, tm, t)) };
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
// A thing: real art when the item is drawn (assets items.tsx), else the labelled chip. (x, y) = the chip centre from thingXY: on the ground y = GROUND - 36 (floor line = GROUND + 4), in a hand y = the hand.
const ThingArt: React.FC<{ name: string; x: number; y: number; pop: number; held: boolean }> = ({ name, x, y, pop, held }) => {
  if (!IMPLEMENTED_ITEMS.includes(name)) return <Chip name={name} x={x} y={y} pop={pop} />;
  const S = held ? 140 : 190;
  const top = held ? y - S * 0.55 : y + 40 - S * ITEM_FLOOR;
  return (
    <div style={{ position: "absolute", left: x - S / 2, top, width: S, height: S, transform: `scale(${pop})`, transformOrigin: `50% ${held ? 55 : ITEM_FLOOR * 100}%`, zIndex: 5 }}>
      <Item name={name} size={S} />
    </div>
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

// Art comes from assets/. Species that aren't drawn yet show up as a bunny in their own colors.
export const Episode: React.FC<Props> = ({ series, episode, audio, clips }) => {
  const f = useCurrentFrame(), t = f / FPS;
  const tl = timelineOf(episode, audio, clips);
  const word = [...tl.words].reverse().find(w => w.start <= t) ?? tl.words[0];
  const line = episode.voiceover.find(l => l.id === word.line)!;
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
  const sf = screenFx(scene.events.flatMap(e => { if (e.type !== "screen") return []; const T0 = anchorTime(episode, tl, e.at); return [{ name: e.name, t0: T0, dur: durOf(e, T0) }]; }), t);
  const loc = series.locations.find(l => l.id === scene.location)!;
  const expr: Record<string, string> = Object.fromEntries(scene.actors.map(a => [a.character, a.expression]));
  for (const e of scene.events) {
    if (e.type !== "expression") continue;
    if (anchorTime(episode, tl, e.at) <= t) expr[e.character] = e.value;
  }
  const chunk = Math.floor(word.index / 4) * 4;
  const caption = tl.words.filter(w => w.line === line.id && w.index >= chunk && w.index < chunk + 4);
  const end = episode.episode.endCard.show && t >= tl.total - 1.5;
  const stage = layout(scene.actors);

  // World mode (SPEC/03 E): a scene that uses at/move/enter is drawn from the world model + camera; others keep the slot layout above.
  const tm: Timing = { lines: tl.lines, anchor: (at: any) => anchorTime(episode, tl, at) };
  const idx = episode.scenes.indexOf(scene);
  const plan = planOf(series, episode, tm);
  const sw = plan.worlds[idx], cp = plan.cams[idx];
  const world = !!sw && !sw.legacy;
  const cam = world ? camX(cp, t) : undefined;
  // A punch-in stops before it would cut a character off at the sides (but still jumps at least 1.06x, so it reads). 125 = half a character; the slow zoom of the scene counts too.
  const offCentre = world ? sample(sw, t, speakerAt(episode, tm, t)).filter(p => p.visible && p.x - cam! >= 0 && p.x - cam! <= 1080).map(p => Math.abs(p.x - cam! - 540)) : [];
  const maxPunch = offCentre.length ? Math.max(1.06, 540 / (Math.max(...offCentre) + 125) / zoomBase) : Infinity;
  // Camera events (effects.ts); a scene-level move such as punch_in counts as an event at the scene start.
  const cf = cameraFx([
    { move: scene.camera.move, t0: s0, intensity: scene.camera.intensity },
    ...scene.events.flatMap(e => { if (e.type !== "camera") return []; const T0 = anchorTime(episode, tl, e.at); return [{ move: e.move, t0: T0, dur: durOf(e, T0), intensity: e.intensity }]; }),
  ], t, maxPunch);
  const zoom = zoomBase * cf.zoom;
  const poses = world ? sample(sw, t, speakerAt(episode, tm, t)) : [];
  const things = world ? sampleThings(sw, t) : [];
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
    const dir = world ? (pose?.facing === "left" ? -1 : 1) : (actor?.facing ? actor.facing === "left" : sx > 540) ? -1 : 1;
    const hh = world ? 560 : stage.height;
    emotes.push({ key: i, name: e.name, p: (t - T0) / dur, x: Math.min(980, Math.max(100, sx - dir * 165)), y: GROUND - hh * 0.96 + 10 });
  });
  // Action events (effects.ts): the latest action that has started wins; "idle" ends the one before it.
  const fxOf = (id: string): Fx => {
    let best: { T0: number; name: string } | undefined;
    for (const e of scene.events) {
      if (e.type !== "action" || e.character !== id) continue;
      const T0 = anchorTime(episode, tl, e.at);
      if (T0 <= t && (!best || T0 >= best.T0)) best = { T0, name: e.name };
    }
    return best ? actionFx(best.name, t - best.T0) : NO_FX;
  };
  const hands = new Map<string, { x: number; y: number }>(); // where each character's hand is on screen (filled while drawing them)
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
  const dark = (x?: string) => x === "fade_black" || x === "time_skip"; // both fade through black
  const prevFade = dark(episode.scenes[idx - 1]?.transitionOut);
  const skip = episode.scenes[idx - 1]?.transitionOut === "time_skip";
  // Out: starts 0.1 s after the last line ends, fully black 0.6 s later (stays black through any pause). In: a time_skip holds black 0.5 s (the caption carries the time cue, no card), then fades up over 0.6 s; fade_black fades up over 0.4 s.
  const fadeOut = dark(scene.transitionOut) ? clamp01((t - (s1 + 0.1)) / 0.6) : 0; // starts AFTER the last line ends (timing.ts gives every dark exit a silent beat of at least DARK_BEAT)
  const fadeIn = prevFade ? 1 - clamp01((t - s0 - (skip ? 0.5 : 0)) / (skip ? 0.6 : 0.4)) : 0;
  const fade = Math.max(fadeOut, fadeIn);
  // Cover transitions (transitions.ts): pop_wipe, slide_*, whip_pan, zoom_through, fade_white, star_wipe, flip_card. `tc` moves the picture itself, `tr` draws the cover.
  const tr = transitionAt(scene.transitionOut, episode.scenes[idx - 1]?.transitionOut, t, s0, s1, idx >= episode.scenes.length - 1);
  const tc = tr ? transitionContent(tr.name, tr.u) : undefined;
  const blurPx = Math.max(cf.blur, tc?.blur ?? 0);
  const pictureFilter = [sf.filter, blurPx > 0.3 ? `blur(${blurPx.toFixed(1)}px)` : ""].filter(Boolean).join(" ") || undefined;
  const labelOp = !world ? 1 : cp.establishing ? 1 - clamp01((t - s0 - 1.6) / 0.8) : 0; // place name only while the first-visit pan teaches the place

  const worldBits = poses.map((p, i) => {
    const c = series.cast.find(c => c.id === p.character);
    const sx = p.x - (cam ?? 0);
    if (!c || !p.visible || sx < -450 || sx > 1530) return null;
    const h = 560, w = h * 0.8, feet = h * 0.96;
    const talking = line.speaker === c.id && t < tl.lines[line.id].end;
    const ph = clamp01(p.phase), ease = ph * ph * (3 - 2 * ph);
    let op = 1, sc = 1, dy = 0, sy = 1, shade = 1, puff = -1, mound = -1, clip = false;
    if (p.appear === "door" || p.appear === "window") { op = clamp01(ph / 0.25); sc = 0.85 + 0.15 * op; }
    else if (p.appear === "poof") { sc = ease; shade = ease; puff = ph; }
    else if (p.appear === "drop") { dy = -1500 * (1 - ph * ph); shade = ph * ph; }
    else if (p.appear === "dig") { dy = (1 - ease) * h * 0.95; shade = ease; mound = ph; clip = true; }
    if (p.leave === "poof") { sc = 1 - ease; shade = 1 - ease; puff = ph; }
    else if (p.leave === "zoom_up") { dy = -ph * ph * 2400; sy = 1 + 0.2 * ph; shade = 1 - ph; }
    else if (p.leave === "dig") { dy = ease * h * 0.95; shade = 1 - ease; mound = ph; clip = true; }
    const [rate, amp, lean] = GAIT[p.how] ?? GAIT.idle;
    const step = Math.sin(f * rate + i * 1.3), bounce = Math.abs(step) * amp;
    const rc = reach.get(p.character);
    const afx = fxOf(p.character);
    const dir = rc ? rc.dir : afx.face ?? (p.facing === "left" ? -1 : 1);
    const breathe = Math.sin(f / 14 + i * 2) * 0.015, bob = talking ? Math.sin(f / 3) : 0;
    const shadowW = w * 0.7 * Math.max(0, shade) * (1 - bounce / 200);
    // Hands (viewBox units of the rig, forward = +x): swing while travelling, a small gesture while talking, a slow float when idle, a reach toward an item.
    const U = 1.12, sway = rate ? step : 0, still = !rate;
    let rdx = sway * HAND.swing, rdy = -Math.abs(sway) * HAND.lift, ldx = -sway * HAND.swing, ldy = -Math.abs(sway) * HAND.lift;
    if (still) { rdy += Math.sin(f / 14 + i * 2) * HAND.idle; ldy += Math.sin(f / 14 + i * 2 + 1) * HAND.idle; }
    if (still && talking) { rdx += HAND.talkOut; rdy -= HAND.talkUp * Math.abs(Math.sin(f / 9)); ldy -= HAND.talkUpL * Math.abs(Math.sin(f / 9 + 1)); }
    if (rc) { rdx += rc.ext * rc.k / U; rdy += rc.down * rc.k / U; }
    rdx += afx.rdx; rdy += afx.rdy; ldx += afx.ldx; ldy += afx.ldy;
    // Where the right hand really is on screen (the rig has it at 255,402 of a 400x500 box drawn at 1.12x, pivot = the feet), so held items sit IN the hand.
    const lean2 = step * lean * dir + (rc ? dir * rc.k * 12 : 0) + afx.rot * dir, shift = (rc ? dir * rc.k * 24 : 0) + afx.dx * dir, lift = dy - bounce + afx.dy;
    const th = lean2 * Math.PI / 180;
    const vx = dir * sc * (255 + rdx - 200) * U, vy = (402 + rdy) * U * sc * sy - feet * sc * sy;
    hands.set(p.character, {
      x: sx + shift + vx * Math.cos(th) - vy * Math.sin(th),
      y: GROUND + lift + vx * Math.sin(th) + vy * Math.cos(th),
    });
    const body = (
      <div style={{ position: "absolute", left: sx - w / 2, top: GROUND - feet + 0, width: w, height: h, opacity: op,
        transformOrigin: `50% ${feet}px`,
        transform: `translate(${shift}px, ${lift}px) rotate(${lean2}deg) scale(${dir * sc * afx.sx}, ${sc * sy * afx.sy})`, zIndex: talking ? 1 : 0 }}>
        <Character species={c.species as CharacterProps["species"]} colors={c.colors as CharacterProps["colors"]} accessories={c.accessories as CharacterProps["accessories"]}
          expression={(expr[p.character] ?? "neutral") as CharacterProps["expression"]}
          mouth={talking ? FLAP[Math.floor(f / 3) % FLAP.length] : "auto"}
          blink={(f + i * 37) % 105 < 4}
          pose={{ squashX: 1 - breathe, squashY: 1 + breathe, headRot: bob * 3 + afx.head, earLRot: bob * 4, earRRot: bob * -4, handRDx: rdx, handRDy: rdy, handLDx: ldx, handLDy: ldy }} />
      </div>
    );
    return {
      key: p.character,
      shadow: <div style={{ position: "absolute", left: sx - shadowW / 2, top: GROUND - 20, width: shadowW, height: 40, borderRadius: "50%", background: "rgba(60,40,30,0.22)", opacity: op }} />,
      // digging: only the part above the ground is visible, so clip at the ground line
      body: clip ? <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: GROUND, overflow: "hidden" }}>{body}</div> : body,
      fx: (
        <Fragment>
          {puff >= 0 && puff < 1 && <Puff x={sx} y={GROUND - h * 0.4} p={puff} />}
          {mound >= 0 && mound < 1 && <div style={{ position: "absolute", left: sx - w * 0.3, top: GROUND - 22, width: w * 0.6, height: 44, borderRadius: "50%", background: "#8a5a3c", opacity: Math.sin(Math.PI * mound) }} />}
        </Fragment>
      ),
    };
  });

  const cg = CHAR_GRADE[scene.timeOfDay];
  const thingXY = (q: ThingPose) => q.holder ? hands.get(q.holder) : q.x !== undefined ? { x: q.x - (cam ?? 0), y: GROUND - 36 } : undefined;
  // Things that lie at the SAME spot used to be drawn on top of each other (hard to see which is which). Fan them out side by side, in name order, centred on the spot. A thing in a hand is not moved.
  const lyingAt = new Map<number, string[]>();
  for (const q of things) if (q.shown && !q.holder && q.x !== undefined) { const k = Math.round(q.x); lyingAt.set(k, [...(lyingAt.get(k) ?? []), q.item]); }
  const fan = (q: ThingPose): number => {
    if (q.holder || q.x === undefined) return 0;
    const g = [...(lyingAt.get(Math.round(q.x)) ?? [])].sort();
    return g.length > 1 ? (g.indexOf(q.item) - (g.length - 1) / 2) * 170 : 0;
  };

  return (
    <AbsoluteFill style={{ background: SKY[scene.timeOfDay], fontFamily: KAWAII }}>
      {audio && !clips?.length && <Html5Audio src={staticFile(audio.file)} />}
      {clips?.filter(c => tl.lines[c.id]).map(c => (
        <Sequence key={c.id} from={Math.round(tl.lines[c.id].start * FPS)} durationInFrames={Math.ceil(c.seconds * FPS) + 1}>
          <Html5Audio src={/^(blob:|data:|https?:|\/)/.test(c.src) ? c.src : staticFile(c.src)} />
        </Sequence>
      ))}
      <AbsoluteFill style={{ transform: `translate(${cf.ox + (tc?.tx ?? 0)}px, ${cf.oy}px) rotate(${cf.rot}deg) scale(${zoom * (tc?.scale ?? 1) * (tc?.scaleX ?? 1)}, ${zoom * (tc?.scale ?? 1)})`, transformOrigin: "50% 800px", filter: pictureFilter }}>
        {IMPLEMENTED_BACKDROPS.includes(loc.backdrop)
          ? <Backdrop name={loc.backdrop} timeOfDay={scene.timeOfDay as "day" | "sunset" | "night" | "rainy"} frame={f} camX={cam} />
          : <div style={{ position: "absolute", left: 0, right: 0, top: 1180, bottom: 0, background: "#69b34c" }} />}
        {labelOp > 0 && <div style={{ position: "absolute", left: 120, top: 260, fontSize: 38, color: "#fff", opacity: labelOp }}>{loc.label}</div>}
        {world ? (
          <>
            {cg && (
              <svg width={0} height={0} style={{ position: "absolute" }}>
                <defs>
                  <filter id="chargrade" colorInterpolationFilters="sRGB">
                    <feColorMatrix type="matrix" values={`${cg[0]} 0 0 0 0  0 ${cg[1]} 0 0 0  0 0 ${cg[2]} 0 0  0 0 0 1 0`} />
                  </filter>
                </defs>
              </svg>
            )}
            <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, filter: cg ? "url(#chargrade)" : undefined }}>
              {worldBits.map(b => b && <Fragment key={"s" + b.key}>{b.shadow}</Fragment>)}
              {worldBits.map(b => b && <Fragment key={"b" + b.key}>{b.body}</Fragment>)}
              {worldBits.map(b => b && <Fragment key={"f" + b.key}>{b.fx}</Fragment>)}
            </div>
            {things.filter(q => q.shown).map(q => {
              const at = thingXY(q);
              if (!at) return null;
              const age = t - q.since;
              return <ThingArt key={"t" + q.item} name={q.item} x={at.x + fan(q)} y={at.y} pop={age >= 0 && age < 0.3 ? 1 + 0.5 * (1 - age / 0.3) : 1} held={!!q.holder} />;
            })}
            {sw.ops.filter(o => t >= o.T && t < o.T + 0.45).map((o, i) => {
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
                blink={(f + i * 37) % 105 < 4}
                pose={{ squashX: 1 - breathe, squashY: 1 + breathe, headRot: bob * 3 + afx.head, earLRot: bob * 4, earRRot: bob * -4, handRDx: afx.rdx, handRDy: afx.rdy, handLDx: afx.ldx, handLDy: afx.ldy }} />
            </div>
          );
        })}
        {emotes.map(m => <div key={"e" + m.key} style={{ position: "absolute", left: m.x - 95, top: m.y - 95, zIndex: 7 }}><Emote name={m.name} p={m.p} size={190} /></div>)}
        {scene.props.filter(p => p.slot).map((p, i) => (
          <div key={i} style={{ position: "absolute", left: X[p.slot!] - 90, top: 1280, width: 180, padding: "30px 0", borderRadius: 30, background: PALETTE.cream.base, textAlign: "center", fontSize: 32 }}>{nice(p.name)}</div>
        ))}
        {sf.layers.map(l => <div key={l.key} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, background: l.background, opacity: l.opacity, zIndex: 50, pointerEvents: "none" }} />)}
        {sf.parts.map(p => <Particles key={p.key} name={p.name} age={p.age} len={p.len} k={p.k} />)}
        {sf.bars > 0 && (
          <>
            <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 200 * sf.bars, background: "#000", zIndex: 60 }} />
            <div style={{ position: "absolute", left: 0, top: 1920 - 200 * sf.bars, width: 1080, height: 200 * sf.bars, background: "#000", zIndex: 60 }} />
          </>
        )}
        {fade > 0 && <AbsoluteFill style={{ background: "#000", opacity: fade, zIndex: 100 }} />}
      </AbsoluteFill>
      {!end && t <= tl.lines[line.id].end + 0.3 && (
        <div style={{ position: "absolute", left: 130, right: 300, top: 450, display: "flex", justifyContent: "center", gap: 20, flexWrap: "wrap" }}>
          {caption.map(w => {
            // emphasis (episode.emphasis): the word is bigger / coloured / shaking while it is the one on screen
            const nw = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
            const occ = tl.words.filter(x => x.line === w.line && x.index <= w.index && nw(x.text) === nw(w.text)).length;
            const em = episode.emphasis.find(e => e.line === w.line && nw(e.word) === nw(w.text) && (e.occurrence ?? 1) === occ);
            const big = em && (em.style === "red_big" || em.style === "yellow_big");
            const color = em?.style === "red_big" ? "#ff4d4d" : em?.style === "yellow_big" ? "#ffd23f" : w.index === word.index ? "#f4c542" : "#fff";
            const move = em?.style === "shake_word" ? `translate(${Math.sin(f * 1.7) * 5}px, ${Math.cos(f * 2.3) * 4}px)` : em?.style === "wobble" ? `rotate(${Math.sin(f / 3) * 6}deg)` : undefined;
            return <span key={w.index} style={{ fontSize: big ? 92 : 68, fontWeight: 700, color, transform: move, display: "inline-block", WebkitTextStroke: "11px #3b2a50", paintOrder: "stroke fill", textShadow: "0 5px 0 rgba(59,42,80,0.45)" }}>{w.text}</span>;
          })}
        </div>
      )}
      {!end && scene.onScreenText.map((o, i) => {
        // On-screen text (title / chapter / aside / sfx_comic). Pops in over 0.2 s, fades out over 0.25 s; default length 2.2 s.
        const T0 = anchorTime(episode, tl, o.at), len = durOf(o, T0) ?? 2.2;
        if (t < T0 || t >= T0 + len) return null;
        const a = clamp01((t - T0) / 0.2), op = Math.min(a, clamp01((T0 + len - t) / 0.25));
        const base: React.CSSProperties = { position: "absolute", left: 120, right: 120, textAlign: "center", opacity: op, transform: `scale(${0.85 + 0.15 * a})`, zIndex: 20 };
        if (o.style === "chapter") return <div key={i} style={{ ...base, top: 300 }}><span style={{ display: "inline-block", padding: "10px 36px", borderRadius: 30, background: PALETTE[series.series.themeColors.primary as keyof typeof PALETTE].base, color: "#fff", fontSize: 54, fontWeight: 700, letterSpacing: 4 }}>{o.text}</span></div>;
        if (o.style === "aside") return <div key={i} style={{ ...base, top: 1120 }}><span style={{ display: "inline-block", padding: "12px 34px", borderRadius: 28, background: "#fff6d8", color: "#5a4632", fontSize: 44, fontStyle: "italic" }}>{o.text}</span></div>;
        if (o.style === "sfx_comic") return <div key={i} style={{ ...base, top: 700, transform: `scale(${0.7 + 0.3 * a}) rotate(-8deg)` }}><span style={{ fontSize: 130, fontWeight: 900, color: "#f4c542", WebkitTextStroke: "6px #c0392b", paintOrder: "stroke fill" }}>{o.text}</span></div>;
        return <div key={i} style={{ ...base, top: 320 }}><span style={{ fontSize: 84, fontWeight: 700, color: "#fff", WebkitTextStroke: "12px #3b2a50", paintOrder: "stroke fill", textShadow: "0 5px 0 rgba(59,42,80,0.45)" }}>{o.text}</span></div>; // title
      })}
      {tr && <TransitionOverlay name={tr.name} u={tr.u} color={PALETTE[series.series.themeColors.primary as keyof typeof PALETTE].base} />}
      {end && (
        <div style={{ position: "absolute", left: 120, right: 120, top: 330, padding: 40, borderRadius: 40, background: PALETTE[series.series.themeColors.primary as keyof typeof PALETTE].base, color: "#fff", textAlign: "center" }}>
          <div style={{ fontSize: 70, fontWeight: 700 }}>Part {episode.episode.number + 1}</div>
          <div style={{ fontSize: 42 }}>{series.series.title}</div>
          <div style={{ fontSize: 42 }}>{episode.episode.endCard.nextTeaser}</div>
        </div>
      )}
    </AbsoluteFill>
  );
};
