/** Props: coin, coin-stack, coin-pile, sack, price-tag. */
import { g, organic, rng, shape, text, type Item } from '../../engine';
import { tones } from '../style';
import { makeCoin } from './coin';
import { cut, cutPath, patch, prop, slab, tube } from './kit';

const gold = tones('#ffc933', { dark: '#e08a00', light: '#fff1a6' });
const burlap = tones('#d6a25e');
const cord = tones('#a8462f');
const cream = tones('#fff4dc', { dark: '#d9b98a', light: '#ffffff' });

export const coin = prop('coin', () => ({ parts: [makeCoin(62)] }));

export const coinStack = prop('coin-stack', (seed) => {
  const rand = rng(seed + 40);
  const parts: Item[] = [];
  for (let i = 0; i < 6; i++) {
    const x = (rand() * 2 - 1) * 7;
    const y = 54 - i * 20;
    parts.push(
      g({ x, y }, [
        shape(organic(58, 20, seed + i, 0.015), { y: 8, fill: gold.dark }),
        shape(organic(57, 19, seed + i + 20, 0.015), { x: -2, fill: gold.base }),
        shape(organic(42, 12, seed + i + 30, 0.02), { x: -2, y: -1, fill: '#f5ae1d' }),
        patch(-34, 3, 11, 3.5, gold.light, seed + i + 50, 14),
      ]),
    );
  }
  return { parts };
});

export const coinPile = prop('coin-pile', (seed) => {
  const spots: [number, number, number][] = [
    [-32, -6, -14], [30, -4, 16], [2, -34, 6],
    [-52, 28, -8], [52, 30, 12], [-18, 24, 10], [18, 34, -12],
  ];
  const parts = spots.map(([x, y, rot], i) =>
    g({ x, y, rotation: rot + ((seed + i) % 5) - 2, scaleY: 0.82 }, [makeCoin(31)]),
  );
  return { parts };
});

export const sack = prop('sack', (seed) => {
  const body = cutPath(
    [[-22, -34], [22, -34], [56, 6], [66, 52], [42, 76], [-42, 76], [-66, 52], [-56, 6]],
    26,
    seed,
  );
  const top = cutPath([[-20, -30], [-40, -70], [-12, -62], [2, -76], [18, -62], [42, -68], [20, -30]], 8, seed + 3);
  return {
    parts: [
      cut(top, burlap, 8),
      cut(body, burlap, 13, [patch(-34, 14, 14, 24, burlap.light, seed + 5, 24)]),
      cut(slab(0, -33, 54, 15, 7, seed + 8), cord, 5),
      tube('M16 -30 C34 -22 30 -6 40 4', 8, cord),
      cut(slab(18, 38, 32, 28, 6, seed + 9, 3), tones('#b9823f'), 5),
    ],
    grip: { x: 0, y: -40 },
  };
});

export const priceTag = prop('price-tag', (seed, label = '10') => {
  const word = label.trim().slice(0, 12);
  const size = Math.min(56, 104 / Math.max(1, word.length * 0.58));
  const d = cutPath([[-76, 0], [-40, -48], [74, -48], [74, 48], [-40, 48]], 12, seed);
  return {
    parts: [
      g({ rotation: -6 }, [
        cut(d, cream, 10),
        patch(-48, 0, 11, 11, cream.dark, seed + 2),
        patch(-48, 0, 6, 6, '#5a3a28', seed + 4),
        tube('M-48 0 C-76 -8 -82 -40 -56 -64', 6, cord),
        text(word, { x: 16, y: 3, size, fill: '#5a3a28' }),
      ]),
    ],
    grip: { x: -56, y: -60 },
  };
});
