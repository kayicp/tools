/**
 * "Bun and Rat": an empty stage that the SCRIPT directs. Not a story.
 * Put direction words next to each script line in the Studio (see "Direction words" under the script).
 * Example row: caption "Hello!"  direction "bun happy talk wave".
 * To make another stage: copy this file, change the background, characters and positions.
 */
import { CHAR_SCALE, GROUND_Y, SLOT_X, defineScene, g } from '../../engine';
import { makeBun } from '../characters/bun';
import { makeRat } from '../characters/rat';
import { makeMeadow } from '../backgrounds/meadow';
import { makeDirector } from '../director';

export const duo = defineScene({
  id: 'duo',
  title: 'Bun and Rat (the script directs)',
  duration: 5,
  build() {
    const bg = makeMeadow();
    const bun = makeBun();
    const rat = makeRat();
    bun.root.set({ x: SLOT_X.left, y: GROUND_Y, scale: CHAR_SCALE, important: true });
    rat.root.set({ x: SLOT_X.right, y: GROUND_Y, scale: CHAR_SCALE, important: true });
    // Create the director AFTER the positions are set: it remembers them as "home".
    const director = makeDirector({ bun, rat });
    const root = g({ name: 'root' }, [bg.root, rat.root, bun.root]);
    return {
      root,
      background: '#7fd3f5',
      update(t: number) {
        bg.update?.(t);
        director.apply(t);
      },
      setBeats: director.setBeats,
      get sfx() {
        return director.sfx;
      },
      directionHelp: director.help,
    };
  },
});
