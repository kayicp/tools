/** Rat: lavender rat in a green vest. Smug schemer. Smooth and sneaky, half-lidded by default. */
import { g, organic, shape, smooth } from '../../engine';
import { tones, vol } from '../style';
import { makeCritter, type CharOpts, type Character, type Look } from './critter';

const lav = tones('#b9abe6', { dark: '#8a79c2', light: '#dcd2fb' });
const pink = tones('#ffb3c9', { dark: '#ee88a8', light: '#ffd9e5' });
const nose = tones('#ff7a9e', { dark: '#d4557d', light: '#ffc2d3' });
const greenDefault = tones('#37a874', { dark: '#1f7a52', light: '#6fd1a0' });
const muzzle = tones('#efeafc', { dark: '#cfc4ee', light: '#ffffff' });
const look: Look = { body: lav, inner: pink, belly: '#efe9ff', nose };

export function makeRat(opts: CharOpts = {}): Character {
  const green = opts.outfit ?? greenDefault;
  const whisk = '#6a5aa0';
  return makeCritter(
    {
      id: 'rat',
      look,
      head: { rx: 140, ry: 120 },
      eyeY: -4,
      mouthY: 74,
      earX: 98,
      earY: -78,
      earBase: 4,
      baseLid: 0.1,
      tailPos: [72, -34],
      tailWiggle: 9,
      makeEar: (l, side) =>
        g({}, [
          vol(62, 62, l.body, { y: -50, seed: 61 + side, light: { x: -24, y: -30, rx: 20, ry: 9, rot: -35 } }),
          vol(40, 40, l.inner, { y: -48, seed: 71 + side, light: false }),
        ]),
      makeTail: (l) => {
        const d = 'M0 0Q96 12 104 -62Q112 -124 156 -134';
        return g({}, [
          shape(d, { fill: null, stroke: { color: l.inner.dark, width: 21 } }),
          shape(d, { fill: null, stroke: { color: l.inner.base, width: 13 } }),
        ]);
      },
      makeMuzzle: (l) =>
        g({}, [
          vol(66, 44, muzzle, { y: 50, seed: 91, light: false }),
          vol(21, 16, l.nose, { y: 26, seed: 92, light: { x: -6, y: -4, rx: 6, ry: 3.5, rot: -20 } }),
          shape('M-58 64L-136 54M-58 74L-140 78M-58 84L-130 102', { name: 'whiskers', fill: null, stroke: { color: whisk, width: 4 } }),
          shape('M58 64L136 54M58 74L140 78M58 84L130 102', { name: 'whiskers', fill: null, stroke: { color: whisk, width: 4 } }),
        ]),
      makeOutfit: (l, clipD) =>
        g({ clip: clipD }, [
          vol(104, 98, green, { seed: 41, light: false }),
          shape(smooth([[-38, -100], [0, -106], [38, -100], [20, -52], [2, -6], [-14, -52]], true), { fill: l.belly }),
          shape(organic(9, 9, 42, 0.05), { x: 2, y: 10, fill: '#ffd23f' }),
          shape(organic(9, 9, 43, 0.05), { x: 2, y: 44, fill: '#ffd23f' }),
        ]),
    },
    opts.seed ?? 3, opts.look, opts.parts,
  );
}
