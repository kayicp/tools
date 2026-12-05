/**
 * Camera moves (T8). Words: cam:push-in cam:pull-out cam:pan-left cam:pan-right cam:shake cam:punch cam:follow:<character> cam:reset
 * Contract: see CamDef in registry.ts. Each move is a pure function of s (seconds since it started) and the pose it started from.
 * After `dur` it returns the pose the camera STAYS in. shake and punch return to where they began.
 * The world is exactly 1080x1920, so zoom never goes below 1 and the view is kept inside the world (no empty edges).
 * Add a move: add an entry to CAM_MOVES. It shows up in scripts and in the Studio help by itself.
 */
import { H, W, clamp, ease, lerp } from '../engine';
import type { CamDef, CamPose } from './registry';

const REST: CamPose = { x: W / 2, y: H / 2, zoom: 1, rotation: 0, offX: 0, offY: 0 };
/** A pose without shake offset. A move that was cut off by the next one must not leave a shake behind. */
const calm = (p: CamPose): CamPose => ({ ...p, offX: 0, offY: 0 });
/** Zoom at least 1 and the view inside the world. */
function inside(p: CamPose): CamPose {
  const zoom = Math.max(1, p.zoom);
  const hw = W / 2 / zoom;
  const hh = H / 2 / zoom;
  return { ...p, zoom, x: clamp(p.x, hw, W - hw), y: clamp(p.y, hh, H - hh) };
}
const mix = (a: CamPose, b: CamPose, k: number): CamPose => ({
  ...a,
  x: lerp(a.x, b.x, k),
  y: lerp(a.y, b.y, k),
  zoom: lerp(a.zoom, b.zoom, k),
});

/** A move that glides to a target pose and stays there. */
const glide = (id: string, dur: number, target: (from: CamPose, o: { target?: { x: number; y: number } }) => CamPose): CamDef => ({
  id,
  dur,
  pose(s, from, o) {
    const a = calm(from);
    return mix(a, inside(target(a, o)), ease.inOutCubic(clamp(s / dur)));
  },
});

/** Faces live around y=640..800, so pushing in also moves the view up toward them. */
const FACE_Y = 800;

export const CAM_MOVES: CamDef[] = [
  glide('push-in', 0.8, (a) => ({ ...a, zoom: Math.min(2.2, a.zoom * 1.3), y: lerp(a.y, FACE_Y, 0.8) })),
  glide('pull-out', 0.8, (a) => ({ ...a, zoom: Math.max(1, a.zoom / 1.3), y: lerp(a.y, H / 2, 0.6) })),
  // Panning needs spare picture at the sides, so these also zoom in to at least 1.2.
  glide('pan-left', 1.0, (a) => ({ ...a, zoom: Math.max(a.zoom, 1.2), x: a.x - 240 })),
  glide('pan-right', 1.0, (a) => ({ ...a, zoom: Math.max(a.zoom, 1.2), x: a.x + 240 })),
  // cam:follow:bun glides to the named character. Without a valid name it does nothing.
  glide('follow', 0.7, (a, o) => (o.target ? { ...a, zoom: Math.max(a.zoom, 1.25), x: o.target.x, y: o.target.y } : a)),
  glide('reset', 0.8, () => REST),
  {
    id: 'shake',
    dur: 0.5,
    pose(s, from) {
      const a = calm(from);
      if (s >= 0.5) return a;
      // Shakes hard, dies out. A little zoom hides the edges the shake would show.
      const ramp = Math.min(1, s / 0.05); // offset and zoom grow together, or the first frame shows an empty edge
      const fade = ramp * (1 - s / 0.5) ** 2;
      const grow = ramp * (1 - s / 0.5);
      return { ...a, zoom: a.zoom * (1 + 0.035 * grow), offX: Math.sin(s * 71.3) * 18 * fade, offY: Math.cos(s * 59.7) * 18 * fade };
    },
  },
  {
    id: 'punch',
    dur: 0.5,
    // Fast zoom in, then settles back. Use it on a surprise.
    pose(s, from) {
      const a = calm(from);
      if (s >= 0.5) return a;
      const k = s < 0.12 ? ease.outCubic(s / 0.12) : 1 - ease.inOutCubic((s - 0.12) / 0.38);
      return inside({ ...a, zoom: a.zoom * (1 + 0.15 * k) });
    },
  },
];
