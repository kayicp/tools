/** A bank of packed earth with a low arch, a blue plank door with one nail, a mud step and a wooden carrot crate. Moods day dusk night. */
import { W, g, organic, rect, rng, shape, type Component } from '../../engine';
import { tones } from '../style';
import { box, ground, lump, pick, placeGrade, placeSky, GROUND } from './place-kit';

export const BURROW_DOOR_MOODS = ['day', 'dusk', 'night'];

export function makeBurrowDoor(o: { mood?: string; seed?: number } = {}): Component {
  const mood = pick(o.mood, BURROW_DOOR_MOODS);
  const c = placeGrade(mood);
  const rand = rng(o.seed ?? 10);
  const root = g({ name: 'burrow-door' }, [placeSky(mood, 520, 10)]);
  // earth bank, lumpy top edge, with a few lighter and darker clods
  const earth = tones(c('#7a5b3a'));
  root.add(shape(`M-40 ${GROUND + 20}L-40 330Q120 250 300 290T620 270T900 300T1120 280L1120 ${GROUND + 20}z`, { fill: earth.dark }), shape(`M-40 ${GROUND + 20}L-40 350Q120 275 300 312T620 292T900 322T1120 300L1120 ${GROUND + 20}z`, { fill: earth.base }));
  for (let i = 0; i < 16; i++) root.add(shape(organic(30 + rand() * 40, 16 + rand() * 14, 20 + i, 0.06), { x: rand() * W, y: 420 + rand() * 480, fill: rand() < 0.5 ? earth.light : earth.dark, opacity: 0.55 }));
  // grass tufts on top of the bank
  const grass = c('#6b8f4a');
  for (let i = 0; i < 9; i++) root.add(shape(`M0 0Q-8 -30 -16 -44Q2 -28 4 -50Q10 -26 22 -38Q12 -14 16 0z`, { x: 40 + i * 125 + rand() * 40, y: 300 + rand() * 20, fill: grass }));
  // arch (dark frame) and the blue door
  const cx = 470;
  root.add(shape(`M${cx - 170} ${GROUND}v-300q0 -170 170 -170t170 170v300z`, { fill: c('#3a2a1a') }));
  const blue = tones(c('#2e5fa3'));
  const doorTop = 530;
  root.add(shape(lump(cx - 130, doorTop, 260, GROUND - doorTop, 31, 4), { fill: blue.dark }), shape(lump(cx - 122, doorTop + 6, 244, GROUND - doorTop - 12, 32, 3), { fill: blue.base }));
  for (const dx of [-62, 0, 62]) root.add(shape(rect(cx + dx - 2, doorTop + 10, 4, GROUND - doorTop - 24), { fill: blue.dark }));
  root.add(shape(rect(cx - 122, doorTop + 6, 28, GROUND - doorTop - 12), { fill: blue.light, opacity: 0.55 }));
  // one iron nail
  root.add(shape(organic(10, 10, 41, 0.05), { x: cx + 70, y: doorTop + 120, fill: c('#2f2a24') }), shape(organic(4, 4, 42, 0.05), { x: cx + 68, y: doorTop + 118, fill: c('#6a655c') }));
  // mud step
  const mud = tones(c('#5a4630'));
  root.add(shape(lump(cx - 170, GROUND - 22, 340, 44, 51, 5), { fill: mud.dark }), shape(lump(cx - 162, GROUND - 22, 320, 32, 52, 3), { fill: mud.base }));
  // wooden carrot crate at one side
  box(root, 790, GROUND - 120, 170, 120, '#b8874f', c, 61, 4);
  const slat = c('#7c5630');
  for (const dy of [30, 62, 94]) root.add(shape(rect(794, GROUND - 120 + dy, 160, 5), { fill: slat }));
  root.add(shape('M840 -2l8 -50l10 50z', { x: 0, y: GROUND - 118, fill: c('#c97a2b') }), shape('M900 -2l6 -40l9 40z', { x: 0, y: GROUND - 118, fill: c('#c97a2b') }), shape('M846 -50l-6 -26l12 14l4 -22l4 30z', { x: 0, y: GROUND - 118, fill: c('#6b8f4a') }));
  ground(root, '#d9c9a8', c);
  return { root };
}
