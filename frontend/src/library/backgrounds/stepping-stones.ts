/** A wide flat stream running left to right with five grey stones crossing it, low reeds on both banks, a dark hedge far away. Moods day dusk night. */
import { W, g, organic, rect, rng, shape, type Component } from '../../engine';
import { tones } from '../style';
import { ground, pick, placeGrade, placeSky, GROUND } from './place-kit';
import { strip } from './kit';

export const STEPPING_STONES_MOODS = ['day', 'dusk', 'night'];

export function makeSteppingStones(o: { mood?: string; seed?: number } = {}): Component {
  const mood = pick(o.mood, STEPPING_STONES_MOODS);
  const c = placeGrade(mood);
  const rand = rng(o.seed ?? 11);
  const root = g({ name: 'stepping-stones' }, [placeSky(mood, 420, 12)]);
  // far dark hedge and far bank
  const hedge = tones(c('#2f4a3a'));
  root.add(shape(strip(360, 200, 22, 13), { fill: hedge.dark }), shape(strip(380, 170, 18, 14), { fill: hedge.base }));
  for (let i = 0; i < 14; i++) root.add(shape(organic(40 + rand() * 30, 24, 70 + i, 0.06), { x: 20 + i * 80 + rand() * 30, y: 380 + rand() * 30, fill: hedge.light, opacity: 0.5 }));
  root.add(shape(strip(560, 60, 8, 15), { fill: c('#6b8f4a') }));
  // stream
  const water = tones(c('#4b6b5e'));
  root.add(shape(strip(600, 420, 10, 16), { fill: water.dark }), shape(strip(612, 396, 8, 17), { fill: water.base }));
  for (let i = 0; i < 12; i++) root.add(shape(rect(rand() * (W - 200), 640 + rand() * 250, 90 + rand() * 120, 6), { fill: water.light, opacity: 0.55 }));
  // near bank reeds are drawn after the stones; stones cross from the near bank up to the far bank
  const st = tones(c('#9a9a8e'));
  const spots: [number, number, number][] = [[430, 905, 150], [600, 835, 138], [470, 765, 128], [620, 695, 118], [510, 640, 104]];
  spots.forEach(([x, y, w], i) => {
    root.add(shape(organic(w / 2 + 6, w / 4 + 6, 80 + i, 0.06), { x, y: y + 8, fill: water.dark, opacity: 0.6 }), shape(organic(w / 2, w / 4, 90 + i, 0.06), { x, y, fill: st.dark }), shape(organic(w / 2 - 8, w / 4 - 8, 100 + i, 0.06), { x: x - 2, y: y - 4, fill: st.base }), shape(organic(w / 5, w / 12, 110 + i, 0.06), { x: x - w / 5, y: y - w / 8, fill: st.light }));
  });
  // reeds: both banks
  const reed = [c('#4f7a3a'), c('#6b8f4a')];
  const tuft = (x: number, y: number, h: number, k: number): void => {
    root.add(shape(`M0 0Q-6 ${-h * 0.5} ${-14 - k * 3} ${-h}Q6 ${-h * 0.55} 8 0z`, { x, y, fill: reed[k % 2] }), shape(`M0 0Q4 ${-h * 0.6} ${10 + k * 2} ${-h * 0.85}Q10 ${-h * 0.4} 12 0z`, { x: x + 10, y, fill: reed[(k + 1) % 2] }));
  };
  for (let i = 0; i < 22; i++) tuft(10 + i * 50 + rand() * 20, 620 + rand() * 10, 50 + rand() * 40, i);
  for (let i = 0; i < 20; i++) tuft(20 + i * 56 + rand() * 20, GROUND - 6 + rand() * 8, 60 + rand() * 50, i);
  ground(root, '#7a5b3a', c);
  return { root };
}
