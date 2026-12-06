/** Shared helpers for species files (T6). Flat 3-tone shapes from polygons, and palette lookup. */
import { g, shape, type Item } from '../../engine';
import type { Tones } from '../style';

export type Pt = [number, number];

/** Closed polygon path with rounded corners (radius r px). */
export function roundPoly(pts: Pt[], r: number): string {
  const n = pts.length;
  const f = (v: number): string => v.toFixed(1);
  let d = '';
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ra = Math.min(r, la / 2) / la, rb = Math.min(r, lb / 2) / lb;
    d += `${i ? 'L' : 'M'}${f(p[0] + (a[0] - p[0]) * ra)} ${f(p[1] + (a[1] - p[1]) * ra)}Q${f(p[0])} ${f(p[1])} ${f(p[0] + (b[0] - p[0]) * rb)} ${f(p[1] + (b[1] - p[1]) * rb)}`;
  }
  return d + 'z';
}

/** A lit polygon: dark silhouette, base shrunk toward the centre and shifted up-left (dark rim bottom/right). */
export function poly3(pts: Pt[], t: Tones, o: { r?: number; inset?: number; x?: number; y?: number; rotation?: number; light?: boolean } = {}): Item {
  const r = o.r ?? 10, k = o.inset ?? 0.8;
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const w = Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0]));
  const inner = pts.map((p): Pt => [cx + (p[0] - cx) * k - w * 0.02, cy + (p[1] - cy) * k - w * 0.04]);
  const parts: Item[] = [shape(roundPoly(pts, r), { fill: t.dark }), shape(roundPoly(inner, r * 0.8), { fill: t.base })];
  if (o.light) {
    const lp = inner.map((p): Pt => [cx + (p[0] - cx) * 0.4 - w * 0.06, cy + (p[1] - cy) * 0.4 - w * 0.08]);
    parts.push(shape(roundPoly(lp, r * 0.4), { fill: t.light }));
  }
  return g({ x: o.x, y: o.y, rotation: o.rotation }, parts);
}

/** Pick a named palette; unknown or missing name = 'default'. */
export function pick<T>(table: Record<string, T> & { default: T }, name?: string): T {
  return (name && table[name]) || table.default;
}
