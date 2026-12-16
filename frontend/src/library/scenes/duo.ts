/**
 * "Bun and Rat": an empty stage that the SCRIPT directs.
 * Put direction words next to each script line in the Studio (see "Direction words" under the script).
 * Example row: caption "Hello!"  direction "bun happy talk wave".
 * Props, backgrounds, effects, camera moves and transitions come from library/registry.ts through the director.
 * To make another stage: copy this file, change the background, characters and positions.
 */
import { CHAR_SCALE, Camera, GROUND_Y, SLOT_X, defineScene, g } from '../../engine';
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
    // It owns the background: it shows `bg` until a set: word swaps it, and it updates whichever is showing.
    const director = makeDirector({ bun, rat }, { background: bg });
    const L = director.layers;
    // Everything the camera can move goes in `world`. Transitions (L.over) stay still on top.
    const world = g({ name: 'world' }, [L.back, rat.root, bun.root, L.props, L.fx]);
    const camera = new Camera(world);
    const root = g({ name: 'root' }, [world, L.over]);
    return {
      root,
      background: '#7fd3f5',
      update(t: number) {
        director.apply(t);
        Object.assign(camera, director.camera(t));
        camera.apply();
      },
      setBeats: director.setBeats,
      setVoice: director.setVoice,
      get sfx() {
        return director.sfx;
      },
      get ambience() {
        return director.ambience;
      },
      get bgm() {
        return director.bgm;
      },
      get jingles() {
        return director.jingles;
      },
      get directionHelp() {
        return director.help;
      },
    };
  },
});
