/**
 * THE LOOK (see docs/STYLE_GUIDE.md). Flat colors only: no gradients, no outlines.
 * Every volume = 3 flat shapes: DARK (biggest, the silhouette), BASE (inset, shifted up-left,
 * so a dark rim shows bottom/right), LIGHT (small highlight patch). Shapes are slightly lumpy.
 */
import { clamp, g, organic, shape, type Item } from '../engine';

export interface Tones {
  dark: string;
  base: string;
  light: string;
}

function hexToHsl(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  const r = ((v >> 16) & 255) / 255,
    gg = ((v >> 8) & 255) / 255,
    b = (v & 255) / 255;
  const max = Math.max(r, gg, b),
    min = Math.min(r, gg, b),
    l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (gg - b) / d + (gg < b ? 6 : 0) : max === gg ? (b - r) / d + 2 : (r - gg) / d + 4;
  return [h * 60, s, l];
}
function hslToHex(h: number, s: number, l: number): string {
  const hh = (((h % 360) + 360) % 360) / 360;
  const f = (n: number): number => {
    const k = (n + hh * 12) % 12;
    const a = clamp(s) * Math.min(clamp(l), 1 - clamp(l));
    return Math.round(255 * (clamp(l) - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return '#' + [f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
/** Derive dark and light from a base color (hue shifts slightly, like cel shading). Override any. */
export function tones(base: string, o: Partial<Tones> = {}): Tones {
  const [h, s, l] = hexToHsl(base);
  return {
    base,
    dark: o.dark ?? hslToHex(h - 8, s + 0.06, l - 0.17),
    light: o.light ?? hslToHex(h + 6, s - 0.05, l + 0.12),
  };
}

export interface VolOpts {
  x?: number;
  y?: number;
  rotation?: number;
  name?: string;
  seed?: number;
  wobble?: number;
  /** Base size relative to the silhouette. Smaller = thicker dark rim. */
  inset?: number;
  /** false = no highlight. Object = custom highlight placement (relative to the volume's center). */
  light?: boolean | { x: number; y: number; rx: number; ry: number; rot: number };
  /** Use this path (centered on 0,0) for the dark silhouette instead of a generated one. */
  d?: string;
}

/** One lit volume: dark silhouette, inset base, small highlight. Centered on (0,0). */
export function vol(rx: number, ry: number, t: Tones, o: VolOpts = {}): Item {
  const seed = o.seed ?? 1;
  const wob = o.wobble ?? 0.045;
  const inset = o.inset ?? 0.91;
  const parts: Item[] = [
    shape(o.d ?? organic(rx, ry, seed, wob), { fill: t.dark }),
    shape(organic(rx * inset, ry * (inset - 0.01), seed + 7, wob), { x: -rx * 0.035, y: -ry * 0.075, fill: t.base }),
  ];
  if (o.light !== false) {
    const L =
      typeof o.light === 'object' ? o.light : { x: -rx * 0.36, y: -ry * 0.52, rx: rx * 0.3, ry: ry * 0.16, rot: -24 };
    parts.push(shape(organic(L.rx, L.ry, seed + 13, wob), { x: L.x, y: L.y, rotation: L.rot, fill: t.light }));
  }
  return g({ x: o.x, y: o.y, rotation: o.rotation, name: o.name }, parts);
}
