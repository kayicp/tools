/**
 * THE CREATOR, slice C0 (format and plan: docs/CREATOR.md). Pasted text makes characters at runtime.
 *   CHARACTER pig-1 = pig body:#c98b6b belly:#ffe3ec size:small hat:#aa3322
 * `parseCreate` reads the text. `registerCustom` puts the made characters into CHARACTERS, so they work at once as
 * script words in the `stage` scene (`pig-1@left happy hop`), and they show in the Studio's "Direction words".
 * A bad word gives a plain warning and is skipped; it never stops the other words or lines.
 * Built-in ids are never replaced (old scripts must draw exactly as before).
 * Works now: body belly inner nose outfit-color size, and accessories (hat, glasses ... with a color name or #rrggbb).
 * Keys of later slices (C1 and C2) are known, and say "not built yet". PLACE and PROP lines come in C4.
 */
import { SLOT_X } from '../engine';
import { ACTION_NAMES } from './actions';
import { ACCESSORIES, BACKGROUNDS, CAMS, CHARACTERS, FX, PROPS, TRANSITIONS, type CharacterDef } from './registry';
import { EXPRESSIONS, type Look } from './characters/critter';
import { ACC_COLORS } from './accessories';
import { dressUp } from './dress';
import { tones, type Tones } from './style';
import { GAIT_NAMES } from './walking';

export interface MadeChar {
  id: string;
  base: string;
  look: Partial<Look>;
  outfit?: Tones;
  size: number;
  /** Accessory words as dressUp reads them: `hat:#aa3322`, `glasses`. */
  accessories: string[];
}

const HEX = /^#[0-9a-f]{6}$/i;
const ID = /^[a-z0-9-]+$/;
/** Species that exist before anything is made: the only things a made character can be based on. */
const BUILTIN = new Set(Object.keys(CHARACTERS));
const SIZES: Record<string, number> = { small: 0.85, normal: 1, big: 1.2 };
const SIZE_MIN = 0.7;
const SIZE_MAX = 1.3;
/** Keys that work in this slice (accessory ids work too). */
const NOW_KEYS = ['body', 'belly', 'inner', 'nose', 'outfit-color', 'size'];
/** Keys planned in docs/CREATOR.md for later slices: known, so the warning can say so. */
const LATER_KEYS = new Set([
  'cheeks', 'eyes', 'outfit2-color', 'head', 'eye-size', 'eye-gap', 'eye-y', 'mouth-y', 'ear-size', 'ear-gap', 'tail-size',
  'ear', 'tail', 'muzzle', 'sleepy', 'blush', 'pattern', 'outfit',
]);

/** Words a made id must not take: they already mean something in a script row. */
function reservedWords(): Set<string> {
  const all = [
    ...EXPRESSIONS, ...ACTION_NAMES, ...GAIT_NAMES, ...Object.keys(SLOT_X), 'talk',
    ...Object.keys(PROPS), ...Object.keys(BACKGROUNDS), ...Object.keys(FX), ...Object.keys(CAMS),
    ...Object.keys(TRANSITIONS), ...Object.keys(ACCESSORIES), ...Object.keys(ACC_COLORS),
  ];
  return new Set(all);
}

/** The same id always gives the same seed (a small whole number), so a reload draws the same picture. */
function stableSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return 1 + ((h >>> 0) % 40);
}

export function parseCreate(text: string): { chars: MadeChar[]; warnings: string[] } {
  const warnings: string[] = [];
  const found = new Map<string, MadeChar>(); // a later line with the same id replaces the earlier one
  const reserved = reservedWords();

  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) return;
    const warn = (msg: string): void => {
      warnings.push(`Create line ${i + 1}: ${msg}`);
    };

    const kind = /^([A-Za-z]+)\b/.exec(line)?.[1].toUpperCase();
    if (kind === 'PLACE' || kind === 'PROP') {
      warn(`${kind} lines are not built yet (planned: slice C4). Skipped.`);
      return;
    }
    if (kind !== 'CHARACTER') {
      warn(`a line must start with CHARACTER. Example: CHARACTER pig-1 = pig body:#c98b6b size:small. Skipped.`);
      return;
    }
    const m = /^CHARACTER\s+([^\s=]+)\s*=\s*(\S+)(?:\s+(.*))?$/i.exec(line);
    if (!m) {
      warn('write it as: CHARACTER <id> = <species> key:value key:value. Example: CHARACTER pig-1 = pig body:#c98b6b. Skipped.');
      return;
    }
    const id = m[1].toLowerCase();
    const base = m[2].toLowerCase();
    if (!ID.test(id)) {
      warn(`the id "${id}" can only use a-z, 0-9 and -. Skipped.`);
      return;
    }
    if (BUILTIN.has(id)) {
      warn(`"${id}" is a built-in character, so it cannot be replaced. Pick another id (for example ${id}-1). Skipped.`);
      return;
    }
    if (reserved.has(id)) {
      warn(`"${id}" already means something in a script row (a face, move, prop, accessory...). Pick another id (for example ${id}-1). Skipped.`);
      return;
    }
    if (!BUILTIN.has(base)) {
      warn(`"${base}" is not a species to start from. Species: ${[...BUILTIN].join(' ')}. Skipped.`);
      return;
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
    found.set(id, made);
  });

  return { chars: [...found.values()], warnings };
}

function definition(c: MadeChar): CharacterDef {
  const base = CHARACTERS[c.base];
  return {
    id: c.id,
    scale: c.size,
    make: () => {
      // The seed comes from the id, not from the stage's counter, so the same text always draws the same character.
      const ch = base.make({ seed: stableSeed(c.id), look: c.look, outfit: c.outfit });
      dressUp(ch, c.accessories, () => undefined); // already checked in parseCreate
      return ch;
    },
  };
}

const registered = new Set<string>();
let version = 0;

/** Goes up every time registerCustom runs. The stage scene builds its characters again when it changes. */
export const customVersion = (): number => version;

/** Replace every made character by the ones in `text` (a line taken out of the text takes its character away). Returns what was made and the warnings. */
export function registerCustom(text: string): { created: string[]; warnings: string[] } {
  const { chars, warnings } = parseCreate(text);
  for (const id of registered) Reflect.deleteProperty(CHARACTERS, id);
  registered.clear();
  for (const c of chars) {
    CHARACTERS[c.id] = definition(c);
    registered.add(c.id);
  }
  version++;
  return { created: chars.map((c) => c.id), warnings };
}
