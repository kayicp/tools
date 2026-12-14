/** Chick: round yellow chick in a red bib. Orange beak, head feathers, wing arms, tail feathers. Palettes: default (yellow), pink, blue. */
import { g } from '../../engine';
import { tones, vol } from '../style';
import { makeCritter, type CharOpts, type Character, type Look } from './critter';
import { pick, poly3 } from './kit';

const FUR = { default: tones('#ffd84a', { dark: '#f0a92a', light: '#fff0a0' }), pink: tones('#ffa3cc'), blue: tones('#7cc4ff') };
const beak = tones('#ff9a2e', { dark: '#d9701a', light: '#ffc87a' });
const bibDefault = tones('#f0545a', { dark: '#c23038', light: '#ff8f92' });

export function makeChick(opts: CharOpts = {}): Character {
  const bib = opts.outfit ?? bibDefault;
  const fur = pick(FUR, opts.palette);
  const look: Look = { body: fur, inner: fur, belly: fur.light, nose: beak };
  return makeCritter(
    {
      id: 'chick', look,
      head: { rx: 148, ry: 128 }, eyeY: 2, mouthY: 78,
      earX: 34, earY: -112, earBase: 16, baseLid: 0,
      tailPos: [58, -52], tailWiggle: 8,
      makeEar: (l, side) => g({}, [vol(14, 34, l.body, { y: -22, rotation: side * 6, seed: 60 + side, light: false })]),
      makeTail: (l) =>
        g({}, [
          vol(15, 36, l.body, { x: 4, y: -30, rotation: -18, seed: 81, light: false }),
          vol(15, 40, l.body, { x: 16, y: -32, rotation: 6, seed: 82, light: false }),
          vol(15, 36, l.body, { x: 28, y: -26, rotation: 28, seed: 83, light: false }),
        ]),
      makeMuzzle: () => g({}, [poly3([[-28, 22], [28, 22], [0, 62]], beak, { r: 9 })]),
      makeOutfit: (_l, clipD) =>
        g({ clip: clipD }, [
          vol(110, 84, bib, { y: 70, seed: 31, light: false }),
          vol(40, 18, tones('#fff5ee'), { y: 50, seed: 32, light: false }),
        ]),
    },
    opts.seed ?? 15, opts.look, opts.parts,
  );
}
