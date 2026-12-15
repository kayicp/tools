/**
 * Accessories kit (T6 rest). Things a character WEARS: hat, crown, glasses, sunglasses, scarf, bow-tie, cape, backpack.
 * Generic. Every piece is built from the character's own sizes (Dims), so it fits any species.
 * Flat 3-tone like the rest (docs/STYLE_GUIDE.md): a dark silhouette, an inset base, a small light patch.
 *
 * Script words (scene `stage`):  pig+hat   pig+hat:red   pig:grey+crown+glasses@right
 *   name [:palette] [+accessory[:color]]... [@slot]
 * Two things that cannot be worn together share a `slot` here (hat + crown + flat-cap, glasses + sunglasses, scarf + bow-tie + shawl, cape + backpack; `top` = the apron on the torso).
 *
 * Add one: write its `make` below, add it to ACCESSORY_KIT. It is then a script word and shows in the Studio help by itself.
 */
import { circle, g, organic, shape, type Item } from '../engine';
import { roundPoly, poly3, type Pt } from './characters/kit';
import type { Dims, DressAt } from './characters/critter';
import { tones, vol, type Tones } from './style';

/** Named colors an accessory can take after a colon: `hat:red`. */
export const ACC_COLORS: Record<string, Tones> = {
  red: tones('#e5484d'),
  blue: tones('#3f8fe8'),
  green: tones('#4cc15c'),
  yellow: tones('#f6c935'),
  purple: tones('#9a6be0'),
  pink: tones('#ff7fb0'),
  orange: tones('#ff9a3c'),
  black: tones('#4a4658', { dark: '#2a2736', light: '#7a7690' }),
  white: tones('#fbf6ee', { dark: '#d8cfc0', light: '#ffffff' }),
  gold: tones('#ffd23c', { dark: '#d9a21a', light: '#fff2a0' }),
};

export interface AccPart {
  at: DressAt;
  item: Item;
}
export interface AccBuild {
  parts: AccPart[];
  /** Runs after every frame of the character with the time (a scarf tail sways). Pure function of t. */
  update?(t: number): void;
}
export interface AccessoryDef {
  id: string;
  /** Things in the same slot cannot be worn together. */
  slot: 'head' | 'face' | 'neck' | 'back' | 'top';
  /** Color names allowed after the colon. The FIRST one is the default. */
  colors: string[];
  make(o: { d: Dims; color: Tones; colorName: string }): AccBuild;
}

const ALL = Object.keys(ACC_COLORS);
/** Where the shoulders are in BODY coordinates. The torso is the same on every species (critter.ts: center y -105, half-height 92), so this is a constant. */
const SHOULDER_Y = -183;
const first = (c: string, ...rest: string[]): string[] => [c, ...rest, ...ALL.filter((n) => n !== c && !rest.includes(n))];

/** A contrasting stripe color for a thing of color `name`. */
const accent = (name: string): Tones => (name === 'yellow' || name === 'gold' ? ACC_COLORS.red : name === 'red' ? ACC_COLORS.yellow : ACC_COLORS.gold);

/** Width of a trapezoid at height y (0 = bottom, -h = top). */
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

/* ---------- head ---------- */

const hat: AccessoryDef = {
  id: 'hat',
  slot: 'head',
  colors: first('black', 'blue', 'red'),
  make({ d, color, colorName }) {
    const k = d.rx / 150;
    const by = -d.ry * 0.8; // where the hat sits on the head
    const wb = 0.4 * d.rx, wt = 0.35 * d.rx, h = d.ry * 0.82;
    const w = (y: number): number => lerp(wb, wt, -y / h);
    const crown: Pt[] = [[-wb, 0], [wb, 0], [wt, -h], [-wt, -h]];
    const band = accent(colorName);
    const y1 = -h * 0.1, y2 = -h * 0.36;
    const bandPts: Pt[] = [[-w(y1) * 0.86, y1], [w(y1) * 0.86, y1], [w(y2) * 0.86, y2], [-w(y2) * 0.86, y2]];
    const item = g({ y: by }, [
      poly3(crown, color, { r: 14 * k, light: true, inset: 0.86 }),
      shape(roundPoly(bandPts, 4), { fill: band.base }),
      vol(0.62 * d.rx, 17 * k, color, { y: -2, seed: d.seed + 70, light: false, wobble: 0.015 }),
    ]);
    return { parts: [{ at: 'head', item }] };
  },
};

const crown: AccessoryDef = {
  id: 'crown',
  slot: 'head',
  colors: first('gold', 'yellow', 'white'),
  make({ d, color }) {
    const k = d.rx / 150;
    const hw = 0.47 * d.rx, h = d.ry * 0.7;
    const pts: Pt[] = [[-hw, 0], [-hw, -h * 0.55], [-hw * 0.52, -h * 0.32], [-hw * 0.34, -h], [0, -h * 0.42], [hw * 0.34, -h], [hw * 0.52, -h * 0.32], [hw, -h * 0.55], [hw, 0]];
    const tip = (x: number, y: number): Item => shape(circle(x, y, 9 * k), { fill: color.light });
    const gem = (x: number, y: number, c: string, r: number): Item =>
      g({ x, y }, [shape(circle(0, 0, r), { fill: c }), shape(circle(-r * 0.3, -r * 0.3, r * 0.32), { fill: '#ffffff' })]);
    const item = g({ y: -d.ry * 0.8 }, [
      poly3(pts, color, { r: 9 * k, light: true, inset: 0.86 }),
      shape(roundPoly([[-hw, -h * 0.02], [hw, -h * 0.02], [hw, -h * 0.26], [-hw, -h * 0.26]], 4), { fill: color.dark }),
      tip(-hw * 0.34, -h), tip(hw * 0.34, -h), tip(0, -h * 0.42),
      gem(0, -h * 0.14, '#e5484d', 8 * k), gem(-hw * 0.56, -h * 0.14, '#3f8fe8', 6.5 * k), gem(hw * 0.56, -h * 0.14, '#4cc15c', 6.5 * k),
    ]);
    return { parts: [{ at: 'head', item }] };
  },
};

/* ---------- face ---------- */

const LENS = 56; // eyes sit at x +-62 and are 38 x 47, so a lens of 56 holds them
const EYE_X = 62;

function temples(d: Dims, c: Tones): Item {
  const x0 = EYE_X + LENS - 2, x1 = d.rx - 6;
  const y0 = d.eyeY - 6, y1 = d.eyeY + 6;
  const dd = `M${-x0} ${y0}L${-x1} ${y1}M${x0} ${y0}L${x1} ${y1}`;
  return g({}, [shape(dd, { fill: null, stroke: { color: c.dark, width: 12 } }), shape(dd, { fill: null, stroke: { color: c.base, width: 7 } })]);
}
function bridge(d: Dims, c: Tones): Item {
  const dd = `M-10 ${d.eyeY - 4}Q0 ${d.eyeY - 16} 10 ${d.eyeY - 4}`;
  return g({}, [shape(dd, { fill: null, stroke: { color: c.dark, width: 12 } }), shape(dd, { fill: null, stroke: { color: c.base, width: 7 } })]);
}
const glint = (x: number, y: number): Item => shape(`M${x} ${y}l16 -16M${x + 12} ${y + 10}l8 -8`, { fill: null, stroke: { color: '#ffffff', width: 6 }, opacity: 0.75 });

const glasses: AccessoryDef = {
  id: 'glasses',
  slot: 'face',
  colors: first('black', 'red', 'blue'),
  make({ d, color }) {
    const lens = (side: -1 | 1): Item => {
      const x = side * EYE_X, y = d.eyeY;
      return g({}, [
        shape(circle(x, y, LENS - 4), { fill: '#d6f1ff', opacity: 0.22 }),
        shape(circle(x, y, LENS), { fill: null, stroke: { color: color.dark, width: 13 } }),
        shape(circle(x - 1.5, y - 1.5, LENS), { fill: null, stroke: { color: color.base, width: 7.5 } }),
        glint(x - 26, y - 14),
      ]);
    };
    return { parts: [{ at: 'face', item: g({}, [temples(d, color), bridge(d, color), lens(-1), lens(1)]) }] };
  },
};

const sunglasses: AccessoryDef = {
  id: 'sunglasses',
  slot: 'face',
  colors: first('black', 'red', 'blue', 'yellow'),
  make({ d, color }) {
    const dark = tones('#2a2736', { dark: '#17151f', light: '#4a4658' });
    const pts: Pt[] = [[-54, -38], [54, -38], [50, 40], [-50, 40]];
    const lens = (side: -1 | 1): Item =>
      g({ x: side * EYE_X, y: d.eyeY + 2 }, [
        shape(roundPoly(pts.map(([x, y]): Pt => [x * 1.08, y * 1.1]), 30), { fill: color.dark }),
        shape(roundPoly(pts, 26), { fill: dark.base, x: -1.5, y: -1.5 }),
        shape(roundPoly(pts.map(([x, y]): Pt => [x * 0.55, y * 0.3 - 8]), 8), { fill: dark.light, x: -12, y: -12, rotation: -12, opacity: 0.9 }),
        glint(-30, -6),
      ]);
    return { parts: [{ at: 'face', item: g({}, [temples(d, color), bridge(d, color), lens(-1), lens(1)]) }] };
  },
};

/* ---------- neck ---------- */

const scarf: AccessoryDef = {
  id: 'scarf',
  slot: 'neck',
  colors: first('red', 'blue', 'green', 'yellow'),
  make({ d, color, colorName }) {
    const stripe = accent(colorName);
    const cy = d.chin + 3;
    // a puffy ring round the neck: one lit volume with two stripes cut by its own outline
    const rx = 0.64 * d.rx, ry = 31;
    const ringD = organic(rx, ry, d.seed + 73, 0.03);
    const ring = g({ y: cy }, [
      vol(rx, ry, color, { d: ringD, seed: d.seed + 73, light: false, wobble: 0.03 }),
      g({ clip: ringD, x: -rx * 0.045, y: -ry * 0.09 }, [
        shape(`M${-rx * 0.62} ${-ry}Q${-rx * 0.5} 0 ${-rx * 0.62} ${ry}H${-rx * 0.4}Q${-rx * 0.28} 0 ${-rx * 0.4} ${-ry}z`, { fill: stripe.base }),
        shape(`M${rx * 0.12} ${-ry}Q${rx * 0.24} 0 ${rx * 0.12} ${ry}H${rx * 0.34}Q${rx * 0.46} 0 ${rx * 0.34} ${-ry}z`, { fill: stripe.base }),
      ]),
      shape(organic(rx * 0.42, 5, d.seed + 74, 0.05), { x: -rx * 0.28, y: -ry * 0.55, fill: color.light, opacity: 0.9 }),
    ]);
    // the short end hangs from a knot on one side and swings a little
    const tw = 25, th = 64;
    const tailPts: Pt[] = [[-tw, 0], [tw, 0], [tw + 3, th], [-tw + 3, th]];
    const tailD = roundPoly(tailPts, 7);
    const tail = g({ x: rx * 0.52, y: cy + 4 }, [
      g({ clip: tailD }, [
        shape(tailD, { fill: color.dark }),
        shape(roundPoly(tailPts.map(([x, y]): Pt => [x * 0.82, y * 0.94 + 1]), 5), { fill: color.base, x: -2, y: -1 }),
        shape(`M${-tw} ${th * 0.5}H${tw + 4}V${th * 0.66}H${-tw}z`, { fill: stripe.base }),
      ]),
      shape(`M${-tw + 6} ${th}v9M${-tw + 17} ${th}v11M${tw - 17} ${th}v11M${tw - 6} ${th}v9`, { fill: null, stroke: { color: color.dark, width: 5 } }),
    ]);
    const knot = vol(20, 17, color, { x: rx * 0.52, y: cy + 2, seed: d.seed + 75, light: false, wobble: 0.03 });
    return {
      parts: [
        { at: 'neck', item: ring },
        { at: 'neck', item: tail },
        { at: 'neck', item: knot },
      ],
      update(t) {
        tail.rotation = 4 + Math.sin(t * 2.2 + d.seed) * 4;
      },
    };
  },
};

const bowTie: AccessoryDef = {
  id: 'bow-tie',
  slot: 'neck',
  colors: first('red', 'blue', 'purple', 'black'),
  make({ d, color }) {
    const y = d.chin + 5;
    const wing = (s: -1 | 1): Item => poly3([[0, 0], [s * 66, -28], [s * 62, 0], [s * 66, 28]], color, { r: 7, light: false, inset: 0.78 });
    const item = g({ y }, [
      wing(-1),
      wing(1),
      shape('M-48 -4Q-30 -10 -14 -2M48 -4Q30 -10 14 -2', { fill: null, stroke: { color: color.light, width: 5 }, opacity: 0.85 }),
      vol(15, 19, color, { seed: d.seed + 71, light: false, wobble: 0.02 }),
    ]);
    return { parts: [{ at: 'neck', item }] };
  },
};

/* ---------- back ---------- */

const cape: AccessoryDef = {
  id: 'cape',
  slot: 'back',
  colors: first('red', 'blue', 'purple', 'green'),
  make({ d, color, colorName }) {
    const top = SHOULDER_Y; // shoulders
    const hem = 'L172 -16Q132 4 88 -12Q44 6 0 -10Q-44 6 -88 -12Q-132 4 -172 -16';
    const outer = `M-78 ${top}L78 ${top}${hem}Z`;
    const inner = `M-70 ${top + 6}L70 ${top + 6}L158 -26Q120 -8 84 -22Q44 -6 0 -20Q-44 -6 -84 -22Q-120 -8 -158 -26Z`;
    const fold = `M-30 ${top + 30}Q-40 ${(top - 16) / 2} -62 -34L-44 -30Q-26 ${(top - 16) / 2} -14 ${top + 30}Z`;
    const lining = accent(colorName);
    const swing = g({ y: top, originY: 0 }, [
      g({ y: -top }, [
        shape(outer, { fill: color.dark }),
        shape(inner, { fill: color.base, x: -2, y: -2 }),
        shape(fold, { fill: color.light, opacity: 0.9 }),
        shape('M-168 -22Q-132 -2 -88 -18', { fill: null, stroke: { color: lining.base, width: 7 } }),
        shape('M168 -22Q132 -2 88 -18', { fill: null, stroke: { color: lining.base, width: 7 } }),
      ]),
    ]);
    // the neck tie: a cord under the chin and a gold clasp
    const gold = ACC_COLORS.gold;
    const cordD = `M-74 ${d.chin - 22}Q0 ${d.chin + 30} 74 ${d.chin - 22}`;
    const tie = g({}, [
      shape(cordD, { fill: null, stroke: { color: color.dark, width: 13 } }),
      shape(cordD, { fill: null, stroke: { color: color.base, width: 8 }, y: -1.5 }),
      g({ y: d.chin + 12 }, [vol(14, 14, gold, { seed: d.seed + 72, light: false, wobble: 0.02 })]),
    ]);
    return {
      parts: [
        { at: 'back', item: swing },
        { at: 'neck', item: tie },
      ],
      update(t) {
        swing.rotation = Math.sin(t * 2.1 + d.seed) * 1.6;
        swing.scaleX = 1 + Math.sin(t * 2.1 + d.seed + 1) * 0.012;
      },
    };
  },
};

const backpack: AccessoryDef = {
  id: 'backpack',
  slot: 'back',
  colors: first('green', 'red', 'blue', 'orange', 'purple'),
  make({ d, color }) {
    const top = SHOULDER_Y;
    const body: Pt[] = [[-118, top - 20], [118, top - 20], [134, -30], [-134, -30]];
    const pocket: Pt[] = [[-92, -96], [92, -96], [98, -40], [-98, -40]];
    const back = g({}, [
      poly3(body, color, { r: 38, light: false, inset: 0.88 }),
      poly3(pocket, tones(color.light, { dark: color.base, light: '#ffffff' }), { r: 20, light: false, inset: 0.9 }),
    ]);
    const strap = (s: -1 | 1): Item => {
      const dd = `M${s * 50} ${d.chin - 14}Q${s * 58} ${d.chin + 14} ${s * 52} ${d.chin + 40}`;
      return g({}, [
        shape(dd, { fill: null, stroke: { color: color.dark, width: 22 } }),
        shape(dd, { fill: null, stroke: { color: color.base, width: 13 } }),
      ]);
    };
    return { parts: [{ at: 'back', item: back }, { at: 'chest', item: g({}, [strap(-1), strap(1)]) }] };
  },
};

/* ---------- request-book attire (apron, shawl, flat-cap) ---------- */

/** A square bib from the chest to the knees with two shoulder straps and a small front pocket. Fits the torso of every species (torso is the same everywhere). */
const apron: AccessoryDef = {
  id: 'apron',
  slot: 'top',
  colors: first('blue', 'red', 'green', 'yellow', 'white', 'black'),
  make({ color }) {
    const bib: Pt[] = [[-60, -168], [60, -168], [62, -40], [-62, -40]];
    const pocket: Pt[] = [[-27, -92], [27, -92], [27, -58], [-27, -58]];
    const strap = (s: -1 | 1): Item => poly3([[s * 52, -166], [s * 34, -166], [s * 24, -201], [s * 42, -201]], color, { r: 4, light: false, inset: 0.8 });
    const item = g({}, [
      strap(-1),
      strap(1),
      poly3(bib, color, { r: 12, light: true, inset: 0.9 }),
      poly3(pocket, tones(color.light, { dark: color.base, light: '#ffffff' }), { r: 8, light: false, inset: 0.86 }),
    ]);
    return { parts: [{ at: 'chest', item }] };
  },
};

/** A thick folded cloth band across the shoulders with a fringe of short threads along the front edge. */
const shawl: AccessoryDef = {
  id: 'shawl',
  slot: 'neck',
  colors: first('red', 'blue', 'white', 'black', 'green', 'yellow'),
  make({ d, color }) {
    const cy = d.chin + 22;
    const bandD = 'M-96 -4Q-60 -26 0 -14Q60 -26 96 -4L92 34Q0 58 -92 34z';
    const threads: string[] = [];
    for (let x = -80; x <= 80; x += 16) threads.push(`M${x} ${34 + 12 * (1 - (x / 92) ** 2) - 2}v14`);
    const item = g({ y: cy }, [
      g({ clip: bandD }, [
        shape(bandD, { fill: color.dark }),
        shape(bandD, { fill: color.base, x: -2, y: -4 }),
        shape('M-84 16Q0 40 84 16', { fill: null, stroke: { color: color.dark, width: 5 }, opacity: 0.6 }),
        shape(organic(34, 7, d.seed + 91, 0.05), { x: -52, y: -6, fill: color.light, opacity: 0.9 }),
      ]),
      shape(threads.join(''), { fill: null, stroke: { color: color.dark, width: 5, cap: 'round' } }),
    ]);
    return { parts: [{ at: 'neck', item }] };
  },
};

/** A soft round cap, flattened on top, with a short stiff brim at the front. Sits low over the brow. */
const flatCap: AccessoryDef = {
  id: 'flat-cap',
  slot: 'head',
  colors: first('black', 'blue', 'red', 'green', 'white', 'yellow'),
  make({ d, color }) {
    const k = d.rx / 150;
    const w = d.rx * 0.88, h = d.ry * 0.5;
    const dome: Pt[] = [[-w, 0], [w, 0], [w * 0.92, -h * 0.6], [w * 0.64, -h], [-w * 0.6, -h], [-w * 0.94, -h * 0.55]];
    const brim = tones(color.dark, { dark: color.dark, light: color.base });
    const item = g({ y: -d.ry * 0.52 }, [
      poly3(dome, color, { r: 16 * k, light: true, inset: 0.88 }),
      shape(organic(8 * k, 8 * k, d.seed + 92, 0.05), { y: -h + 8 * k, fill: color.dark }),
      vol(0.6 * d.rx, 13 * k, brim, { y: 4, seed: d.seed + 93, light: false, wobble: 0.015 }),
    ]);
    return { parts: [{ at: 'head', item }] };
  },
};

/** Order = the order in the Studio help. Add yours at the end. */
export const ACCESSORY_KIT: AccessoryDef[] = [hat, crown, glasses, sunglasses, scarf, bowTie, cape, backpack, apron, shawl, flatCap];
