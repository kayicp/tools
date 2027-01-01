// World model (SPEC/03 E): scenes + move/enter events -> where every character is at any moment.
// Pure and React-free (no hooks, timers, random), so Remotion can sample any frame in any order. Times in seconds, x in strip px.
import { AREAS } from "../../assets/src/backdrops/spots";
import type { AreaInfo } from "../../assets/src/backdrops/spots";
import { MAGIC_IN, MAGIC_OUT } from "./menus";
import { trackThings } from "./things";
import type { Kind } from "./things";

export type How = "walk" | "run" | "hop" | "sneak";
export type Dir = "left" | "right";
export const SPEED: Record<How, number> = { walk: 320, run: 600, hop: 380, sneak: 170 }; // px per second
export const GAP = 320; // closest two characters may stand: a head is about 315 px wide (at 230 one bunny hid the other)
const OFF = 220;        // px beyond the strip edge where a character waits before entering / after leaving
// The season palette may use these four actions (they are in the ACTIONS menu). In world mode a body motion must never slide a character away (that would break position continuity),
// so each one is an EXIT through the world model: the same as a move to exit_left / exit_right at walking or running speed. (Creator 2026-12-20: the story's names win.)
const LEAVES = new Map<string, { to: string; how: How }>([
  ["walk_out_left", { to: "exit_left", how: "walk" }], ["walk_out_right", { to: "exit_right", how: "walk" }],
  ["run_across_left", { to: "exit_left", how: "run" }], ["run_across_right", { to: "exit_right", how: "run" }],
]);
const asMove = (e: AnyEvent): AnyEvent => { const l = e.type === "action" && e.name ? LEAVES.get(e.name) : undefined; return l ? { ...e, type: "move", to: l.to, how: l.how } : e; };

// Loose shapes on purpose: EpisodeT / SeriesT fit them, and tests need no schema.
type AnyEvent = { type: string; at: unknown; character?: string; to?: string; from?: string; how?: string; name?: string; inside?: boolean };
export type WorldScene = { id: string; from: string; to: string; location: string; actors: { character: string; at?: string; facing?: string }[]; events: AnyEvent[]; props?: { name: string; at?: string }[]; transitionOut?: string; timeJump?: boolean };
export type WorldInput = { voiceover: { id: string; speaker: string }[]; scenes: WorldScene[] };
export type WorldSeries = { locations: { id: string; backdrop: string }[] };
export type Timing = { lines: Record<string, { start: number; end: number }>; anchor: (at: any) => number };

export type Origin = "edge" | "door" | "window" | "spot" | "poof" | "drop" | "dig" | "zoom_up"; // poof/drop/dig/zoom_up = magic entrance or exit
export type Seg = { t0: number; t1: number; x0: number; x1: number; how: How; kind: "move" | "enter" | "exit"; origin: Origin };
export type Track = { character: string; x0: number; facing0: Dir; spawnT: number; segs: Seg[]; sleeps?: boolean; lies?: [number, number][] }; // lies = [from, until] stretched out
export type SceneWorld = { id: string; location: string; backdrop: string; width: number; t0: number; t1: number; legacy: boolean; tracks: Track[]; things: ThingTrack[]; ops: ThingOp[]; talk: { t0: number; speaker: string }[] }; // talk = every line that starts before the scene ends (who talked to whom, for facing)
export type ThingOp = { T: number; kind: Kind; character: string; to?: string; item: string; x?: number; dx?: number };
export type ThingTrack = { item: string; x0?: number; holder0?: string; dx0?: number; ops: ThingOp[] };
export type ThingPose = { item: string; x?: number; dx?: number; holder?: string; since: number; shown: boolean };
// depth = drawing order (whoever set off last is in front). pass = 0..1 while walking past IN FRONT of someone, 0..-1 for the one being passed.
export type Pose = { character: string; x: number; visible: boolean; facing: Dir; how: How | "idle"; phase: number; appear: "none" | "door" | "window" | "poof" | "drop" | "dig"; leave: "none" | "poof" | "zoom_up" | "dig" | "door"; depth: number; pass: number; lies?: boolean };

/** Position of a track at time T, following its segments (a new segment cuts the previous one short). */
function xAt(tr: Track, T: number): number {
  let x = tr.x0;
  for (const s of tr.segs) {
    if (T < s.t0) break;
    if (T >= s.t1) { x = s.x1; continue; }
    return s.x0 + (s.x1 - s.x0) * ((T - s.t0) / (s.t1 - s.t0));
  }
  return x;
}

// SPACING: characters who STAND closer than GAP step apart. A character who is walking takes no part until the last BLEND seconds, so they walk PAST the others.
// (It used to re-sort everyone by x on every frame: the moment one passed another, both jumped up to GAP px = the "position swap snap".)
// The side each one ends up on is decided by where they are going, and every change of the step-aside eases in, so x is continuous in time.
const BLEND = 0.5;
const BED = 1950; // x of the bed spot at home
const SIDESTEP = 800; // px/s: the fastest a step-aside moves. A big one takes longer than BLEND (550 px in half a second looked like a teleport)
type Key = { t: number; off: number; set: boolean }; // from time t the step-aside heads for `off`; set = take it at once (they are only just appearing)
const LANES = new WeakMap<Track[], Map<string, Key[]>>();
// A pair that only talks stands WIDE apart, so that each can have the picture to themselves (a single, shots.ts). From the scene's first
// touch or hand-over they stand GAP apart again.
export const WIDE = 440;
// Three who only talk stand APART too (they are drawn smaller, Episode TRIO), so the camera can cut to any one of them, the middle one included.
export const WIDE3 = 400;
const TOUCHING = ["hug", "pat", "feed", "hold_hands", "high_five", "give", "share"];
const TOUCH = new WeakMap<Track[], number>(); // when the scene of these tracks first has one
const ease01 = (v: number) => { const c = Math.min(1, Math.max(0, v)); return c * c * (3 - 2 * c); };

/** Two on the same walk (same way, close together, ending close) are not passing each other: they keep their gap all the way (one was drawn right on top of the other). */
function together(tracks: Track[], tr: Track, cur: Seg, b: number): boolean {
  return tracks.some(o => {
    if (o === tr || b < o.spawnT) return false;
    let s: Seg | undefined;
    for (const q of o.segs) if (q.t0 <= b) s = q;
    return !!s && b < s.t1 && Math.sign(s.x1 - s.x0) === Math.sign(cur.x1 - cur.x0) && Math.abs(s.x1 - cur.x1) < GAP && Math.abs(xAt(o, b) - xAt(tr, b)) < GAP;
  });
}

/** Where this character counts for spacing at time b (undefined = not there, off screen, or still walking past). `from` = the side they came from (breaks a tie). */
function restAt(tracks: Track[], tr: Track, b: number, width: number): { x: number; from: number } | undefined {
  if (b < tr.spawnT) return undefined;
  let cur: Seg | undefined;
  for (const s of tr.segs) if (s.t0 <= b) cur = s;
  if (cur?.kind === "exit" && b >= cur.t1) return undefined;
  let x = xAt(tr, b);
  if (cur && b < cur.t1 && cur.x1 !== cur.x0) { if (b >= cur.t1 - BLEND) x = cur.x1; else if (!together(tracks, tr, cur, b)) return undefined; } // walking together: spaced from where they are now
  return x >= 0 && x <= width ? { x, from: cur?.x0 ?? tr.x0 } : undefined;
}

function lanesOf(tracks: Track[], width: number): Map<string, Key[]> {
  const hit = LANES.get(tracks);
  if (hit) return hit;
  const out = new Map<string, Key[]>(tracks.map(tr => [tr.character, [] as Key[]]));
  const touch = TOUCH.get(tracks) ?? Infinity, near = touch - 0.8;
  const times = [...new Set([...(Number.isFinite(near) && near > 0 ? [near] : []), ...tracks.flatMap(tr => [tr.spawnT, ...tr.segs.flatMap(s => [s.t0, s.t1, Math.max(s.t0, s.t1 - BLEND)])])])].sort((a, b) => a - b);
  const last = new Map<Track, number>();
  for (const t of times) {
    const b = t + 1e-6;
    // two ending on one spot keep the order they stood or walked in just before (they swapped sides on arrival)
    const there = tracks.flatMap(tr => { const r = restAt(tracks, tr, b, width); return r ? [{ tr, x: r.x, from: r.from, to: r.x }] : []; }).sort((p, q) => p.x - q.x || (last.has(p.tr) && last.has(q.tr) ? last.get(p.tr)! - last.get(q.tr)! : 0) || p.from - q.from);
    // (the sleeper in bed counts as the rightmost and does not move; the others step left)
    const abed = (p: { tr: Track; x: number }) => !!p.tr.sleeps && Math.abs(p.x - BED) < 140;
    there.sort((p, q) => Number(abed(p)) - Number(abed(q)));
    const gap = b < near && there.length === 2 ? WIDE : b < near && there.length === 3 ? WIDE3 : GAP;
    for (let pass = 0; pass < 12; pass++)
      for (let i = 1; i < there.length; i++) {
        const a = there[i - 1]!, c = there[i]!, d = gap - (c.to - a.to);
        if (d > 0) { if (abed(c)) a.to -= d; else { a.to -= d / 2; c.to += d / 2; } }
      // ...but never past the end of the set, where no camera can show them (someone stood half outside the picture and talked)
        for (const p of [a, c]) if (p.x >= 0 && p.x <= width) p.to = Math.min(Math.max(p.to, Math.min(p.x, EDGE)), Math.max(p.x, width - EDGE));
      }
    last.clear();
    for (const p of there) last.set(p.tr, p.to);
    for (const tr of tracks) {
      if (b < tr.spawnT) continue;
      const me = there.find(p => p.tr === tr), keys = out.get(tr.character)!;
      keys.push({ t, off: me ? me.to - me.x : 0, set: !keys.length });
    }
  }
  LANES.set(tracks, out);
  return out;
}

/** The step-aside at time T: each key eases from wherever the value was towards its own target. */
function offsetAt(keys: Key[], T: number): number {
  let from = 0, to = 0, at = -Infinity, dur = BLEND;
  for (const k of keys) {
    if (k.t > T) break;
    if (!k.set && Math.abs(k.off - to) < 0.5) continue; // same target: let the running ease finish
    from = k.set ? k.off : from + (to - from) * ease01((k.t - at) / dur);
    to = k.off; at = k.t; dur = Math.max(BLEND, 1.5 * Math.abs(to - from) / SIDESTEP); // 1.5 = the ease's peak speed over its average
  }
  return from + (to - from) * ease01((T - at) / dur);
}

export function buildWorld(series: WorldSeries, ep: WorldInput, tm: Timing, areas: Record<string, AreaInfo> = AREAS): SceneWorld[] {
  const memory: Record<string, Record<string, number | null>> = {}; // location id -> character -> x where they were left (null = left the area)
  const pending: Record<string, Record<string, { x1: number; how: How }>> = {}; // location -> character -> a walk that the end of a scene cut off; it carries on in the next scene of the same place
  let prevLoc = "";
  let prevSkip = false; // the previous scene ended with a time_skip: nobody is remembered at a position any more
  const th = trackThings(series as any, ep as any, tm.anchor, areas);
  // World mode is a property of the whole episode: once any scene uses at/move/enter, every scene in a known area is drawn from the world (never swapped back to slots).
  const worldMode = ep.scenes.some(sc => {
    const a = areas[series.locations.find(l => l.id === sc.location)?.backdrop ?? ""];
    return !!a && (sc.actors.some(x => x.at) || sc.events.some(e => { const t = asMove(e).type; return t === "move" || t === "enter"; }));
  });
  const built: SceneWorld[] = ep.scenes.map((sc, si) => {
    const backdrop = series.locations.find(l => l.id === sc.location)?.backdrop ?? "";
    const area = areas[backdrop];
    const width = area?.width ?? 1080;
    const t0 = tm.lines[sc.from]?.start ?? 0, t1 = tm.lines[sc.to]?.end ?? t0;
    const mem = (memory[sc.location] ??= {});
    if (prevSkip) for (const k of Object.keys(mem)) delete mem[k];
    const spot = (n: string | undefined) => area?.spots.find(s => s.name === n);
    const legacy = !area || !worldMode;
    const tracks = new Map<string, Track>();
    const carry = prevLoc === sc.location && !prevSkip ? pending[sc.location] ?? {} : {};
    for (const a of sc.actors) {
      const x0 = spot(a.at)?.x ?? mem[a.character] ?? width / 2;
      const tr: Track = { character: a.character, x0, facing0: a.facing === "left" || a.facing === "right" ? a.facing : x0 < width / 2 ? "right" : "left", spawnT: t0, segs: [] };
      tracks.set(a.character, tr);
      const pend = !spot(a.at) && typeof mem[a.character] === "number" ? carry[a.character] : undefined;
      if (pend) tr.segs.push({ t0, t1: t0 + Math.max(0.3, Math.abs(pend.x1 - x0) / SPEED[pend.how]), x0, x1: pend.x1, how: pend.how, kind: "move", origin: "spot" });
    }
    const moves = sc.events.map(asMove)
      .filter(e => (e.type === "move" || e.type === "enter") && e.character)
      .map(e => ({ e, T: tm.anchor(e.at) }))
      .sort((p, q) => p.T - q.T);
    for (const { e, T } of moves) {
      const to = spot(e.to);
      let tr = tracks.get(e.character!);
      if (e.type === "move") {
        const magic = (MAGIC_OUT as readonly string[]).includes(e.to ?? "") ? (e.to as Origin) : undefined;
        const inside = e.inside === true && to?.kind === "door"; // through the door: gone once they reach it
        const exit = inside || magic !== undefined || e.to === "exit_left" || e.to === "exit_right";
        if (!tr) continue;
        const prev = tr.segs[tr.segs.length - 1], start = prev?.kind === "enter" && prev.t0 > T ? prev.t0 : T; // a walk ordered while they are still away starts once they are back
        const how = (e.how as How | undefined) ?? "walk", x = xAt(tr, start);
        const toX = magic ? x : e.to === "exit_left" ? -OFF : e.to === "exit_right" ? width + OFF : to?.x;
        if (toX === undefined) continue;
        if (prev && prev.t1 > start) { prev.t1 = start; prev.x1 = x; }
        tr.segs.push({ t0: start, t1: start + (magic ? 0.6 : Math.max(0.3, Math.abs(toX - x) / SPEED[how])), x0: x, x1: toX, how, kind: exit ? "exit" : "move", origin: magic ?? (inside ? "door" : "spot") });
      } else {
        const f = spot(e.from);
        const magic = (MAGIC_IN as readonly string[]).includes(e.from ?? "") ? (e.from as Origin) : undefined;
        const fromX = magic ? to?.x : e.from === "left" ? -OFF : e.from === "right" ? width + OFF : f?.x;
        if (fromX === undefined || !to) continue;
        const origin: Origin = magic ?? (f ? (f.kind === "door" ? "door" : f.kind === "window" ? "window" : "spot") : "edge");
        let back = T;
        if (!tr) { tr = { character: e.character!, x0: fromX, facing0: to.x >= fromX ? "right" : "left", spawnT: T, segs: [] }; tracks.set(tr.character, tr); }
        else if (tr.segs[tr.segs.length - 1]?.kind !== "exit") { tr.x0 = fromX; tr.spawnT = T; tr.segs = []; }
        else { const gone = tr.segs[tr.segs.length - 1]!; if (gone.t1 > T) gone.t1 = T; back = Math.max(T, gone.t1 + AWAY); } // left and comes back in the same scene: keep what happened before (it used to erase it, so they were invisible until the return)
        tr.segs.push({ t0: back, t1: back + (magic ? 0.6 : Math.max(0.5, Math.abs(to.x - fromX) / SPEED.walk)), x0: fromX, x1: to.x, how: "walk", kind: "enter", origin });
      }
    }
    const left: Record<string, { x1: number; how: How }> = {};
    // Whoever goes to sleep keeps the bed: a friend who walked up to the same spot used to shove them out of it, and they lay down upside down on the floor.
    if (backdrop === "home_living") for (const e of sc.events) if (e.type === "action" && e.name === "lie_down") { const tr = e.character ? tracks.get(e.character) : undefined; if (tr) tr.sleeps = true; }
    // Who is stretched out when: the camera needs their width (camera.ts). From "lies down" until they do something else or walk.
    for (const tr of tracks.values()) {
      const acts = sc.events.flatMap(e => (e.type === "action" && e.character === tr.character ? [{ name: (e as { name?: string }).name ?? "", T: tm.anchor(e.at) }] : [])).sort((a, b) => a.T - b.T);
      tr.lies = acts.filter(a => a.name === "lie_down" || a.name === "fall_over" || a.name === "faint").map(a => [a.T, Math.min(
        ...acts.filter(b => b.T > a.T && !["lie_down", "stretch", "nod", "shake_head", "tremble"].includes(b.name)).map(b => b.T),
        ...tr.segs.filter(s => s.t0 > a.T).map(s => s.t0), Infinity)] as [number, number]);
    }
    const list = [...tracks.values()];
    TOUCH.set(list, Math.min(Infinity, ...sc.events.flatMap(e => (e as { type: string }).type === "action" && TOUCHING.includes((e as { name: string }).name) ? [tm.anchor(e.at)] : []),
      ...th.scenes[si]!.ops.filter(o => o.kind === "give").map(o => tm.anchor(o.ev.at))));
    const lanes = lanesOf(list, width);
    for (const tr of list) {
      const last = tr.segs[tr.segs.length - 1];
      if (last?.kind === "exit") mem[tr.character] = null;
      else { mem[tr.character] = xAt(tr, t1) + offsetAt(lanes.get(tr.character)!, t1); if (last && last.t1 > t1 + 0.05) left[tr.character] = { x1: last.x1, how: last.how }; } // remembered where they are SEEN, so the next scene starts there
    }
    pending[sc.location] = left;
    prevLoc = sc.location;
    prevSkip = sc.transitionOut === "time_skip" || !!ep.scenes[si + 1]?.timeJump;
    const st = th.scenes[si], spotX = (n?: string) => spot(n)?.x;
    const ops: ThingOp[] = st.ops.map(o => ({ T: tm.anchor(o.ev.at), kind: o.kind, character: o.character, to: o.to, item: o.item, x: spotX(o.spot) })).sort((p, q) => p.T - q.T);
    const things: ThingTrack[] = [...new Set([...st.start.map(s => s.item), ...st.ops.map(o => o.item)])].map(item => {
      const s0 = st.start.find(s => s.item === item);
      return { item, x0: spotX(s0?.spot), holder0: s0?.holder, ops: ops.filter(o => o.item === item) };
    });
    const talk = ep.voiceover.map(l => ({ t0: tm.lines[l.id]?.start ?? Infinity, speaker: l.speaker })).filter(l => l.t0 <= t1);
    return { id: sc.id, location: sc.location, backdrop, width, t0, t1, legacy, tracks: list, things, ops, talk };
  });
  placeThings(built);
  return built;
}

const EDGE = 200; // px: standing apart never pushes anyone closer than this to the end of the set
const AWAY = 0.6; // s somebody who left stays gone before they can come in again (they used to leave and reappear across town on the same frame)
const CLEAR = 170, BODY = 120; // px a lying thing keeps from another thing / from the middle of someone standing there
/** Where each lying thing rests beside its spot (dx). Decided ONCE, when it lands (or when first seen), and kept until it is taken:
 * putting down or picking up one thing never slides the others (creator 2026-12-27). */
function placeThings(worlds: SceneWorld[]): void {
  const kept = new Map<string, { x: number; dx: number }>(); // "place|item" -> where it lies, across scenes
  for (const sw of worlds) {
    const key = (item: string) => `${sw.location}|${item}`;
    const here = new Map<string, number>(); // item -> final x, for what lies in this scene right now
    const land = (item: string, x: number, t: number): number => {
      const who = sample(sw, t + 0.05).filter(p => p.visible), me = who.find(p => Math.abs(p.x - x) < 110);
      let base = x, falls = false;
      if (me) { // put down where someone stands: beside them, away from the others
        const others = who.filter(p => p !== me);
        // tripping: the head goes away from a friend beside them, else away from the way they face (Episode.tsx), so it lands on the FEET side or the body covers it
        falls = !!sw.tracks.find(tr => tr.character === me.character)?.lies?.some(([a]) => Math.abs(a - t) < 0.4);
        const near = others.filter(p => Math.abs(p.x - me.x) <= 460).sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x))[0];
        const side = falls ? ((near ? near.x > me.x : me.facing !== "left") ? 1 : -1)
          : others.length ? (others.reduce((n, p) => n + p.x, 0) / others.length > me.x ? -1 : 1) : me.facing === "left" ? 1 : -1;
        base = me.x + side * 175;
      }
      const near = [0, 1, -1, 2, -2, 3, -3].map(k => base + k * 190);
      if (me && !falls) near.splice(1, 0, 2 * me.x - base); // second choice: their other side, which stays in the picture
      const spots = near.filter(c => c >= 80 && c <= sw.width - 80);
      const noThing = (c: number) => [...here.values()].every(o => Math.abs(o - c) >= CLEAR);
      const at = spots.find(c => noThing(c) && who.every(p => Math.abs(p.x - c) >= BODY)) ?? spots.find(noThing) ?? base;
      here.set(item, at);
      kept.set(key(item), { x, dx: at - x });
      return at - x;
    };
    const lying = sw.things.filter(q => q.x0 !== undefined && q.holder0 === undefined).sort((a, b) => a.item.localeCompare(b.item));
    const old = lying.filter(q => kept.get(key(q.item))?.x === q.x0);
    for (const q of old) { q.dx0 = kept.get(key(q.item))!.dx; here.set(q.item, q.x0! + q.dx0); }
    for (const q of lying) if (!old.includes(q)) q.dx0 = land(q.item, q.x0!, sw.t0);
    for (const o of sw.ops) { // the same objects as in things[].ops
      if (o.kind === "put_down" && o.x !== undefined) { here.delete(o.item); o.dx = land(o.item, o.x, o.T); }
      else { here.delete(o.item); kept.delete(key(o.item)); }
    }
  }
}

/** Who is talking at time t (undefined = narrator or nobody yet). The last line that has started keeps its speaker through the gap. */
export function speakerAt(ep: WorldInput, tm: Timing, t: number): string | undefined {
  let cur: string | undefined;
  for (const l of ep.voiceover) if ((tm.lines[l.id]?.start ?? Infinity) <= t) cur = l.speaker;
  return cur === "narrator" ? undefined : cur;
}

/** Everyone's pose at time t. `speaker` (from speakerAt) makes idle characters turn toward the talker. */
export function sample(sw: SceneWorld, t: number, speaker?: string): Pose[] {
  const lanes = lanesOf(sw.tracks, sw.width);
  const raw = sw.tracks.map(tr => {
    const x = xAt(tr, t) + offsetAt(lanes.get(tr.character)!, t);
    const started = tr.segs.filter(s => s.t0 <= t);
    const cur = started[started.length - 1];
    const gone = cur?.kind === "exit" && t >= cur.t1;
    const moving = cur && t < cur.t1 ? cur : undefined;
    const lastDir = [...started].reverse().map(s => Math.sign(s.x1 - s.x0)).find(d => d !== 0);
    const setOff = [...started].reverse().find(s => s.x1 !== s.x0)?.t0 ?? -Infinity;
    return { tr, x, visible: t >= tr.spawnT && !gone, moving, lastDir, setOff, depth: 0, pass: 0 };
  });
  const px = new Map(raw.map(r => [r.tr.character, r.x]));
  // Who is in front: whoever set off last. It only changes when someone starts walking, never in the middle of passing.
  const order = [...new Set(raw.map(r => r.setOff))].sort((a, b) => a - b);
  for (const r of raw) r.depth = order.indexOf(r.setOff);
  for (const a of raw) for (const b of raw) {
    if (!a.visible || !b.visible || a.depth <= b.depth) continue;
    const near = 1 - Math.abs(a.x - b.x) / GAP;
    if (near > 0) { a.pass = Math.max(a.pass, near); b.pass = Math.min(b.pass, -near); }
  }
  // Whoever is making an entrance or exit right now (0.3 s before to 0.3 s after) is what everyone else looks at. This beats the speaker, and it is the only thing
  // that works on narrator lines, which have no cast speaker (2026-12-18: bunnies looked away while the rat vanished).
  // After the window ends, idle characters KEEP looking at where the last entrance/exit happened, unless a cast member speaks (2026-12-18: they turned away right after the vanish).
  let focus: string | undefined, held: string | undefined, heldT = -Infinity, heldEnd = -Infinity;
  for (const r of raw) for (const s of r.tr.segs) if (s.kind === "enter" || s.kind === "exit") {
    if (t >= s.t0 - 0.3 && t <= s.t1 + 0.3) focus = r.tr.character;
    if (t >= s.t0 - 0.3 && s.t0 >= heldT) { held = r.tr.character; heldT = s.t0; heldEnd = s.t1; }
  }
  // Gaze priority for someone standing still: 1 active entrance/exit, 2 the cast speaker (a speaker looks at their partner), 3 the spot of the last entrance/exit for 2.5 s,
  // 4 the nearest other character on screen (so narrator lines never leave two neighbours back to back), 5 the way they last walked.
  const look = focus ?? speaker ?? (t <= heldEnd + 2.5 ? held : undefined);
  // A speaker with nobody else to look at faces the person they talk to: the last OTHER cast member who spoke (and is on screen), else the nearest one (2026-12-18: speakers faced away = rude).
  const onScr = (o: (typeof raw)[number]) => o.visible && o.x >= 0 && o.x <= sw.width;
  let partner: string | undefined;
  if (speaker) for (let i = sw.talk.length - 1; i >= 0; i--) {
    const l = sw.talk[i]!;
    if (l.t0 <= t && l.speaker !== "narrator" && l.speaker !== speaker && raw.some(o => o.tr.character === l.speaker && onScr(o))) { partner = l.speaker; break; }
  }
  const addressee = (r: (typeof raw)[number]): string | undefined => {
    if (partner) return partner;
    let best: string | undefined, d = Infinity;
    for (const o of raw) if (o !== r && onScr(o) && Math.abs(o.x - r.x) < d) { d = Math.abs(o.x - r.x); best = o.tr.character; }
    return best;
  };
  return raw.map(r => {
    const me = r.tr.character;
    const target = look && look !== me ? look : speaker === me ? addressee(r) : speaker && speaker !== me ? speaker : undefined;
    const aim = target ?? addressee(r);
    const m = r.moving, sx = aim ? px.get(aim) : undefined;
    const facing: Dir = m && m.x1 !== m.x0 ? (m.x1 > m.x0 ? "right" : "left")
      : sx !== undefined && sx !== r.x ? (sx > r.x ? "right" : "left")
      : r.lastDir ? (r.lastDir > 0 ? "right" : "left") : r.tr.facing0;
    const appear = m?.kind === "enter" && ["door", "window", "poof", "drop", "dig"].includes(m.origin) ? (m.origin as Pose["appear"]) : "none";
    const leave = m?.kind === "exit" && (["poof", "zoom_up", "dig"].includes(m.origin) || (m.origin === "door" && (t - m.t0) / (m.t1 - m.t0) > 0.7)) ? (m.origin as Pose["leave"]) : "none"; // door: only the last steps, so the name tag stays while they walk up
    return { character: r.tr.character, x: r.x, visible: r.visible, facing, how: m && m.x1 !== m.x0 ? m.how : "idle", phase: m ? (t - m.t0) / (m.t1 - m.t0) : 0, appear, leave, depth: r.depth, pass: r.pass,
      lies: !(r.tr.sleeps && Math.abs(r.x - BED) < 140) && !!r.tr.lies?.some(([a, b]) => t >= a && t < b) };
  });
}

/** Where every thing of the scene is at time t: lying at x, or held by someone. `since` = when it last changed hands (for the pop cue). */
export function sampleThings(sw: SceneWorld, t: number): ThingPose[] {
  return sw.things.map(tt => {
    let x = tt.x0, dx = tt.dx0, holder = tt.holder0, since = -Infinity, shown = x !== undefined || holder !== undefined;
    for (const o of tt.ops) {
      if (o.T > t) break;
      if (o.kind === "eat") { x = undefined; holder = undefined; since = o.T; shown = false; continue; } // gone
      if (o.kind === "put_down") { x = o.x; dx = o.dx; holder = undefined; } else { holder = o.to ?? o.character; x = undefined; }
      since = o.T; shown = true;
    }
    return { item: tt.item, x, dx, holder, since, shown };
  });
}

/** Timing-dependent check (run on estimated timing by check.ts): is the character really next to the thing when it snaps into the hand? */
export function thingProblems(ws: SceneWorld[]): string[] {
  const out: string[] = [];
  for (const sw of ws) {
    if (sw.legacy) continue;
    for (const o of sw.ops) {
      const ps = sample(sw, o.T), me = ps.find(p => p.character === o.character);
      if (!me) continue;
      if (o.kind === "pick_up") {
        const tp = sampleThings(sw, o.T - 1e-3).find(q => q.item === o.item);
        if (tp?.x !== undefined && Math.abs(tp.x - me.x) > 350) out.push(`${sw.id}: when ${o.character} picks up the ${o.item}, ${o.character} is still about ${Math.round(Math.abs(tp.x - me.x))} px away from it (still walking there, or the pick_up is anchored too early). Anchor the pick_up on a later word, or start the move earlier.`);
      }
      if (o.kind === "give") {
        const you = ps.find(p => p.character === o.to);
        if (you && Math.abs(you.x - me.x) > 560) out.push(`${sw.id}: when ${o.character} gives the ${o.item} to ${o.to}, they are still about ${Math.round(Math.abs(you.x - me.x))} px apart. Anchor the give on a later word, or move them next to each other earlier.`);
      }
    }
  }
  return out;
}
