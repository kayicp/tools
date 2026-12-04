/** Helpers that return SVG path strings, for use with shape(). */
import { TAU, rng } from './math';

type Pt = [number, number];
const n = (v: number): string => String(Math.round(v * 100) / 100);

export const rect = (x: number, y: number, w: number, h: number): string =>
  `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;

export function roundRect(x: number, y: number, w: number, h: number, r: number): string {
  const k = Math.min(r, w / 2, h / 2);
  const iw = w - 2 * k;
  const ih = h - 2 * k;
  return (
    `M${n(x + k)} ${n(y)}h${n(iw)}a${n(k)} ${n(k)} 0 0 1 ${n(k)} ${n(k)}` +
    `v${n(ih)}a${n(k)} ${n(k)} 0 0 1 ${n(-k)} ${n(k)}` +
    `h${n(-iw)}a${n(k)} ${n(k)} 0 0 1 ${n(-k)} ${n(-k)}` +
    `v${n(-ih)}a${n(k)} ${n(k)} 0 0 1 ${n(k)} ${n(-k)}z`
  );
}

export const ellipse = (cx: number, cy: number, rx: number, ry: number): string =>
  `M${n(cx - rx)} ${n(cy)}a${n(rx)} ${n(ry)} 0 1 0 ${n(2 * rx)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-2 * rx)} 0z`;

export const circle = (cx: number, cy: number, r: number): string => ellipse(cx, cy, r, r);

export function polygon(pts: Pt[]): string {
  return pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${n(x)} ${n(y)}`).join('') + 'z';
}

export function star(cx: number, cy: number, outer: number, inner: number, points = 5, rotDeg = -90): string {
  const pts: Pt[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (rotDeg * Math.PI) / 180 + (i * Math.PI) / points;
    const r = i % 2 === 0 ? outer : inner;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return polygon(pts);
}

/** Smooth curve through points (Catmull-Rom converted to Bezier). */
export function smooth(pts: Pt[], closed = true, tension = 0.5): string {
  const N = pts.length;
  if (N < 2) return '';
  const at = (i: number): Pt => (closed ? pts[(i + N) % N] : pts[Math.min(N - 1, Math.max(0, i))]);
  const k = tension / 3;
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  const segs = closed ? N : N - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    d +=
      `C${n(p1[0] + (p2[0] - p0[0]) * k)} ${n(p1[1] + (p2[1] - p0[1]) * k)} ` +
      `${n(p2[0] - (p3[0] - p1[0]) * k)} ${n(p2[1] - (p3[1] - p1[1]) * k)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return closed ? d + 'z' : d;
}

/** Soft lumpy circle. Good for clouds, bushes, rocks. Same seed gives the same blob. */
export function blob(cx: number, cy: number, r: number, seed: number, wobble = 0.18, count = 8): string {
  const rand = rng(seed);
  const pts: Pt[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU;
    const rr = r * (1 + (rand() * 2 - 1) * wobble);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return smooth(pts, true);
}

/**
 * Hand-cut looking closed shape centered on (0,0): an ellipse whose outline is nudged by a small
 * seeded random amount. Same seed = same shape. wobble 0.02 = almost round, 0.08 = lumpy.
 */
export function organic(rx: number, ry: number, seed: number, wobble = 0.05, count = 10): string {
  const rand = rng(seed);
  const phase = rand() * TAU;
  const pts: Pt[] = [];
  for (let i = 0; i < count; i++) {
    const a = phase + (i / count) * TAU + (rand() - 0.5) * 0.12;
    const k = 1 + (rand() * 2 - 1) * wobble;
    pts.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k]);
  }
  return smooth(pts, true);
}
