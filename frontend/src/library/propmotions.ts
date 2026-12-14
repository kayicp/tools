/**
 * Motions for props: the words that work after `prop:<id>` in a direction line, for example
 *   prop:jar@center pop        prop:jar bounce        prop:jar vanish
 * Each motion is a PURE function of p = seconds since it started. For p past `dur` it returns where the prop STAYS.
 * Later motions win on the same field (dx dy rot scale opacity), so `float` then `shake` keeps floating.
 * Add a motion: add an entry to PROP_MOTIONS. The director and the Studio help pick it up by themselves.
 */
import { clamp, ease } from '../engine';
import type { SfxName } from '../engine';

export interface PropPose {
  /** Design pixels, from where the prop stands. */
  dx?: number;
  dy?: number;
  /** Degrees. */
  rot?: number;
  /** Multiplies the prop's size. 0 = gone. */
  scale?: number;
}

export interface PropMotion {
  dur: number;
  pose(p: number): PropPose;
  /** Sounds, seconds after the motion starts. */
  sfx?: { at: number; name: SfxName }[];
}

const env = (p: number, dur: number, edge: number): number => clamp(Math.min(p / edge, (dur - p) / edge));

export const PROP_MOTIONS: Record<string, PropMotion> = {
  pop: {
    dur: 0.45,
    pose: (p) => ({ scale: Math.max(0.001, ease.outBack(clamp(p / 0.45))) }),
    sfx: [{ at: 0, name: 'pop' }],
  },
  bounce: {
    dur: 0.9,
    pose: (p) => ({ dy: -Math.abs(Math.sin((p / 0.9) * Math.PI * 3)) * 90 * (1 - clamp(p / 0.9)) }),
    sfx: [{ at: 0, name: 'boing' }],
  },
  spin: {
    dur: 0.8,
    pose: (p) => ({ rot: 360 * ease.inOutCubic(clamp(p / 0.8)) }),
    sfx: [{ at: 0, name: 'swoosh' }],
  },
  shake: {
    dur: 0.6,
    pose: (p) => {
      const e = env(p, 0.6, 0.1);
      return { dx: Math.sin(p * 62) * 10 * e, rot: Math.sin(p * 51) * 4 * e };
    },
  },
  float: {
    dur: 1.2,
    // Rises and then bobs gently for as long as the video runs.
    pose: (p) => {
      const k = ease.outCubic(clamp(p / 1.2));
      return { dy: -90 * k + Math.sin(p * 2.5) * 10 * k };
    },
  },
  fall: {
    dur: 0.9,
    pose: (p) => ({ dy: -700 * (1 - ease.outBounce(clamp(p / 0.9))) }),
    sfx: [{ at: 0.33, name: 'thud' }],
  },
  ring: {
    // Swings 0.4 s, rings, then slows to still over 1.5 s (a bell on a beam).
    dur: 1.9,
    pose: (p) => ({ rot: p < 0.4 ? 14 * ease.outCubic(p / 0.4) : 14 * Math.cos((p - 0.4) * 17) * (1 - clamp((p - 0.4) / 1.5)) }),
    sfx: [{ at: 0.4, name: 'bell' }],
  },
  tilt: {
    // Tips forward 0.4 s and pours, rights itself 0.4 s.
    dur: 1.2,
    pose: (p) => ({ rot: p < 0.4 ? 62 * ease.inOutCubic(p / 0.4) : p < 0.8 ? 62 : 62 * (1 - ease.inOutCubic((p - 0.8) / 0.4)) }),
    sfx: [{ at: 0.4, name: 'splash' }],
  },
  jab: {
    // One quick poke forward and back, 0.4 s.
    dur: 0.4,
    pose: (p) => {
      const k = Math.sin(clamp(p / 0.4) * Math.PI);
      return { dx: 70 * k, dy: 36 * k };
    },
    sfx: [{ at: 0.15, name: 'whoosh' }],
  },
  vanish: {
    dur: 0.35,
    pose: (p) => ({ scale: Math.max(0, 1 - ease.inBack(clamp(p / 0.35))) }),
    sfx: [{ at: 0.3, name: 'pop' }],
  },
};

export const PROP_MOTION_NAMES: string[] = Object.keys(PROP_MOTIONS);
