/** Cat: blue-grey cat in an orange sweater. Pointy ears, cream cheeks, whiskers, long tail. Palettes: default (blue-grey), orange, black. */
import { g, shape, rect } from '../../engine';
import { tones, vol } from '../style';
import { makeCritter, type CharOpts, type Character, type Look } from './critter';
import { pick, poly3 } from './kit';

const FUR = { default: tones('#7fb0e8'), orange: tones('#f2a24b'), black: tones('#5a5870', { dark: '#34324a', light: '#8a88a4' }) };
const cream = tones('#fff3e0', { dark: '#e6cfae', light: '#ffffff' });
const pink = tones('#ff9fbd', { dark: '#e5779c', light: '#ffc9da' });
const nose = tones('#ff7a9e', { dark: '#d4557d', light: '#ffc2d3' });
const sweaterDefault = tones('#ff8a4c', { dark: '#d8602a', light: '#ffb582' });

export function makeCat(opts: CharOpts = {}): Character {
  const sweater = opts.outfit ?? sweaterDefault;
  const fur = pick(FUR, opts.palette);
  const look: Look = { body: fur, inner: pink, belly: '#fff3e0', nose };
  return makeCritter(
    {
      id: 'cat', look,
      head: { rx: 146, ry: 120 }, eyeY: 0, mouthY: 64,
      earX: 86, earY: -80, earBase: 14, baseLid: 0,
      tailPos: [70, -40], tailWiggle: 8,
      makeEar: (l, side) =>
        g({}, [
          poly3([[-46, 10], [46, 10], [10 * side, -112]], l.body, { r: 12, light: false }),
          poly3([[-22, 4], [22, 4], [6 * side, -70]], l.inner, { r: 8 }),
        ]),
      makeTail: (l) => {
        const d = 'M0 0Q74 -6 88 -80Q98 -140 58 -172';
        return g({}, [
          shape(d, { fill: null, stroke: { color: l.body.dark, width: 36 } }),
          shape(d, { fill: null, stroke: { color: l.body.base, width: 25 } }),
          shape('M88 -80Q98 -140 58 -172', { fill: null, stroke: { color: l.body.dark, width: 25 } }),
        ]);
      },
      makeMuzzle: (l) =>
        g({}, [
          shape('M-14 -112L-10 -92M0 -116V-94M14 -112L10 -92', { fill: null, stroke: { color: l.body.dark, width: 9 } }),
          vol(44, 34, cream, { x: -32, y: 54, seed: 91, light: false }),
          vol(44, 34, cream, { x: 32, y: 54, seed: 92, light: false }),
          poly3([[-16, 22], [16, 22], [0, 42]], nose, { r: 6 }),
          shape('M-62 52L-136 40M-62 62L-142 64M-62 72L-132 88M62 52L136 40M62 62L142 64M62 72L132 88', { fill: null, stroke: { color: '#3d4f78', width: 4 } }),
        ]),
      makeOutfit: (_l, clipD) =>
        g({ clip: clipD }, [
          vol(112, 80, sweater, { y: 68, seed: 31, light: false }),
          shape(rect(-120, 52, 240, 14), { fill: cream.base }),
          shape(rect(-120, 76, 240, 14), { fill: cream.base }),
        ]),
    },
    opts.seed ?? 5, opts.look, opts.parts,
  );
}
