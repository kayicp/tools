/** A long grey mill wall covered in small blue plank doors, each hung by its top edge on one red nail, one bare nail high up, gaps between. Mood sunset. */
import { W, g, organic, rect, rng, shape, type Component } from '../../engine';
import { tones } from '../style';
import { ground, pick, placeGrade, placeSky, GROUND } from './place-kit';

export const MILL_WALL_OF_DOORS_MOODS = ['sunset'];

export function makeMillWallOfDoors(o: { mood?: string; seed?: number } = {}): Component {
  const mood = pick(o.mood, MILL_WALL_OF_DOORS_MOODS);
  const c = placeGrade(mood);
  const rand = rng(o.seed ?? 15);
  const root = g({ name: 'mill-wall-of-doors' }, [placeSky(mood, 260, 15)]);
  const wall = tones(c('#4a4237'));
  root.add(shape(`M-40 ${GROUND + 20}L-40 215Q300 190 540 205T1120 195L1120 ${GROUND + 20}z`, { fill: wall.dark }), shape(`M-40 ${GROUND + 20}L-40 235Q300 210 540 225T1120 215L1120 ${GROUND + 20}z`, { fill: wall.base }));
  for (let i = 0; i < 9; i++) root.add(shape(rect(i * 125 + 8, 235, 5, GROUND - 235), { fill: wall.dark, opacity: 0.6 }), shape(rect(i * 125 + 22, 235, 30, GROUND - 235), { fill: wall.light, opacity: 0.18 }));
  const blue = tones(c('#2e5fa3'));
  const red = c('#b3231f');
  // doors in 4 loose rows; each hangs from its nail, bottom edge swung a little sideways
  const rows = [300, 450, 600, 750];
  rows.forEach((y, r) => {
    let x = 40 + rand() * 40 + (r % 2) * 50;
    while (x < W - 110) {
      if (rand() < 0.14) { x += 90; continue; } // a gap
      const w = 66 + rand() * 18, h = 100 + rand() * 24, sw = (rand() - 0.5) * 26;
      root.add(shape(`M${x} ${y}h${w}l${sw} ${h}h${-w}z`, { fill: blue.dark }), shape(`M${x + 5} ${y + 5}h${w - 10}l${sw * 0.9} ${h - 12}h${-(w - 10)}z`, { fill: blue.base }), shape(`M${x + 5} ${y + 5}h14l${sw * 0.9} ${h - 12}h-14z`, { fill: blue.light, opacity: 0.6 }), shape(organic(7, 7, x + y, 0.05), { x: x + w / 2, y: y + 2, fill: red }), shape(organic(2.5, 2.5, x, 0.05), { x: x + w / 2 - 2, y, fill: '#ffffff', opacity: 0.35 }));
      x += w + 26 + rand() * 30;
    }
  });
  // one bare nail, high up
  root.add(shape(organic(8, 8, 3, 0.05), { x: 862, y: 262, fill: red }), shape(organic(3, 3, 4, 0.05), { x: 860, y: 260, fill: '#ffffff', opacity: 0.35 }));
  ground(root, '#6b5a45', c);
  return { root };
}
