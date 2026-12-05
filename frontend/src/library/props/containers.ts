/** Props: jar, crate, box, chest, bag, gift. */
import { shape } from '../../engine';
import { tones } from '../style';
import { cut, cutPath, patch, prop, slab, tube } from './kit';

const glass = tones('#bfe8ee', { dark: '#79b6c9', light: '#f2fdff' });
const wood = tones('#c98a47');
const plank = tones('#e0a65f');
const card = tones('#d9a86a');
const tape = tones('#f0d9a8');
const steel = tones('#8f9bb3');
const gold = tones('#ffc933', { dark: '#e08a00', light: '#fff1a6' });
const teal = tones('#35b5a6');
const violet = tones('#8d6ad6', { dark: '#6444a8' });
const yellow = tones('#ffd23f', { dark: '#e39b12', light: '#fff0a0' });

export const jar = prop('jar', (seed) => {
  const body = cutPath([[-38, -52], [38, -52], [56, -28], [56, 62], [40, 76], [-40, 76], [-56, 62], [-56, -28]], 18, seed);
  return {
    parts: [
      cut(body, glass, 10, [patch(-32, 8, 8, 42, glass.light, seed + 2, 3), patch(-30, 60, 6, 6, glass.light, seed + 3)]),
      cut(slab(0, -55, 82, 12, 5, seed + 4), glass, 4),
      cut(slab(0, -70, 94, 22, 8, seed + 5), tones('#e8604c'), 6),
      patch(-28, -75, 13, 3.5, '#ff9a85', seed + 6, -4),
    ],
  };
});

export const crate = prop('crate', (seed) => {
  const nail = (x: number, y: number) => patch(x, y, 4, 4, '#6e4524', seed + x + y);
  return {
    parts: [
      cut(slab(0, 0, 144, 132, 10, seed), wood, 10),
      cut(slab(-2, -2, 108, 96, 5, seed + 1), tones('#a96c33'), 5),
      cut(cutPath([[-52, 28], [28, -48], [48, -48], [48, -34], [-32, 44], [-52, 44]], 5, seed + 2), plank, 6),
      cut(slab(-1, -54, 138, 22, 6, seed + 3), plank, 6),
      cut(slab(-1, 50, 138, 22, 6, seed + 4), plank, 6),
      nail(-56, -55), nail(52, -55), nail(-56, 49), nail(52, 49),
    ],
  };
});

export const box = prop('box', (seed) => ({
  parts: [
    cut(cutPath([[-66, -30], [-50, -62], [50, -62], [66, -30]], 7, seed + 1), tones('#e6bb7e'), 6),
    cut(slab(0, 24, 132, 108, 9, seed), card, 11),
    cut(slab(0, -45, 28, 34, 3, seed + 2), tape, 3),
    cut(slab(0, -16, 28, 30, 3, seed + 3), tape, 4),
    patch(-42, -10, 16, 6, card.light, seed + 4, -6),
    shape('M26 52v-22l-8 8M26 30l8 8M48 52v-22l-8 8M48 30l8 8', { stroke: { color: '#9c6a35', width: 5 } }),
  ],
}));

export const chest = prop('chest', (seed) => {
  const lid = cutPath([[-70, -2], [-66, -44], [-36, -62], [36, -62], [66, -44], [70, -2]], 24, seed + 1);
  return {
    parts: [
      cut(slab(0, 32, 140, 76, 10, seed), wood, 10),
      cut(lid, tones('#b5733a'), 9, [patch(-30, -44, 22, 6, '#d99a5a', seed + 2, -8)]),
      cut(slab(-44, 3, 18, 128, 5, seed + 3), steel, 5),
      cut(slab(42, 3, 18, 128, 5, seed + 4), steel, 5),
      cut(slab(0, -2, 148, 15, 6, seed + 5), steel, 5),
      cut(slab(0, 10, 34, 40, 10, seed + 6), gold, 6),
      patch(0, 8, 6, 6, '#7a4a12', seed + 7),
      patch(0, 17, 3, 8, '#7a4a12', seed + 8),
    ],
  };
});

export const bag = prop('bag', (seed) => {
  const body = cutPath([[-50, -24], [50, -24], [64, 72], [-64, 72]], 14, seed);
  return {
    parts: [
      tube('M-14 -20 C-14 -66 36 -66 34 -20', 11, tones('#1f8a80')),
      cut(body, teal, 11, [patch(-34, 14, 8, 30, teal.light, seed + 1, 10)]),
      tube('M-34 -14 C-36 -76 22 -76 20 -14', 11, tones('#2aa396')),
      patch(-33, -12, 6, 6, '#14635c', seed + 2),
      patch(20, -12, 6, 6, '#14635c', seed + 3),
    ],
    grip: { x: -6, y: -60 },
  };
});

export const gift = prop('gift', (seed) => {
  const loop = (dir: number) =>
    cut(cutPath([[0, -36], [dir * 22, -70], [dir * 48, -66], [dir * 40, -38]], 18, seed + 9 + dir), yellow, 6, [
      patch(dir * 25, -51, 9, 6, yellow.dark, seed + 4, dir * -30),
    ]);
  return {
    parts: [
      cut(slab(0, 28, 122, 96, 9, seed), violet, 10),
      cut(slab(-2, 28, 24, 96, 2, seed + 1, 1), yellow, 4),
      cut(slab(0, -26, 140, 28, 8, seed + 2), tones('#9d7be4', { dark: '#6d4cb4' }), 7),
      cut(slab(-2, -26, 26, 28, 2, seed + 3, 1), yellow, 4),
      loop(-1),
      loop(1),
      cut(slab(0, -40, 24, 20, 8, seed + 5), yellow, 5),
      patch(-44, 6, 9, 5, violet.light, seed + 6, -20),
    ],
  };
});
