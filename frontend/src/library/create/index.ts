/**
 * THE CREATOR (docs/CREATOR.md, docs/CREATOR_V2.md). Pasted text makes things at runtime. One thing per line, the first word says what:
 *   CHARACTER pig-1 = pig body:#c98b6b belly:#ffe3ec size:small hat:#aa3322
 * `parseCreate` reads the text and routes each line by its first word. `registerCustom` puts the made things into the registries,
 * so they work at once as script words in the `stage` scene (`pig-1@left happy hop`) and show in the Studio's "Direction words".
 * A bad word gives a plain warning and is skipped; it never stops the other words or lines.
 * Built-in ids are never replaced (old scripts must draw exactly as before).
 * Adding a kind (PROP, PLACE, FX, SOUND, MOVE): write create/<kind>.ts with a parse function, a register function and a words
 * function, then add ONE route in `parseCreate`, ONE call in `registerCustom` and ONE line in `createWords` below.
 * Slice C0b moved the code out of library/custom.ts with no change in behavior.
 */
import { characterWords, parseCharacter, registerCharacters, type MadeChar } from './character';
import { reservedWords } from './shared';

export type { MadeChar } from './character';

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
    const made = parseCharacter(line, warn, reserved);
    if (made) found.set(made.id, made);
  });

  return { chars: [...found.values()], warnings };
}

let version = 0;

/** Goes up every time registerCustom runs. The stage scene builds its characters again when it changes. */
export const customVersion = (): number => version;

/** Replace every made thing by the ones in `text` (a line taken out of the text takes its thing away). Returns what was made and the warnings. */
export function registerCustom(text: string): { created: string[]; warnings: string[] } {
  const { chars, warnings } = parseCreate(text);
  registerCharacters(chars);
  version++;
  return { created: chars.map((c) => c.id), warnings };
}

/** Text for the Studio's "Create words" box: which lines and words work. Generated from the code. */
export function createWords(): string {
  return [
    'One thing per line; the first word says what. Empty lines and lines starting with # are ignored. A bad word gives a warning and is skipped.',
    'A line with the same id twice: the later one wins. Take a line out and press Apply: the thing is gone.',
    '',
    ...characterWords(),
    '',
    'PLACE and PROP lines: not built yet (planned: slice C4).',
  ].join('\n');
}
