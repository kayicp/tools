// Push-ins as ONE continuous camera move (creator 2026-12-25: with several zooms the picture snapped back to wide before zooming in again).
// Zoom in once, glide from one thing to the next, zoom out once. Pure functions of time, continuous in t: Remotion renders frames out of order.
export const PUSH_IN = 0.35;   // s to zoom in, and to zoom out
export const GLIDE = 0.55;     // s to move from one target to the next
export const BRIDGE = 1.2;     // a gap this short between two zooms is not worth zooming out for

const c01 = (v: number): number => Math.min(1, Math.max(0, v));
export const smooth = (v: number): number => { const c = c01(v); return c * c * (3 - 2 * c); };
export const lerp = (a: number, b: number, w: number): number => a + (b - a) * w;

// ---------- close-ups ----------
export type Cue = { t0: number; len: number };
export type Aim = { x: number; y: number; most: number };   // screen point, and how much extra zoom (0.9 = 1.9x)

/** The close-up move going on at time t: `k` = how far zoomed in (0..1), the gliding aim, the cue in charge and `own` (0..1) for what belongs to that cue only. */
export function closeupAt<C extends Cue>(cues: C[], t: number, aimOf: (c: C) => Aim | undefined): { k: number; aim: Aim; cue: C; own: number } | undefined {
  const sorted = [...cues].sort((a, b) => a.t0 - b.t0);
  let group: C[] = [], to = -Infinity;
  for (const c of sorted) {
    if (group.length && c.t0 > to + BRIDGE) {
      if (t < to) break;
      group = []; to = -Infinity;
    }
    group.push(c); to = Math.max(to, c.t0 + c.len);
  }
  if (!group.length || t < group[0]!.t0 || t >= to) return undefined;
  let aim: Aim | undefined, cue = group[0]!, next = to;
  for (let i = 0; i < group.length; i++) {
    const c = group[i]!;
    if (i && c.t0 > t) { next = c.t0; break; }
    cue = c;
    const a = aimOf(c);
    if (!a) continue;
    const w: number = aim ? smooth((t - c.t0) / GLIDE) : 1;
    aim = aim ? { x: lerp(aim.x, a.x, w), y: lerp(aim.y, a.y, w), most: lerp(aim.most, a.most, w) } : a;
  }
  if (!aim) return undefined;
  const k = smooth((t - group[0]!.t0) / PUSH_IN) * smooth((to - t) / PUSH_IN);
  return { k, aim, cue, own: smooth((t - cue.t0) / PUSH_IN) * smooth((next - t) / PUSH_IN) };
}

/** Close-ups. Distances are from the thing (screen px before the lens); `left`/`right` = the picture's edges, where the window stops. */
export type Face = { d: number; half: number; need: boolean }; // need = must be in (the talker, the holder)
const inOrOut = (f: Face, c: number, half: number) => Math.abs(f.d - c) <= half - f.half + 0.5 || (!f.need && Math.abs(f.d - c) >= half + f.half - 0.5);

/** Would the plain close-up, centred on the thing, leave a face half in the window? */
export function slices(faces: Face[], left: number, right: number, most: number): boolean {
  const half = 540 / (1 + most), c = Math.min(Math.max(0, left + half), right - half);
  return !faces.every(f => inOrOut(f, c, half));
}

/** A framing where every face is wholly in or wholly out: from the usual zoom outwards, then tighter. Centred as near the thing as possible. */
export function cleanFrame(faces: Face[], room: number, left: number, right: number, base: number, least = 0.3, tight = 1.5): { dx: number; most: number } | undefined {
  const tries: number[] = [];
  for (let m = base; m >= least - 1e-6; m -= 0.05) tries.push(m);
  for (let m = base + 0.05; m <= tight + 1e-6; m += 0.05) tries.push(m);
  for (const most of tries) {
    // the thing stays `room` inside the window, as far as the picture's edges allow that
    const half = 540 / (1 + most), edge = (v: number) => Math.min(Math.max(v, left + half), right - half), lo = edge(room - half), hi = edge(half - room);
    const ok = (c: number) => c >= lo - 0.5 && c <= hi + 0.5 && faces.every(f => inOrOut(f, c, half));
    const best = [0, lo, hi, ...faces.flatMap(f => [-1, 1].flatMap(k => [f.d + k * (half - f.half), f.d + k * (half + f.half)]))].filter(ok).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
    if (best !== undefined) return { dx: best, most };
  }
  return undefined;
}

/** How much a spoken line counts at time t (eases in just before it, out just after), so the framing never jumps when a line starts. */
export const lineWeight = (t: number, start: number, end: number): number => smooth((t - (start - 0.3)) / 0.35) * smooth((end + 0.35 - t) / 0.35);

// ---------- punch_in / push_to_face ----------
export type ZoomEv = { move: string; t0: number; dur?: number };
export type Held<E> = E & { until: number };

/** The zoom-ins with the time each one is let go. One that is followed closely by another stays until the new one is fully in; punch_out lets them all go. */
export function heldZooms<E extends ZoomEv>(evs: E[]): Held<E>[] {
  const ins = evs.filter(e => e.move === "punch_in" || e.move === "push_to_face").sort((a, b) => a.t0 - b.t0);
  const out = evs.filter(e => e.move === "punch_out").map(e => e.t0);
  return ins.map((e, i) => {
    let until = e.dur === undefined ? Infinity : e.t0 + e.dur;
    const next = ins[i + 1];
    if (next && next.t0 <= until + BRIDGE) until = next.t0 + GLIDE + 0.15;
    for (const T of out) if (T > e.t0 && T < until) until = T;
    return { ...e, until };
  });
}
export const holdAt = (until: number, t: number): number => 1 - smooth((t - until) / 0.3);

/** The point (x) a face zoom grows around: glides from face to face, returns to the middle (540) when the zoom is let go. */
export function originAt<E extends ZoomEv>(held: Held<E>[], t: number, xOf: (e: E) => number | undefined): number {
  let o = 540;
  for (const e of held) {
    if (t < e.t0) continue;
    const x = e.move === "push_to_face" ? xOf(e) : 540;
    if (x !== undefined) o = lerp(o, x, smooth((t - e.t0) / GLIDE) * holdAt(e.until, t));
  }
  return o;
}
