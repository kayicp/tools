/** Bear: brown bear in a red-and-white striped tee. Round ears, cream muzzle. Palettes: default (brown), polar (white), black. */
import { g, rect, shape } from '../../engine';
import { tones, vol } from '../style';
import { makeCritter, type CharOpts, type Character, type Look } from './critter';
import { pick } from './kit';

const FUR = { default: tones('#b27a50'), polar: tones('#f4f6fb', { dark: '#bccae6', light: '#ffffff' }), black: tones('#4d4a58', { dark: '#2f2c3a', light: '#7a7688' }) };
const cream = tones('#ffe9c9', { dark: '#e3c395', light: '#fffaf0' });
const nose = tones('#3b2c34', { dark: '#241a20', light: '#6e5560' });
const redDefault = tones('#f0545a', { dark: '#c23038', light: '#ff8f92' });

export function makeBear(opts: CharOpts = {}): Character {
  const red = opts.outfit ?? redDefault;
  const fur = pick(FUR, opts.palette);
  const inner = tones(cream.base, { dark: cream.dark, light: cream.light });
  const look: Look = { body: fur, inner, belly: '#ffe9c9', nose };
  return makeCritter(
    {
      id: 'bear', look,
      head: { rx: 154, ry: 124 }, eyeY: 0, mouthY: 70,
      earX: 106, earY: -84, earBase: 8, baseLid: 0,
      tailPos: [62, -36], tailWiggle: 3,
      makeEar: (l, side) =>
        g({}, [
          vol(48, 46, l.body, { y: -34, seed: 60 + side, light: { x: -16, y: -50, rx: 14, ry: 7, rot: -25 } }),
          vol(25, 24, l.inner, { y: -30, seed: 70 + side, light: false }),
        ]),
      makeTail: (l) => vol(30, 30, l.body, { seed: 80, light: false }),
      makeMuzzle: (l) =>
        g({}, [
          vol(58, 44, l.inner, { y: 46, seed: 91, light: false }),
          vol(21, 15, l.nose, { y: 28, seed: 92, light: { x: -6, y: -4, rx: 6, ry: 3.5, rot: -20 } }),
          shape('M0 42V52', { fill: null, stroke: { color: '#42200f', width: 4 } }),
        ]),
      makeOutfit: (_l, clipD) =>
        g({ clip: clipD }, [
          vol(112, 80, red, { y: 68, seed: 31, light: false }),
          shape(rect(-120, 52, 240, 15), { fill: '#fff5ee' }),
          shape(rect(-120, 80, 240, 15), { fill: '#fff5ee' }),
        ]),
    },
    opts.seed ?? 13, opts.look, opts.parts,
  );
}
