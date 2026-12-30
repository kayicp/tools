// Shot rhythm: the picture CUTS between wide and closer framings, centred on whoever is in it. Pure functions (Remotion renders out of order).
// The opening is close (the hook, and the first frame people see), the narrator gets a wide shot, a talking character a closer one.
// The closeness is only the WISH: a shot is sized once, from its widest moment, so no friend is ever cut at the sides.

export type ShotLine = { start: number; speaker: string; text: string };
export type Shot = { start: number; end: number; wish: number };
export type Span = [lo: number, hi: number]; // screen x that has to stay in the picture
export const SHOT = { hook: 1.34, loud: 1.36, talk: 1.28, mid: 1.1, wide: 1, creep: 0.035, shortest: 2.4 };

/** The shots of one scene: a cut at the start of a line, never sooner than SHOT.shortest after the last. */
export function shotsOf(lines: ShotLine[], opening: boolean, end: number): Shot[] {
  const out: Shot[] = [];
  for (const l of lines) {
    const prev = out[out.length - 1];
    if (prev && l.start - prev.start < SHOT.shortest) continue;
    let wish = !prev && opening ? SHOT.hook : l.speaker === "narrator" ? SHOT.wide : /!/.test(l.text) ? SHOT.loud : SHOT.talk;
    // two shots of the same size in a row would be a jump cut: take the other size
    if (prev && Math.abs(wish - prev.wish) < 0.12) wish = prev.wish > 1.15 ? SHOT.wide : SHOT.talk;
    if (prev) prev.end = l.start;
    out.push({ start: prev ? l.start : -Infinity, end, wish });
  }
  if (out[0]) out[0].start = lines[0]!.start;
  return out;
}

/** Zoom and zoom centre for time t. `spanAt` says what must be in the picture at a moment (null = nobody). */
export function frameShot(shots: Shot[], opening: boolean, t: number, spanAt: (u: number) => Span | null): { zoom: number; mid: number } {
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1]!.start) i++;
  const s = shots[i];
  if (!s) return { zoom: 1, mid: 540 };
  let lo = Infinity, hi = -Infinity;
  for (let u = s.start; ; u += 0.2) {
    const span = spanAt(Math.min(u, s.end - 0.02));
    if (span) { lo = Math.min(lo, span[0]); hi = Math.max(hi, span[1]); }
    if (u >= s.end - 0.02) break;
  }
  if (hi <= lo) return { zoom: 1, mid: 540 };
  lo = Math.max(0, lo); hi = Math.min(1080, hi);
  const age = Math.min(1, Math.max(0, (t - s.start) / (s.end - s.start)));
  const wish = s.wish + (opening && i === 0 ? -0.08 : SHOT.creep) * age; // the opening eases out, every other shot leans in
  const zoom = Math.max(1, Math.min(wish, 1080 / (hi - lo)));
  return { zoom, mid: (lo + hi) / 2 };
}
