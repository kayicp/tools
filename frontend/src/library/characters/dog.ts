/** Dog: tan dog in a purple tee. Floppy ears, cream muzzle, big dark nose, one eye patch. Palettes: default (tan), black, white. */
import { g, organic, shape, rect } from '../../engine';
import { tones, vol } from '../style';
import { makeCritter, type CharOpts, type Character, type Look } from './critter';
import { pick } from './kit';

const FUR = { default: tones('#d9a05f'), black: tones('#55505e', { dark: '#34303c', light: '#847e92' }), white: tones('#f6f1ea', { dark: '#cdc2b6', light: '#ffffff' }) };
const cream = tones('#fff1da', { dark: '#e8cfa6', light: '#ffffff' });
const nose = tones('#3b2c34', { dark: '#241a20', light: '#6e5560' });
const teeDefault = tones('#a77bf0', { dark: '#7b4fc8', light: '#cdb2ff' });

export function makeDog(opts: CharOpts = {}): Character {
  const tee = opts.outfit ?? teeDefault;
  const fur = pick(FUR, opts.palette);
  const dk = tones(fur.dark, { dark: fur.dark, light: fur.base });
  const look: Look = { body: fur, inner: dk, belly: '#fff1da', nose };
  return makeCritter(
    {
      id: 'dog', look,
      head: { rx: 150, ry: 122 }, eyeY: -6, mouthY: 82,
      earX: 124, earY: -66, earBase: -4, earDir: -1, baseLid: 0,
      tailPos: [70, -40], tailWiggle: 14,
      makeEar: (l, side) =>
        g({}, [vol(40, 74, tones(l.body.dark, { dark: '#8a5a2c', light: l.body.base }), { x: side * 24, y: 54, rotation: side * -10, seed: 62 + side, light: false })]),
      makeTail: (l) => {
        const d = 'M0 0Q40 -8 44 -54';
        return g({}, [
          shape(d, { fill: null, stroke: { color: l.body.dark, width: 28 } }),
          shape(d, { fill: null, stroke: { color: l.body.base, width: 19 } }),
        ]);
      },
      makeMuzzle: (l) =>
        g({}, [
          shape(organic(50, 58, 95, 0.06), { x: -64, y: -4, fill: l.inner.base }),
          vol(60, 42, cream, { y: 64, seed: 91, light: false }),
          vol(26, 18, l.nose, { y: 34, seed: 92, light: { x: -8, y: -5, rx: 7, ry: 4, rot: -20 } }),
          shape('M0 50V64', { fill: null, stroke: { color: '#42200f', width: 4 } }),
        ]),
      makeOutfit: (_l, clipD) =>
        g({ clip: clipD }, [
          vol(112, 80, tee, { y: 68, seed: 31, light: false }),
          shape(rect(-120, 60, 240, 16), { fill: '#ffffff' }),
        ]),
    },
    opts.seed ?? 11, opts.look, opts.parts,
  );
}
