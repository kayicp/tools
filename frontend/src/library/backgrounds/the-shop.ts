/** A shuttered grey window with a slatted roller shutter, a counter lip below it, a red coin slot, a bare plank wall. Mood dawn. */
import { W, g, rect, shape, type Component } from '../../engine';
import { tones } from '../style';
import { box, ground, lump, pick, placeGrade, GROUND } from './place-kit';

export const THE_SHOP_MOODS = ['dawn'];

export function makeTheShop(o: { mood?: string } = {}): Component {
  const mood = pick(o.mood, THE_SHOP_MOODS);
  const c = placeGrade(mood);
  const root = g({ name: 'the-shop' });
  const wall = tones(c('#8a7a62'));
  root.add(shape(rect(0, 0, W, GROUND + 20), { fill: wall.base }));
  for (let i = 0; i < 8; i++) root.add(shape(rect(i * 140 + 10, 0, 7, GROUND), { fill: wall.dark, opacity: 0.6 }), shape(rect(i * 140 + 24, 0, 36, GROUND), { fill: wall.light, opacity: 0.2 }));
  // window frame and the roller shutter
  const iron = tones(c('#6b6b6b'));
  root.add(shape(lump(150, 170, 780, 500, 5, 4), { fill: c('#3a3a3a') }), shape(lump(166, 186, 748, 468, 6, 3), { fill: iron.dark }));
  for (let y = 196; y < 640; y += 36) root.add(shape(rect(172, y, 736, 30), { fill: iron.base }), shape(rect(172, y, 736, 8), { fill: iron.light }), shape(rect(172, y + 30, 736, 6), { fill: iron.dark }));
  root.add(shape(rect(166, 186, 748, 14), { fill: c('#3a3a3a') }), shape(lump(480, 610, 120, 36, 7, 2), { fill: c('#3a3a3a') }));
  // counter lip below, with the red coin slot
  box(root, 110, 660, 860, 70, '#4a4237', c, 8, 3);
  root.add(shape(lump(770, 676, 180, 40, 9, 2), { fill: c('#2f2a24') }), shape(lump(790, 690, 140, 14, 10, 2), { fill: c('#b3231f') }), shape(rect(800, 694, 120, 4), { fill: '#3a0a08' }));
  ground(root, '#8c8c8c', c);
  return { root };
}
