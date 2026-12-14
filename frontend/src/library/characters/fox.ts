/** Fox: orange fox in a teal vest. Cream cheek mask, tall dark-tipped ears, big white-tipped tail. Palettes: default (orange), grey, white. */
import { g } from '../../engine';
import { tones, vol } from '../style';
import { makeCritter, type CharOpts, type Character, type Look } from './critter';
import { pick, poly3 } from './kit';

const FUR = { default: tones('#ff8a3d'), grey: tones('#9fa6b8'), white: tones('#f3ece4', { dark: '#cdbfb4', light: '#ffffff' }) };
const cream = tones('#fff5e6', { dark: '#ecd5b6', light: '#ffffff' });
const tip = tones('#5a3322', { dark: '#3d2216', light: '#7a4a33' });
const nose = tones('#4a3340', { dark: '#2b1d26', light: '#7a5a6c' });
const vestDefault = tones('#2fb5a6', { dark: '#1c8479', light: '#7fded1' });

export function makeFox(opts: CharOpts = {}): Character {
  const vest = opts.outfit ?? vestDefault;
  const fur = pick(FUR, opts.palette);
  const look: Look = { body: fur, inner: cream, belly: '#fff5e6', nose };
  return makeCritter(
    {
      id: 'fox', look,
      head: { rx: 152, ry: 116 }, eyeY: -4, mouthY: 64,
      earX: 92, earY: -76, earBase: 10, baseLid: 0.04,
      tailPos: [80, -52], tailWiggle: 7,
      makeEar: (l, side) => {
        const ax = 12 * side, u = 0.66; // apex x; u = how far up the sides the dark tip starts
        return g({}, [
          poly3([[-44, 10], [44, 10], [ax, -132]], l.body, { r: 12, light: false }),
          poly3([[-22, 2], [22, 2], [8 * side, -80]], cream, { r: 8, light: false }),
          poly3([[-44 + (ax + 44) * u, -84], [44 + (ax - 44) * u, -84], [ax, -128]], tip, { r: 5, light: false }),
        ]);
      },
      makeTail: (l) =>
        g({ rotation: 28 }, [
          vol(48, 92, l.body, { y: -92, seed: 81, light: { x: -16, y: -130, rx: 10, ry: 30, rot: 8 } }),
          vol(30, 28, cream, { y: -166, seed: 82, light: false }),
        ]),
      makeMuzzle: () =>
        g({}, [
          poly3([[-130, 30], [-60, 12], [0, 24], [60, 12], [130, 30], [84, 84], [0, 110], [-84, 84]], cream, { r: 22, inset: 0.9, light: false }),
          vol(18, 13, nose, { y: 32, seed: 90, light: { x: -5, y: -3, rx: 5, ry: 3, rot: -20 } }),
        ]),
      makeOutfit: (_l, clipD) =>
        g({ clip: clipD }, [
          vol(112, 80, vest, { y: 68, seed: 31, light: false }),
          vol(20, 60, cream, { y: 60, seed: 33, light: false }),
          vol(8, 8, tones('#ffd23f'), { x: 0, y: 58, seed: 34, light: false }),
        ]),
    },
    opts.seed ?? 9, opts.look, opts.parts,
  );
}
