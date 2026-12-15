/**
 * Shape kits for the Creator (docs/CREATOR_V2.md, slice C1). Ears, tails, teeth, whiskers, pupils and eye styles that ANY species can wear,
 * plus the number tweaks (head, eyes, ears, tail). critter.ts reads one `Parts` object. No `parts` = the species draws exactly as before.
 * Flat 3-tone, built with vol() / poly3(). Owner: Claude A.
 */
import { g, organic, shape, type Item } from '../../engine';
import { tones, vol, type Tones } from '../style';
import { poly3, roundPoly } from './kit';
import type { Look } from './critter';

/** Word kits that are built. Anything else the parser knows from docs/CREATOR_V2.md says "not built yet". */
export const EAR_WORDS = ['pointed', 'round', 'long', 'floppy', 'folded', 'tiny', 'bunny', 'big-round', 'tall-pointed', 'bat', 'elf', 'tufted', 'one-up-one-down', 'none'];
export const TAIL_WORDS = ['none', 'short', 'long', 'fluffy', 'curly', 'bushy', 'thin', 'round', 'puff'];
export const TEETH_WORDS = ['none', 'buck', 'fang'];
export const WHISKER_WORDS = ['none', 'short', 'long'];
export const PUPIL_WORDS = ['dot', 'big', 'small', 'slit', 'star', 'heart'];
export const EYE_STYLE_WORDS = ['round', 'oval', 'wide', 'narrow', 'sleepy', 'sparkle', 'dot', 'sharp'];

/** Everything the Creator can change on one character (all optional; numbers are multipliers of the species, 1 = unchanged). */
export interface Parts {
  /** [width, height] multipliers of the head. */
  head?: [number, number];
  eyeSize?: number;
  /** Distance between the eyes. */
  eyeGap?: number;
  /** 1 = as the species; each 0.1 moves the eyes 6 px (down is more). */
  eyeY?: number;
  /** Same idea for the mouth. */
  mouthY?: number;
  earSize?: number;
  earGap?: number;
  tailSize?: number;
  ear?: string;
  tail?: string;
  teeth?: string;
  whiskers?: string;
  eyeStyle?: string;
  pupil?: string;
  lashes?: boolean;
  /** 0..1: extra eyelid closure, always on. */
  sleepy?: number;
  /** 0..1: how strong the cheek blush is (1 = as the species). */
  blush?: number;
  /** Cheek color #rrggbb. */
  cheeks?: string;
  /** Iris color. */
  eyes?: Tones;
  /** Patch color #rrggbb: flat blobs on shoulders, one flank, one thigh. */
  patches?: string;
}

// ---------------------------------------------------------------- ears
/** ax, ay: where the ear's base sits, as a fraction of the head's half width and half height (so it follows head size). dir 1 = ear stands up, -1 = it hangs down. base = resting angle in degrees. */
export interface EarKit {
  ax: number;
  ay: number;
  dir: 1 | -1;
  base: number;
  make(l: Look, side: -1 | 1): Item;
}
type Side = -1 | 1;

const tri = (l: Look, side: Side, w: number, h: number): Item =>
  g({}, [
    poly3([[-w, 10], [w, 10], [10 * side, -h]], l.body, { r: 12, light: false }),
    poly3([[-w * 0.48, 4], [w * 0.48, 4], [6 * side, -h * 0.62]], l.inner, { r: 8 }),
  ]);
const oval = (l: Look, side: Side, rx: number, ry: number, y: number, k = 0.55): Item =>
  g({}, [
    vol(rx, ry, l.body, { y, seed: 60 + side, light: { x: -rx * 0.3, y: y - ry * 0.45, rx: rx * 0.27, ry: ry * 0.12, rot: -30 } }),
    vol(rx * k, ry * (k + 0.1), l.inner, { y: y + ry * 0.05, seed: 70 + side, light: false }),
  ]);

export const EARS: Record<string, EarKit> = {
  none: { ax: 0, ay: 0, dir: 1, base: 0, make: () => g({}) },
  long: {
    ax: 0.43, ay: -0.76, dir: 1, base: 7,
    make: (l, side) =>
      g({}, [
        vol(40, 114, l.body, { y: -104, seed: 60 + side, light: { x: -12, y: -52, rx: 11, ry: 40, rot: 4 } }),
        vol(21, 82, l.inner, { y: -98, seed: 70 + side, light: false }),
      ]),
  },
  'big-round': {
    ax: 0.82, ay: -0.6, dir: 1, base: 10,
    make: (l, side) =>
      g({}, [
        vol(84, 82, l.body, { y: -56, seed: 61 + side, light: { x: -26, y: -40, rx: 22, ry: 9, rot: -35 } }),
        vol(56, 54, l.inner, { y: -54, seed: 71 + side, light: false }),
      ]),
  },
  round: { ax: 0.7, ay: -0.8, dir: 1, base: 6, make: (l, side) => oval(l, side, 54, 54, -38, 0.6) },
  tiny: { ax: 0.6, ay: -0.85, dir: 1, base: 5, make: (l, side) => oval(l, side, 28, 28, -18, 0.55) },
  floppy: {
    ax: 0.78, ay: -0.55, dir: -1, base: -4,
    make: (l, side) =>
      g({}, [
        vol(54, 124, l.body, { x: side * 34, y: 100, rotation: side * -14, seed: 63 + side, light: false }),
        vol(30, 92, l.inner, { x: side * 37, y: 98, rotation: side * -14, seed: 73 + side, light: false }),
      ]),
  },
  pointed: { ax: 0.62, ay: -0.78, dir: 1, base: 4, make: (l, side) => tri(l, side, 46, 112) },
  'tall-pointed': { ax: 0.55, ay: -0.78, dir: 1, base: 4, make: (l, side) => tri(l, side, 40, 170) },
  bat: { ax: 0.6, ay: -0.78, dir: 1, base: 6, make: (l, side) => tri(l, side, 64, 150) },
  folded: {
    ax: 0.64, ay: -0.76, dir: 1, base: 4,
    make: (l, side) =>
      g({}, [
        poly3([[-46, 10], [46, 10], [42, -70], [side * 46, -104], [-side * 4, -92], [-36, -62]], l.body, { r: 12, light: false }),
        poly3([[-22, 4], [22, 4], [20, -50], [side * 8, -66]], l.inner, { r: 8 }),
      ]),
  },
  tufted: {
    ax: 0.62, ay: -0.78, dir: 1, base: 4,
    make: (l, side) =>
      g({}, [
        tri(l, side, 46, 112),
        shape('M2 -108L-10 -142M4 -110L6 -148M6 -108L20 -140', { fill: null, stroke: { color: l.body.dark, width: 7 }, x: side * 6 }),
      ]),
  },
  elf: {
    ax: 0.97, ay: -0.12, dir: 1, base: 0,
    make: (l, side) => g({}, [g({ rotation: side * 68 }, [tri(l, side, 34, 130)])]),
  },
};
EARS.bunny = EARS.long;

// ---------------------------------------------------------------- tails
export interface TailKit {
  wiggle: number;
  make(l: Look): Item;
}
const curve = (d: string, c: Tones, outer: number, inner: number): Item =>
  g({}, [
    shape(d, { fill: null, stroke: { color: c.dark, width: outer } }),
    shape(d, { fill: null, stroke: { color: c.base, width: inner } }),
  ]);

export const TAILS: Record<string, TailKit> = {
  none: { wiggle: 0, make: () => g({}) },
  puff: { wiggle: 5, make: (l) => vol(36, 36, l.body, { x: 16, y: -2, seed: 80 }) },
  round: { wiggle: 4, make: (l) => vol(28, 28, l.body, { x: 12, seed: 81 }) },
  short: { wiggle: 8, make: (l) => vol(30, 20, l.body, { x: 20, y: -4, rotation: -20, seed: 82 }) },
  fluffy: { wiggle: 8, make: (l) => vol(54, 40, l.body, { x: 30, y: -16, rotation: -28, seed: 83 }) },
  bushy: {
    wiggle: 10,
    make: (l) =>
      g({}, [
        vol(62, 44, l.body, { x: 40, y: -36, rotation: -52, seed: 84 }),
        vol(28, 22, tones(l.belly), { x: 72, y: -66, rotation: -52, seed: 85, light: false }),
      ]),
  },
  long: { wiggle: 9, make: (l) => curve('M0 0Q96 12 104 -62Q112 -124 156 -134', l.inner, 21, 13) },
  thin: { wiggle: 12, make: (l) => curve('M0 0Q96 18 108 -44Q120 -100 84 -126', l.inner, 13, 7) },
  curly: { wiggle: 8, make: (l) => curve('M0 0Q50 -6 62 -44Q72 -84 30 -88Q-2 -90 10 -62', l.body, 22, 14) },
};

// ---------------------------------------------------------------- teeth and whiskers
/** Drawn at the mouth's height (the caller moves it). Sits over the mouth. */
export function makeTeeth(kind: string): Item {
  if (kind === 'fang') {
    const fang = (x: number): Item =>
      g({ x, y: 4 }, [
        shape(roundPoly([[-11, 0], [11, 0], [0, 36]], 3), { fill: '#d5d9e6' }),
        shape(roundPoly([[-9, -1], [9, -1], [0, 32]], 2), { fill: '#ffffff' }),
      ]);
    return g({}, [fang(-22), fang(22)]);
  }
  const tooth = (x: number): Item =>
    g({ x, y: 2 }, [
      shape(roundPoly([[-13, 0], [13, 0], [13, 40], [-13, 40]], 8), { fill: '#d5d9e6' }),
      shape(roundPoly([[-11.5, -1], [11.5, -1], [11.5, 37], [-11.5, 37]], 7), { fill: '#ffffff' }),
    ]);
  return g({}, [tooth(-14), tooth(14)]);
}

/** Whiskers in head coordinates, around the muzzle. */
export function makeWhiskers(kind: string, color: string): Item {
  const len = kind === 'long' ? 115 : 50;
  const rows: [number, number][] = [[60, -0.22], [71, 0], [82, 0.3]];
  let d = '';
  for (const s of [-1, 1]) for (const [y, k] of rows) d += `M${s * 46} ${y}L${s * (46 + len)} ${(y + len * k).toFixed(1)}`;
  return shape(d, { fill: null, stroke: { color, width: 4 } });
}

/** Hides every item with this name (the baked-in whiskers of rat and mouse), so a `whiskers:` word replaces them. */
export function hideNamed(it: Item, name: string): void {
  if (it.name === name) it.visible = false;
  for (const c of it.children) hideNamed(c, name);
}

// ---------------------------------------------------------------- eyes
export interface EyeStyle {
  ex: number;
  ey: number;
  /** A plain dark dot instead of white with an iris. */
  dot?: boolean;
  sparkle?: boolean;
  /** Degrees the eye is tilted (inner end down). */
  tilt?: number;
  /** Extra lid closure always on. */
  lid?: number;
}
export const EYE_STYLES: Record<string, EyeStyle> = {
  oval: { ex: 38, ey: 47 },
  round: { ex: 43, ey: 43 },
  wide: { ex: 48, ey: 39 },
  narrow: { ex: 38, ey: 31 },
  sleepy: { ex: 38, ey: 47, lid: 0.32 },
  sparkle: { ex: 40, ey: 49, sparkle: true },
  dot: { ex: 17, ey: 21, dot: true },
  sharp: { ex: 40, ey: 30, tilt: 14 },
};

const star = (r: number, r2: number): string => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * i) / 5 - Math.PI / 2;
    const rr = i % 2 ? r2 : r;
    d += `${i ? 'L' : 'M'}${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)}`;
  }
  return d + 'z';
};

/** The inside of the pupil group. No kit and no iris color = the species' brown eye, exactly as before. */
export function pupilParts(kind: string | undefined, iris: Tones | undefined, seed: number): Item[] {
  const dark = iris?.dark ?? '#4a2314';
  const mid = iris?.base ?? '#8c4e26';
  switch (kind) {
    case 'dot':
      return [shape(organic(16, 19, seed + 1, 0.02), { fill: iris ? iris.dark : '#2a1208' })];
    case 'big':
      return [shape(organic(38, 45, seed + 1, 0.02), { fill: dark }), shape(organic(26, 15, seed + 2, 0.04), { x: 2, y: 20, fill: mid })];
    case 'small':
      return [shape(organic(22, 28, seed + 1, 0.02), { fill: dark }), shape(organic(14, 9, seed + 2, 0.04), { x: 2, y: 11, fill: mid })];
    case 'slit':
      return [shape(organic(31, 41, seed + 1, 0.02), { fill: iris?.base ?? '#d9a62e' }), shape(organic(7, 40, seed + 2, 0.02), { fill: '#1a0b05' })];
    case 'star':
      return [shape(star(36, 15), { fill: iris?.dark ?? '#3a2a7a' })];
    case 'heart':
      return [shape('M0 24C-40 -2 -26 -34 0 -12C26 -34 40 -2 0 24z', { fill: iris?.base ?? '#e5456f' })];
    default:
      return [shape(organic(31, 40, seed + 1, 0.02), { fill: dark }), shape(organic(21, 14, seed + 2, 0.04), { x: 2, y: 17, fill: mid })];
  }
}

/** Three short lashes on the outer top of one eye (ellipse ex, ey; side -1 = left eye). */
export function lashPath(side: Side, ex: number, ey: number): string {
  let d = '';
  for (const deg of [-62, -40, -18]) {
    const a = (deg * Math.PI) / 180;
    const px = side * ex * Math.cos(a), py = ey * Math.sin(a);
    d += `M${px.toFixed(1)} ${py.toFixed(1)}L${(px + side * Math.cos(a) * 20).toFixed(1)} ${(py + Math.sin(a) * 20).toFixed(1)}`;
  }
  return d;
}

// ---------------------------------------------------------------- patches
/** One flat irregular blob (dark edge, base, small light patch) centered at (x, y). */
export function patchBlob(hex: string, x: number, y: number, rx: number, ry: number, seed: number): Item {
  const t = tones(hex);
  return g({ x, y }, [
    shape(organic(rx, ry, seed, 0.14), { x: 3, y: 3, fill: t.dark }),
    shape(organic(rx, ry, seed, 0.14), { fill: t.base }),
    shape(organic(rx * 0.4, ry * 0.28, seed + 9, 0.1), { x: -rx * 0.3, y: -ry * 0.4, fill: t.light }),
  ]);
}

/** The torso blobs: a small one on the right shoulder and a large one on the right flank, cut to the torso silhouette `torsoD`. The other patches (both upper arms, left foot) are added by critter.ts. Never on the face. */
export function makePatches(hex: string, torsoD: string, seed: number): Item {
  return g({ name: 'patches', y: -105, clip: torsoD }, [patchBlob(hex, 62, -72, 14, 11, seed + 120), patchBlob(hex, 68, 38, 20, 30, seed + 121)]);
}
