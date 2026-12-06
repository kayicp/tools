/**
 * Small building blocks for synthesized sounds (sfx.ts, sfx2.ts, ambience.ts). Pure and deterministic:
 * no Math.random (use `noise(seed)`), no state outside the closure that a recipe creates.
 */
import { rng } from '../math';

export const TAU = Math.PI * 2;
export type Gen = (t: number, i: number) => number;

/** Fills `dur` seconds from gen(t). 3 ms fade in and 10 ms fade out: no clicks at the edges. */
export const render = (rate: number, dur: number, gen: Gen): Float32Array => {
  const n = Math.round(rate * dur);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = gen(i / rate, i) * Math.min(1, i / (rate * 0.003), (n - 1 - i) / (rate * 0.01));
  return out;
};

/** Sine whose frequency changes over time (phase is accumulated inside one render). */
export const sweep = (rate: number, freq: (t: number) => number): ((t: number) => number) => {
  let phase = 0;
  return (t) => {
    phase += (TAU * freq(t)) / rate;
    return Math.sin(phase);
  };
};

/** White noise, -1..1, seeded. */
export const noise = (seed: number): (() => number) => {
  const r = rng(seed);
  return () => r() * 2 - 1;
};

/** Noise through a low-pass whose cutoff moves: the "air" sound. */
export const air = (rate: number, seed: number, cutoff: (t: number) => number): ((t: number) => number) => {
  const n = noise(seed);
  let a = 0;
  let b = 0;
  return (t) => {
    const k = 1 - Math.exp((-TAU * cutoff(t)) / rate);
    a += k * (n() - a);
    b += k * (a - b);
    return b;
  };
};

/** Bright noise: white noise with the low part taken out (cutoff in Hz). */
export const hiss = (rate: number, seed: number, cutoff: (t: number) => number): ((t: number) => number) => {
  const n = noise(seed);
  let lp = 0;
  return (t) => {
    const x = n();
    lp += (1 - Math.exp((-TAU * cutoff(t)) / rate)) * (x - lp);
    return x - lp;
  };
};

/** A struck bell: a tone plus a fast-dying overtone. Returns 0 before it is struck (t < 0). */
export const bell = (t: number, f: number, decay: number): number =>
  t < 0 ? 0 : (Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 8)) * Math.exp(-t * decay);

/** Stack of harmonics of f. amps[k] is the loudness of harmonic k+1. */
export const harm = (f: number, t: number, amps: number[]): number => {
  let s = 0;
  for (let k = 0; k < amps.length; k++) s += amps[k] * Math.sin(TAU * f * (k + 1) * t);
  return s;
};

/** Quick attack (seconds), then exponential decay. 0 before the start. */
export const env = (t: number, attack: number, decay: number): number => (t < 0 ? 0 : Math.min(1, t / attack) * Math.exp(-t * decay));

/** 1 inside [from, from + len) with a short fade at both ends, else 0. */
export const gate = (t: number, from: number, len: number, fade = 0.005): number => {
  const x = t - from;
  return x < 0 || x > len ? 0 : Math.min(1, x / fade, (len - x) / fade);
};

/** Resonant band-pass filter (a "whistle" out of noise). `f` Hz, `q` > 1 is narrower. Returns a function to feed samples through. */
export const bandpass = (rate: number, f: number, q: number): ((x: number) => number) => {
  const w = (TAU * f) / rate;
  const alpha = Math.sin(w) / (2 * q);
  const a0 = 1 + alpha;
  const b0 = alpha / a0;
  const b2 = -alpha / a0;
  const a1 = (-2 * Math.cos(w)) / a0;
  const a2 = (1 - alpha) / a0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (x) => {
    const y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
};

/** Soft square-ish wave (a retro "chip" tone): tanh pushes a sine toward a square. */
export const chip = (f: number, t: number, hard = 4): number => Math.tanh(hard * Math.sin(TAU * f * t));

/**
 * Makes `buf` (length n + x) loop without a click: the last x samples are faded into the first x.
 * Returns an array of length n. Equal-power crossfade, right for noise-like material.
 */
export const loopify = (buf: Float32Array, x: number): Float32Array => {
  const n = buf.length - x;
  const out = buf.slice(0, n);
  for (let i = 0; i < x; i++) {
    const k = (i / x) * (Math.PI / 2);
    out[i] = buf[i] * Math.sin(k) + buf[n + i] * Math.cos(k);
  }
  return out;
};
