/**
 * Review scenes for the character kit. Not stories. cast-sheet steps through every expression,
 * cast-motion shows life: pop-in, talk, raised arm, hop with squash, expression blend,
 * camera push-in and shake. Use them to check any change to characters or backgrounds.
 */
import { AIR_Y, CHAR_SCALE, Camera, GROUND_Y, H, SLOT_X, Timeline, defineScene, g, shake } from '../../engine';
import { EXPRESSIONS } from '../characters/critter';
import { makeBun } from '../characters/bun';
import { makeRat } from '../characters/rat';
import { makeMeadow } from '../backgrounds/meadow';
import { makeCoin } from '../props/coin';

export const castSheet = defineScene({
  id: 'cast-sheet',
  title: 'Cast: every expression (1.4s each)',
  duration: EXPRESSIONS.length * 1.4,
  build() {
    const bg = makeMeadow();
    const bun = makeBun();
    const rat = makeRat();
    bun.root.set({ x: 330, y: GROUND_Y + 40, scale: 1.0, important: true });
    rat.root.set({ x: 760, y: GROUND_Y + 40, scale: 1.0, important: true });
    const root = g({ name: 'root' }, [bg.root, bun.root, rat.root]);
    return {
      root,
      background: '#7fd3f5',
      update(t: number) {
        bg.update?.(t);
        const i = Math.min(EXPRESSIONS.length - 1, Math.floor(t / 1.4));
        bun.apply({ expr: EXPRESSIONS[i] }, t);
        rat.apply({ expr: EXPRESSIONS[i] }, t);
      },
    };
  },
});

export const castMotion = defineScene({
  id: 'cast-motion',
  title: 'Cast: motion test',
  duration: 12,
  build() {
    const tl = new Timeline();
    const bg = makeMeadow();
    const bun = makeBun();
    const rat = makeRat();
    const coin = makeCoin(54);
    bun.root.set({ x: SLOT_X.left, y: GROUND_Y, scale: CHAR_SCALE, important: true });
    rat.root.set({ x: SLOT_X.right, y: GROUND_Y, scale: CHAR_SCALE, important: true });
    coin.set({ x: SLOT_X.center, y: AIR_Y, important: true });
    const world = g({ name: 'world' }, [bg.root, rat.root, bun.root, coin]);
    const root = g({ name: 'root' }, [world]);
    const cam = new Camera(world);
    tl.pop(bun.root, 0.2, 0.7);
    tl.pop(rat.root, 0.7, 0.7);
    tl.pop(coin, 2.0, 0.5);
    tl.to(cam, 'zoom', { from: 1, to: 1.12, start: 0, dur: 12, ease: 'inOutSine' });
    tl.to(cam, 'y', { from: H / 2, to: 820, start: 0, dur: 12, ease: 'inOutSine' });
    return {
      root,
      timeline: tl,
      background: '#7fd3f5',
      sfx: [
        { t: 0.2, name: 'pop' },
        { t: 0.7, name: 'pop' },
        { t: 2.0, name: 'coin' },
        { t: 3.0, name: 'boing' },
        { t: 3.7, name: 'thud' },
        { t: 8.0, name: 'sad' },
      ],
      update(t: number) {
        bg.update?.(t);
        const hopP = Math.max(0, Math.sin(((t - 3) / 0.7) * Math.PI));
        const landed = t > 3.7 && t < 3.9 ? 1 : 0;
        bun.apply(
          {
            expr: t < 4 ? 'happy' : t < 8 ? 'scared' : 'sad',
            blendTo: t >= 3.6 && t < 4 ? 'scared' : null,
            blend: (t - 3.6) / 0.4,
            hop: t >= 3 && t < 3.7 ? hopP * 120 : 0,
            squash: landed * 0.8 + (t >= 2.7 && t < 3 ? 0.6 : 0),
            armR: t > 1 && t < 3 ? 150 + Math.sin(t * 12) * 18 : 0,
            talk: t > 0.9 && t < 2.8 ? 1 : 0,
            lookX: t > 4 ? 0.5 : 0,
          },
          t,
        );
        rat.apply({ expr: t < 4 ? 'smug' : t < 8 ? 'laughing' : 'angry', lookX: -0.4 }, t);
        coin.y = AIR_Y + Math.sin(t * 2.4) * 14;
        coin.scaleX = Math.cos(t * 2.2) * 0.9 || 0.01;
        const [dx, dy] = shake(t, 3.7, 0.5, 14);
        cam.offX = dx;
        cam.offY = dy;
        cam.apply();
      },
    };
  },
});
