/** Frog: green frog in a yellow raincoat. Round eye bumps on top of the head, wide pale muzzle, no tail. Palettes: default (green), teal, yellow. */
import { g, organic, shape } from '../../engine';
import { tones, vol } from '../style';
import { makeCritter, type CharOpts, type Character, type Look } from './critter';
import { pick } from './kit';

const FUR = {
  default: tones('#6fcf5a', { dark: '#3f9c3a', light: '#a6ee8c' }),
  teal: tones('#4fc6b4', { dark: '#2d9486', light: '#8ae8da' }),
  yellow: tones('#f2cc3c', { dark: '#c99a1c', light: '#fff09a' }),
};
const coatDefault = tones('#ffb02e', { dark: '#d9831a', light: '#ffd98a' });
const muzzle = tones('#f0ffd9', { dark: '#c9e3a3', light: '#ffffff' });

export function makeFrog(opts: CharOpts = {}): Character {
  const coat = opts.outfit ?? coatDefault;
  const fur = pick(FUR, opts.palette);
  const look: Look = { body: fur, inner: tones(fur.light, { dark: fur.base, light: '#ffffff' }), belly: '#f0ffd9', nose: tones(fur.dark) };
  return makeCritter(
    {
      id: 'frog', look,
      head: { rx: 158, ry: 112 }, eyeY: -2, mouthY: 78,
      earX: 82, earY: -84, earBase: 0, baseLid: 0,
      tailPos: [0, -30], tailWiggle: 0,
      // "ears" are the two eye bumps: round, with a pale patch.
      makeEar: (l, side) =>
        g({}, [
          vol(54, 52, l.body, { x: side * 6, y: -22, seed: 63 + side, light: { x: -16, y: -34, rx: 16, ry: 8, rot: -35 } }),
          vol(30, 28, l.inner, { x: side * 6, y: -20, seed: 73 + side, light: false }),
        ]),
      makeTail: () => g({}, []),
      makeMuzzle: (l) =>
        g({}, [
          vol(88, 40, muzzle, { y: 56, seed: 91, light: false }),
          shape(organic(6, 8, 92, 0.06), { x: -16, y: 26, fill: l.nose.dark }),
          shape(organic(6, 8, 93, 0.06), { x: 16, y: 26, fill: l.nose.dark }),
        ]),
      makeOutfit: (_l, clipD) =>
        g({ clip: clipD }, [
          vol(112, 82, coat, { y: 68, seed: 31, light: false }),
          vol(54, 24, coat, { y: 72, seed: 32, light: false }),
          shape('M0 30V92', { fill: null, stroke: { color: coat.dark, width: 5 } }),
          shape(organic(6, 6, 33, 0.05), { x: -14, y: 48, fill: coat.light }),
          shape(organic(6, 6, 34, 0.05), { x: -14, y: 70, fill: coat.light }),
        ]),
    },
    opts.seed ?? 5, opts.look, opts.parts,
  );
}
