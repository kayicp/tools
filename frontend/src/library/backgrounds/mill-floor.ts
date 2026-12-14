/** A long low shed: grey plank walls, two running strap belts, hanging lamps, a roster board on a post, flour dust in the air. Always dim, night-lit. */
import { W, g, organic, rect, rng, shape, type Component, type Item } from '../../engine';
import { tones } from '../style';
import { mix } from './kit';
import { box, ground, lamp, pick, GROUND } from './place-kit';

export const MILL_FLOOR_MOODS = ['night'];

export function makeMillFloor(o: { mood?: string; seed?: number } = {}): Component {
  pick(o.mood, MILL_FLOOR_MOODS);
  const c = (h: string): string => mix(mix(h, '#1a1410', 0.5), '#1a2c58', 0.08);
  const rand = rng(o.seed ?? 13);
  const root = g({ name: 'mill-floor' });
  const wall = tones(c('#8a8a82'));
  root.add(shape(rect(0, 0, W, GROUND + 20), { fill: wall.base }), shape(rect(0, 0, W, 250), { fill: c('#4a4237') }), shape(rect(0, 250, W, 14), { fill: wall.dark }));
  for (let i = 0; i < 9; i++) root.add(shape(rect(i * 130 + 6, 264, 6, GROUND - 264), { fill: wall.dark, opacity: 0.7 }), shape(rect(i * 130 + 18, 264, 36, GROUND - 264), { fill: wall.light, opacity: 0.18 }));
  // two running strap belts with pulleys
  const belt = c('#3a3226');
  for (const [y, sag] of [[430, 26], [560, 18]] as const) {
    root.add(shape(`M-20 ${y}Q540 ${y + sag} 1100 ${y}v34Q540 ${y + sag + 34} -20 ${y + 34}z`, { fill: belt }), shape(`M-20 ${y}Q540 ${y + sag} 1100 ${y}v8Q540 ${y + sag + 8} -20 ${y + 8}z`, { fill: c('#5a4c3a') }));
    for (const px of [150, 930]) root.add(shape(organic(40, 40, px + y, 0.03), { x: px, y: y + 17, fill: c('#2f2a24') }), shape(organic(26, 26, px + y + 1, 0.03), { x: px, y: y + 17, fill: c('#6a655c') }));
  }
  // roster board on a post
  root.add(shape(rect(838, 640, 18, 320), { fill: c('#4a3a2a') }));
  box(root, 740, 560, 210, 150, '#4a4237', c, 71, 3);
  for (let i = 0; i < 4; i++) root.add(shape(rect(766, 590 + i * 28, 70 + (i % 2) * 20, 5), { fill: '#e8e6dc', opacity: 0.8 }), shape(rect(860, 590 + i * 28, 56, 5), { fill: '#e8e6dc', opacity: 0.8 }));
  // lamps
  for (const lx of [200, 540, 880]) lamp(root, lx, 250, c, '#ffd23f', 1);
  ground(root, '#b8b2a4', c);
  // flour dust: slow drift, a pure function of t
  const dust: { s: Item; x: number; y: number; ph: number; sp: number }[] = [];
  for (let i = 0; i < 40; i++) {
    const s = shape(organic(3 + rand() * 3, 3 + rand() * 3, i, 0.1), { fill: '#e8e4d8', opacity: 0.35 + rand() * 0.3 });
    root.add(s);
    dust.push({ s, x: rand() * W, y: 280 + rand() * 640, ph: rand() * 6.28, sp: 6 + rand() * 10 });
  }
  return {
    root,
    update(t: number) {
      for (const d of dust) {
        d.s.x = (((d.x + t * d.sp) % (W + 40)) + W + 40) % (W + 40) - 20;
        d.s.y = d.y + Math.sin(t * 0.6 + d.ph) * 18;
      }
    },
  };
}
