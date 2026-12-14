/**
 * Shared parts for the "place" backgrounds (burrow-door, stepping-stones, the-board, ...). These places list their own
 * mood words (dawn morning dusk evening dark besides day sunset night). Every color you write is a "day" color and
 * goes through the grade for the mood. Flat colors only.
 */
import { H, W, g, organic, rect, rng, shape, type Item } from '../../engine';
import { tones } from '../style';
import { grader, mix, wavy, type Grade } from './kit';

export const GROUND = 960;

/** Pick the mood a place really has: the asked one if it exists, else the first listed (its main mood). */
export function pick(mood: string | undefined, allowed: string[]): string {
  return mood && allowed.includes(mood) ? mood : allowed[0];
}

export function placeGrade(mood: string): Grade {
  switch (mood) {
    case 'sunset':
      return grader('sunset');
    case 'night':
      return grader('night');
    case 'dawn':
      return (h) => mix(mix(h, '#ff9f8a', 0.16), '#5a6aa8', 0.1);
    case 'morning':
      return (h) => mix(h, '#fff0c0', 0.1);
    case 'dusk':
      return (h) => mix(mix(h, '#ff7a4a', 0.16), '#4a2a6a', 0.2);
    case 'evening':
      return (h) => mix(mix(h, '#ff8a5a', 0.1), '#2a2058', 0.34);
    case 'dark':
      return (h) => mix(h, '#06120e', 0.55);
    default:
      return (h) => h;
  }
}

const SKY: Record<string, [string, string, string]> = {
  day: ['#7fd3f5', '#a2e3fa', '#c6effc'],
  dawn: ['#6a6fb0', '#e89aa0', '#ffd2a8'],
  morning: ['#8fd8f2', '#b6e8f8', '#e2f4e8'],
  dusk: ['#4a3a8a', '#c8608a', '#ff9f70'],
  sunset: ['#5f4fa8', '#e2709c', '#ffb98a'],
  evening: ['#1c1f5a', '#4a3a86', '#a85a7a'],
  night: ['#0c1544', '#17236a', '#27368c'],
  dark: ['#050a14', '#0a1220', '#101a2a'],
};

/** Three flat sky bands that fill the stage, meeting the land near `hz`. */
export function placeSky(mood: string, hz: number, seed = 5): Item {
  const b = SKY[mood] ?? SKY.day;
  return g({ name: 'sky' }, [shape(rect(0, 0, W, H), { fill: b[0] }), shape(wavy(hz * 0.5, 14, seed), { fill: b[1] }), shape(wavy(hz * 0.8, 14, seed + 1), { fill: b[2] })]);
}

/** A lumpy rectangle (hand-cut). */
export function lump(x: number, y: number, w: number, h: number, seed: number, j = 5): string {
  const r = rng(seed);
  const p = (a: number, b: number): string => `${(a + (r() - 0.5) * 2 * j).toFixed(1)} ${(b + (r() - 0.5) * 2 * j).toFixed(1)}`;
  return `M${p(x, y)}L${p(x + w / 2, y)}L${p(x + w, y)}L${p(x + w, y + h / 2)}L${p(x + w, y + h)}L${p(x + w / 2, y + h)}L${p(x, y + h)}L${p(x, y + h / 2)}z`;
}

/** A 3-tone block: dark rim, base, light strip on the left. Top-left corner at (x, y). */
export function box(parent: Item, x: number, y: number, w: number, h: number, hex: string, c: Grade, seed: number, j = 5): void {
  const t = tones(c(hex));
  parent.add(shape(lump(x, y, w, h, seed, j), { fill: t.dark }), shape(lump(x + 4, y + 4, w - 10, h - 10, seed + 1, j * 0.6), { fill: t.base }), shape(lump(x + 4, y + 4, Math.min(40, Math.max(8, w * 0.14)), h - 18, seed + 2, 2), { fill: t.light }));
}

/** Plain floor / ground from GROUND to the bottom. Low contrast on purpose (the caption band is there). */
export function ground(parent: Item, hex: string, c: Grade): void {
  const t = tones(c(hex));
  parent.add(shape(rect(0, GROUND, W, H - GROUND + 20), { fill: t.base }), shape(rect(0, GROUND, W, 14), { fill: t.light }), shape(rect(0, GROUND + 14, W, 10), { fill: t.dark, opacity: 0.5 }));
}

/** A hanging lamp: cord, shade, warm bulb. `halo` > 0 adds a soft flat glow disc (opacity only). */
export function lamp(parent: Item, x: number, y: number, c: Grade, glowHex: string, halo: number): void {
  const l = g({ x, y });
  if (halo > 0) l.add(shape(organic(190, 130, 9, 0.01), { y: 110, fill: glowHex, opacity: 0.16 * halo }), shape(organic(110, 76, 10, 0.01), { y: 100, fill: glowHex, opacity: 0.2 * halo }));
  l.add(shape(rect(-3, -y, 6, y + 40), { fill: c('#2f2a24') }), shape('M-52 100Q-52 50 0 44Q52 50 52 100z', { fill: c('#3a3226') }), shape('M-40 96Q-40 62 0 56Q-8 78 -16 96z', { fill: c('#5a4c3a') }), shape(organic(22, 14, 11, 0.05), { y: 102, fill: glowHex }));
  parent.add(l);
}
