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
  drive: {
    // A nail (or peg) is knocked in: shakes 0.3 s, then stays driven in (22 px lower).
    dur: 0.3,
    pose: (p) => {
      const k = clamp(p / 0.3);
      return { dy: 22 * ease.outCubic(k) + Math.sin(p * 90) * 4 * (1 - k) };
    },
    sfx: [{ at: 0.05, name: 'knock' }, { at: 0.2, name: 'knock' }],
  },
  pull: {
    // Slides out 0.4 s and stays out (70 px higher).
    dur: 0.4,
    pose: (p) => ({ dy: -70 * ease.inOutCubic(clamp(p / 0.4)) }),
    sfx: [{ at: 0, name: 'creak' }],
  },
  press: {
    // A stamp: drops 0.2 s, presses 0.1 s, lifts 0.2 s.
    dur: 0.5,
    pose: (p) => {
      const down = p < 0.2 ? ease.inCubic(p / 0.2) : p < 0.3 ? 1 : 1 - ease.outCubic(clamp((p - 0.3) / 0.2));
      return { dy: 60 * down, scale: 1 - 0.04 * (p >= 0.2 && p < 0.3 ? 1 : 0) };
    },
    sfx: [{ at: 0.2, name: 'smack' }],
  },
  swing: {
    // A hung door swings on its top hinges for 0.5 s, then hangs still. Pivot is about 70 px above the center.
    dur: 0.5,
    pose: (p) => {
      const r = 22 * Math.sin(p * 14) * (1 - clamp(p / 0.5));
      const a = (r * Math.PI) / 180;
      return { rot: r, dx: -70 * Math.sin(a), dy: 70 * (Math.cos(a) - 1) };
    },
    sfx: [{ at: 0, name: 'creak' }],
  },
  slosh: {
    // Liquid sloshes side to side for 0.3 s.
    dur: 0.3,
    pose: (p) => {
      const e = env(p, 0.3, 0.06);
      return { dx: Math.sin(p * 42) * 14 * e, rot: Math.sin(p * 42 + 1) * 7 * e };
    },
    sfx: [{ at: 0.05, name: 'splash' }],
  },
  'tip-over': {
    // Tips over in 0.4 s, empties, and stays on its side.
    dur: 0.4,
    pose: (p) => {
      const k = ease.inOutCubic(clamp(p / 0.4));
      return { rot: 100 * k, dx: 20 * k, dy: 14 * k };
    },
    sfx: [{ at: 0.3, name: 'coin' }],
  },
  roll: {
    // Rolls over once in 0.8 s and stays 110 px to the right.
    dur: 0.8,
    pose: (p) => {
      const k = ease.inOutCubic(clamp(p / 0.8));
      return { rot: 360 * k, dx: 110 * k };
    },
    sfx: [{ at: 0, name: 'swoosh' }],
  },
  wobble: {
    // One small wobble, 0.2 s (a heavy thing settling).
    dur: 0.2,
    pose: (p) => ({ rot: Math.sin((p / 0.2) * Math.PI * 2) * 6 * (1 - clamp(p / 0.2)) }),
  },
  drop: {
    // Falls about 150 px to where it stands and bounces once, 0.5 s (a prop let go of at belly height).
    dur: 0.5,
    pose: (p) => ({ dy: -150 * (1 - ease.outBounce(clamp(p / 0.5))) }),
    sfx: [{ at: 0.18, name: 'thud' }],
  },
  _dropHigh: {
    // A prop let go of from overhead (after lift:): falls about 330 px and bounces once, 0.65 s. Not a word for writers (the name starts with _).
    dur: 0.65,
    pose: (p) => ({ dy: -330 * (1 - ease.outBounce(clamp(p / 0.65))) }),
    sfx: [{ at: 0.3, name: 'thud' }],
  },
  vanish: {
    dur: 0.35,
    pose: (p) => ({ scale: Math.max(0, 1 - ease.inBack(clamp(p / 0.35))) }),
    sfx: [{ at: 0.3, name: 'pop' }],
  },
};

export const PROP_MOTION_NAMES: string[] = Object.keys(PROP_MOTIONS).filter((k) => !k.startsWith('_'));
