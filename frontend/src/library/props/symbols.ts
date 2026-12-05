/** Props: arrow-up, arrow-down, question-mark, exclamation-mark, heart, lightbulb. */
import { g, shape } from '../../engine';
import { tones } from '../style';
import { cut, cutPath, patch, prop, slab, tube } from './kit';

const green = tones('#4cc95f', { dark: '#259a4c' });
const red = tones('#f4544c', { dark: '#bd2f3d' });
const blue = tones('#4b8df0', { dark: '#2c5fc0' });
const orange = tones('#ff9a2e', { dark: '#d86a12' });
const pink = tones('#ff6b94', { dark: '#cf3d6e', light: '#ffc0d2' });
const bulb = tones('#ffe25a', { dark: '#f0ac1c', light: '#fff8c4' });
const steel = tones('#9aa6bd');

const arrow = (dir: 1 | -1, seed: number) =>
  cutPath(
    [[0, -74], [66, -4], [30, -4], [30, 72], [-30, 72], [-30, -4], [-66, -4]].map(
      ([x, y]): [number, number] => [x, y * dir],
    ),
    11,
    seed,
  );

export const arrowUp = prop('arrow-up', (seed) => ({
  parts: [cut(arrow(1, seed), green, 11, [patch(-19, -32, 9, 22, green.light, seed + 1, 45)])],
}));

export const arrowDown = prop('arrow-down', (seed) => ({
  parts: [cut(arrow(-1, seed), red, 11, [patch(-16, -46, 6, 22, red.light, seed + 1, 3)])],
}));

export const questionMark = prop('question-mark', (seed) => ({
  parts: [g({ y: 2, scale: 0.92 }, [
    tube('M-34 -38 C-36 -86 44 -86 40 -36 C38 -8 2 -10 2 24', 32, blue),
    g({ x: 2, y: 63 }, [cut(slab(0, 0, 34, 32, 15, seed), blue, 7)]),
    patch(-27, -60, 5, 11, blue.light, seed + 1, 40),
  ])],
}));

export const exclamationMark = prop('exclamation-mark', (seed) => ({
  parts: [
    cut(cutPath([[-26, -76], [26, -76], [14, 28], [-14, 28]], 15, seed), orange, 9, [
      patch(-13, -48, 5, 18, orange.light, seed + 1, -6),
    ]),
    cut(slab(0, 60, 38, 36, 17, seed + 2), orange, 8),
  ],
}));

export const heart = prop('heart', (seed) => {
  const d =
    'M0 66C-30 44 -76 14 -74 -24C-73 -62 -24 -76 0 -40C22 -75 75 -64 74 -23C73 15 31 43 0 66Z';
  return {
    parts: [cut(d, pink, 13, [patch(-42, -33, 17, 10, pink.light, seed, -36), patch(-54, -12, 5, 5, pink.light, seed + 1)])],
  };
});

export const lightbulb = prop('lightbulb', (seed) => {
  const glassD = 'M-24 28C-26 8 -50 -4 -50 -30C-50 -60 -28 -76 0 -76C30 -76 50 -58 50 -29C50 -3 27 8 24 28Z';
  const rays = g(
    { y: -28 },
    [-150, -115, -65, -30, 0, 180].map((a) =>
      g({ rotation: a }, [shape('M60 0h16', { stroke: { color: bulb.dark, width: 9 } })]),
    ),
  );
  return {
    parts: [g({ y: 4, scale: 0.86 }, [
      rays,
      cut(glassD, bulb, 9, [patch(-27, -46, 9, 17, bulb.light, seed, 35)]),
      shape('M-12 24L-14 -18L0 -6L14 -18L12 24', { stroke: { color: bulb.dark, width: 6 } }),
      cut(slab(0, 38, 52, 20, 6, seed + 1), steel, 5),
      cut(slab(0, 54, 46, 15, 6, seed + 2), steel, 5),
      cut(slab(0, 67, 26, 14, 7, seed + 3), tones('#68738c'), 4),
    ])],
    update(t: number) {
      rays.scale = 1 + Math.sin(t * 5) * 0.05;
    },
    grip: { x: 0, y: 47 },
  };
});
