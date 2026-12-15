/**
 * CHARACTER lines (docs/CREATOR.md C0; moved from library/custom.ts in slice C0b, behavior unchanged).
 *   CHARACTER pig-1 = pig body:#c98b6b belly:#ffe3ec size:small hat:#aa3322
 * Works now: colors (body belly inner nose cheeks eyes outfit-color), size, the number tweaks and word kits of slice C1
 * (head eye-size eye-gap eye-y mouth-y ear-size ear-gap tail-size sleepy blush lashes ear tail teeth whiskers pupil eye-style),
 * and accessories (hat, glasses ... with a color name or #rrggbb). Keys of later slices (C2) are known, and say "not built yet".
 * Owner: Claude A. When a key starts to work, move it from LATER_KEYS to the working lists (never delete it).
 */
import { ACCESSORIES, CHARACTERS, type CharacterDef } from '../registry';
import { type Look } from '../characters/critter';
import { EAR_WORDS, EYE_STYLE_WORDS, PUPIL_WORDS, TAIL_WORDS, TEETH_WORDS, WHISKER_WORDS, type Parts } from '../characters/parts';
import { dressUp } from '../dress';
import { tones, type Tones } from '../style';
import { HEX, ID, stableSeed, type Warn } from './shared';

export interface MadeChar {
  id: string;
  base: string;
  look: Partial<Look>;
  outfit?: Tones;
  size: number;
  /** Shape kits and number tweaks (characters/parts.ts). */
  parts: Parts;
  /** Accessory words as dressUp reads them: `hat:#aa3322`, `glasses`. */
  accessories: string[];
}

/** Species that exist before anything is made: the only things a made character can be based on. */
const BUILTIN = new Set(Object.keys(CHARACTERS));
const SIZES: Record<string, number> = { small: 0.85, normal: 1, big: 1.2 };
const SIZE_MIN = 0.7;
const SIZE_MAX = 1.3;
/** Color keys that work now (value is #rrggbb). */
const COLOR_KEYS = ['body', 'belly', 'inner', 'nose', 'cheeks', 'eyes', 'patches', 'outfit-color'];
/** Number keys (a multiplier of the species; 1 = unchanged) and where they go. */
const NUM_KEYS = { 'eye-size': 'eyeSize', 'eye-gap': 'eyeGap', 'eye-y': 'eyeY', 'mouth-y': 'mouthY', 'ear-size': 'earSize', 'ear-gap': 'earGap', 'tail-size': 'tailSize' } as const;
const NUM_MIN = 0.7;
const NUM_MAX = 1.4;
/** Word-kit keys: the words that work, and words that are planned but not drawn yet. */
const KITS = {
  ear: { field: 'ear', words: EAR_WORDS, later: [] as string[] },
  tail: { field: 'tail', words: TAIL_WORDS, later: ['lizard', 'fish', 'spiky', 'lightning'] },
  teeth: { field: 'teeth', words: TEETH_WORDS, later: [] as string[] },
  whiskers: { field: 'whiskers', words: WHISKER_WORDS, later: [] as string[] },
  pupil: { field: 'pupil', words: PUPIL_WORDS, later: [] as string[] },
  'eye-style': { field: 'eyeStyle', words: EYE_STYLE_WORDS, later: [] as string[] },
} as const;
/** Keys that work now (accessory ids work too). */
const NOW_KEYS = [...COLOR_KEYS, 'size', 'head', ...Object.keys(NUM_KEYS), 'sleepy', 'blush', 'lashes', ...Object.keys(KITS)];
/** Keys planned in docs/CREATOR.md for later slices: known, so the warning can say so. */
const LATER_KEYS = new Set([
  'outfit2-color', 'muzzle', 'pattern', 'outfit', 'belly-size', 'hair', 'horn-color', 'wing-color', 'tail-color', 'tail-tip',
  'horns', 'wings', 'tuft',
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

  const made: MadeChar = { id, base, look: {}, size: 1, parts: {}, accessories: [] };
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
    } else if (key === 'cheeks') {
      const c = color(key, value);
      if (c) made.parts.cheeks = c;
    } else if (key === 'patches') {
      const c = color(key, value);
      if (c) made.parts.patches = c;
    } else if (key === 'eyes') {
      const c = color(key, value);
      if (c) made.parts.eyes = tones(c);
    } else if (key === 'head') {
      const [w, h = w] = value.split('x').map(Number);
      if (value !== '' && [w, h].every((n) => Number.isFinite(n) && n >= NUM_MIN && n <= NUM_MAX)) made.parts.head = [w, h];
      else warn(`head:${value || '(empty)'} is not allowed. Use a number from ${NUM_MIN} to ${NUM_MAX} (1.1) or width x height (1.1x0.95). Skipped.`);
    } else if (Object.hasOwn(NUM_KEYS, key)) {
      const n = Number(value);
      if (value !== '' && Number.isFinite(n) && n >= NUM_MIN && n <= NUM_MAX) made.parts[NUM_KEYS[key as keyof typeof NUM_KEYS]] = n;
      else warn(`${key}:${value || '(empty)'} is not allowed. Use a number from ${NUM_MIN} to ${NUM_MAX} (1 = as the species). Skipped.`);
    } else if (key === 'sleepy' || key === 'blush') {
      const n = Number(value);
      if (value !== '' && Number.isFinite(n) && n >= 0 && n <= 1) made.parts[key] = n;
      else warn(`${key}:${value || '(empty)'} is not allowed. Use a number from 0 to 1. Skipped.`);
    } else if (key === 'lashes') {
      const v = value.toLowerCase();
      if (v === 'yes' || v === 'no') made.parts.lashes = v === 'yes';
      else warn(`lashes:${value || '(empty)'} is not allowed. Use lashes:yes or lashes:no. Skipped.`);
    } else if (Object.hasOwn(KITS, key)) {
      const kit = KITS[key as keyof typeof KITS];
      const v = value.toLowerCase();
      if (kit.words.includes(v)) made.parts[kit.field] = v;
      else if ((kit.later as readonly string[]).includes(v)) warn(`${key}:${v} is not built yet. Words that work: ${kit.words.join(' ')}. Skipped.`);
      else warn(`${key}:${value || '(empty)'} is not a word. Words that work: ${kit.words.join(' ')}. Skipped.`);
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
      const ch = base.make({ seed: stableSeed(c.id), look: c.look, outfit: c.outfit, parts: c.parts });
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
    `  numbers (${NUM_MIN} to ${NUM_MAX}, 1 = as the species): head (1.1 or 1.1x0.95 = width x height) ${Object.keys(NUM_KEYS).join(' ')}`,
    '  sleepy:0..1 (always half-closed eyelids)   blush:0..1 (cheek strength)   lashes:yes|no',
    ...Object.entries(KITS).map(([k, v]) => `  ${k}: ${v.words.join(' ')}${v.later.length ? `   (not built yet: ${v.later.join(' ')})` : ''}`),
    '  accessories (one per slot; item, item:color or item:#rrggbb):',
    ...[...bySlot].map(([slot, ids]) => `    ${slot}: ${ids.join(' ')}`),
    `  planned, not built yet (they warn and are skipped): ${[...LATER_KEYS].join(' ')}`,
  ];
}
