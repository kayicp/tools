/**
 * Transitions (T9). Words: trans:fade trans:wipe-left trans:wipe-right trans:slide trans:iris trans:pop-circle trans:curtain
 * Each one covers the stage completely at its middle moment (s = dur / 2). A `set:` on the same line swaps the background right then.
 * Contract: see TransDef in registry.ts. Pure functions of s. Flat shapes, one color each.
 * Add one: add an entry to TRANS_KIT.
 */
import { H, W, circle, ease, g, rect, shape } from '../engine';
import type { TransDef } from './registry';

const DUR = 0.8;
const INK = '#1f1a2e';
const SUN = '#ffd23f';
/** Farthest corner from the middle: a circle this big covers the whole stage. */
const REACH = Math.hypot(W, H) / 2 + 20;
/** 0 at the start, 1 in the middle (fully covered), 0 at the end. */
const cover = (s: number): number => 1 - Math.abs(1 - 2 * ease.inOutCubic(Math.min(1, Math.max(0, s / DUR))));
/** -1 at the start, 0 in the middle, +1 at the end: where a panel is on its way across. */
const across = (s: number): number => 2 * ease.inOutCubic(Math.min(1, Math.max(0, s / DUR))) - 1;

const def = (id: string, make: () => { root: ReturnType<typeof g>; update(s: number): void }): TransDef => ({
  id,
  dur: DUR,
  make: () => make(),
});

export const TRANS_KIT: TransDef[] = [
  def('fade', () => {
    const panel = shape(rect(0, 0, W, H), { fill: INK });
    return { root: g({}, [panel]), update: (s) => void (panel.opacity = cover(s)) };
  }),
  def('wipe-left', () => {
    const panel = shape(rect(0, 0, W, H), { fill: INK });
    // Comes in from the right edge and leaves through the left edge.
    return { root: g({}, [panel]), update: (s) => void (panel.x = -across(s) * W) };
  }),
  def('wipe-right', () => {
    const panel = shape(rect(0, 0, W, H), { fill: INK });
    return { root: g({}, [panel]), update: (s) => void (panel.x = across(s) * W) };
  }),
  def('slide', () => {
    const panel = shape(rect(0, 0, W, H), { fill: INK });
    // Comes up from the bottom and leaves through the top.
    return { root: g({}, [panel]), update: (s) => void (panel.y = -across(s) * H) };
  }),
  def('iris', () => {
    // A dark frame with a round window that closes to nothing and opens again.
    const frame = shape(rect(0, 0, W, H), { fill: INK, evenOdd: true });
    return {
      root: g({}, [frame]),
      update: (s) => {
        frame.d = rect(0, 0, W, H) + circle(W / 2, H / 2, REACH * (1 - cover(s)));
      },
    };
  }),
  def('pop-circle', () => {
    const disc = shape(circle(0, 0, 1), { fill: SUN });
    disc.x = W / 2;
    disc.y = H / 2;
    return { root: g({}, [disc]), update: (s) => void (disc.scale = Math.max(0.001, REACH * cover(s))) };
  }),
  def('curtain', () => {
    const left = shape(rect(0, 0, W / 2, H), { fill: INK });
    const right = shape(rect(0, 0, W / 2, H), { fill: INK });
    return {
      root: g({}, [left, right]),
      update: (s) => {
        const c = cover(s);
        left.x = -W / 2 * (1 - c);
        right.x = W / 2 + (W / 2) * (1 - c);
      },
    };
  }),
];
