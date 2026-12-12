/**
 * Bits every Create line kind needs (docs/CREATOR_V2.md, slice C0b). Moved unchanged from library/custom.ts.
 * Shared file: Claude A (characters) and Claude B (the rest) may both add to it; keep additions small.
 */
import { SLOT_X } from '../../engine';
import { ACTION_NAMES } from '../actions';
import { ACCESSORIES, BACKGROUNDS, CAMS, FX, PROPS, TRANSITIONS } from '../registry';
import { EXPRESSIONS } from '../characters/critter';
import { ACC_COLORS } from '../accessories';
import { GAIT_NAMES } from '../walking';

/** Adds one plain-language warning for the line being read ("Create line 3: ..."). */
export type Warn = (msg: string) => void;

export const HEX = /^#[0-9a-f]{6}$/i;
export const ID = /^[a-z0-9-]+$/;

/** Words a made id must not take: they already mean something in a script row. */
export function reservedWords(): Set<string> {
  const all = [
    ...EXPRESSIONS, ...ACTION_NAMES, ...GAIT_NAMES, ...Object.keys(SLOT_X), 'talk',
    ...Object.keys(PROPS), ...Object.keys(BACKGROUNDS), ...Object.keys(FX), ...Object.keys(CAMS),
    ...Object.keys(TRANSITIONS), ...Object.keys(ACCESSORIES), ...Object.keys(ACC_COLORS),
  ];
  return new Set(all);
}

/** The same id always gives the same seed (a small whole number), so a reload draws the same picture. */
export function stableSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return 1 + ((h >>> 0) % 40);
}
