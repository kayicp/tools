/**
 * Ambience beds (T14): sounds that run under a whole stretch of video and loop without a seam.
 * Synthesized, stereo, deterministic. Script word: ambience:rain  ambience:wind:60 (60 = percent)  ambience:off
 * Each bed is LOOP seconds long. Noise beds (rain, wind) are cross-faded at the seam; event beds (crickets, birds)
 * wrap their events around the end, so the seam is exact.
 * NOBODY HAS LISTENED TO THESE YET: scene "sound-sheet" in the Studio plays each bed.
 */
import { rng } from '../math';
import { TAU, air, bandpass, loopify, noise } from './synth';

export const AMBIENCE_NAMES = ['rain', 'wind', 'crickets', 'birds'] as const;
export type AmbName = (typeof AMBIENCE_NAMES)[number];

export interface AmbCue {
  /** Scene seconds. The bed starts here and runs until the next cue (or the end of the video). */
  t: number;
  /** 'off' stops the current bed. A new bed replaces the old one (they cross-fade). */
  name: AmbName | 'off';
  /** 0..1. Default 1. */
  gain?: number;
}

export type Stereo = [Float32Array, Float32Array];

/** Seconds before a bed repeats. */
export const AMB_LOOP = 12;
/** Cross-fade length for noise beds. */
const XF = 0.75;

const rmsOf = (a: Float32Array): number => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * a[i];
  return Math.sqrt(s / Math.max(1, a.length));
};
const peakOf = (a: Float32Array): number => {
  let m = 0;
  for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i]));
  return m;
};
const scaleTo = (a: Float32Array, measure: (x: Float32Array) => number, target: number): Float32Array => {
  const m = measure(a);
  if (m > 0) {
    const k = target / m;
    for (let i = 0; i < a.length; i++) a[i] *= k;
  }
  return a;
};
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));

/** Rain: steady hiss (band-passed noise) + many tiny drops + a low rumble. */
function rainChannel(rate: number, seed: number): Float32Array {
  const n = Math.round((AMB_LOOP + XF) * rate);
  const white = noise(seed);
  const k1 = 1 - Math.exp((-TAU * 6000) / rate);
  const k2 = 1 - Math.exp((-TAU * 1200) / rate);
  let a = 0;
  let b = 0;
  const band = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = white();
    a += k1 * (x - a);
    b += k2 * (x - b);
    band[i] = a - b;
  }
  const low = air(rate, seed + 1, () => 180);
  const rumble = new Float32Array(n);
  for (let i = 0; i < n; i++) rumble[i] = low(i / rate);
  const drops = new Float32Array(n);
  const r = rng(seed + 2);
  const count = Math.round(170 * (AMB_LOOP + XF));
  for (let c = 0; c < count; c++) {
    const s = Math.floor(r() * n);
    const f = 2200 + r() * 4300;
    const amp = 0.15 + 0.85 * r() ** 2;
    const decay = 300 + r() * 500;
    const ph = r() * TAU;
    const len = Math.min(Math.round(rate * 0.012), n - s);
    for (let j = 0; j < len; j++) {
      const t = j / rate;
      drops[s + j] += amp * Math.sin(ph + TAU * f * t) * Math.exp(-t * decay);
    }
  }
  scaleTo(band, rmsOf, 1);
  scaleTo(drops, rmsOf, 1);
  scaleTo(rumble, rmsOf, 1);
  const mix = new Float32Array(n);
  for (let i = 0; i < n; i++) mix[i] = 0.9 * band[i] + 0.5 * drops[i] + 0.35 * rumble[i];
  return scaleTo(loopify(mix, Math.round(XF * rate)), rmsOf, 0.1);
}

/** Wind: low-passed noise that swells and fades, plus two faint whistling tones. All swells repeat every LOOP seconds. */
function windChannel(rate: number, seed: number): Float32Array {
  const n = Math.round((AMB_LOOP + XF) * rate);
  const gust = (t: number): number => clamp01(0.55 + 0.3 * Math.sin((TAU * t) / AMB_LOOP + 1) + 0.25 * Math.sin((TAU * 3 * t) / AMB_LOOP + 2));
  const gust2 = (t: number): number => clamp01(0.5 + 0.5 * Math.sin((TAU * 2 * t) / AMB_LOOP + 0.5));
  const gust3 = (t: number): number => clamp01(0.5 + 0.5 * Math.sin((TAU * 3 * t) / AMB_LOOP + 4));
  const white = noise(seed);
  const bp1 = bandpass(rate, 430, 7);
  const bp2 = bandpass(rate, 680, 9);
  const lowF = air(rate, seed + 1, (t) => 180 + 300 * gust(t));
  const low = new Float32Array(n);
  const r1 = new Float32Array(n);
  const r2 = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = white();
    low[i] = lowF(i / rate);
    r1[i] = bp1(x);
    r2[i] = bp2(x);
  }
  scaleTo(low, rmsOf, 1);
  scaleTo(r1, rmsOf, 1);
  scaleTo(r2, rmsOf, 1);
  const mix = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    mix[i] = gust(t) ** 1.4 * low[i] + 0.3 * gust2(t) * r1[i] + 0.22 * gust3(t) * r2[i];
  }
  return scaleTo(loopify(mix, Math.round(XF * rate)), rmsOf, 0.1);
}

const panGains = (pan: number): [number, number] => [Math.cos((pan * Math.PI) / 2), Math.sin((pan * Math.PI) / 2)];

/** Adds `fn(t)` for `len` seconds starting at `start` seconds, wrapping around the end of the loop. */
function addWrapped(out: Stereo, rate: number, start: number, len: number, pan: number, fn: (t: number) => number): void {
  const n = out[0].length;
  const [gl, gr] = panGains(pan);
  const s0 = Math.round(start * rate);
  const count = Math.round(len * rate);
  for (let j = 0; j < count; j++) {
    const v = fn(j / rate);
    const i = (s0 + j) % n;
    out[0][i] += v * gl;
    out[1][i] += v * gr;
  }
}

/** Crickets: five insects, each chirping a group of three pulses on its own steady rhythm. */
function crickets(rate: number): Stereo {
  const n = Math.round(AMB_LOOP * rate);
  const out: Stereo = [new Float32Array(n), new Float32Array(n)];
  const r = rng(301);
  const chirps = [27, 30, 25, 33, 23]; // chirps per loop for each cricket: whole numbers, so the loop is exact
  chirps.forEach((k, j) => {
    const period = AMB_LOOP / k;
    const f = 4300 + j * 230;
    const offset = r() * period;
    const amp = 0.6 + 0.4 * r();
    const pan = 0.1 + 0.8 * r();
    for (let c = 0; c < k; c++) {
      for (let p = 0; p < 3; p++) {
        const start = offset + c * period + p * 0.035;
        addWrapped(out, rate, start, 0.022, pan, (t) => amp * Math.sin(TAU * f * t) * Math.sin((Math.PI * t) / 0.022) ** 2);
      }
    }
  });
  scaleTo(out[0], peakOf, 0.45);
  scaleTo(out[1], peakOf, 0.45);
  return out;
}

/** Birds: short songs (a few tweets each) at random moments, different pitches, spread left to right. */
function birds(rate: number): Stereo {
  const n = Math.round(AMB_LOOP * rate);
  const out: Stereo = [new Float32Array(n), new Float32Array(n)];
  const r = rng(307);
  for (let s = 0; s < 11; s++) {
    const start = r() * AMB_LOOP;
    const base = 2600 + r() * 1600;
    const kind = Math.floor(r() * 3);
    const pan = r();
    const amp = 0.4 + 0.6 * r();
    const tweets = 2 + Math.floor(r() * 4);
    const gap = 0.12 + r() * 0.08;
    for (let k = 0; k < tweets; k++) {
      const d = 0.07 + r() * 0.04;
      let ph = 0;
      addWrapped(out, rate, start + k * gap, d, pan, (t) => {
        const x = t / d;
        const f = kind === 0 ? base * (1 + 0.5 * x) : kind === 1 ? base * (1.4 - 0.4 * x) : base * (1 + 0.08 * Math.sin(TAU * 40 * t));
        ph += (TAU * f) / rate;
        return amp * (Math.sin(ph) + 0.25 * Math.sin(2 * ph)) * Math.sin(Math.PI * x);
      });
    }
  }
  scaleTo(out[0], peakOf, 0.45);
  scaleTo(out[1], peakOf, 0.45);
  return out;
}

const CACHE = new Map<string, Stereo>();

/** One loop of a bed (AMB_LOOP seconds, stereo). Remembered after the first call (it is deterministic, so the memo is safe). */
export function synthAmbience(name: AmbName, rate: number): Stereo {
  const key = `${name}@${rate}`;
  let bed = CACHE.get(key);
  if (!bed) {
    switch (name) {
      case 'rain':
        bed = [rainChannel(rate, 211), rainChannel(rate, 261)];
        break;
      case 'wind':
        bed = [windChannel(rate, 221), windChannel(rate, 271)];
        break;
      case 'crickets':
        bed = crickets(rate);
        break;
      case 'birds':
        bed = birds(rate);
        break;
      default:
        throw new Error(`Unknown ambience "${name as string}". Use one of: ${AMBIENCE_NAMES.join(', ')}`);
    }
    CACHE.set(key, bed);
  }
  return bed;
}
