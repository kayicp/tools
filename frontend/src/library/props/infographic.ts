/**
 * Info-graphic props (T12): counter, bar-chart, gauge, meter, stack, arrow-right, arrow-left.
 * The picture shows exactly the numbers it is given. It never checks them against real data.
 * Numbers come from the prop label (director word `prop:<id>#LABEL`):
 *   counter / gauge / meter / stack:  `250` (counts 0 to 250)  or  `0>250` (from > to)
 *   Text before or after the number is kept on counter and gauge (`$0>250`); the meter always adds its own %.
 *   bar-chart: up to 6 values, separated by / or - (commas split script words): `3/5/2/8`
 * They animate from the moment the prop appears (PropInstance.start, called by the director).
 */
import { clamp, ease, g, lerp, shape, text, type Item } from '../../engine';
import { tones } from '../style';
import { arrowUp } from './symbols';
import { cut, patch, prop, slab } from './kit';

const INK = '#5a3a28';
const navy = tones('#4a4f7a', { dark: '#30345a' });
const paper = tones('#fff4dc', { dark: '#d9b98a', light: '#ffffff' });
const green = tones('#4cc95f', { dark: '#259a4c' });
const red = tones('#f4544c', { dark: '#bd2f3d' });
const gold = tones('#ffc933', { dark: '#e08a00', light: '#fff1a6' });
const teal = tones('#35b5a6');
const blue = tones('#4b8df0', { dark: '#2c5fc0' });
const pink = tones('#ff6b94', { dark: '#cf3d6e', light: '#ffc0d2' });
const trough = tones('#6b6f99', { dark: '#4a4f7a', light: '#8a8eb5' });

/** Seconds the prop waits after appearing before its numbers start to move, and how long they take. */
const WAIT = 0.35;
const RUN = 1.5;

interface Range {
  from: number;
  to: number;
  pre: string;
  post: string;
  dec: number;
}

/** "250", "0>250", "$0>250", "40>80%" -> numbers plus the text around them. Bad text gives `dflt`. */
function parseRange(label: string | undefined, dflt: [number, number]): Range {
  const m = /^\s*([^\d.\-]*)(-?\d+(?:\.\d+)?)(?:\s*>\s*(-?\d+(?:\.\d+)?))?\s*(\D*)$/.exec(label ?? '');
  if (!m) return { from: dflt[0], to: dflt[1], pre: '', post: '', dec: 0 };
  const a = Number(m[2]);
  const hasTo = m[3] !== undefined;
  const dec = Math.max(...[m[2], m[3] ?? ''].map((s) => (s.split('.')[1] ?? '').length));
  return { from: hasTo ? a : dflt[0], to: hasTo ? Number(m[3]) : a, pre: m[1].trim(), post: m[4].trim(), dec: Math.min(dec, 2) };
}

const fmt = (r: Range, v: number): string => `${r.pre}${v.toFixed(r.dec)}${r.post}`;

/** 0..1 progress of the count-up, `s` = seconds since the prop appeared. */
const countP = (s: number): number => ease.inOutCubic(clamp((s - WAIT) / RUN));

/** Wraps a build so every info prop gets its start time. */
function timed(parts: Item[], tick: (s: number) => void, extra: { grip?: { x: number; y: number } } = {}) {
  let t0 = 0;
  return {
    parts,
    start: (t: number): void => {
      t0 = t;
    },
    update: (t: number): void => tick(Math.max(0, t - t0)),
    grip: extra.grip,
  };
}

// ---------------------------------------------------------------- counter
export const counter = prop('counter', (seed, label) => {
  const r = parseRange(label, [0, 100]);
  const longest = Math.max(fmt(r, r.from).length, fmt(r, r.to).length, 1);
  const size = Math.min(66, 150 / (longest * 0.62));
  const face = slab(0, 0, 176, 92, 16, seed);
  const num = text(fmt(r, r.from), { y: 3, size, fill: paper.base });
  const parts = [
    cut(face, navy, 10, [patch(-62, -34, 22, 5, navy.light, seed + 1, -4)]),
    num,
  ];
  return timed(parts, (s) => {
    num.text = fmt(r, lerp(r.from, r.to, countP(s)));
  }, { grip: { x: 0, y: 46 } });
});

// ---------------------------------------------------------------- bar-chart
const BAR_COLORS = [teal, red, gold, blue, pink, green];

export const barChart = prop('bar-chart', (seed, label) => {
  const vals = (label?.match(/\d+(?:\.\d+)?/g) ?? ['3', '5', '2', '6']).slice(0, 6).map(Number);
  const top = Math.max(...vals, 0.0001);
  const n = vals.length;
  const slot = 132 / n;
  const w = Math.min(34, slot * 0.7);
  const base = 40;
  const bars = vals.map((v, i) => {
    const h = Math.max(6, (v / top) * 84);
    const bar = g({ x: -66 + slot * (i + 0.5), y: base, scaleY: 0.001 }, [
      cut(slab(0, -h / 2, w, h, 5, seed + i, 1), BAR_COLORS[i % BAR_COLORS.length], 6),
    ]);
    return bar;
  });
  const parts = [
    cut(slab(0, -4, 176, 126, 14, seed + 20), paper, 9),
    shape('M-72 40H72', { stroke: { color: INK, width: 5 } }),
    ...bars,
  ];
  return timed(parts, (s) => {
    bars.forEach((b, i) => {
      b.scaleY = Math.max(0.001, ease.outBack(clamp((s - WAIT - i * 0.15) / 0.6)));
    });
  }, { grip: { x: 0, y: 60 } });
});

// ---------------------------------------------------------------- gauge
const arc = (r: number, a0: number, a1: number): string => {
  const p = (a: number): string => `${(Math.cos((a * Math.PI) / 180) * r).toFixed(2)} ${(Math.sin((a * Math.PI) / 180) * r).toFixed(2)}`;
  return `M${p(a0)}A${r} ${r} 0 0 1 ${p(a1)}`;
};

export const gauge = prop('gauge', (_seed, label) => {
  const r = parseRange(label, [0, 70]);
  const clampV = (v: number): number => clamp(v, 0, 100);
  const body = 'M-88 38L-88 14A88 88 0 0 1 88 14L88 38Q88 54 72 54L-72 54Q-88 54 -88 38z';
  const needle = g({ y: 14, rotation: -90 }, [
    shape('M-7 0L0 -62L7 0z', { fill: INK }),
    shape('M-7 0L0 -62L0 0z', { fill: '#7a5238' }),
  ]);
  const num = text(fmt(r, r.from), { y: 41, size: 26, fill: paper.base });
  const seg = (a0: number, a1: number, t: typeof green): Item =>
    g({ y: 14 }, [
      shape(arc(58, a0, a1), { stroke: { color: t.dark, width: 24 } }),
      shape(arc(58, a0, a1), { y: -2, stroke: { color: t.base, width: 18 } }),
    ]);
  const parts = [
    cut(body, navy, 9),
    g({ y: 14 }, [shape('M-70 0A70 70 0 0 1 70 0z', { fill: paper.dark }), shape('M-68 -2A68 68 0 0 1 68 -2z', { fill: paper.base })]),
    seg(180, 228, green),
    seg(228, 312, gold),
    seg(312, 360, red),
    needle,
    g({ y: 14 }, [shape('M-11 0a11 11 0 1 0 22 0a11 11 0 1 0 -22 0z', { fill: INK })]),
    num,
  ];
  return timed(parts, (s) => {
    const v = lerp(r.from, r.to, ease.outBack(clamp((s - WAIT) / RUN)));
    needle.rotation = -90 + 180 * (clampV(v) / 100);
    num.text = fmt(r, clampV(lerp(r.from, r.to, countP(s))));
  }, { grip: { x: 0, y: 54 } });
});

// ---------------------------------------------------------------- meter
export const meter = prop('meter', (seed, label) => {
  const r = parseRange(label, [0, 60]);
  const clampV = (v: number): number => clamp(v, 0, 100);
  const W = 156;
  const slotD = slab(0, 20, W + 8, 32, 14, seed + 3, 0.8);
  const fillBar = (t: typeof green): Item =>
    g({ x: -W / 2, y: 20, scaleX: 0.001, visible: false }, [
      shape(`M0 -15H${W}V15H0z`, { fill: t.dark }),
      shape(`M0 -15H${W}V9H0z`, { fill: t.base }),
      shape(`M0 -11H${W}V-6H0z`, { fill: t.light }),
    ]);
  const bars = [fillBar(red), fillBar(gold), fillBar(green)];
  const num = text(fmt({ ...r, post: '%' }, r.from), { y: -20, size: 34, fill: paper.base });
  const parts = [
    cut(slab(0, 0, 190, 100, 16, seed), navy, 10),
    cut(slotD, trough, 5),
    g({ clip: slotD }, bars),
    num,
  ];
  return timed(parts, (s) => {
    const v = clampV(lerp(r.from, r.to, countP(s)));
    const band = v < 33 ? 0 : v < 66 ? 1 : 2;
    bars.forEach((b, i) => {
      b.visible = i === band;
      b.scaleX = Math.max(0.001, v / 100);
    });
    num.text = `${v.toFixed(r.dec)}%`;
  }, { grip: { x: 0, y: 50 } });
});

// ---------------------------------------------------------------- stack
const BLOCKS = [teal, gold, pink, blue, green, red];

export const stack = prop('stack', (seed, label) => {
  const r = parseRange(label, [0, 5]);
  const max = clamp(Math.ceil(Math.max(r.from, r.to)), 1, 10);
  const h = Math.min(30, 150 / max);
  const blocks = Array.from({ length: max }, (_, i) =>
    g({ y: 70 - h * (i + 0.5), scale: 0.001 }, [
      cut(slab(0, 0, 116, h - 3, Math.min(7, h / 3), seed + i, 1), BLOCKS[i % BLOCKS.length], Math.min(7, h / 4)),
    ]),
  );
  const show = (v: number): void => {
    blocks.forEach((b, i) => {
      b.scale = Math.max(0.001, ease.outBack(clamp(v - i)));
    });
  };
  show(clamp(r.from, 0, max));
  return timed(blocks, (s) => {
    show(lerp(clamp(r.from, 0, 10), clamp(r.to, 0, 10), clamp((s - WAIT) / RUN)));
  }, { grip: { x: 0, y: 70 } });
});

// ---------------------------------------------------------------- arrows (sideways)
export const arrowRight = prop('arrow-right', (seed) => ({ parts: [g({ rotation: 90 }, [arrowUp.make({ seed }).root])] }));
export const arrowLeft = prop('arrow-left', (seed) => ({ parts: [g({ rotation: -90 }, [arrowUp.make({ seed }).root])] }));
