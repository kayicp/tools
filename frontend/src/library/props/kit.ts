/**
 * Shared helpers for the props kit (docs/TASKS.md T4). Flat 3-tone, no outlines.
 * Props are centered on (0,0), about 100 to 160 px, deterministic (seeded).
 * make() returns root > body(scale) > parts. Move or animate `root` freely; update(t) only moves inner parts.
 */
import { g, organic, rng, shape, type Item } from '../../engine';
import type { Tones } from '../style';

export interface PropOpts {
  label?: string;
  scale?: number;
  seed?: number;
}
export interface PropInstance {
  root: Item;
  update?(t: number): void;
  /** The director calls this once with the time the prop appears, so update(t) can count from it (T12). Optional. */
  start?(t0: number): void;
  /** Where a hand holds it, in root space. */
  grip?: { x: number; y: number };
}
export interface PropDef {
  id: string;
  make(o?: PropOpts): PropInstance;
}
export interface Built {
  parts: Item[];
  update?(t: number): void;
  start?(t0: number): void;
  grip?: { x: number; y: number };
}

export function prop(id: string, build: (seed: number, label?: string) => Built): PropDef {
  return {
    id,
    make(o: PropOpts = {}): PropInstance {
      const k = o.scale ?? 1;
      const b = build(o.seed ?? 1, o.label);
      const grip = b.grip ?? { x: 0, y: 0 };
      const root = g({ name: id }, [g({ name: 'body', scale: k }, b.parts)]);
      return { root, update: b.update, start: b.start, grip: { x: grip.x * k, y: grip.y * k } };
    },
  };
}

type Pt = [number, number];
const n = (v: number): string => String(Math.round(v * 100) / 100);

/** Hand-cut polygon: corners rounded by r and nudged by a seeded jitter of up to j px. */
export function cutPath(pts: Pt[], r: number, seed: number, j = 2): string {
  const rand = rng(seed);
  const p = pts.map(([x, y]): Pt => [x + (rand() * 2 - 1) * j, y + (rand() * 2 - 1) * j]);
  let d = '';
  p.forEach((v, i) => {
    const a = p[(i + p.length - 1) % p.length];
    const b = p[(i + 1) % p.length];
    const toward = (q: Pt): Pt => {
      const len = Math.hypot(q[0] - v[0], q[1] - v[1]) || 1;
      const f = Math.min(r, len / 2) / len;
      return [v[0] + (q[0] - v[0]) * f, v[1] + (q[1] - v[1]) * f];
    };
    const s = toward(a);
    const e = toward(b);
    d += `${i === 0 ? 'M' : 'L'}${n(s[0])} ${n(s[1])}Q${n(v[0])} ${n(v[1])} ${n(e[0])} ${n(e[1])}`;
  });
  return d + 'z';
}

/** Hand-cut rectangle centered on (cx,cy). */
export const slab = (cx: number, cy: number, w: number, h: number, r: number, seed: number, j = 1.8): string =>
  cutPath(
    [
      [cx - w / 2, cy - h / 2],
      [cx + w / 2, cy - h / 2],
      [cx + w / 2, cy + h / 2],
      [cx - w / 2, cy + h / 2],
    ],
    r,
    seed,
    j,
  );

/** Lumpy highlight or patch. */
export const patch = (x: number, y: number, rx: number, ry: number, fill: string, seed: number, rotation = 0): Item =>
  shape(organic(rx, ry, seed, 0.04), { x, y, rotation, fill });

/**
 * 3-tone volume for ANY path (vol() in style.ts only suits round things):
 * dark silhouette, then the base color shifted up-left and clipped inside it.
 */
export function cut(d: string, t: Tones, rim = 9, extra: Item[] = []): Item {
  return g({}, [
    shape(d, { fill: t.dark }),
    g({ clip: d }, [shape(d, { x: -rim * 0.55, y: -rim, fill: t.base }), ...extra]),
  ]);
}

/** Thick 3-tone line (handles, strings, rings). A line shape, not an outline. */
export function tube(d: string, width: number, t: Tones): Item {
  return g({}, [
    shape(d, { stroke: { color: t.dark, width } }),
    shape(d, { x: -width * 0.07, y: -width * 0.12, stroke: { color: t.base, width: width * 0.66 } }),
  ]);
}
