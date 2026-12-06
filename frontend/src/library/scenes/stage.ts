/**
 * The generic stage: an empty stage that the SCRIPT casts and directs. Not a story.
 * ANY character in library/registry.ts can be named in a script row; the scene builds it the first time a row names it.
 * Character words:  pig   pig:grey   pig@right   pig:grey@right      (name, optional :palette, optional @slot to stand in)
 * Without @slot, characters stand where they are first named: left, then right, then center, far-left, far-right.
 * Everything else (faces, moves, props, set:, fx:, cam:, trans:, sfx:) is the director's (see "Direction words" in the Studio).
 * Ids that come from builder cards (for example pig-1) work the same way once they are registered in registry.ts.
 */
import { CHAR_SCALE, Camera, GROUND_Y, SLOT_X, defineScene, g, type Beat } from '../../engine';
import type { Character } from '../characters/critter';
import { makeMeadow } from '../backgrounds/meadow';
import { makeDirector, type Director } from '../director';
import { CHARACTERS } from '../registry';

const CHAR_WORD = /^([a-z0-9-]+)(?::([a-z0-9-]+))?(?:@([a-z-]+))?$/;
const AUTO_SLOTS = ['left', 'right', 'center', 'far-left', 'far-right'] as const;
type Slot = keyof typeof SLOT_X;

const castHelp = (): string => {
  const list = Object.values(CHARACTERS)
    .map((d) => (d.palettes && d.palettes.length > 0 ? `${d.id}(${d.palettes.join('/')})` : d.id))
    .join(' ');
  return [
    `Characters (any of them, no setup): ${list}`,
    '  Write: name, name:palette, name@slot, or name:palette@slot. Example: fox:white@right happy talk',
    '  Without @slot, characters stand where they are first named: left, then right, then center.',
  ].join('\n');
};

export const stage = defineScene({
  id: 'stage',
  title: 'Stage (any character; the script directs)',
  duration: 5,
  build() {
    const bg = makeMeadow();
    const world = g({ name: 'world' });
    const root = g({ name: 'root' });
    const camera = new Camera(world);
    const cache = new Map<string, Character>();
    let director: Director;

    // The director is built again whenever the script changes, because the cast comes from the script.
    const mount = (cast: Record<string, Character>): void => {
      director = makeDirector(cast, { background: bg });
      const L = director.layers;
      const roots = Object.values(cast)
        .map((c) => c.root)
        .reverse(); // first named = in front
      world.children.length = 0;
      world.add(L.back, ...roots, L.props, L.fx);
      root.children.length = 0;
      root.add(world, L.over);
    };
    mount({});

    function setBeats(beats: Beat[]): string[] {
      const warnings: string[] = [];
      const cast: Record<string, Character> = {};
      let n = 0;
      for (const beat of beats) {
        for (const raw of beat.dir.split(/[\s,;]+/).filter(Boolean)) {
          const w = raw.toLowerCase();
          if (cast[w]) continue;
          const m = CHAR_WORD.exec(w);
          const def = m && Object.hasOwn(CHARACTERS, m[1]) ? CHARACTERS[m[1]] : undefined;
          if (!m || !def) continue;
          let palette = m[2];
          if (palette && palette !== 'default' && !(def.palettes ?? []).includes(palette)) {
            const have = def.palettes && def.palettes.length > 0 ? `Palettes: ${def.palettes.join(' ')}` : 'It has no palettes';
            warnings.push(`Line ${beat.line}: ${def.id} has no palette "${palette}". ${have}. Using the default.`);
            palette = undefined;
          }
          let slot: Slot | undefined;
          if (m[3]) {
            if (Object.hasOwn(SLOT_X, m[3])) slot = m[3] as Slot;
            else warnings.push(`Line ${beat.line}: "${m[3]}" is not a slot. Slots: ${Object.keys(SLOT_X).join(' ')}. Placing it automatically.`);
          }
          slot ??= AUTO_SLOTS[Math.min(n, AUTO_SLOTS.length - 1)];
          let ch = cache.get(w);
          if (!ch) {
            ch = def.make({ seed: cache.size * 3 + 1, palette });
            cache.set(w, ch);
          }
          // Reset the home position: the director remembers it and moves the root every frame.
          ch.root.set({ x: SLOT_X[slot], y: GROUND_Y, scale: CHAR_SCALE, rotation: 0, visible: true, important: true });
          cast[w] = ch;
          n++;
        }
      }
      mount(cast);
      return [...warnings, ...director.setBeats(beats)];
    }

    return {
      root,
      background: '#7fd3f5',
      update(t: number) {
        director.apply(t);
        Object.assign(camera, director.camera(t));
        camera.apply();
      },
      setBeats,
      get sfx() {
        return director.sfx;
      },
      get directionHelp() {
        const rest = director.help
          .split('\n')
          .filter((l) => !l.startsWith('Characters:'))
          .join('\n');
        return `${castHelp()}\n${rest}`;
      },
    };
  },
});
