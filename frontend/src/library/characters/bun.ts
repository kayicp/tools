/** Bun: white bunny in blue overalls. Curious, kind, bouncy. Long ears droop when sad. */
import { circle, g, organic, shape } from '../../engine';
import { tones, vol } from '../style';
import { makeCritter, type CharOpts, type Character, type Look } from './critter';

const white = tones('#f5f8ff', { dark: '#b9c8ea', light: '#ffffff' });
const pink = tones('#ff9fbd', { dark: '#e5779c', light: '#ffc9da' });
const nose = tones('#ff7a9e', { dark: '#d4557d', light: '#ffc2d3' });
const blueDefault = tones('#4aa3ff', { dark: '#2b73d6', light: '#9ad0ff' });
const look: Look = { body: white, inner: pink, belly: '#ffffff', nose };

export function makeBun(opts: CharOpts = {}): Character {
  const blue = opts.outfit ?? blueDefault;
  return makeCritter(
    {
      id: 'bun',
      look,
      head: { rx: 152, ry: 126 },
      eyeY: 6,
      mouthY: 56,
      earX: 66,
      earY: -96,
      earBase: 7,
      baseLid: 0,
      tailPos: [66, -48],
      tailWiggle: 5,
      makeEar: (l, side) =>
        g({}, [
          vol(40, 114, l.body, { y: -104, seed: 60 + side, light: { x: -12, y: -52, rx: 11, ry: 40, rot: 4 } }),
          vol(21, 82, l.inner, { y: -98, seed: 70 + side, light: false }),
        ]),
      makeTail: (l) => vol(36, 36, l.body, { seed: 80 }),
      makeMuzzle: (l) =>
        g({}, [
          shape('M0 40V50', { fill: null, stroke: { color: '#42200f', width: 4 } }),
          vol(17, 12, l.nose, { y: 28, seed: 90, light: { x: -5, y: -3, rx: 5, ry: 3, rot: -20 } }),
        ]),
      makeOutfit: (_l, clipD) =>
        g({ clip: clipD }, [
          vol(112, 80, blue, { y: 68, seed: 31, light: false }),
          vol(64, 52, blue, { y: -4, seed: 32, light: { x: -22, y: -22, rx: 22, ry: 9, rot: -15 } }),
          vol(15, 54, blue, { x: -54, y: -62, rotation: 10, seed: 33, light: false }),
          vol(15, 54, blue, { x: 54, y: -62, rotation: -10, seed: 34, light: false }),
          shape(organic(9, 9, 35, 0.05), { x: -52, y: -26, fill: '#ffd23f' }),
          shape(organic(9, 9, 36, 0.05), { x: 52, y: -26, fill: '#ffd23f' }),
          shape(circle(-55, -29, 3), { fill: '#fff1a6' }),
          shape(circle(49, -29, 3), { fill: '#fff1a6' }),
        ]),
    },
    opts.seed ?? 0, opts.look, opts.parts,
  );
}
