/**
 * Walking (T2): the plan and the maths behind the director words walk:<slot>  run:<slot>  sneak:<slot>.
 * Pure functions of time. No state. The director (director.ts) builds a Walk when it reads the word and asks walkAt(w, t) every frame.
 * The character rig (characters/critter.ts) only needs two numbers from here: `walk` (the step phase) and `walkAmt` (how big the steps are).
 *
 * Front view: the character faces the viewer, so it WADDLES. The body rocks side to side, bobs, feet lift one after the other, arms swing, and it leans a little toward where it goes.
 * Step phase: `walk` counts steps. Whole numbers = both feet on the ground. 0.5 = the left foot is at its highest, 1.5 = the right foot.
 * The distance is cut into a WHOLE number of steps, so the walk always ends with both feet down and no foot hanging in the air.
 * After the walk ends the phase is 0 (standing), which looks the same as a whole number of steps.
 * Speed: a short ramp up, a steady middle, a short ramp down (a trapezoid), so it starts and stops softly.
 */
import type { SfxName } from '../engine';

export type GaitName = 'walk' | 'run' | 'sneak';

export interface Gait {
  /** Design pixels per second in the steady middle. */
  speed: number;
  /** Seconds to speed up and slow down. */
  ramp: number;
  /** About how far one step goes, in design pixels. */
  stride: number;
  /** Size of the steps in the rig: 1 = lift 18 px, bob 8 px, sway 3.5 degrees. */
  amt: number;
  /** Degrees of lean toward the direction at full speed. */
  lean: number;
  /** 0..1 how much the character crouches (squash) while it goes. */
  crouch: number;
  /** Footstep sound (made louder or quieter with `gain`). */
  sfx: SfxName;
  gain: number;
}

export const GAITS: Record<GaitName, Gait> = {
  walk: { speed: 260, ramp: 0.25, stride: 80, amt: 1, lean: 4, crouch: 0, sfx: 'step-soft', gain: 0.7 },
  run: { speed: 560, ramp: 0.2, stride: 150, amt: 1.7, lean: 9, crouch: 0.1, sfx: 'step-soft', gain: 0.9 },
  sneak: { speed: 120, ramp: 0.3, stride: 55, amt: 0.55, lean: 2, crouch: 0.5, sfx: 'step-soft', gain: 0.35 },
};
export const GAIT_NAMES = Object.keys(GAITS) as GaitName[];

export interface Walk {
  gait: GaitName;
  /** Scene seconds. */
  t: number;
  end: number;
  from: number;
  to: number;
  /** Whole number of steps (at least 1). */
  steps: number;
  /** Seconds of ramp (may be shorter than the gait's for a short walk). */
  ramp: number;
  /** Speed in the steady middle, px/s (positive number; the sign is in `to - from`). */
  vmax: number;
}

/** Plan a walk from x `from` to x `to` starting at `t`. Returns null when there is nowhere to go (less than 6 px). */
export function planWalk(gait: GaitName, t: number, from: number, to: number): Walk | null {
  const G = GAITS[gait];
  const dist = Math.abs(to - from);
  if (dist < 6) return null;
  const steps = Math.max(1, Math.round(dist / G.stride));
  // total time D = dist / speed + ramp (the ramps cost `ramp` seconds in total); for a very short walk the ramp is shortened.
  let ramp = G.ramp;
  if (dist / G.speed < ramp) ramp = dist / G.speed;
  const dur = dist / G.speed + ramp;
  const vmax = dist / (dur - ramp);
  return { gait, t, end: t + dur, from, to, steps, ramp, vmax };
}

/** 0..1 how far along the road the character is after s seconds of the walk (trapezoid speed). */
function fraction(w: Walk, s: number): number {
  const dur = w.end - w.t;
  const dist = Math.abs(w.to - w.from);
  const a = w.ramp;
  if (s <= 0) return 0;
  if (s >= dur) return 1;
  let d: number;
  if (s < a) d = (w.vmax * s * s) / (2 * a);
  else if (s <= dur - a) d = w.vmax * (a / 2 + (s - a));
  else d = dist - (w.vmax * (dur - s) * (dur - s)) / (2 * a);
  return Math.min(1, Math.max(0, d / dist));
}

export interface WalkNow {
  /** Where the character stands (x). */
  x: number;
  /** Step phase (see top of file). */
  phase: number;
  /** 0..1 current speed compared with the steady speed. */
  speed: number;
  /** -1, 0 or 1: the way it is going. */
  dir: number;
  /** The gait while a walk is running, otherwise null. */
  gait: GaitName | null;
}

/** The place and step phase of one walk at scene time t. Before it starts it is at `from`; after it ends, at `to` (phase 0 = standing). */
export function walkAt(w: Walk, t: number): WalkNow {
  const s = t - w.t;
  const dir = Math.sign(w.to - w.from);
  if (s <= 0) return { x: w.from, phase: 0, speed: 0, dir: 0, gait: null };
  if (t >= w.end) return { x: w.to, phase: 0, speed: 0, dir: 0, gait: null };
  const f = fraction(w, s);
  const dur = w.end - w.t;
  const a = w.ramp;
  const speed = s < a ? s / a : s > dur - a ? (dur - s) / a : 1;
  return { x: w.from + (w.to - w.from) * f, phase: f * w.steps, speed, dir, gait: w.gait };
}

/** Times (scene seconds) when a foot lands: once per step, the last one when the walk ends. */
export function footfalls(w: Walk): number[] {
  const out: number[] = [];
  const dur = w.end - w.t;
  for (let k = 1; k <= w.steps; k++) {
    const target = k / w.steps;
    let lo = 0;
    let hi = dur;
    for (let i = 0; i < 32; i++) {
      const mid = (lo + hi) / 2;
      if (fraction(w, mid) < target) lo = mid;
      else hi = mid;
    }
    out.push(w.t + hi);
  }
  return out;
}

/** Where a character stands at time t, given its walks in time order (x0 = where it starts). Also the phase of the walk that is running. */
export function standAt(walks: Walk[], x0: number, t: number): WalkNow {
  let cur: WalkNow = { x: x0, phase: 0, speed: 0, dir: 0, gait: null };
  for (const w of walks) {
    if (w.t > t) break;
    cur = walkAt(w, t);
  }
  return cur;
}
