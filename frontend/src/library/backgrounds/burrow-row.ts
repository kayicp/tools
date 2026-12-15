/** Four low doorways in one long earthen bank, each with an open dark hole and a note on a nail, cold stoves outside, evening sky above. Mood evening. */
import { W, g, organic, rect, rng, shape, type Component } from '../../engine';
import { tones } from '../style';
import { box, ground, lump, pick, placeGrade, placeSky, GROUND } from './place-kit';

export const BURROW_ROW_MOODS = ['evening'];

export function makeBurrowRow(o: { mood?: string; seed?: number } = {}): Component {
  const mood = pick(o.mood, BURROW_ROW_MOODS);
  const c = placeGrade(mood);
  const rand = rng(o.seed ?? 19);
  const root = g({ name: 'burrow-row' }, [placeSky(mood, 600, 19)]);
  const earth = tones(c('#7a5b3a'));
  root.add(shape(`M-40 ${GROUND + 20}L-40 450Q200 400 420 440T800 430T1120 440L1120 ${GROUND + 20}z`, { fill: earth.dark }), shape(`M-40 ${GROUND + 20}L-40 470Q200 420 420 458T800 450T1120 460L1120 ${GROUND + 20}z`, { fill: earth.base }));
  for (let i = 0; i < 14; i++) root.add(shape(organic(30 + rand() * 40, 14 + rand() * 12, 20 + i, 0.06), { x: rand() * W, y: 520 + rand() * 300, fill: rand() < 0.5 ? earth.light : earth.dark, opacity: 0.5 }));
  const cream = c('#f4eedc'), nail = c('#2f2a24');
  [120, 380, 650, 910].forEach((x, i) => {
    root.add(shape(`M${x - 80} ${GROUND}v-110q0 -70 80 -70t80 70v110z`, { fill: c('#2a1c10') }), shape(`M${x - 62} ${GROUND}v-100q0 -52 62 -52t62 52v100z`, { fill: c('#0e0804') }));
    // a note on a nail above the hole
    root.add(shape(lump(x - 22, 690, 44, 56, 30 + i, 2), { fill: cream }), shape(rect(x - 14, 704, 28, 3), { fill: '#3a3226', opacity: 0.7 }), shape(rect(x - 14, 714, 22, 3), { fill: '#3a3226', opacity: 0.7 }), shape(organic(5, 5, i, 0.05), { x, y: 690, fill: nail }));
    // a cold stove outside, with a short pipe
    const sx = x + 100;
    box(root, sx - 34, GROUND - 78, 68, 78, '#4a4237', c, 50 + i, 3);
    root.add(shape(rect(sx - 8, GROUND - 120, 16, 44), { fill: c('#3a3226') }), shape(rect(sx - 22, GROUND - 52, 30, 26), { fill: c('#1a1612') }));
  });
  ground(root, '#3a3226', c);
  return { root };
}
