/**
 * Puts accessories on a character from script words (`hat`, `hat:red`). Used by the `stage` scene.
 * Unknown accessory, unknown color and two things in one slot give a plain warning (the first one stays).
 */
import { ACCESSORIES } from './registry';
import { ACC_COLORS } from './accessories';
import type { Character } from './characters/critter';
import { tones } from './style';

const HEX = /^#[0-9a-f]{6}$/i;

/** `+hat:red+glasses` (the part of a character word after the name and palette) into ['hat:red', 'glasses']. */
export const splitAccessories = (s: string | undefined): string[] => (s ? s.split('+').filter(Boolean) : []);

export function dressUp(ch: Character, words: string[], warn: (msg: string) => void): void {
  if (words.length === 0) return;
  if (!ch.dress || !ch.dims) {
    warn(`${ch.id} cannot wear accessories (it was not built with makeCritter).`);
    return;
  }
  const used = new Map<string, string>(); // slot -> accessory id
  for (const word of words) {
    const [id, colorWord] = word.split(':');
    const def = Object.hasOwn(ACCESSORIES, id) ? ACCESSORIES[id] : undefined;
    if (!def) {
      warn(`"${id}" is not an accessory. Accessories: ${Object.keys(ACCESSORIES).join(' ')}`);
      continue;
    }
    const clash = used.get(def.slot);
    if (clash) {
      warn(`${id} and ${clash} both go on the ${def.slot} slot, so only ${clash} is worn.`);
      continue;
    }
    let colorName = def.colors[0];
    let color = ACC_COLORS[colorName];
    if (colorWord) {
      if (def.colors.includes(colorWord)) {
        colorName = colorWord;
        color = ACC_COLORS[colorName];
      } else if (HEX.test(colorWord)) {
        colorName = colorWord.toLowerCase(); // a made color: #rrggbb (Creator lines)
        color = tones(colorName);
      } else warn(`${id} has no color "${colorWord}". Colors: ${def.colors.join(' ')}, or #rrggbb in a CREATE line. Using ${colorName}.`);
    }
    used.set(def.slot, id);
    const built = def.make({ d: ch.dims, color, colorName });
    built.parts.forEach((p, i) => ch.dress?.(p.at, p.item, i === 0 ? built.update : undefined));
  }
}
