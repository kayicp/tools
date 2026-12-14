/** Sheep: peach-faced sheep with a wool cap and wool coat, mint scarf. Side ears. Palettes: default (cream wool), grey, pink. */
import { g } from '../../engine';
import { tones, vol } from '../style';
import { makeCritter, type CharOpts, type Character, type Look } from './critter';
import { pick } from './kit';

const WOOL = { default: tones('#fffaf2', { dark: '#cbd2ec', light: '#ffffff' }), grey: tones('#cfd3e0', { dark: '#9aa0bc', light: '#f0f2fa' }), pink: tones('#ffe0ec', { dark: '#e6a9c4', light: '#fff4f8' }) };
const face = tones('#f4cfae', { dark: '#d6a483', light: '#fbe6d2' });
const nose = tones('#ff9aae', { dark: '#d8647c', light: '#ffc7d2' });
const mintDefault = tones('#5fd0b0', { dark: '#34a085', light: '#a6ebd6' });

export function makeSheep(opts: CharOpts = {}): Character {
  const mint = opts.outfit ?? mintDefault;
  const wool = pick(WOOL, opts.palette);
  const look: Look = { body: face, inner: tones('#f2a9b8'), belly: wool.base, nose };
  return makeCritter(
    {
      id: 'sheep', look,
      head: { rx: 146, ry: 118 }, eyeY: 10, mouthY: 70,
      earX: 128, earY: -22, earBase: 72, baseLid: 0,
      tailPos: [56, -30], tailWiggle: 4,
      makeEar: (l, side) =>
        g({}, [
          vol(26, 44, l.body, { y: -38, seed: 66 + side, light: false }),
          vol(13, 28, l.inner, { y: -36, seed: 68 + side, light: false }),
        ]),
      makeTail: () => vol(34, 30, wool, { seed: 80, light: false }),
      makeMuzzle: () =>
        g({}, [
          vol(46, 26, wool, { x: -62, y: -98, seed: 41, light: false }),
          vol(46, 26, wool, { x: 62, y: -98, seed: 42, light: false }),
          vol(54, 30, wool, { y: -106, seed: 43, light: { x: -16, y: -8, rx: 16, ry: 6, rot: -10 } }),
          vol(16, 12, nose, { y: 36, seed: 92, light: { x: -5, y: -3, rx: 5, ry: 3, rot: -20 } }),
        ]),
      makeOutfit: (_l, clipD) =>
        g({ clip: clipD }, [
          vol(112, 84, wool, { y: 66, seed: 31, light: false }),
          vol(104, 20, mint, { y: 52, seed: 32, light: false }),
          vol(18, 34, mint, { x: 46, y: 80, rotation: 8, seed: 33, light: false }),
        ]),
    },
    opts.seed ?? 17, opts.look, opts.parts,
  );
}
