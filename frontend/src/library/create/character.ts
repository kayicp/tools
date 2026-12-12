/**
 * CHARACTER lines (docs/CREATOR.md C0; moved from library/custom.ts in slice C0b, behavior unchanged).
 *   CHARACTER pig-1 = pig body:#c98b6b belly:#ffe3ec size:small hat:#aa3322
 * Works now: body belly inner nose outfit-color size, and accessories (hat, glasses ... with a color name or #rrggbb).
 * Keys of later slices (C1 and C2) are known, and say "not built yet".
 * Owner: Claude A. When a key starts to work, move it from LATER_KEYS to the working lists (never delete it).
 */
import { ACCESSORIES, CHARACTERS, type CharacterDef } from '../registry';
import { type Look } from '../characters/critter';
import { dressUp } from '../dress';
import { tones, type Tones } from '../style';
import { HEX, ID, stableSeed, type Warn } from './shared';

export interface MadeChar {
  id: string;
  base: string;
  look: Partial<Look>;
  outfit?: Tones;
  size: number;
  /** Accessory words as dressUp reads them: `hat:#aa3322`, `glasses`. */
  accessories: string[];
}

/** Species that exist before anything is made: the only things a made character can be based on. */
const BUILTIN = new Set(Object.keys(CHARACTERS));
const SIZES: Record<string, number> = { small: 0.85, normal: 1, big: 1.2 };
const SIZE_MIN = 0.7;
const SIZE_MAX = 1.3;
/** Color keys that work now (value is #rrggbb). */
const COLOR_KEYS = ['body', 'belly', 'inner', 'nose', 'outfit-color'];
/** Keys that work in this slice (accessory ids work too). */
const NOW_KEYS = [...COLOR_KEYS, 'size'];
/** Keys planned in docs/CREATOR.md for later slices: known, so the warning can say so. */
const LATER_KEYS = new Set([
  'cheeks', 'eyes', 'outfit2-color', 'head', 'eye-size', 'eye-gap', 'eye-y', 'mouth-y', 'ear-size', 'ear-gap', 'tail-size',
  'ear', 'tail', 'muzzle', 'sleepy', 'blush', 'pattern', 'outfit',
]);

/** Read one line that starts with CHARACTER. Returns undefined (after a warning) when the line is skipped. */
export function parseCharacter(line: string, warn: Warn, reserved: ReadonlySet<string>): MadeChar | undefined {
  const m = /^CHARACTER\s+([^\s=]+)\s*=\s*(\S+)(?:\s+(.*))?$/i.exec(line);
  if (!m) {
    warn('write it as: CHARACTER <id> = <species> key:value key:value. Example: CHARACTER pig-1 = pig body:#c98b6b. Skipped.');
    return undefined;
  }
  const id = m[1].toLowerCase();
  const base = m[2].toLowerCase();
  if (!ID.test(id)) {
    warn(`the id "${id}" can only use a-z, 0-9 and -. Skipped.`);
    return undefined;
  }
  if (BUILTIN.has(id)) {
    warn(`"${id}" is a built-in character, so it cannot be replaced. Pick another id (for example ${id}-1). Skipped.`);
    return undefined;
  }
  if (reserved.has(id)) {
    warn(`"${id}" already means something in a script row (a face, move, prop, accessory...). Pick another id (for example ${id}-1). Skipped.`);
    return undefined;
  }
  if (!BUILTIN.has(base)) {
    warn(`"${base}" is not a species to start from. Species: ${[...BUILTIN].join(' ')}. Skipped.`);
    return undefined;
  }

  const made: MadeChar = { id, base, look: {}, size: 1, accessories: [] };
  const slots = new Map<string, string>(); // accessory slot -> accessory id worn
  const color = (key: string, value: string): string | undefined => {
    if (HEX.test(value)) return value.toLowerCase();
    warn(`${key}:${value || '(empty)'} is not a color. Write it like ${key}:#c98b6b (# and 6 letters or numbers). Skipped.`);
    return undefined;
  };

  for (const word of (m[3] ?? '').split(/\s+/).filter(Boolean)) {
    const at = word.indexOf(':');
    const key = (at < 0 ? word : word.slice(0, at)).toLowerCase();
    const value = at < 0 ? '' : word.slice(at + 1);

    if (Object.hasOwn(ACCESSORIES, key)) {
      const def = ACCESSORIES[key];
      const clash = slots.get(def.slot);
      if (clash) {
        warn(`${key} and ${clash} both go on the ${def.slot} slot, so only ${clash} is worn.`);
        continue;
      }
      let keep = value;
      if (value && !def.colors.includes(value.toLowerCase()) && !HEX.test(value)) {
        warn(`${key} has no color "${value}". Colors: ${def.colors.join(' ')}, or #rrggbb. Using ${def.colors[0]}.`);
        keep = '';
      }
      slots.set(def.slot, key);
      made.accessories.push(keep ? `${key}:${keep.toLowerCase()}` : key);
    } else if (key === 'body' || key === 'inner' || key === 'nose') {
      const c = color(key, value);
      if (c) made.look[key] = tones(c);
    } else if (key === 'belly') {
      const c = color(key, value);
      if (c) made.look.belly = c;
    } else if (key === 'outfit-color') {
      const c = color(key, value);
      if (c) made.outfit = tones(c);
    } else if (key === 'size') {
      const named = SIZES[value.toLowerCase()];
      const num = Number(value);
      if (named !== undefined) made.size = named;
      else if (value !== '' && Number.isFinite(num) && num >= SIZE_MIN && num <= SIZE_MAX) made.size = num;
      else warn(`size:${value || '(empty)'} is not allowed. Use small, normal, big, or a number from ${SIZE_MIN} to ${SIZE_MAX}. Skipped.`);
    } else if (LATER_KEYS.has(key)) {
      warn(`"${key}" is not built yet (planned for a later slice). Skipped.`);
    } else {
      warn(`"${key}" is not a key. Keys that work now: ${NOW_KEYS.join(' ')}, and accessories (${Object.keys(ACCESSORIES).join(' ')}). Skipped.`);
    }
  }
  return made;
}

function definition(c: MadeChar): CharacterDef {
  const base = CHARACTERS[c.base];
  return {
    id: c.id,
    scale: c.size,
    make: () => {
      // The seed comes from the id, not from the stage's counter, so the same text always draws the same character.
      const ch = base.make({ seed: stableSeed(c.id), look: c.look, outfit: c.outfit });
      dressUp(ch, c.accessories, () => undefined); // already checked in parseCharacter
      return ch;
    },
  };
}

const registered = new Set<string>();

/** Replace every made character by `chars` (a character whose line is gone is taken away). Built-ins are never touched. */
export function registerCharacters(chars: MadeChar[]): void {
  for (const id of registered) Reflect.deleteProperty(CHARACTERS, id);
  registered.clear();
  for (const c of chars) {
    CHARACTERS[c.id] = definition(c);
    registered.add(c.id);
  }
}

/** Help text for the Studio's "Create words" box. Generated from the lists above, so it cannot go out of date. */
export function characterWords(): string[] {
  const bySlot = new Map<string, string[]>();
  for (const [id, def] of Object.entries(ACCESSORIES)) bySlot.set(def.slot, [...(bySlot.get(def.slot) ?? []), id]);
  return [
    'CHARACTER <id> = <species> key:value key:value ...   Example: CHARACTER pig-1 = pig body:#c98b6b size:small hat:red',
    `  id: a-z, 0-9 and - only; a built-in name or a word that already means something in a script row is refused.`,
    `  species: ${[...BUILTIN].join(' ')}`,
    `  colors (write #rrggbb): ${COLOR_KEYS.join(' ')}`,
    `  size: ${Object.keys(SIZES).join(' ')}, or a number from ${SIZE_MIN} to ${SIZE_MAX}`,
    '  accessories (one per slot; item, item:color or item:#rrggbb):',
    ...[...bySlot].map(([slot, ids]) => `    ${slot}: ${ids.join(' ')}`),
    `  planned, not built yet (they warn and are skipped): ${[...LATER_KEYS].join(' ')}`,
  ];
}
