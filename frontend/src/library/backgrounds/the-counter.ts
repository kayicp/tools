/** A thick plank counter across the frame at waist height, a dented red tin open on it with a brush on the rim, a small stool behind, shelves of tins. Mood day. */
import { W, g, organic, rect, rng, shape, type Component } from '../../engine';
import { tones } from '../style';
import { box, ground, lump, pick, placeGrade, GROUND } from './place-kit';

export const THE_COUNTER_MOODS = ['day'];

export function makeTheCounter(o: { mood?: string; seed?: number } = {}): Component {
  const mood = pick(o.mood, THE_COUNTER_MOODS);
  const c = placeGrade(mood);
  const rand = rng(o.seed ?? 14);
  const root = g({ name: 'the-counter' });
  const wall = tones(c('#b8996f'));
  root.add(shape(rect(0, 0, W, GROUND + 20), { fill: wall.base }));
  for (let i = 0; i < 8; i++) root.add(shape(rect(i * 140 + 14, 0, 7, 800), { fill: wall.dark, opacity: 0.5 }));
  // shelves of tins
  const tinCols = ['#b3231f', '#2e5fa3', '#c9a66b', '#6b8f4a', '#8c8c8c', '#e8b84b'];
  for (const [sx, sy] of [[40, 300], [40, 480], [620, 300], [620, 480]] as const) {
    root.add(shape(rect(sx, sy, 400, 16), { fill: c('#6b4a2f') }), shape(rect(sx, sy, 400, 10), { fill: c('#8a6240') }));
    let x = sx + 14;
    while (x < sx + 360) {
      const w = 46 + rand() * 24, h = 56 + rand() * 40;
      box(root, x, sy - h, w, h, tinCols[Math.floor(rand() * tinCols.length)], c, Math.floor(rand() * 900), 2);
      root.add(shape(rect(x + 2, sy - h + 14, w - 4, 6), { fill: c('#f4eedc'), opacity: 0.5 }));
      x += w + 10;
    }
  }
  // stool behind the counter
  root.add(shape(rect(92, 735, 8, 80), { fill: c('#4a3320') }), shape(rect(148, 735, 8, 80), { fill: c('#4a3320') }), shape(lump(68, 700, 112, 36, 81, 3), { fill: c('#4a3320') }), shape(lump(74, 704, 100, 26, 82, 2), { fill: c('#8a6240') }));
  // the counter: plank top and front
  const top = tones(c('#6b4a2f'));
  root.add(shape(lump(-20, 780, W + 40, 40, 91, 3), { fill: top.light }), shape(rect(-20, 820, W + 40, GROUND - 820 + 20), { fill: top.base }), shape(rect(-20, 812, W + 40, 10), { fill: top.dark }));
  for (let i = 0; i < 7; i++) root.add(shape(rect(i * 170 + 40, 826, 6, GROUND - 826), { fill: top.dark, opacity: 0.6 }));
  // dented red tin, open, brush on the rim
  const red = tones(c('#b3231f'));
  root.add(shape(lump(880, 690, 150, 100, 101, 5), { fill: red.dark }), shape(lump(888, 698, 126, 86, 102, 4), { fill: red.base }), shape(organic(70, 14, 103, 0.04), { x: 955, y: 692, fill: red.light }), shape(organic(58, 9, 104, 0.04), { x: 955, y: 694, fill: c('#7a1512') }), shape(rect(895, 712, 18, 58), { fill: red.light, opacity: 0.6 }));
  root.add(shape('M930 690L1020 650L1024 660L934 702z', { fill: c('#c9a66b') }), shape('M1012 646L1046 634L1050 646L1018 658z', { fill: c('#b3231f') }));
  ground(root, '#8c8c8c', c);
  return { root };
}
