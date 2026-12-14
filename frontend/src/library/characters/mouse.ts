/** Mouse: small grey mouse in a red sweater. Big round ears, tiny pink nose, thin whiskers, long thin tail. Palettes: default (grey), brown, white. */
import { g, shape } from '../../engine';
import { tones, vol } from '../style';
import { makeCritter, type CharOpts, type Character, type Look } from './critter';
import { pick } from './kit';

const FUR = {
  default: tones('#c3c8d8', { dark: '#979db5', light: '#e8ebf5' }),
  brown: tones('#c99a72', { dark: '#9d6e48', light: '#e8c4a2' }),
  white: tones('#f6f1f3', { dark: '#d4c9d0', light: '#ffffff' }),
};
const pink = tones('#ffb3c9', { dark: '#ee88a8', light: '#ffd9e5' });
const sweaterDefault = tones('#ef5b5b', { dark: '#c23b43', light: '#ff9a94' });
const muzzle = tones('#fff3f0', { dark: '#e6cfcb', light: '#ffffff' });

export function makeMouse(opts: CharOpts = {}): Character {
  const sweater = opts.outfit ?? sweaterDefault;
  const fur = pick(FUR, opts.palette);
  const look: Look = { body: fur, inner: pink, belly: '#fff3f0', nose: pink };
  const whisk = fur.dark;
  return makeCritter(
    {
      id: 'mouse', look,
      head: { rx: 136, ry: 118 }, eyeY: -4, mouthY: 74,
      earX: 112, earY: -70, earBase: 10, baseLid: 0,
      tailPos: [70, -30], tailWiggle: 12,
      makeEar: (l, side) =>
        g({}, [
          vol(84, 82, l.body, { y: -56, seed: 61 + side, light: { x: -26, y: -40, rx: 22, ry: 9, rot: -35 } }),
          vol(56, 54, l.inner, { y: -54, seed: 71 + side, light: false }),
        ]),
      makeTail: () => {
        const d = 'M0 0Q96 18 108 -44Q120 -100 84 -126';
        return g({}, [
          shape(d, { fill: null, stroke: { color: pink.dark, width: 13 } }),
          shape(d, { fill: null, stroke: { color: pink.base, width: 7 } }),
        ]);
      },
      makeMuzzle: (l) =>
        g({}, [
          vol(54, 38, muzzle, { y: 50, seed: 91, light: false }),
          vol(15, 12, l.nose, { y: 28, seed: 92, light: { x: -4, y: -3, rx: 4, ry: 2.5, rot: -20 } }),
          shape('M-52 56L-126 44M-52 66L-132 68M-52 76L-122 92', { name: 'whiskers', fill: null, stroke: { color: whisk, width: 3 } }),
          shape('M52 56L126 44M52 66L132 68M52 76L122 92', { name: 'whiskers', fill: null, stroke: { color: whisk, width: 3 } }),
        ]),
      makeOutfit: (_l, clipD) =>
        g({ clip: clipD }, [
          vol(112, 82, sweater, { y: 68, seed: 31, light: false }),
          shape('M-130 56H130M-130 78H130', { fill: null, stroke: { color: '#fff3f0', width: 8 } }),
        ]),
    },
    opts.seed ?? 9, opts.look, opts.parts,
  );
}
