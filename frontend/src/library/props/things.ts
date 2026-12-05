/** Props: sign, letter, key, hat, balloon, cake, clock, flag, door. */
import { g, organic, shape, text } from '../../engine';
import { tones } from '../style';
import { cut, cutPath, patch, prop, slab, tube } from './kit';

const wood = tones('#c98a47');
const board = tones('#f0c27a', { dark: '#cc8f4e' });
const paper = tones('#fff4dc', { dark: '#d9b98a', light: '#ffffff' });
const red = tones('#e8504a', { dark: '#b3303c' });
const gold = tones('#ffc933', { dark: '#e08a00', light: '#fff1a6' });
const navy = tones('#4a4f7a', { dark: '#30345a' });
const sponge = tones('#f2b66d', { dark: '#cf8446' });
const icing = tones('#ff9fc0', { dark: '#de6a97', light: '#ffd2e2' });
const teal = tones('#35b5a6');
const INK = '#5a3a28';

/** Max 3 words, wrapped to 2 lines when long, sized to fit the board. */
function fit(label: string): { str: string; size: number; lines: number } {
  const words = label.trim().split(/\s+/).slice(0, 3);
  let lines = [words.join(' ')];
  if (lines[0].length > 9 && words.length > 1) {
    const cutAt = words.length === 3 && words[0].length < words[2].length ? 2 : 1;
    lines = [words.slice(0, cutAt).join(' '), words.slice(cutAt).join(' ')];
  }
  const longest = Math.max(1, ...lines.map((l) => l.length));
  const size = Math.min(lines.length > 1 ? 32 : 44, 128 / (longest * 0.58));
  return { str: lines.join('\n'), size, lines: lines.length };
}

export const sign = prop('sign', (seed, label = 'Hello!') => {
  const f = fit(label);
  return {
    parts: [
      cut(slab(0, 44, 22, 72, 5, seed), wood, 6),
      cut(slab(0, -24, 150, 90, 12, seed + 1, 3), board, 10),
      patch(-62, -56, 5, 5, wood.dark, seed + 2),
      patch(60, -56, 5, 5, wood.dark, seed + 3),
      text(f.str, { x: -2, y: -27 - ((f.lines - 1) * f.size * 1.1) / 2, size: f.size, lineHeight: 1.1, fill: INK }),
    ],
    grip: { x: 0, y: 56 },
  };
});

export const letter = prop('letter', (seed) => ({
  parts: [
    g({ rotation: -5 }, [
      cut(slab(0, 4, 150, 104, 10, seed), paper, 10),
      shape('M-70 52L-14 6M64 52L10 6', { stroke: { color: paper.dark, width: 5 } }),
      cut(cutPath([[-75, -48], [75, -48], [0, 18]], 12, seed + 1), tones('#fbe8c2', { dark: '#d1ab75' }), 7),
      cut(organic(19, 18, seed + 2, 0.08), red, 5),
      patch(-6, -6, 5, 3.5, red.light, seed + 3, -30),
    ].map((it, i) => (i < 3 ? it : g({ y: 12 }, [it])))),
  ],
}));

export const key = prop('key', (seed) => ({
  parts: [
    g({ rotation: -35 }, [
      cut(slab(30, 0, 84, 21, 8, seed), gold, 6),
      cut(slab(44, 19, 16, 28, 5, seed + 1), gold, 5),
      cut(slab(63, 22, 15, 34, 5, seed + 2), gold, 5),
      g({ x: -36 }, [tube(organic(28, 28, seed + 3, 0.025), 21, gold), patch(-14, -26, 9, 3.5, gold.light, seed + 4, -30)]),
    ]),
  ],
  grip: { x: -29, y: 21 },
}));

export const hat = prop('hat', (seed) => {
  const crown = cutPath([[-44, -62], [44, -62], [50, 34], [-50, 34]], 16, seed);
  return {
    parts: [
      g({ y: 30 }, [cut(organic(76, 22, seed + 1, 0.025), navy, 8)]),
      cut(crown, navy, 9, [
        patch(-27, -28, 6, 26, navy.light, seed + 2, -3),
        shape(slab(0, 12, 120, 22, 2, seed + 3), { fill: red.base }),
      ]),
      patch(0, -58, 40, 8, navy.light, seed + 4),
    ].map((it) => g({ y: 10 }, [it])),
    grip: { x: 62, y: 40 },
  };
});

export const balloon = prop('balloon', (seed) => {
  const sway = g({ originY: 78, y: 78 }, [
    shape('M0 18C-16 34 14 50 0 78', { stroke: { color: '#6d5a6e', width: 4 } }),
    cut(cutPath([[0, 12], [12, 28], [-12, 28]], 4, seed + 1), red, 4),
    g({ y: -26 }, [
      cut(organic(46, 50, seed, 0.025), red, 11, [
        patch(-19, -24, 9, 16, '#ff9288', seed + 2, 32),
        patch(-28, -1, 4, 5, '#ff9288', seed + 3),
      ]),
    ]),
  ]);
  return {
    parts: [sway],
    update(t: number) {
      sway.rotation = Math.sin(t * 1.7 + seed) * 5;
    },
    grip: { x: 0, y: 76 },
  };
});

export const cake = prop('cake', (seed) => {
  const flame = g({ y: -52 }, [
    shape('M0 -26C16 -8 14 8 0 9C-14 8 -14 -8 0 -26Z', { fill: '#ff8a1f' }),
    shape('M0 -10C8 -1 7 6 0 6C-7 6 -7 -1 0 -10Z', { fill: '#ffe25a' }),
  ]);
  const drip =
    'M-70 -4C-68 -26 68 -26 70 -4L70 14C62 30 52 28 48 12C40 6 34 10 30 26C24 40 12 36 11 20C4 8 -8 8 -14 18C-18 32 -34 32 -36 16C-42 6 -50 8 -54 20C-60 30 -70 24 -70 12Z';
  return {
    parts: [
      cut(organic(80, 15, seed + 5, 0.02), tones('#dfe3f2', { dark: '#a3a9cc' }), 5),
      cut(slab(0, 34, 134, 66, 16, seed), sponge, 10),
      shape('M-66 40C-30 46 28 46 62 40', { stroke: { color: icing.base, width: 11 } }),
      cut(drip, icing, 8, [patch(-38, -10, 18, 5, icing.light, seed + 1, -6)]),
      cut(slab(0, -32, 14, 36, 4, seed + 2), teal, 4),
      flame,
    ].map((it) => g({ y: 6 }, [it])),
    update(t: number) {
      flame.scaleY = 1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.05;
      flame.rotation = Math.sin(t * 5.1) * 4;
    },
    grip: { x: 0, y: 74 },
  };
});

export const clock = prop('clock', (seed) => {
  const hand = (len: number, width: number, color: string, rotation: number) =>
    g({ y: 4, rotation }, [shape(`M0 0V${-len}`, { stroke: { color, width } })]);
  const second = hand(44, 4, red.base, 0);
  const bell = (x: number, rot: number, s: number) =>
    g({ x, y: -55, rotation: rot }, [cut(organic(25, 18, s, 0.03), gold, 6)]);
  const ticks = Array.from({ length: 12 }, (_, i) =>
    g({ y: 4, rotation: i * 30 }, [patch(0, -45, i % 3 ? 2.5 : 4, i % 3 ? 4 : 7, INK, seed + i)]),
  );
  return {
    parts: [
      tube('M-34 58L-48 76M34 58L48 76', 13, navy),
      bell(-43, -38, seed + 20),
      bell(43, 38, seed + 21),
      g({ y: 4 }, [
        cut(organic(70, 70, seed, 0.015), red, 11),
        shape(organic(55, 55, seed + 1, 0.012), { fill: paper.dark }),
        shape(organic(52, 52, seed + 2, 0.012), { x: -1, y: -2, fill: paper.base }),
      ]),
      ...ticks,
      hand(27, 8, INK, -60),
      hand(39, 6, INK, 60),
      second,
      patch(0, 4, 6, 6, INK, seed + 30),
    ],
    update(t: number) {
      second.rotation = Math.floor(t) * 6;
    },
  };
});

export const flag = prop('flag', (seed) => {
  const cloth = g({ x: -44, y: -38 }, [
    cut('M0 -32C30 -48 62 -18 112 -34L104 30C68 46 34 14 0 32Z', red, 10, [
      patch(26, -22, 17, 6, red.light, seed, -10),
    ]),
  ]);
  return {
    parts: [
      cut(slab(-48, 4, 13, 150, 5, seed + 1), wood, 4),
      cloth,
      cut(organic(11, 11, seed + 2, 0.03), gold, 3),
      cut(slab(-48, 74, 44, 14, 6, seed + 3), wood, 4),
    ].map((it, i) => (i === 2 ? g({ x: -48, y: -73 }, [it]) : it)),
    update(t: number) {
      cloth.scaleX = 1 + Math.sin(t * 4.2) * 0.05;
      cloth.scaleY = 1 + Math.sin(t * 4.2 + 1.6) * 0.04;
      cloth.rotation = Math.sin(t * 2.6) * 2;
    },
    grip: { x: -48, y: 40 },
  };
});

export const door = prop('door', (seed) => ({
  parts: [
    cut(cutPath([[-56, -40], [-36, -76], [36, -76], [56, -40], [56, 74], [-56, 74]], 24, seed), tones('#8e5a34'), 8),
    cut(cutPath([[-43, -36], [-28, -63], [28, -63], [43, -36], [43, 74], [-43, 74]], 18, seed + 1), wood, 8),
    cut(slab(-1, -21, 56, 46, 12, seed + 2), tones('#b4773b'), 5),
    cut(slab(-1, 40, 56, 44, 8, seed + 3), tones('#b4773b'), 5),
    cut(organic(8, 8, seed + 4, 0.03), gold, 3),
    patch(-30, -42, 4, 10, wood.light, seed + 5, 35),
  ].map((it, i) => (i === 4 ? g({ x: 31, y: 12 }, [it]) : it)),
}));
