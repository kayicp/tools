/** A large cork sheet nailed to a warren wall, one hanging lamp with a warm glow, bare wall at the edges. Moods night dawn. */
import { W, g, organic, rect, rng, shape, type Component } from '../../engine';
import { tones } from '../style';
import { ground, lamp, lump, pick, placeGrade, GROUND } from './place-kit';

export const THE_BOARD_MOODS = ['night', 'dawn'];

export function makeTheBoard(o: { mood?: string; seed?: number } = {}): Component {
  const mood = pick(o.mood, THE_BOARD_MOODS);
  const c = placeGrade(mood);
  const rand = rng(o.seed ?? 12);
  const root = g({ name: 'the-board' });
  const wall = tones(c('#7a5b3a'));
  root.add(shape(rect(0, 0, W, GROUND + 20), { fill: wall.base }));
  for (let i = 0; i < 8; i++) root.add(shape(rect(i * 140 + 10, 0, 8, GROUND), { fill: wall.dark, opacity: 0.55 }), shape(rect(i * 140 + 24, 0, 40, GROUND), { fill: wall.light, opacity: 0.25 }));
  // cork sheet
  const cork = tones(c('#c9a66b'));
  const bx = 110, by = 190, bw = 860, bh = 650;
  root.add(shape(lump(bx - 12, by - 12, bw + 24, bh + 24, 21, 5), { fill: c('#4a3320') }), shape(lump(bx, by, bw, bh, 22, 4), { fill: cork.dark }), shape(lump(bx + 8, by + 8, bw - 16, bh - 16, 23, 4), { fill: cork.base }));
  for (let i = 0; i < 70; i++) root.add(shape(organic(5 + rand() * 7, 4 + rand() * 5, 30 + i, 0.1), { x: bx + 24 + rand() * (bw - 48), y: by + 24 + rand() * (bh - 48), fill: rand() < 0.5 ? cork.dark : cork.light, opacity: 0.7 }));
  for (const [nx, ny] of [[bx + 22, by + 22], [bx + bw - 22, by + 22], [bx + 22, by + bh - 22], [bx + bw - 22, by + bh - 22]]) root.add(shape(organic(9, 9, nx, 0.05), { x: nx, y: ny, fill: c('#2f2a24') }), shape(organic(4, 4, ny, 0.05), { x: nx - 2, y: ny - 2, fill: c('#7a756c') }));
  // lamp with a warm glow (the lamp color is not graded: it is a light)
  lamp(root, 540, 150, c, '#ffd23f', mood === 'night' ? 1.3 : 0.6);
  ground(root, '#6b5a45', c);
  return { root };
}
