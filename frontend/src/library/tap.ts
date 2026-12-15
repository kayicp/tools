/**
 * tap-twice (R-002): a short pale paw comes in from a character's side and taps a prop twice.
 * Each tap throws a ring of thin #F4EEDC lines out from the touch point.
 * Timing (seconds from the start): taps at 0.15 and 0.45 (each 0.3 s), rings fade over 0.4 s each, the paw withdraws 0.6 to 0.9.
 * A frame is a pure function of s (seconds since the start).
 */
import { clamp, ease, g, shape, type Item } from '../engine';
import { tones, vol } from './style';

export const TAP_DUR = 0.95;
/** Seconds after the start when each tap touches the prop (for the knock sounds). */
export const TAP_HITS: readonly number[] = [0.15, 0.45];
const RING_LIFE = 0.4;
const RING_COLOR = '#F4EEDC';
const PAW = tones('#E8DCC8', { dark: '#c9b99a', light: '#fbf4e6' });

export interface TapFx {
  root: Item;
  update(s: number): void;
}

/** (ax, ay) = where the paw starts (the character's shoulder), (tx, ty) = the touch point. All in stage pixels. */
export function makeTap(ax: number, ay: number, tx: number, ty: number, scale = 1): TapFx {
  const ang = Math.atan2(ty - ay, tx - ax);
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  const deg = (ang * 180) / Math.PI;
  const R = 36 * scale;

  // forearm: one long flat shape stretched between the shoulder and the paw
  const arm = g({ rotation: deg }, [vol(50, 20 * scale, PAW, { light: false, seed: 5 })]);
  // paw tip: a round pad with two small toe notches
  const paw = g({ rotation: deg }, [
    vol(R, 26 * scale, PAW, { seed: 6 }),
    shape('M' + 10 * scale + ' ' + -9 * scale + 'L' + 24 * scale + ' ' + -9 * scale + 'M' + 10 * scale + ' ' + 9 * scale + 'L' + 24 * scale + ' ' + 9 * scale, { fill: null, stroke: { color: PAW.dark, width: 4 * scale } }),
  ]);
  const limb = g({}, [arm, paw]);

  const rings: Item[] = TAP_HITS.map(() => {
    const lines: Item[] = [];
    for (let k = 0; k < 10; k++) {
      lines.push(shape('M' + 46 * scale + ' 0L' + 84 * scale + ' 0', { fill: null, stroke: { color: RING_COLOR, width: 8 * scale }, rotation: k * 36 + 9 }));
    }
    return g({ x: tx, y: ty, visible: false }, lines);
  });
  const root = g({ visible: false }, [limb, ...rings]);

  /** 0 = paw at the shoulder, 1 = paw tip on the prop. */
  const reach = (s: number): number => {
    if (s < TAP_HITS[0]) return ease.outCubic(clamp(s / TAP_HITS[0]));
    if (s < 0.3) return 1 - 0.22 * ease.inOutCubic((s - TAP_HITS[0]) / 0.15);
    if (s < TAP_HITS[1]) return 0.78 + 0.22 * ease.inCubic((s - 0.3) / 0.15);
    if (s < 0.6) return 1 - 0.04 * ease.outCubic((s - TAP_HITS[1]) / 0.15);
    return 0.96 * (1 - ease.inOutCubic(clamp((s - 0.6) / 0.3)));
  };

  return {
    root,
    update(s: number): void {
      root.visible = s >= 0 && s <= TAP_DUR;
      if (!root.visible) return;
      const k = reach(s);
      // paw tip position, and the pad centre a little behind the tip
      const px = ax + (tx - ax) * k;
      const py = ay + (ty - ay) * k;
      const cx = px - ux * R * 0.85;
      const cy = py - uy * R * 0.85;
      paw.x = cx;
      paw.y = cy;
      const len = Math.max(20, Math.hypot(cx - ax, cy - ay));
      arm.x = (ax + cx) / 2;
      arm.y = (ay + cy) / 2;
      arm.scaleX = len / 100;
      limb.opacity = clamp(s / 0.05) * clamp((TAP_DUR - s) / 0.1);
      TAP_HITS.forEach((h, i) => {
        const p = (s - h) / RING_LIFE;
        const on = p >= 0 && p <= 1;
        rings[i].visible = on;
        if (on) {
          rings[i].scale = 0.7 + 0.8 * ease.outCubic(p);
          rings[i].opacity = 1 - p;
        }
      });
    },
  };
}
