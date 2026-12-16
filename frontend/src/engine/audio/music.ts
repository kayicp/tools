/**
 * Music beds (`bgm:`) and jingles (`jingle:`) (Round 2). Synthesized, stereo, deterministic. No samples, no copyright.
 * Script words:  bgm:cozy   bgm:cozy:60 (60 = percent)   bgm:off      jingle:win   jingle:win:80
 * A BED is a loop: LOOP_BARS bars, always C major or C minor, 100 to 117 bpm. It repeats with no seam: every note that
 * rings past the end wraps around to the start, and the echo and the filter are computed in a circle.
 * A JINGLE is a short one-shot (1.5 to 4 s) like an sfx.
 * Look: warm and soft (one-pole low-pass, soft plucks and pads, almost no drum). Target from docs/MUSIC_STYLE.md.
 * NOBODY HAS LISTENED TO THESE YET (Claude cannot hear). Scene "music-sheet" in the Studio plays every one.
 * To add a bed: one entry in BEDS (a few lines of patterns). To add a jingle: one entry in JINGLES.
 */
import { rng } from '../math';
import type { Stereo } from './ambience';
import { TAU, bell, env, hiss } from './synth';

export const BGM_NAMES = ['cozy', 'curious', 'hopeful', 'bright', 'sneaky', 'tense', 'sad', 'dread'] as const;
export type BgmName = (typeof BGM_NAMES)[number];
export const JINGLE_NAMES = ['win', 'fail', 'reveal', 'twist', 'question', 'sneak', 'sad', 'cozy'] as const;
export type JingleName = (typeof JINGLE_NAMES)[number];

export interface BgmCue {
  /** Scene seconds. The bed starts here and runs until the next cue (or the end of the video). */
  t: number;
  /** 'off' fades the bed out. A new bed replaces the old one (they cross-fade). The same bed again only changes the loudness. */
  name: BgmName | 'off';
  /** 0..1. Default 1. */
  gain?: number;
}

export interface JingleCue {
  /** Scene seconds. */
  t: number;
  name: JingleName;
  /** 0..1. Default 1. */
  gain?: number;
}

/** Bars in one loop of a bed. */
export const LOOP_BARS = 8;

// ---------------------------------------------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------------------------------------------

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
const panGains = (pan: number): [number, number] => [Math.cos((pan * Math.PI) / 2), Math.sin((pan * Math.PI) / 2)];

/** Chord name -> [root semitones above C, intervals]. */
const CHORDS: Record<string, [number, number[]]> = {
  C: [0, [0, 4, 7]],
  Cm: [0, [0, 3, 7]],
  Dm: [2, [0, 3, 7]],
  Eb: [3, [0, 4, 7]],
  Em: [4, [0, 3, 7]],
  F: [5, [0, 4, 7]],
  Fm: [5, [0, 3, 7]],
  G: [7, [0, 4, 7]],
  Gm: [7, [0, 3, 7]],
  Ab: [8, [0, 4, 7]],
  Am: [9, [0, 3, 7]],
  Bb: [10, [0, 4, 7]],
  Bdim: [11, [0, 3, 6]],
};

interface ChordNotes {
  /** Bass root, MIDI. */
  bass: number;
  /** Triad as MIDI notes around C4 (root first), with the octave of the root as a 4th note. */
  tones: number[];
}
function chordNotes(name: string): ChordNotes {
  const c = CHORDS[name];
  if (!c) throw new Error(`music.ts: unknown chord "${name}"`);
  const [r, iv] = c;
  const base = 60 + (r >= 6 ? r - 12 : r); // keep every chord near C4
  return { bass: 36 + r, tones: [...iv.map((i) => base + i), base + 12] };
}

/** A sound buffer being built: left and right. */
interface Bus {
  l: Float32Array;
  r: Float32Array;
}
const newBus = (n: number): Bus => ({ l: new Float32Array(n), r: new Float32Array(n) });

/**
 * Adds fn(t) (t = seconds since the note start) for `len` seconds at `start` seconds. With wrap, whatever runs past the
 * end comes back at the start (and a negative start comes in from the end): that is what makes a loop seamless.
 * The first 2 ms fade in and the last 8 ms fade out, so a note that is cut off never clicks.
 */
function put(bus: Bus, rate: number, start: number, len: number, pan: number, gain: number, fn: (t: number) => number, wrap: boolean): void {
  const n = bus.l.length;
  const [gl, gr] = panGains(pan);
  const s0 = Math.round(start * rate);
  const count = Math.round(len * rate);
  const fade = rate * 0.008;
  for (let j = 0; j < count; j++) {
    let i = s0 + j;
    if (wrap) i = ((i % n) + n) % n;
    else if (i < 0 || i >= n) continue;
    const v = fn(j / rate) * gain * Math.min(1, (count - 1 - j) / fade, j / (rate * 0.002));
    bus.l[i] += v * gl;
    bus.r[i] += v * gr;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Instruments. Each takes a frequency and returns a function of t (seconds since the note started).
// Every one is soft: a quick but not hard attack, few overtones, and the overtones die fast.
// ---------------------------------------------------------------------------------------------------------------

type Voice = (t: number) => number;
const pluck =
  (f: number): Voice =>
  (t) =>
    env(t, 0.004, 5.5) * (Math.sin(TAU * f * t) + 0.45 * Math.sin(TAU * 2 * f * t) * Math.exp(-t * 7) + 0.2 * Math.sin(TAU * 3 * f * t) * Math.exp(-t * 12));
const box =
  (f: number): Voice =>
  (t) =>
    env(t, 0.002, 4) * (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * 2 * f * t) * Math.exp(-t * 9) + 0.12 * Math.sin(TAU * 4 * f * t) * Math.exp(-t * 18));
const bass =
  (f: number): Voice =>
  (t) =>
    env(t, 0.012, 2.4) * (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * 2 * f * t));
const thud: Voice = (t) => Math.sin(TAU * (45 * t + 2 * (1 - Math.exp(-30 * t)))) * Math.exp(-t * 14);
/** Pad tone: slow fade in and out over `len` seconds. */
const pad =
  (f: number, len: number, rise = 0.5): Voice =>
  (t) =>
    Math.max(0, Math.min(1, t / rise, (len - t) / rise)) * (Math.sin(TAU * f * t) + 0.25 * Math.sin(TAU * 2 * f * t) + 0.08 * Math.sin(TAU * 3 * f * t));
/** A soft shaker tick. */
const tick = (rate: number, seed: number): Voice => {
  const h = hiss(rate, seed, () => 5000);
  return (t) => h(t) * env(t, 0.001, 60) * 0.5;
};
/** Soft brass-like tone that can glide (semitones per second) and has a slow wobble. Used by jingles. */
const horn = (rate: number, f: number, glide = 0, wobble = 0): Voice => {
  let ph = 0;
  return (t) => {
    ph += (TAU * f * 2 ** ((glide * t) / 12) * (1 + wobble * Math.sin(TAU * 5.5 * t))) / rate;
    return Math.min(1, t / 0.05) * (Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.25 * Math.sin(3 * ph));
  };
};
/** Plucked note whose pitch bends up by `semis` over `over` seconds. */
const bend = (rate: number, f: number, semis: number, over: number): Voice => {
  let ph = 0;
  return (t) => {
    ph += (TAU * f * 2 ** ((semis * Math.min(1, t / over)) / 12)) / rate;
    return env(t, 0.004, 3) * (Math.sin(ph) + 0.3 * Math.sin(2 * ph) * Math.exp(-t * 8));
  };
};

// ---------------------------------------------------------------------------------------------------------------
// Beds
// ---------------------------------------------------------------------------------------------------------------

/**
 * One bed. Patterns are 16 characters = one bar in 16ths ('.' = rest).
 *  bass: r = root, 5 = fifth, o = root an octave up.   arp: 0 1 2 = chord tone, 3 = root an octave up.
 *  lead.rhythm: 4 bars (bars 5 to 8 repeat them); x = a note. The notes are a seeded walk on a pentatonic scale.
 */
interface BedSpec {
  bpm: number;
  /** One chord name per bar (LOOP_BARS of them). */
  chords: string[];
  minor?: boolean;
  /** 0..1 loudness of each layer. A missing layer is off. */
  pad?: number;
  bass?: { pattern: string; level: number; voice?: 'bass' | 'thud' };
  arp?: { pattern: string; level: number; voice: 'box' | 'pluck'; octave: number };
  lead?: { rhythm: string[]; level: number; voice: 'box' | 'pluck'; octave: number; seed: number };
  tick?: { pattern: string; level: number };
  /** Single notes: [bar, step, midi]. A bell. */
  bells?: [number, number, number][];
  /** Notes held for the whole loop: [midi, level, swell cycles per loop, swell phase]. Used by `dread`. */
  drone?: [number, number, number, number][];
  /** Echo on arp, lead and bells: delay in beats, feedback, amount. */
  echo?: [number, number, number];
  /** Low-pass cutoff in Hz (default 3200): the lower, the softer. */
  lp?: number;
  /** 0..1: how much the whole bed slowly breathes (once per loop). */
  swell?: number;
  /** Final loudness against the other beds, 0..1. Default 1. */
  level?: number;
}

const BEDS: Record<BgmName, BedSpec> = {
  // Music box over a soft pad. Slow, steady. (reference 3: I V IV IV)
  cozy: {
    bpm: 100,
    chords: ['C', 'G', 'F', 'F', 'C', 'Am', 'F', 'G'],
    pad: 0.5,
    bass: { pattern: 'r.......5.......', level: 0.5, voice: 'bass' },
    arp: { pattern: '0.1.2.1.0.1.2.3.', level: 0.55, voice: 'box', octave: 12 },
    lead: { rhythm: ['x.......x...x...', '..x.....x.......', 'x.......x...x...', '..x.....x.......'], level: 0.5, voice: 'box', octave: 12, seed: 11 },
    echo: [0.75, 0.3, 0.3],
    lp: 3000,
    swell: 0.12,
  },
  // Bouncy plucks. (reference 1: I vi IV V)
  curious: {
    bpm: 117,
    chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm', 'G'],
    pad: 0.25,
    bass: { pattern: 'r...r.5.r...r.5.', level: 0.55, voice: 'bass' },
    arp: { pattern: '.0.1.2.1.0.1.2.3', level: 0.5, voice: 'pluck', octave: 0 },
    lead: { rhythm: ['..x.x...x.x.....', 'x...x.x.....x...', '..x.x...x.x.....', 'x...x.....x.....'], level: 0.5, voice: 'pluck', octave: 12, seed: 23 },
    tick: { pattern: '..x...x...x...x.', level: 0.25 },
    echo: [0.75, 0.3, 0.25],
    lp: 3400,
    swell: 0.1,
  },
  // Slow build, warm pad, gentle plucks. (I V vi IV)
  hopeful: {
    bpm: 108,
    chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G'],
    pad: 0.7,
    bass: { pattern: 'r.......r.....5.', level: 0.5, voice: 'bass' },
    arp: { pattern: '0.1.2.3.2.1.2.1.', level: 0.45, voice: 'pluck', octave: 0 },
    lead: { rhythm: ['x.....x.x.......', 'x.......x.x.....', 'x.....x.x.......', 'x...x...x.......'], level: 0.5, voice: 'pluck', octave: 12, seed: 5 },
    echo: [0.75, 0.35, 0.3],
    lp: 3200,
    swell: 0.3,
  },
  // Light and quick. Plucks, a little bounce, shaker.
  bright: {
    bpm: 117,
    chords: ['C', 'F', 'C', 'G', 'C', 'F', 'G', 'C'],
    pad: 0.2,
    bass: { pattern: 'r.....o.r.....o.', level: 0.55, voice: 'bass' },
    arp: { pattern: '0.1.2.1.0.1.2.1.', level: 0.5, voice: 'pluck', octave: 0 },
    lead: { rhythm: ['x.x...x.x.x.....', 'x...x.x...x.....', 'x.x...x.x.x.....', 'x...x.x.x.......'], level: 0.55, voice: 'box', octave: 12, seed: 31 },
    tick: { pattern: 'x.x.x.x.x.x.x.x.', level: 0.22 },
    echo: [0.5, 0.25, 0.2],
    lp: 3000,
    swell: 0.08,
  },
  // Minor, quiet, plucked on the off-beats. (reference 2: i III VI v)
  sneaky: {
    bpm: 108,
    chords: ['Cm', 'Cm', 'Eb', 'Eb', 'Ab', 'Ab', 'Gm', 'G'],
    pad: 0.3,
    bass: { pattern: '..r...5...r...5.', level: 0.55, voice: 'bass' },
    arp: { pattern: '0..1..2..1..0...', level: 0.45, voice: 'pluck', octave: 0 },
    lead: { rhythm: ['....x.....x.....', '......x.....x...', '....x.....x.....', '......x.x.......'], level: 0.4, voice: 'pluck', octave: 0, seed: 41 },
    tick: { pattern: '..x.....x.......', level: 0.15 },
    echo: [0.75, 0.35, 0.3],
    lp: 2400,
    swell: 0.2,
    level: 0.85,
  },
  // Low pulse like a heartbeat, a cold pad, now and then a high bell.
  tense: {
    bpm: 100,
    chords: ['Cm', 'Cm', 'Bdim', 'Bdim', 'Ab', 'Ab', 'G', 'G'],
    minor: true,
    pad: 0.55,
    bass: { pattern: 'x.x.....x.x.....', level: 0.7, voice: 'thud' },
    bells: [
      [1, 8, 79],
      [3, 4, 77],
      [5, 12, 75],
      [7, 0, 74],
    ],
    echo: [0.75, 0.4, 0.4],
    lp: 2200,
    swell: 0.3,
    level: 0.85,
  },
  // Slow, minor, soft music box and a long pad.
  sad: {
    bpm: 100,
    chords: ['Cm', 'Ab', 'Eb', 'Bb', 'Cm', 'Fm', 'Ab', 'G'],
    minor: true,
    pad: 0.65,
    bass: { pattern: 'r...............', level: 0.5, voice: 'bass' },
    arp: { pattern: '0...1...2...1...', level: 0.45, voice: 'box', octave: 0 },
    lead: { rhythm: ['x.......x.......', '....x.......x...', 'x.......x...x...', '........x.......'], level: 0.45, voice: 'box', octave: 12, seed: 17 },
    echo: [1.5, 0.4, 0.35],
    lp: 2600,
    swell: 0.25,
    level: 0.9,
  },
  // A held low C and G, a slow swell, a cold note that comes and goes, a far bell.
  dread: {
    bpm: 108,
    chords: ['Cm', 'Cm', 'Cm', 'Cm', 'Cm', 'Cm', 'Cm', 'Cm'],
    minor: true,
    drone: [
      [36, 0.9, 1, 0],
      [43, 0.5, 2, 1],
      [48, 0.4, 1, 2],
      [49, 0.28, 1, 4.2],
    ],
    bells: [
      [0, 0, 48],
      [4, 0, 51],
    ],
    echo: [1.5, 0.45, 0.5],
    lp: 1800,
    swell: 0.3,
    level: 0.7,
  },
};

/** Seconds of one loop of a bed. */
export const bgmLoopSeconds = (name: BgmName): number => (LOOP_BARS * 4 * 60) / BEDS[name].bpm;

const PENT_MAJOR = [0, 2, 4, 7, 9];
const PENT_MINOR = [0, 3, 5, 7, 10];

/** The seeded melody: 4 bars, then the same 4 bars again with a different ending. Returns [bar][step] = MIDI or 0. */
function makeLead(spec: BedSpec, minor: boolean): number[][] {
  const lead = spec.lead;
  if (!lead) return [];
  const rnd = rng(lead.seed);
  const pent = minor ? PENT_MINOR : PENT_MAJOR;
  const lo = 60 + lead.octave;
  const scale: number[] = [];
  for (let m = lo; m <= lo + 14; m++) if (pent.includes(((m % 12) + 12) % 12)) scale.push(m);
  const chordPcs = (bar: number): number[] => {
    const c = chordNotes(spec.chords[bar]);
    return c.tones.slice(0, 3).map((m) => ((m % 12) + 12) % 12);
  };
  const snap = (idx: number, bar: number, wantRoot = false): number => {
    const pcs = wantRoot ? [chordPcs(bar)[0]] : chordPcs(bar);
    let best = idx;
    let bd = 99;
    scale.forEach((m, i) => {
      if (pcs.includes(m % 12) && Math.abs(i - idx) < bd) {
        bd = Math.abs(i - idx);
        best = i;
      }
    });
    return best;
  };
  const bars: number[][] = [];
  let idx = Math.floor(scale.length / 2);
  for (let b = 0; b < 4; b++) {
    const row: number[] = new Array<number>(16).fill(0);
    let first = true;
    for (let s = 0; s < 16; s++) {
      if (lead.rhythm[b][s] !== 'x') continue;
      const r = rnd();
      idx += r < 0.12 ? -2 : r < 0.42 ? -1 : r < 0.58 ? 0 : r < 0.88 ? 1 : 2;
      idx = Math.max(0, Math.min(scale.length - 1, idx));
      if (first) idx = snap(idx, b);
      first = false;
      row[s] = scale[idx];
    }
    bars.push(row);
  }
  // Second time round: same notes, but the last note of bar 8 lands on the root of its chord.
  const second = bars.map((row) => row.slice());
  const last = second[3];
  for (let s = 15; s >= 0; s--) {
    if (last[s]) {
      last[s] = scale[snap(scale.indexOf(last[s]), 7, true)];
      break;
    }
  }
  return [...bars, ...second];
}

/** Circular ping-pong echo: the echo at the end of the loop is heard at the start of it. Changes `bus` in place. */
function circularEcho(bus: Bus, delay: number, fb: number, amount: number): void {
  const n = bus.l.length;
  const dry = { l: bus.l.slice(), r: bus.r.slice() };
  const y = { l: bus.l.slice(), r: bus.r.slice() };
  for (let pass = 0; pass < 2; pass++) {
    for (let k = 0; k < n; k++) {
      const j = (k - delay + n) % n;
      y.l[k] = dry.l[k] + fb * y.r[j];
      y.r[k] = dry.r[k] + fb * y.l[j];
    }
  }
  for (let k = 0; k < n; k++) {
    bus.l[k] = dry.l[k] + amount * (y.l[k] - dry.l[k]);
    bus.r[k] = dry.r[k] + amount * (y.r[k] - dry.r[k]);
  }
}

/** One-pole low-pass run around the circle (two laps, the second one is kept): no jump at the seam. */
function circularLowpass(a: Float32Array, rate: number, cutoff: number): void {
  const n = a.length;
  const k = 1 - Math.exp((-TAU * cutoff) / rate);
  let s = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < n; i++) {
      s += k * (a[i] - s);
      if (pass === 1) a[i] = s;
    }
  }
}

const rmsOf = (l: Float32Array, r: Float32Array): number => {
  let s = 0;
  for (let i = 0; i < l.length; i++) s += l[i] * l[i] + r[i] * r[i];
  return Math.sqrt(s / (2 * l.length));
};
const peakOf = (l: Float32Array, r: Float32Array): number => {
  let m = 0;
  for (let i = 0; i < l.length; i++) m = Math.max(m, Math.abs(l[i]), Math.abs(r[i]));
  return m;
};

/** Loudness of every bed: RMS 0.28, but never a peak above 0.95. The mixer then multiplies by the music volume (default 0.25). */
const BED_RMS = 0.28;

function renderBed(name: BgmName, rate: number): Stereo {
  const spec = BEDS[name];
  const minor = spec.minor ?? spec.chords[0].includes('m');
  const beat = 60 / spec.bpm;
  const bar = beat * 4;
  const sixteenth = beat / 4;
  const n = Math.round(LOOP_BARS * bar * rate);
  const loopSec = n / rate;
  const dryBus = newBus(n);
  const wet = newBus(n);
  const rnd = rng(900 + BGM_NAMES.indexOf(name));

  const lead = makeLead(spec, minor);

  for (let b = 0; b < LOOP_BARS; b++) {
    const chord = chordNotes(spec.chords[b]);
    const t0 = b * bar;

    // Pad: three tones, each twice (a little apart in pitch, left and right) = wide and slow.
    if (spec.pad) {
      for (const [k, m] of chord.tones.slice(0, 3).entries()) {
        const f = hz(m);
        const len = bar + 0.7;
        put(dryBus, rate, t0 - 0.35, len, 0.2 + 0.05 * k, 0.11 * spec.pad, pad(f * 0.998, len), true);
        put(dryBus, rate, t0 - 0.35, len, 0.8 - 0.05 * k, 0.11 * spec.pad, pad(f * 1.002, len), true);
      }
    }

    // Bass or heartbeat.
    if (spec.bass) {
      for (let s = 0; s < 16; s++) {
        const ch = spec.bass.pattern[s];
        if (ch === '.') continue;
        const at = t0 + s * sixteenth;
        if (spec.bass.voice === 'thud') {
          put(dryBus, rate, at, 0.5, 0.5, 0.5 * spec.bass.level * (s % 4 === 0 ? 1 : 0.7), thud, true);
        } else {
          const m = chord.bass + (ch === '5' ? 7 : ch === 'o' ? 12 : 0);
          put(dryBus, rate, at, 1.2, 0.5, 0.32 * spec.bass.level, bass(hz(m)), true);
        }
      }
    }

    // Shaker.
    if (spec.tick) {
      for (let s = 0; s < 16; s++) {
        if (spec.tick.pattern[s] === '.') continue;
        put(dryBus, rate, t0 + s * sixteenth, 0.08, 0.5 + 0.2 * (s % 8 === 0 ? 0 : s % 2 ? 1 : -1), 0.3 * spec.tick.level, tick(rate, 700 + b * 16 + s), true);
      }
    }

    // Arpeggio: chord tones, a little louder on the beat, left and right in turn.
    if (spec.arp) {
      for (let s = 0; s < 16; s++) {
        const ch = spec.arp.pattern[s];
        if (ch === '.') continue;
        const m = chord.tones[Number(ch)] + spec.arp.octave;
        const acc = s % 4 === 0 ? 1 : 0.75;
        const v = spec.arp.voice === 'box' ? box(hz(m)) : pluck(hz(m));
        put(wet, rate, t0 + s * sixteenth, 1.4, s % 2 === 0 ? 0.38 : 0.62, 0.2 * spec.arp.level * acc * (0.92 + 0.16 * rnd()), v, true);
      }
    }

    // Melody.
    if (spec.lead) {
      for (let s = 0; s < 16; s++) {
        const m = lead[b]?.[s];
        if (!m) continue;
        const v = spec.lead.voice === 'box' ? box(hz(m)) : pluck(hz(m));
        put(wet, rate, t0 + s * sixteenth, 1.4, 0.5, 0.22 * spec.lead.level * (s % 4 === 0 ? 1 : 0.85), v, true);
      }
    }
  }

  // Bells.
  for (const [b, s, m] of spec.bells ?? []) {
    put(wet, rate, b * bar + s * sixteenth, 3, 0.5, 0.2, (t) => bell(t, hz(m), 2.2), true);
  }

  // Drone: whole-loop tones whose loudness rises and falls a whole number of times per loop (so it loops exactly).
  for (const [m, level, cycles, ph] of spec.drone ?? []) {
    const f = hz(m);
    put(dryBus, rate, 0, loopSec, 0.5, 0.16 * level, (t) => (0.5 + 0.5 * Math.sin(TAU * cycles * (t / loopSec) + ph)) ** 1.5 * (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * 2 * f * t)), false);
  }

  if (spec.echo) circularEcho(wet, Math.round(spec.echo[0] * beat * rate), spec.echo[1], spec.echo[2]);

  const out: Stereo = [new Float32Array(n), new Float32Array(n)];
  const swell = spec.swell ?? 0;
  for (let i = 0; i < n; i++) {
    // One slow breath per loop. It is a whole sine, so the end meets the start.
    const g = 1 + swell * Math.sin(TAU * (i / n) - 1.2);
    out[0][i] = (dryBus.l[i] + wet.l[i]) * g;
    out[1][i] = (dryBus.r[i] + wet.r[i]) * g;
  }
  circularLowpass(out[0], rate, spec.lp ?? 3200);
  circularLowpass(out[1], rate, spec.lp ?? 3200);

  // Equal loudness for every bed (then the bed's own `level`).
  const rms = rmsOf(out[0], out[1]);
  const pk = peakOf(out[0], out[1]);
  if (rms > 0) {
    const k = Math.min(BED_RMS / rms, 0.95 / pk) * (spec.level ?? 1);
    for (const ch of out) for (let i = 0; i < n; i++) ch[i] *= k;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Jingles: [length in seconds, builder]. The builder adds notes to a bus; the loudness is then set (RMS 0.18, peak at most 0.8).
// ---------------------------------------------------------------------------------------------------------------

type JingleBuild = (b: Bus, rate: number) => void;
const note = (b: Bus, rate: number, at: number, len: number, pan: number, gain: number, v: Voice): void => put(b, rate, at, len, pan, gain, v, false);
const chordPad = (b: Bus, rate: number, at: number, len: number, midis: number[], gain: number, rise: number): void => {
  for (const [k, m] of midis.entries()) {
    note(b, rate, at, len, 0.3 + 0.4 * (k % 2), gain, pad(hz(m), len, rise));
  }
};

const JINGLES: Record<JingleName, [number, JingleBuild]> = {
  // Quick rising sparkle, then a bright held chord.
  win: [
    2.6,
    (b, r) => {
      [72, 76, 79, 84].forEach((m, i) => note(b, r, i * 0.1, 0.9, 0.3 + 0.13 * i, 0.3, box(hz(m))));
      for (const m of [72, 76, 79, 84]) note(b, r, 0.45, 2.0, 0.5, 0.2, box(hz(m)));
      [88, 91, 96].forEach((m, i) => note(b, r, 0.6 + i * 0.08, 1.0, 0.7 - 0.2 * i, 0.12, box(hz(m))));
      chordPad(b, r, 0.42, 2.0, [60, 64, 67], 0.12, 0.05);
    },
  ],
  // "Wah wah wah waaah": four soft brass notes going down, the last one sags and wobbles.
  fail: [
    3.0,
    (b, r) => {
      note(b, r, 0, 0.3, 0.5, 0.3, horn(r, hz(58)));
      note(b, r, 0.36, 0.3, 0.5, 0.3, horn(r, hz(57)));
      note(b, r, 0.72, 0.3, 0.5, 0.3, horn(r, hz(56)));
      note(b, r, 1.08, 1.7, 0.5, 0.3, (() => {
        const h = horn(r, hz(55), -1.4, 0.012);
        return (t) => h(t) * Math.min(1, (1.7 - t) / 0.4);
      })());
    },
  ],
  // Quiet shimmer rising to a soft chord with a bell on top: "here it is".
  reveal: [
    3.2,
    (b, r) => {
      [67, 72, 76].forEach((m, i) => note(b, r, i * 0.13, 0.8, 0.35 + 0.15 * i, 0.22, pluck(hz(m))));
      chordPad(b, r, 0.45, 2.7, [60, 64, 67, 72], 0.13, 0.25);
      note(b, r, 0.5, 2.6, 0.5, 0.28, (t) => bell(t, hz(84), 1.6));
      note(b, r, 0.5, 2.6, 0.4, 0.14, (t) => bell(t, hz(79), 2.0));
    },
  ],
  // Low stab, two clashing bells, then a dark swell: "wait, what?"
  twist: [
    2.8,
    (b, r) => {
      note(b, r, 0, 1.4, 0.5, 0.35, bass(hz(36)));
      note(b, r, 0, 1.6, 0.4, 0.24, (t) => bell(t, hz(66), 2.6));
      note(b, r, 0.02, 1.6, 0.6, 0.24, (t) => bell(t, hz(72), 2.6));
      note(b, r, 0.5, 1.8, 0.5, 0.24, (t) => bell(t, hz(63), 2.4));
      chordPad(b, r, 0.5, 2.3, [48, 51, 55], 0.14, 0.5);
    },
  ],
  // Four notes going up, the last one bends up and is left hanging.
  question: [
    1.9,
    (b, r) => {
      [72, 74, 76, 79].forEach((m, i) => note(b, r, i * 0.17, 0.7, 0.45 + 0.04 * i, 0.3, box(hz(m))));
      note(b, r, 0.7, 1.2, 0.55, 0.3, bend(r, hz(81), 2, 0.45));
    },
  ],
  // Tip-toe: soft plucks in minor, going down and back up, with a tiny tick between.
  sneak: [
    3.0,
    (b, r) => {
      [60, 63, 67, 63, 59, 62, 60, 55].forEach((m, i) => {
        note(b, r, i * 0.3, 0.5, 0.35 + 0.3 * (i % 2), 0.3, pluck(hz(m)));
        note(b, r, i * 0.3 + 0.15, 0.06, 0.5, 0.1, tick(r, 77 + i));
      });
    },
  ],
  // Three slow notes down, then a minor chord that fades.
  sad: [
    4.0,
    (b, r) => {
      [67, 63, 60].forEach((m, i) => note(b, r, i * 0.85, 2.0, 0.5, 0.3, box(hz(m))));
      chordPad(b, r, 1.7, 2.3, [48, 51, 55, 60], 0.15, 0.6);
    },
  ],
  // A tiny lullaby on a music box with a warm chord under it.
  cozy: [
    3.4,
    (b, r) => {
      [72, 76, 79, 76, 72, 67, 72].forEach((m, i) => note(b, r, i * 0.3, 1.4, 0.4 + 0.2 * (i % 2), 0.28, box(hz(m))));
      chordPad(b, r, 1.4, 2.0, [60, 64, 67], 0.12, 0.4);
    },
  ],
};

export const jingleSeconds = (name: JingleName): number => JINGLES[name][0];

const JINGLE_RMS = 0.18;

function renderJingle(name: JingleName, rate: number): Stereo {
  const [len, build] = JINGLES[name];
  const n = Math.round(len * rate);
  const bus = newBus(n);
  build(bus, rate);
  circularEcho(bus, Math.round(0.28 * rate), 0.25, 0.25); // a short room
  circularLowpass(bus.l, rate, 4500);
  circularLowpass(bus.r, rate, 4500);
  const out: Stereo = [bus.l, bus.r];
  // Equal loudness: RMS 0.18 (but the peak never goes above 0.8). Sustained jingles would otherwise be much louder than plucked ones.
  const pk = peakOf(out[0], out[1]);
  const rms = rmsOf(out[0], out[1]);
  const k = pk > 0 && rms > 0 ? Math.min(0.8 / pk, JINGLE_RMS / rms) : 0;
  const fadeN = Math.round(0.05 * rate);
  for (const ch of out) {
    for (let i = 0; i < n; i++) ch[i] *= k;
    for (let i = 0; i < fadeN; i++) ch[n - 1 - i] *= i / fadeN; // a fade so it never ends with a click
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Public: one loop of a bed, one jingle. Remembered after the first call (deterministic, so the memo is safe).
// ---------------------------------------------------------------------------------------------------------------

const BED_CACHE = new Map<string, Stereo>();
const JINGLE_CACHE = new Map<string, Stereo>();

/** One loop of a bed (bgmLoopSeconds(name) seconds, stereo). It repeats with no seam. */
export function synthBgm(name: BgmName, rate: number): Stereo {
  if (!BGM_NAMES.includes(name)) throw new Error(`Unknown bgm "${name as string}". Use one of: ${BGM_NAMES.join(', ')}`);
  const key = `${name}@${rate}`;
  let bed = BED_CACHE.get(key);
  if (!bed) BED_CACHE.set(key, (bed = renderBed(name, rate)));
  return bed;
}

/** A jingle (jingleSeconds(name) seconds, stereo, RMS about 0.18, peak at most 0.8). */
export function synthJingle(name: JingleName, rate: number): Stereo {
  if (!JINGLE_NAMES.includes(name)) throw new Error(`Unknown jingle "${name as string}". Use one of: ${JINGLE_NAMES.join(', ')}`);
  const key = `${name}@${rate}`;
  let j = JINGLE_CACHE.get(key);
  if (!j) JINGLE_CACHE.set(key, (j = renderJingle(name, rate)));
  return j;
}

/** For the Studio help and the music-sheet scene: what each bed is. */
export const BGM_INFO: Record<BgmName, string> = {
  cozy: 'soft music box, warm, slow',
  curious: 'bouncy plucks, light',
  hopeful: 'warm pad that grows, gentle plucks',
  bright: 'quick and cheerful plucks',
  sneaky: 'minor, quiet, plucked off the beat',
  tense: 'low heartbeat, cold pad, high bells',
  sad: 'slow minor music box',
  dread: 'low drone, slow swell, far bell',
};
export const bgmBpm = (name: BgmName): number => BEDS[name].bpm;
export const bgmKey = (name: BgmName): string => ((BEDS[name].minor ?? BEDS[name].chords[0].includes('m')) ? 'C minor' : 'C major');
