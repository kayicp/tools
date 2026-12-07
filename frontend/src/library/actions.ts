/**
 * Named character actions. Names match docs/CATALOG.md ("Character actions").
 * Each action is a PURE function of p = seconds since the action started (0 up to dur).
 * It returns a Pose: what to change on the character right now. The director (director.ts) does the rest.
 * Built: hop jump wave nod shake-head shrug cheer panic spin fall-over
 *        enter-bounce enter-slide-left enter-slide-right exit-slide-left exit-slide-right
 * (talk is handled by the director: mouth moves during the whole line.)
 * Walking is NOT here: walk:<slot> run:<slot> sneak:<slot> are read by the director and planned in walking.ts (T2).
 * NOT built yet: point:<slot> hold:<prop> (need props).
 * Add an action: add an entry to ACTIONS. Keep jumps under ~230px: the head must stay below the TikTok top bar.
 */
import { W, clamp, ease } from '../engine';
import type { SfxName } from '../engine';
import type { CharState, Expr } from './characters/critter';

export interface Pose {
  /** Values for the character rig (see CharState in characters/critter.ts). Listed fields replace idle values. */
  state?: Partial<CharState>;
  /** Move the whole character, in design pixels. */
  dx?: number;
  dy?: number;
  /** Degrees, around the feet. */
  rot?: number;
  /** Multiplies width. Negative mirrors (used by spin). */
  sx?: number;
  /** Multiplies the whole size. 0 = invisible, 1 = normal. */
  pop?: number;
}

export interface ActionCtx {
  /** Where the character normally stands (x). */
  baseX: number;
  /** +1 if the stage center is to the right of the character, -1 if to the left. */
  side: 1 | -1;
}

export interface ActionDef {
  /** Seconds. */
  dur: number;
  pose(p: number, c: ActionCtx): Pose;
  /** Sound effects, seconds after the action starts. */
  sfx?: { at: number; name: SfxName }[];
  /** Face to use if the line does not name one. */
  face?: Expr;
  /** enter = visible from the start of the action. exit = hidden after it ends. */
  presence?: 'enter' | 'exit';
}

/** 0 at the start and end of the action, 1 in the middle (ramps of `edge` seconds). */
const env = (p: number, dur: number, edge: number): number => clamp(Math.min(p / edge, (dur - p) / edge));
/** One half sine from a to b, zero outside. */
const arc = (p: number, a: number, b: number): number => (p >= a && p < b ? Math.sin(((p - a) / (b - a)) * Math.PI) : 0);
/** Quick walking bounce. */
const steps = (p: number, until: number): number => (p < until ? Math.abs(Math.sin(p * 14)) * 16 : 0);
const OFF = 220;

export const ACTIONS: Record<string, ActionDef> = {
  hop: {
    dur: 1.2,
    pose: (p) => ({
      state: {
        hop: arc(p, 0.25, 0.95) * 130,
        squash: p < 0.25 ? 0.6 * ease.outQuad(p / 0.25) : p >= 0.95 ? 0.8 * (1 - clamp((p - 0.95) / 0.25)) : 0,
      },
    }),
    sfx: [{ at: 0.25, name: 'boing' }, { at: 0.95, name: 'thud' }],
  },
  jump: {
    dur: 1.5,
    pose: (p) => ({
      state: {
        hop: arc(p, 0.3, 1.2) * 230,
        squash: p < 0.3 ? 0.7 * ease.outQuad(p / 0.3) : p >= 1.2 ? 0.9 * (1 - clamp((p - 1.2) / 0.3)) : 0,
        armL: p >= 0.3 && p < 1.2 ? 150 : 0,
        armR: p >= 0.3 && p < 1.2 ? 150 : 0,
      },
    }),
    sfx: [{ at: 0.3, name: 'boing' }, { at: 1.2, name: 'thud' }],
    face: 'happy',
  },
  wave: {
    dur: 1.8,
    pose: (p) => ({ state: { armR: env(p, 1.8, 0.25) * (150 + Math.sin(p * 12) * 18) } }),
    face: 'happy',
  },
  nod: {
    dur: 0.9,
    pose: (p) => ({ state: { squash: 0.3 * Math.abs(Math.sin((p * Math.PI) / 0.45)) } }),
  },
  'shake-head': {
    dur: 1.1,
    pose: (p) => {
      const e = env(p, 1.1, 0.15);
      return { state: { lean: Math.sin(p * 20) * 4 * e, lookX: Math.sin(p * 20) * 0.7 * e } };
    },
  },
  shrug: {
    dur: 1.2,
    pose: (p) => {
      const e = env(p, 1.2, 0.25);
      return { state: { armL: 45 * e, armR: 45 * e, squash: -0.15 * e } };
    },
    face: 'thinking',
  },
  cheer: {
    dur: 1.8,
    pose: (p) => {
      const e = env(p, 1.8, 0.2);
      return { state: { armL: 165 * e, armR: 165 * e, hop: Math.abs(Math.sin((p * Math.PI) / 0.6)) * 55 * e } };
    },
    sfx: [{ at: 0.1, name: 'sparkle' }],
    face: 'laughing',
  },
  panic: {
    dur: 1.6,
    pose: (p) => {
      const e = env(p, 1.6, 0.15);
      return {
        state: {
          armL: (120 + Math.sin(p * 30) * 25) * e,
          armR: (120 + Math.cos(p * 30) * 25) * e,
          lean: Math.sin(p * 26) * 4 * e,
          hop: Math.abs(Math.sin(p * 20)) * 14 * e,
        },
        dx: Math.sin(p * 37) * 8 * e,
      };
    },
    face: 'scared',
  },
  spin: {
    dur: 0.8,
    pose: (p) => {
      const c = Math.cos((p / 0.8) * Math.PI * 2);
      return { sx: Math.abs(c) < 0.04 ? 0.04 : c, state: { hop: arc(p, 0, 0.8) * 60 } };
    },
    sfx: [{ at: 0, name: 'swoosh' }],
  },
  'fall-over': {
    dur: 2,
    pose: (p, c) => {
      // Falls toward the middle of the stage (so it stays on screen), lies there, then gets back up.
      const k = p < 0.45 ? ease.inCubic(p / 0.45) : p < 1.45 ? 1 : 1 - ease.outBack(clamp((p - 1.45) / 0.55));
      return {
        rot: c.side * 90 * k,
        dy: -60 * Math.abs(k),
        state: { squash: p >= 0.45 && p < 0.6 ? 0.5 * (1 - (p - 0.45) / 0.15) : 0 },
      };
    },
    sfx: [{ at: 0.45, name: 'thud' }],
    face: 'shocked',
  },
  'enter-bounce': {
    dur: 0.9,
    pose: (p) => ({
      pop: Math.max(0.001, ease.outBack(clamp(p / 0.5))),
      state: { hop: arc(p, 0.3, 0.8) * 45, squash: p >= 0.8 ? 0.5 * (1 - clamp((p - 0.8) / 0.1)) : 0 },
    }),
    sfx: [{ at: 0, name: 'pop' }],
    presence: 'enter',
  },
  'enter-slide-left': {
    dur: 0.9,
    pose: (p, c) => ({
      dx: -(c.baseX + OFF) * (1 - ease.outCubic(clamp(p / 0.8))),
      state: { hop: steps(p, 0.8) },
    }),
    sfx: [{ at: 0, name: 'swoosh' }],
    presence: 'enter',
  },
  'enter-slide-right': {
    dur: 0.9,
    pose: (p, c) => ({
      dx: (W - c.baseX + OFF) * (1 - ease.outCubic(clamp(p / 0.8))),
      state: { hop: steps(p, 0.8) },
    }),
    sfx: [{ at: 0, name: 'swoosh' }],
    presence: 'enter',
  },
  'exit-slide-left': {
    dur: 0.9,
    pose: (p, c) => ({
      dx: -(c.baseX + OFF) * ease.inCubic(clamp(p / 0.8)),
      state: { hop: steps(p, 0.8) },
    }),
    sfx: [{ at: 0, name: 'swoosh' }],
    presence: 'exit',
  },
  'exit-slide-right': {
    dur: 0.9,
    pose: (p, c) => ({
      dx: (W - c.baseX + OFF) * ease.inCubic(clamp(p / 0.8)),
      state: { hop: steps(p, 0.8) },
    }),
    sfx: [{ at: 0, name: 'swoosh' }],
    presence: 'exit',
  },
};

export const ACTION_NAMES: string[] = Object.keys(ACTIONS);
