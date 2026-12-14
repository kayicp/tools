/** Props (request book RQ): note-page, red-total, year-card, rubber-stamp, slip, roster-board, pen. */
import { clamp, ease, g, rect, shape, text } from '../../engine';
import { tones } from '../style';
import { cut, cutPath, patch, prop, slab } from './kit';

const cream = tones('#F4EEDC', { dark: '#cfc3a2', light: '#fffaf0' });
const red = tones('#B3231F', { dark: '#7d1713', light: '#d4453a' });
const ink = tones('#3A3226', { dark: '#241f17', light: '#5a4f3d' });
const slate = tones('#4A4237', { dark: '#2e2922', light: '#6a6050' });
const post = tones('#6B4A2F');
const CHALK = '#F4EEDC';

/** A folded paper page, ruled, with one thick red bar and a nail hole. Hangs and sways a little. */
export const notePage = prop('note-page', (seed) => {
  const rules: string[] = [];
  for (let i = 0; i < 6; i++) rules.push(`M-36 ${-52 + i * 12}H${34 - (i % 3) * 6}`);
  const sway = g({ originY: -70 }, [
    cut(slab(0, 0, 104, 152, 6, seed, 1.5), cream, 8, [
      shape(rules.join(''), { stroke: { color: '#1a1a1a', width: 2.5 } }),
      shape(slab(-4, 40, 76, 16, 3, seed + 1), { fill: red.base }),
      shape('M-60 8H60', { stroke: { color: cream.dark, width: 3 } }),
      patch(-30, -72, 20, 5, cream.light, seed + 2, -4),
      shape('M30 -80L60 -80L60 -46Z', { fill: cream.dark }),
    ]),
    patch(-38, -62, 5, 5, '#8a4a2a', seed + 3),
    patch(-38, -62, 2.2, 2.2, '#3a1f10', seed + 4),
  ]);
  return {
    parts: [sway],
    update(t: number) {
      sway.rotation = Math.sin(t * 1.9 + seed) * 2.4;
    },
    grip: { x: 0, y: 0 },
  };
});

/** One thick brush-painted number in wet red. `#TEXT` = up to 3 characters. Paints itself, then the drips run. */
export const redTotal = prop('red-total', (seed, label = '2') => {
  const str = (label.trim() || '2').slice(0, 3);
  const n = str.length;
  const size = Math.min(130, 190 / (n * 0.62));
  const W = Math.max(40, n * size * 0.34) + 8;
  const num = (dx: number, dy: number, fill: string): ReturnType<typeof text> =>
    text(str, { x: dx, y: dy, size, weight: 700, fill, align: 'center', baseline: 'middle' });
  const drip = (x: number, len: number, w: number, s: number) => {
    const d = `M${-w / 2} 0V${len}Q${-w / 2} ${len + w * 0.9} 0 ${len + w * 0.9}Q${w / 2} ${len + w * 0.9} ${w / 2} ${len}V0Z`;
    return g({ x, y: size * 0.34, originY: 0 }, [shape(d, { fill: red.base }), patch(-w * 0.15, len * 0.4, 1.6, len * 0.3, red.light, s)]);
  };
  const d1 = drip(-W * 0.35, 30, 9, seed + 5);
  const d2 = drip(W * 0.22, 20, 8, seed + 6);
  const ragged = [
    patch(-W * 0.55, -size * 0.2, 4, 5, red.base, seed + 1),
    patch(W * 0.5, size * 0.1, 5, 4, red.base, seed + 2),
    patch(-W * 0.1, -size * 0.42, 6, 3.5, red.base, seed + 3),
    patch(W * 0.1, size * 0.4, 6, 3, red.base, seed + 4),
  ];
  const paint = g({}, [num(3, 4, red.dark), num(0, 0, red.base), g({}, ragged), patch(-W * 0.25, -size * 0.18, 12, 3, red.light, seed + 7, -20)]);
  let t0 = 0;
  const upd = (t: number): void => {
    const s = t - t0;
    const p = ease.inOutCubic(clamp(s / 0.5));
    paint.clip = rect(-W - 10, -size, Math.max(0.01, (W * 2 + 20) * p), size * 2);
    const k = ease.outCubic(clamp((s - 0.5) / 0.4));
    d1.visible = d2.visible = k > 0.001;
    d1.scaleY = k;
    d2.scaleY = ease.outCubic(clamp((s - 0.58) / 0.4));
  };
  upd(0);
  return {
    parts: [g({ y: -10 }, [paint, d1, d2])],
    start(t: number) {
      t0 = t;
    },
    update: upd,
  };
});

/** A small cream card with one four-digit number. `#TEXT` sets it. Holds 2 s after it pops in, then fades out in 0.3 s. */
export const yearCard = prop('year-card', (seed, label = '2000') => {
  const str = (label.trim() || '2000').slice(0, 4);
  const size = Math.min(44, 76 / (str.length * 0.6));
  const body = g({}, [
    shape(slab(0, 0, 104, 104, 8, seed, 1.5), { fill: ink.base }),
    shape(slab(0, 0, 90, 90, 5, seed + 1, 1.2), { fill: cream.base }),
    patch(-26, -36, 18, 4, cream.light, seed + 2, -4),
    shape(slab(2, 3, 90, 90, 5, seed + 1, 1.2), { fill: cream.dark, opacity: 0 }),
    text(str, { x: 0, y: 2, size, weight: 700, fill: ink.base, align: 'center', baseline: 'middle' }),
  ]);
  let t0 = 0;
  const upd = (t: number): void => {
    const s = t - t0;
    body.opacity = 1 - clamp((s - 0.45 - 2) / 0.3);
  };
  upd(0);
  return {
    parts: [body],
    start(t: number) {
      t0 = t;
    },
    update: upd,
  };
});

/** A wooden stamp, red inked face to the camera with a short word. `#TEXT` sets the word (up to 6 letters). */
export const rubberStamp = prop('rubber-stamp', (seed, label = 'PAID') => {
  const word = (label.trim() || 'PAID').slice(0, 6).toUpperCase();
  const size = Math.min(26, 62 / (word.length * 0.62));
  return {
    parts: [
      cut(slab(0, -30, 22, 40, 8, seed), slate, 5),
      cut(slab(0, -8, 38, 12, 5, seed + 1), slate, 4),
      cut(slab(0, 22, 84, 56, 8, seed + 2), slate, 8),
      shape(slab(0, 24, 70, 40, 4, seed + 3, 1.2), { fill: red.dark }),
      shape(slab(-1, 22, 68, 38, 4, seed + 4, 1.2), { fill: red.base }),
      patch(-24, 8, 12, 2.5, red.light, seed + 5, -4),
      text(word, { x: 0, y: 24, size, weight: 700, fill: cream.base, align: 'center', baseline: 'middle' }),
    ],
    grip: { x: 0, y: -30 },
  };
});

/** A small torn slip pinned up: two ruled lines and one red figure. `#TEXT` sets the figure (up to 3 characters). */
export const slip = prop('slip', (seed, label = '40') => {
  const fig = (label.trim() || '40').slice(0, 3);
  const flutter = g({ originY: -48 }, [
    cut(cutPath([[-36, -50], [36, -50], [38, 38], [26, 46], [14, 38], [2, 50], [-12, 40], [-24, 48], [-38, 38]], 3, seed, 1.2), cream, 7, [
      shape('M-24 -26H20M-24 -14H8', { stroke: { color: '#1a1a1a', width: 2.5 } }),
      text(fig, { x: 0, y: 14, size: Math.min(36, 56 / (fig.length * 0.6)), weight: 700, fill: red.base, align: 'center', baseline: 'middle' }),
      patch(-14, -44, 14, 3, cream.light, seed + 2, -4),
    ]),
    patch(-26, -42, 4.2, 4.2, '#8a4a2a', seed + 3),
    patch(-26, -42, 1.8, 1.8, '#3a1f10', seed + 4),
  ]);
  let t0 = 0;
  const upd = (t: number): void => {
    const s = t - t0;
    const k = 1 - clamp(s / 0.3);
    flutter.rotation = Math.sin(s * 36) * 9 * k;
  };
  upd(0);
  return {
    parts: [flutter],
    start(t: number) {
      t0 = t;
    },
    update: upd,
  };
});

/** A wide dark board on a post with chalk names in two columns, tally marks under each, and a line through one. */
export const rosterBoard = prop('roster-board', (seed) => {
  const stroke = (d: string, w = 3.4) => shape(d, { stroke: { color: CHALK, width: w, cap: 'round', join: 'round' } });
  const names: string[] = [];
  const tallies: string[] = [];
  const lens = [34, 40, 28, 38, 30, 36];
  for (let c = 0; c < 2; c++) {
    for (let r = 0; r < 3; r++) {
      const x0 = -62 + c * 66;
      const y0 = -78 + r * 22;
      const L = lens[c * 3 + r];
      names.push(`M${x0} ${y0}q${L * 0.12} -5 ${L * 0.25} 0t${L * 0.25} 0t${L * 0.25} 0t${L * 0.25} 0`);
      for (let k = 0; k < 2 + ((r + c) % 3); k++) tallies.push(`M${x0 + 3 + k * 5} ${y0 + 5}v8`);
    }
  }
  return {
    parts: [
      cut(slab(0, 26, 16, 80, 4, seed), post, 4),
      cut(slab(0, -48, 152, 86, 8, seed + 1), slate, 8, [
        stroke(names.join('')),
        stroke(tallies.join(''), 2.4),
        stroke('M-66 -34H-30', 2.6),
        patch(-48, -86, 40, 4, slate.light, seed + 2, -3),
      ]),
      patch(-68, -88, 4, 4, post.dark, seed + 3),
      patch(68, -88, 4, 4, post.dark, seed + 4),
    ],
    grip: { x: 0, y: 40 },
  };
});

/** A short dark pen, point down, with a small wobble when it appears. */
export const pen = prop('pen', (seed) => {
  const body = g({ originY: -30 }, [
    cut(slab(0, -8, 14, 56, 6, seed), ink, 5),
    cut(slab(0, 14, 16, 8, 2, seed + 1), tones('#9aa0a6', { dark: '#6b7077', light: '#d5d9dc' }), 3),
    cut(cutPath([[-7, 16], [7, 16], [1, 38]], 2, seed + 2, 0.8), tones('#C8CCD0', { dark: '#8d9399', light: '#f2f4f5' }), 3),
    patch(-3, -22, 2, 15, ink.light, seed + 3, 2),
  ]);
  let t0 = 0;
  const upd = (t: number): void => {
    const s = t - t0;
    body.rotation = Math.sin(s * 26) * 7 * (1 - clamp(s / 0.3));
  };
  upd(0);
  return {
    parts: [body],
    start(t: number) {
      t0 = t;
    },
    update: upd,
  };
});
