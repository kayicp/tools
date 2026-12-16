/**
 * The generic stage: an empty stage that the SCRIPT casts and directs.
 * ANY character in library/registry.ts can be named in a script row; the scene builds it the first time a row names it.
 * Character words:  pig   pig:grey   pig@right   pig:grey@right   pig+hat   pig:grey+hat:red+glasses@right
 *                   name [:palette] [+accessory[:color]]... [@slot]
 * Without @slot, characters stand where they are first named: left, then right, then center, far-left, far-right.
 * ONE word = ONE character for the whole script, so later rows can say just `pig` (or `pig:grey`, or `pig@right`) again:
 *   - `pig` with no palette means the FIRST pig named in the script.
 *   - `pig:grey` means the pig with that palette; if there is none yet, it is a NEW pig (so `cat:orange` and `cat:black` are two cats).
 *   - Slot and accessories are taken from the first row that names the character. Later rows may repeat them; different ones give a warning.
 * Inside the director a character is called by its key: `pig`, or `pig-grey` when a palette was given. The words typed in the script are
 * rewritten to keys before the director reads them (the director itself knows nothing about palettes, slots or accessories).
 * Everything else (faces, moves, props, set:, fx:, cam:, trans:, sfx:) is the director's (see "Direction words" in the Studio).
 * New character ids (for example pig-1) work the same way once they are registered in registry.ts.
 */
import { CHAR_SCALE, Camera, GROUND_Y, SLOT_X, defineScene, g, type Beat, type VoiceClip } from '../../engine';
import type { Character } from '../characters/critter';
import { ACC_COLORS } from '../accessories';
import { makeMeadow } from '../backgrounds/meadow';
import { makeDirector, type Director } from '../director';
import { dressUp, splitAccessories } from '../dress';
import { customVersion } from '../create';
import { ACCESSORIES, CHARACTERS } from '../registry';

/** name, :palette, +accessory:color (any number), @slot */
const CHAR_WORD = /^([a-z0-9-]+)(?::([a-z0-9-]+))?((?:\+[a-z0-9-]+(?::(?:#[0-9a-f]{6}|[a-z0-9-]+))?)*)(?:@([a-z-]+))?$/;
const FOLLOW_WORD = /^cam:follow:([a-z0-9-]+)$/;
/** Smallest distance between two character centers that still shows both (a character is about 220 px wide). */
const MIN_GAP = 200;
const AUTO_SLOTS = ['left', 'right', 'center', 'far-left', 'far-right'] as const;
type Slot = keyof typeof SLOT_X;

const castHelp = (): string => {
  const list = Object.values(CHARACTERS)
    .map((d) => (d.palettes && d.palettes.length > 0 ? `${d.id}(${d.palettes.join('/')})` : d.id))
    .join(' ');
  const acc = Object.values(ACCESSORIES)
    .map((a) => `${a.id}(${a.colors[0]})`)
    .join(' ');
  return [
    `Characters (any of them, no setup): ${list}`,
    '  Write: name, name:palette, name@slot, or name:palette@slot. Example: fox:white@right happy talk',
    '  Without @slot, characters stand where they are first named: left, then right. Two characters: @left and @right.',
    '  THREE characters: write @far-left, @center, @far-right (left/center/right are too close and overlap; you get a warning).',
    '  Later rows can say just the name again. `cat:orange` and `cat:black` are two different cats.',
    `Accessories (worn by a character; the color in brackets is the default): ${acc}`,
    `  Write them after the name, glued with +, color after a colon: pig+hat   pig:grey+hat:red+glasses@right`,
    `  Colors: ${Object.keys(ACC_COLORS).join(' ')}. Two things on the same spot (hat+crown, glasses+sunglasses, scarf+bow-tie, cape+backpack) give a warning.`,
    '  Dress a character on the first row that names it.',
  ].join('\n');
};

interface Entry {
  ch: Character;
  /** Warnings made while dressing it (kept, because a cached character is not dressed again). */
  dressWarns: string[];
}

export const stage = defineScene({
  id: 'stage',
  title: 'Stage (any character; the script directs)',
  duration: 5,
  build() {
    const bg = makeMeadow();
    const world = g({ name: 'world' });
    const root = g({ name: 'root' });
    const camera = new Camera(world);
    // Built characters, kept so editing the script does not rebuild them. Key = character key + accessories.
    const cache = new Map<string, Entry>();
    let cacheVersion = customVersion(); // made characters changed (Create > Apply) = build everything again, so seeds stay as a fresh start would give
    let director: Director;
    let voiceClips: VoiceClip[] = []; // kept here because the director is built again whenever the script changes
    let current: Record<string, Character> = {}; // the cast of the current script
    let appears: Record<string, number> = {}; // key -> start of the first row that names it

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
      if (cacheVersion !== customVersion()) {
        cache.clear();
        cacheVersion = customVersion();
      }
      const warnings: string[] = [];
      const cast: Record<string, Character> = {};
      const appearAt: Record<string, number> = {};
      const placed: Record<string, Slot> = {}; // key -> slot it stands in
      const dressed: Record<string, string> = {}; // key -> accessory words of its first row, joined with +
      const palOf = new Map<string, string | undefined>(); // key -> palette
      const bySpecies = new Map<string, string[]>(); // species id -> keys, in the order they were first named
      const out: Beat[] = [];

      for (const beat of beats) {
        const warn = (msg: string): void => {
          warnings.push(`Line ${beat.line}: ${msg}`);
        };
        const words: string[] = [];
        for (const raw of beat.dir.split(/[\s,;]+/).filter(Boolean)) {
          const w = raw.toLowerCase();

          // cam:follow:pig must still work when pig is really called pig-grey
          const follow = FOLLOW_WORD.exec(w);
          if (follow && !cast[follow[1]]) {
            const first = bySpecies.get(follow[1])?.[0];
            if (first) {
              words.push(`cam:follow:${first}`);
              continue;
            }
          }

          const m = CHAR_WORD.exec(w);
          const def = m && Object.hasOwn(CHARACTERS, m[1]) ? CHARACTERS[m[1]] : undefined;
          if (!m || !def) {
            words.push(raw); // not a character word: the director reads it as it is
            continue;
          }

          let palette: string | undefined = m[2] === 'default' ? undefined : m[2];
          if (palette && !(def.palettes ?? []).includes(palette)) {
            const have = def.palettes && def.palettes.length > 0 ? `Palettes: ${def.palettes.join(' ')}` : 'It has no palettes';
            warn(`${def.id} has no palette "${palette}". ${have}. Using the default.`);
            palette = undefined;
          }
          const accWords = splitAccessories(m[3]);
          const accKey = accWords.join('+');
          let slot: Slot | undefined;
          if (m[4]) {
            if (Object.hasOwn(SLOT_X, m[4])) slot = m[4] as Slot;
            else warn(`"${m[4]}" is not a slot. Slots: ${Object.keys(SLOT_X).join(' ')}. Placing it automatically.`);
          }

          // Is this character already on stage? (no palette = the first one of this species)
          const same = bySpecies.get(def.id) ?? [];
          const known = palette ? same.find((k) => palOf.get(k) === palette) : same[0];
          if (known) {
            if (slot && slot !== placed[known]) warn(`${known} already stands in ${placed[known]}, so "@${slot}" is ignored. Give the slot on the first row that names it.`);
            if (accKey !== '' && accKey !== dressed[known]) warn(`${known} was already dressed on its first row, so "${accKey}" here is ignored. Dress a character on the first row that names it.`);
            words.push(known);
            continue;
          }

          // A new character.
          const key = palette ? `${def.id}-${palette}` : def.id;
          slot ??= AUTO_SLOTS[Math.min(Object.keys(cast).length, AUTO_SLOTS.length - 1)];
          // A character is about 220 px wide: two closer than MIN_GAP hide each other (3 in left/center/right = 170 apart).
          for (const [other, os] of Object.entries(placed)) {
            const gap = Math.abs(SLOT_X[slot] - SLOT_X[os]);
            if (gap >= MIN_GAP) continue;
            warn(
              gap === 0
                ? `${key} and ${other} stand in the same slot (${slot}), so one hides the other. Give one a different @slot (${Object.keys(SLOT_X).join(' ')}).`
                : `${key} (${slot}) and ${other} (${os}) are only ${gap} px apart, so they overlap. For three characters use @far-left, @center, @far-right. For two use @left and @right.`,
            );
          }

          const cacheKey = `${key}|${accKey}`;
          let entry = cache.get(cacheKey);
          if (!entry) {
            const ch = def.make({ seed: cache.size * 3 + 1, palette });
            const dressWarns: string[] = [];
            dressUp(ch, accWords, (msg) => dressWarns.push(msg));
            entry = { ch, dressWarns };
            cache.set(cacheKey, entry);
          }
          for (const msg of entry.dressWarns) warn(msg);
          // Reset the home position: the director remembers it and moves the root every frame.
          entry.ch.root.set({ x: SLOT_X[slot], y: GROUND_Y, scale: CHAR_SCALE * (def.scale ?? 1), rotation: 0, visible: true, important: true });

          cast[key] = entry.ch;
          appearAt[key] = beat.start;
          placed[key] = slot;
          dressed[key] = accKey;
          palOf.set(key, palette);
          bySpecies.set(def.id, [...same, key]);
          words.push(key);
        }
        out.push({ ...beat, dir: words.join(' ') });
      }

      current = cast;
      appears = appearAt;
      mount(cast);
      director.setVoice(voiceClips);
      return [...warnings, ...director.setBeats(out)];
    }

    function setVoice(clips: VoiceClip[]): void {
      voiceClips = clips;
      director.setVoice(clips);
    }

    return {
      root,
      background: '#7fd3f5',
      update(t: number) {
        director.apply(t);
        // A character is not on stage before the first row that names it (the director shows everyone from the start).
        for (const [key, at] of Object.entries(appears)) if (t < at) current[key].root.visible = false;
        Object.assign(camera, director.camera(t));
        camera.apply();
      },
      setBeats,
      setVoice,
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
        const rest = director.help
          .split('\n')
          .filter((l) => !l.startsWith('Characters:'))
          .join('\n');
        return `${castHelp()}\n${rest}`;
      },
    };
  },
});
