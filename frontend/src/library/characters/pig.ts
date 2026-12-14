/** Pig: pink pig in a yellow hoodie. Big snout, folded ears, curly tail. Palettes: default (pink), brown, grey. */
import { g, organic, shape } from '../../engine';
import { tones, vol } from '../style';
import { makeCritter, type CharOpts, type Character, type Look } from './critter';
import { pick, poly3 } from './kit';

const FUR = { default: tones('#ffa6c1'), brown: tones('#c98b6b'), grey: tones('#b4b0c4') };
const hoodieDefault = tones('#ffd23f', { dark: '#e0a416', light: '#fff09a' });

export function makePig(opts: CharOpts = {}): Character {
  const hoodie = opts.outfit ?? hoodieDefault;
  const fur = pick(FUR, opts.palette);
  const snout = tones(fur.base, { dark: fur.dark, light: fur.light });
  const look: Look = { body: fur, inner: tones(fur.dark), belly: '#ffe3ec', nose: snout };
  return makeCritter(
    {
      id: 'pig', look,
      head: { rx: 152, ry: 124 }, eyeY: -14, mouthY: 98,
      earX: 98, earY: -86, earBase: 36, baseLid: 0,
      tailPos: [76, -32], tailWiggle: 10,
      makeEar: (l, side) =>
        g({}, [
          poly3([[-48, 12], [48, 12], [-14 * side, -72]], l.body, { r: 18, light: false }),
          poly3([[-26, 6], [26, 6], [-8 * side, -52]], l.inner, { r: 10, light: false }),
        ]),
      makeTail: (l) => {
        const d = 'M0 0Q34 -20 18 -44Q0 -66 -24 -44';
        return g({}, [
          shape(d, { fill: null, stroke: { color: l.body.dark, width: 15 } }),
          shape(d, { fill: null, stroke: { color: l.body.base, width: 9 } }),
        ]);
      },
      makeMuzzle: (l) =>
        g({}, [
          vol(52, 36, tones(l.body.base, { dark: l.inner.dark, light: l.body.light }), { y: 54, seed: 91, light: { x: -16, y: 42, rx: 14, ry: 6, rot: -10 } }),
          shape(organic(8, 13, 93, 0.06), { x: -18, y: 54, fill: l.inner.dark }),
          shape(organic(8, 13, 94, 0.06), { x: 18, y: 54, fill: l.inner.dark }),
        ]),
      makeOutfit: (_l, clipD) =>
        g({ clip: clipD }, [
          vol(112, 80, hoodie, { y: 68, seed: 31, light: false }),
          vol(54, 22, hoodie, { y: 72, seed: 32, light: false }),
          shape('M-30 36V54M30 36V54', { fill: null, stroke: { color: hoodie.light, width: 5 } }),
        ]),
    },
    opts.seed ?? 7, opts.look, opts.parts,
  );
}
