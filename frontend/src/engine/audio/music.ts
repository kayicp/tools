/**
 * Music beds (`bgm:`) and jingles (`jingle:`) (Round 2b, rewritten after the human's first listen: too loud, buzzy, wrong style).
 * Synthesized, stereo, deterministic. No samples, no copyright.
 * Script words:  bgm:cozy   bgm:cozy:60 (60 = percent)      jingle:win   jingle:win:80      Music NEVER stops: there is no bgm:off.
 * Style target: cute casual-game music (think a Facebook pet game): marimba, xylophone, glockenspiel, ukulele strums,
 * pizzicato bass, a light shuffle, sweet 7th chords, a small hand-written hook. Always the same few instruments, never a wall of sound.
 * Made to sit UNDER a voice on a small speaker: nothing below about 130 Hz (no bass or sub that rattles a laptop speaker),
 * a high-pass at 140 Hz, a dip around 2 kHz (where speech lives), no sustained buzzy tones, quiet by design.
 * A BED is a loop of LOOP_BARS bars, C major or C minor, 100 to 117 bpm. It repeats with no seam: every note that rings past the
 * end wraps to the start, and the echo and the filters are computed around the circle.
 * A JINGLE is a short one-shot (1.5 to 4 s) like an sfx.
 * NOBODY HAS LISTENED TO THESE YET (Claude cannot hear). Scene "music-sheet" in the Studio plays every one.
 * To add a bed: one entry in BEDS. To add a jingle: one entry in JINGLES.
 */
import { rng } from '../math';
import type { Stereo } from './ambience';
import { TAU, env, hiss } from './synth';

export const BGM_NAMES = ['cozy', 'curious', 'hopeful', 'bright', 'sneaky', 'tense', 'sad', 'dread'] as const;
export type BgmName = (typeof BGM_NAMES)[number];
export const JINGLE_NAMES = ['win', 'fail', 'reveal', 'twist', 'question', 'sneak', 'sad', 'cozy'] as const;
export type JingleName = (typeof JINGLE_NAMES)[number];
/** The bed that plays when a script names none. Music never stops. */
export const DEFAULT_BGM: BgmName = 'cozy';

export interface BgmCue {
  /** Scene seconds. The bed starts here and runs until the next cue (or the end of the video). A new bed cross-fades from the old one. */
  t: number;
  name: BgmName;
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
const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "E5" -> 76, "Bb4" -> 70. */
function midiOf(name: string): number {
  const m = /^([A-G])([b#]?)(\d)$/.exec(name);
  if (!m) throw new Error(`music.ts: bad note "${name}"`);
  return 12 * (Number(m[3]) + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

/** Chord name -> [root semitones above C, intervals]. */
const CHORDS: Record<string, [number, number[]]> = {
  C: [0, [0, 4, 7]],
  Cmaj7: [0, [0, 4, 7, 11]],
  Cm: [0, [0, 3, 7]],
  Dm7: [2, [0, 3, 7, 10]],
  Eb: [3, [0, 4, 7]],
  F: [5, [0, 4, 7]],
  Fmaj7: [5, [0, 4, 7, 11]],
  Fm: [5, [0, 3, 7]],
  G: [7, [0, 4, 7]],
  G7: [7, [0, 4, 7, 10]],
  Ab: [8, [0, 4, 7]],
  Am7: [9, [0, 3, 7, 10]],
  Bb: [10, [0, 4, 7]],
};

interface ChordNotes {
  /** Bass root, MIDI (C3 and up: nothing a small speaker cannot play). */
  bass: number;
  /** Chord tones in MIDI around C4 (root first), then the root an octave up. */
  tones: number[];
}
function chordNotes(name: string): ChordNotes {
  const c = CHORDS[name];
  if (!c) throw new Error(`music.ts: unknown chord "${name}"`);
  const [r, iv] = c;
  const base = 60 + (r >= 6 ? r - 12 : r); // keep every chord near C4
  return { bass: 48 + r, tones: [...iv.map((i) => base + i), base + 12] };
}

/** A sound buffer being built: left and right. */
interface Bus {
  l: Float32Array;
  r: Float32Array;
}
const newBus = (n: number): Bus => ({ l: new Float32Array(n), r: new Float32Array(n) });

/**
 * Adds fn(t) (t = seconds since the note start; fn is called once per sample, in order) for `len` seconds at `start` seconds.
 * With wrap, whatever runs past the end comes back at the start (and a negative start comes in from the end): that is what makes a
 * loop seamless. The first 2 ms fade in and the last 8 ms fade out, so a note that is cut off never clicks.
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
// All are plucked or struck: they die away by themselves, so nothing hums or buzzes.
// ---------------------------------------------------------------------------------------------------------------

type Voice = (t: number) => number;
/** Warm wooden bar: strong fundamental, a quick "tock" overtone. */
const marimba =
  (f: number): Voice =>
  (t) =>
    Math.sin(TAU * f * t) * Math.exp(-t * (4 + f / 300)) + 0.35 * Math.sin(TAU * 4 * f * t) * Math.exp(-t * 28) + 0.07 * Math.sin(TAU * 9.2 * f * t) * Math.exp(-t * 60);
/** Brighter, shorter. */
const xylo =
  (f: number): Voice =>
  (t) =>
    Math.sin(TAU * f * t) * Math.exp(-t * (7 + f / 200)) + 0.4 * Math.sin(TAU * 3 * f * t) * Math.exp(-t * 35) + 0.15 * Math.sin(TAU * 6 * f * t) * Math.exp(-t * 60);
/** Little metal bars: a pure ring that fades. */
const glock =
  (f: number): Voice =>
  (t) =>
    Math.sin(TAU * f * t) * Math.exp(-t * 3.5) + 0.25 * Math.sin(TAU * 2.76 * f * t) * Math.exp(-t * 9) + 0.1 * Math.sin(TAU * 5.4 * f * t) * Math.exp(-t * 16);
/** Pizzicato string: a pluck with a few overtones that die in a blink (the overtones let a small speaker hear a low note). */
const pizz =
  (f: number): Voice =>
  (t) =>
    env(t, 0.003, 6) * (Math.sin(TAU * f * t) + 0.7 * Math.sin(TAU * 2 * f * t) * Math.exp(-t * 4) + 0.3 * Math.sin(TAU * 3 * f * t) * Math.exp(-t * 8));
/** Ukulele string (Karplus-Strong: a short loop of noise that rings down). Soft, plucked, deterministic. */
const uke = (rate: number, f: number, seed: number): Voice => {
  const len = Math.max(2, Math.round(rate / f - 0.5));
  const buf = new Float32Array(len);
  const r = rng(seed);
  for (let i = 0; i < len; i++) buf[i] = r() * 2 - 1;
  for (let k = 0; k < 3; k++) for (let i = 0; i < len; i++) buf[i] = 0.5 * (buf[i] + buf[(i + 1) % len]); // dull start = mellow
  let idx = 0;
  return () => {
    const next = (idx + 1) % len;
    const o = buf[idx];
    buf[idx] = 0.9965 * 0.5 * (o + buf[next]);
    idx = next;
    return o * 2.4;
  };
};
/** Very quiet sine pad (no overtones). `len` seconds, soft in and out. */
const pad =
  (f: number, len: number, rise = 0.6): Voice =>
  (t) =>
    Math.max(0, Math.min(1, t / rise, (len - t) / rise)) * (Math.sin(TAU * f * t) + 0.12 * Math.sin(TAU * 2 * f * t));
/** A soft shaker tick. */
const tick = (rate: number, seed: number): Voice => {
  const h = hiss(rate, seed, () => 6000);
  return (t) => h(t) * env(t, 0.001, 70) * 0.5;
};
/** Wood block: a short "tok". */
const wood: Voice = (t) => Math.sin(TAU * 900 * t) * Math.exp(-t * 70);
/** A sine that slides down (or up) and wobbles a little: the cartoon "bwomp". */
const slide = (rate: number, f: number, semis: number, over: number, wobble = 0): Voice => {
  let ph = 0;
  return (t) => {
    ph += (TAU * f * 2 ** ((semis * Math.min(1, t / over)) / 12) * (1 + wobble * Math.sin(TAU * 5 * t))) / rate;
    return Math.min(1, t / 0.03) * (Math.sin(ph) + 0.15 * Math.sin(2 * ph));
  };
};

type MelVoice = 'marimba' | 'xylo' | 'glock' | 'pizz';
const melVoice = (v: MelVoice, f: number): Voice => (v === 'marimba' ? marimba(f) : v === 'xylo' ? xylo(f) : v === 'glock' ? glock(f) : pizz(f));

/** One strum: every string a few ms after the last. 'd' = down (low to high, full), 'u' = up (high to low, top three strings, softer). */
function strum(bus: Bus, rate: number, at: number, tones: number[], dir: 'd' | 'u', gain: number, seed: number, wrap: boolean): void {
  const strings = dir === 'd' ? tones : tones.slice(-3).reverse();
  strings.forEach((m, k) => put(bus, rate, at + k * 0.011, 1.1, 0.35 + 0.3 * (k / Math.max(1, strings.length - 1)), gain * (dir === 'd' ? 1 : 0.7), uke(rate, hz(m), seed + k * 13), wrap));
}

// ---------------------------------------------------------------------------------------------------------------
// Beds
// ---------------------------------------------------------------------------------------------------------------

/**
 * One bed. Patterns are 16 characters = one bar in 16ths ('.' = rest).
 *  bass: r = root, 5 = fifth, o = root an octave up.   uke: d = down strum, u = up strum.   arp: 0 1 2 = chord tone, 3 = the next one up.
 *  mel.bars: the hand-written hook, one [pattern, notes] pair per bar: each 'x' in the pattern takes the next note of the list.
 */
interface BedSpec {
  bpm: number;
  key: 'C major' | 'C minor';
  /** One chord name per bar (LOOP_BARS of them). */
  chords: string[];
  /** 0..1: how far the off-beat 16ths are pushed late (shuffle). */
  swing?: number;
  pad?: number;
  bass?: { pattern: string; level: number };
  uke?: { pattern: string; level: number };
  mel?: { voice: MelVoice; level: number; bars: [string, string][] };
  arp?: { pattern: string; level: number; voice: 'marimba' | 'glock'; octave: number };
  tick?: { pattern: string; level: number };
  wood?: { pattern: string; level: number };
  /** Single notes: [bar, step, note name]. A glockenspiel ring. */
  bells?: [number, number, string][];
  /** Notes held for the whole loop: [note name, level, swell cycles per loop, swell phase]. Used by `dread`. Never below G3 (a small speaker cannot play lower). */
  drone?: [string, number, number, number][];
  /** Echo on melody, arp and bells: delay in beats, feedback, amount. */
  echo?: [number, number, number];
  /** Low-pass cutoff in Hz (default 3200): the lower, the softer. */
  lp?: number;
  /** 0..1: how much the whole bed slowly breathes (once per loop). */
  swell?: number;
  /** Final loudness against the other beds, 0..1. Default 1. */
  level?: number;
}

const REST = '................';
const BEDS: Record<BgmName, BedSpec> = {
  // Warm and slow: off-beat ukulele chuck, plucked bass on 1 and 3, a marimba hook. Home, safe.
  cozy: {
    bpm: 100,
    key: 'C major',
    chords: ['Cmaj7', 'Am7', 'Dm7', 'G7', 'Cmaj7', 'Am7', 'Fmaj7', 'G7'],
    swing: 0.35,
    bass: { pattern: 'r.......5.......', level: 0.6 },
    uke: { pattern: '....d.u.....d.u.', level: 0.55 },
    mel: {
      voice: 'marimba',
      level: 0.7,
      bars: [
        ['x.x.x...x.......', 'E5 G5 A5 G5'],
        ['x.x...x.x.......', 'E5 C5 D5 E5'],
        ['x.x.x.x.........', 'F5 A5 G5 F5'],
        ['x...x.x.x.......', 'D5 B4 C5 D5'],
        ['x.x.x...x.......', 'E5 G5 C6 B5'],
        ['x.x...x.x.......', 'E5 C5 D5 C5'],
        ['x.x.x.x.x.......', 'A5 C6 A5 G5 F5'],
        ['x.x.x.x.x.......', 'G5 F5 D5 B4 D5'],
      ],
    },
    tick: { pattern: '..x...x...x...x.', level: 0.3 },
    echo: [0.75, 0.25, 0.22],
    lp: 3000,
    swell: 0.08,
  },
  // Bouncy and nosy: calypso strum, walking-ish pizzicato, a xylophone tune that hops.
  curious: {
    bpm: 117,
    key: 'C major',
    chords: ['C', 'Am7', 'Fmaj7', 'G7', 'C', 'Am7', 'Dm7', 'G7'],
    swing: 0.25,
    bass: { pattern: 'r...5...r...5...', level: 0.6 },
    uke: { pattern: 'd..ud.u.d..ud.u.', level: 0.5 },
    mel: {
      voice: 'xylo',
      level: 0.7,
      bars: [
        ['x..xx.x.x.......', 'G5 E5 G5 A5 G5'],
        ['x..xx.x.x.......', 'E5 C5 E5 A5 G5'],
        ['x..xx.x.x.......', 'A5 F5 A5 C6 A5'],
        ['x..xx.x.x.......', 'B5 G5 B5 D6 B5'],
        ['x..xx.x.x.......', 'G5 E5 G5 A5 C6'],
        ['x..xx.x.x.......', 'E5 C5 E5 A5 C6'],
        ['x..xx.x.x.......', 'F5 A5 F5 D5 A5'],
        ['x..xx.x.x.......', 'D5 G5 B5 D6 G5'],
      ],
    },
    tick: { pattern: '..x...x...x...x.', level: 0.3 },
    echo: [0.75, 0.25, 0.2],
    lp: 3300,
    swell: 0.06,
  },
  // Sunny and rising: glockenspiel tune over a gentle strum and a soft arpeggio.
  hopeful: {
    bpm: 108,
    key: 'C major',
    chords: ['C', 'G', 'Am7', 'Fmaj7', 'C', 'G', 'Fmaj7', 'G7'],
    swing: 0.2,
    pad: 0.5,
    bass: { pattern: 'r.......r.....5.', level: 0.55 },
    uke: { pattern: 'd...d.u.d...d.u.', level: 0.45 },
    arp: { pattern: '0.1.2.3.2.1.2.1.', level: 0.4, voice: 'marimba', octave: 0 },
    mel: {
      voice: 'glock',
      level: 0.75,
      bars: [
        ['x.....x.x.......', 'E5 G5 C6'],
        ['x.....x.x.......', 'B5 D6 B5'],
        ['x.....x.x.x.....', 'E6 C6 A5 C6'],
        ['x.....x.x.......', 'A5 C6 E6'],
        ['x.x.x...x.......', 'G5 C6 E6 C6'],
        ['x.x.x...x.......', 'D6 B5 G5 B5'],
        ['x.x.x...x.......', 'A5 C6 A5 F5'],
        ['x.x.x...x.......', 'D6 B5 G5 D5'],
      ],
    },
    echo: [0.75, 0.3, 0.28],
    lp: 3200,
    swell: 0.18,
  },
  // Quick and cheerful: oom-pah bass and strum, a xylophone riff, a shaker.
  bright: {
    bpm: 117,
    key: 'C major',
    chords: ['C', 'F', 'C', 'G7', 'C', 'F', 'G7', 'C'],
    swing: 0.15,
    bass: { pattern: 'r.....5.r.....5.', level: 0.6 },
    uke: { pattern: '....d.u.....d.u.', level: 0.55 },
    mel: {
      voice: 'xylo',
      level: 0.7,
      bars: [
        ['x.xx.x.x........', 'G5 E5 G5 A5 G5'],
        ['x.xx.x.x........', 'A5 F5 A5 C6 A5'],
        ['x.xx.x.x........', 'G5 E5 G5 C6 G5'],
        ['x.xx.x.x........', 'B5 G5 B5 D6 B5'],
        ['x.xx.x.x........', 'C6 G5 E5 G5 C6'],
        ['x.xx.x.x........', 'C6 A5 F5 A5 C6'],
        ['x.xx.x.x........', 'D6 B5 G5 B5 D6'],
        ['x.x.x.x.x.......', 'E5 D5 C5 B4 C5'],
      ],
    },
    tick: { pattern: 'x.x.x.x.x.x.x.x.', level: 0.3 },
    echo: [0.5, 0.2, 0.18],
    lp: 3100,
    swell: 0.05,
  },
  // Tiptoe: pizzicato notes with gaps, wood-block ticks, almost no strum.
  sneaky: {
    bpm: 108,
    key: 'C minor',
    chords: ['Cm', 'Cm', 'Ab', 'G7', 'Cm', 'Fm', 'G7', 'Cm'],
    swing: 0.2,
    bass: { pattern: '..r...5...r...5.', level: 0.6 },
    wood: { pattern: '....x.......x...', level: 0.4 },
    mel: {
      voice: 'pizz',
      level: 0.75,
      bars: [
        ['x.....x.x.......', 'C5 Eb5 C5'],
        ['x.....x.x.......', 'G4 Bb4 G4'],
        ['x.....x.x.......', 'C5 Eb5 C5'],
        ['x...x.x.x.......', 'B4 D5 F5 D5'],
        ['x.....x.x.......', 'C5 Eb5 G5'],
        ['x.....x.x.......', 'Ab4 C5 Ab4'],
        ['x...x.x.x.......', 'B4 D5 F5 D5'],
        ['x.x.x.....x.....', 'C5 B4 Bb4 G4'],
      ],
    },
    tick: { pattern: '..x.....x.......', level: 0.2 },
    echo: [0.75, 0.3, 0.25],
    lp: 2600,
    swell: 0.1,
    level: 0.85,
  },
  // Something is about to happen: a steady marimba ostinato, wood ticks, a few high bells, a minor pad.
  tense: {
    bpm: 100,
    key: 'C minor',
    chords: ['Cm', 'Cm', 'Ab', 'Ab', 'Fm', 'G7', 'Cm', 'G7'],
    swing: 0,
    pad: 0.5,
    bass: { pattern: 'r.......r.......', level: 0.5 },
    arp: { pattern: '0.1.0.1.0.1.0.1.', level: 0.45, voice: 'marimba', octave: 0 },
    wood: { pattern: 'x.......x.......', level: 0.3 },
    mel: {
      voice: 'glock',
      level: 0.6,
      bars: [
        [REST, ''],
        ['x.......x.......', 'G5 Eb5'],
        [REST, ''],
        ['x.......x.......', 'Eb5 C5'],
        [REST, ''],
        ['x.......x.......', 'D5 B4'],
        [REST, ''],
        ['x.......x.......', 'B4 D5'],
      ],
    },
    echo: [0.75, 0.35, 0.3],
    lp: 2500,
    swell: 0.2,
    level: 0.85,
  },
  // Slow music box over a soft strum.
  sad: {
    bpm: 100,
    key: 'C minor',
    chords: ['Cm', 'Ab', 'Eb', 'Bb', 'Cm', 'Fm', 'Ab', 'G7'],
    swing: 0,
    pad: 0.45,
    bass: { pattern: 'r...............', level: 0.45 },
    uke: { pattern: 'd...............', level: 0.4 },
    arp: { pattern: '0...1...2...1...', level: 0.4, voice: 'glock', octave: 0 },
    mel: {
      voice: 'marimba',
      level: 0.7,
      bars: [
        ['x.......x...x...', 'G5 Eb5 D5'],
        ['x.......x...x...', 'Eb5 C5 Eb5'],
        ['x.......x...x...', 'G5 Bb5 G5'],
        ['x.......x...x...', 'F5 D5 F5'],
        ['x.......x...x...', 'G5 Eb5 C5'],
        ['x.......x...x...', 'Ab5 F5 C5'],
        ['x.......x...x...', 'Eb5 Ab5 C6'],
        ['x.......x...x...', 'D6 B5 G5'],
      ],
    },
    echo: [1.5, 0.3, 0.3],
    lp: 2700,
    swell: 0.15,
    level: 0.9,
  },
  // Not scary, just wrong: a low held C and G, a creeping marimba, a far bell.
  dread: {
    bpm: 108,
    key: 'C minor',
    chords: ['Cm', 'Cm', 'Cm', 'Cm', 'Cm', 'Cm', 'Cm', 'Cm'],
    swing: 0,
    drone: [
      ['G3', 0.9, 1, 0],
      ['C4', 0.6, 2, 1],
      ['Eb4', 0.3, 1, 2],
    ],
    mel: {
      voice: 'marimba',
      level: 0.55,
      bars: [
        [REST, ''],
        ['x.......x.......', 'C5 Db5'],
        [REST, ''],
        ['x.......x.......', 'Eb5 D5'],
        [REST, ''],
        ['x.......x.......', 'Db5 C5'],
        [REST, ''],
        ['x...x...x.......', 'G4 Ab4 G4'],
      ],
    },
    bells: [
      [0, 0, 'G5'],
      [4, 0, 'Eb5'],
    ],
    echo: [1.5, 0.4, 0.4],
    lp: 2200,
    swell: 0.25,
    level: 0.8,
  },
};

/** Seconds of one loop of a bed. */
export const bgmLoopSeconds = (name: BgmName): number => (LOOP_BARS * 4 * 60) / BEDS[name].bpm;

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

/** Two one-pole high-passes in a row (12 dB per octave): takes out what a small speaker can only rattle. */
function circularHighpass(a: Float32Array, rate: number, cutoff: number): void {
  for (let rep = 0; rep < 2; rep++) {
    const low = a.slice();
    circularLowpass(low, rate, cutoff);
    for (let i = 0; i < a.length; i++) a[i] -= low[i];
  }
}

/** Peaking EQ (RBJ cookbook) run around the circle. dB < 0 = a dip. */
function circularPeak(a: Float32Array, rate: number, freq: number, dB: number, q: number): void {
  const A = 10 ** (dB / 40);
  const w = (TAU * freq) / rate;
  const al = Math.sin(w) / (2 * q);
  const a0 = 1 + al / A;
  const b0 = (1 + al * A) / a0;
  const b1 = (-2 * Math.cos(w)) / a0;
  const b2 = (1 - al * A) / a0;
  const a1 = b1;
  const a2 = (1 - al / A) / a0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < a.length; i++) {
      const x = a[i];
      const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      if (pass === 1) a[i] = y;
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

/** Loudness of every bed: RMS 0.09 (about -21 dBFS), but never a peak above 0.9. The mixer then multiplies by the music volume (default 0.25). */
const BED_RMS = 0.09;

/** The notes of a bed's hook: [bar][step] = MIDI or 0. Throws if a pattern and its note list do not match (so a typo is found at once). */
function hook(spec: BedSpec): number[][] {
  const out: number[][] = [];
  const bars = spec.mel?.bars ?? [];
  for (let b = 0; b < LOOP_BARS; b++) {
    const [pat, list] = bars[b] ?? [REST, ''];
    const notes = list.split(' ').filter(Boolean);
    const row = new Array<number>(16).fill(0);
    let k = 0;
    for (let s = 0; s < 16; s++) {
      if (pat[s] !== 'x') continue;
      if (k >= notes.length) throw new Error(`music.ts: bar ${b + 1} has more x than notes ("${pat}" / "${list}")`);
      row[s] = midiOf(notes[k++]);
    }
    if (k !== notes.length) throw new Error(`music.ts: bar ${b + 1} has more notes than x ("${pat}" / "${list}")`);
    out.push(row);
  }
  return out;
}

function renderBed(name: BgmName, rate: number): Stereo {
  const spec = BEDS[name];
  const beat = 60 / spec.bpm;
  const bar = beat * 4;
  const sixteenth = beat / 4;
  const n = Math.round(LOOP_BARS * bar * rate);
  const loopSec = n / rate;
  const dryBus = newBus(n);
  const wet = newBus(n);
  const rnd = rng(900 + BGM_NAMES.indexOf(name));
  const melody = hook(spec);
  const swing = spec.swing ?? 0;
  /** Time of 16th `s` in bar `b`: the second half of every beat is pushed late (shuffle). */
  const at = (b: number, s: number): number => b * bar + (s + (s % 4 >= 2 ? swing * 0.67 : 0)) * sixteenth;

  for (let b = 0; b < LOOP_BARS; b++) {
    const chord = chordNotes(spec.chords[b]);

    // Soft sine pad, three tones, a little apart left and right.
    if (spec.pad) {
      for (const [k, m] of chord.tones.slice(0, 3).entries()) {
        const f = hz(m);
        const len = bar + 0.8;
        put(dryBus, rate, b * bar - 0.4, len, 0.25 + 0.05 * k, 0.07 * spec.pad, pad(f * 0.999, len), true);
        put(dryBus, rate, b * bar - 0.4, len, 0.75 - 0.05 * k, 0.07 * spec.pad, pad(f * 1.001, len), true);
      }
    }

    // Plucked bass.
    if (spec.bass) {
      for (let s = 0; s < 16; s++) {
        const ch = spec.bass.pattern[s];
        if (ch === '.') continue;
        const m = chord.bass + (ch === '5' ? 7 : ch === 'o' ? 12 : 0);
        put(dryBus, rate, at(b, s), 0.9, 0.5, 0.3 * spec.bass.level, pizz(hz(m)), true);
      }
    }

    // Ukulele strums.
    if (spec.uke) {
      for (let s = 0; s < 16; s++) {
        const ch = spec.uke.pattern[s];
        if (ch !== 'd' && ch !== 'u') continue;
        strum(dryBus, rate, at(b, s), chord.tones.slice(0, 4), ch, 0.09 * spec.uke.level * (s % 8 === 0 ? 1.1 : 1), 1000 + b * 200 + s * 7, true);
      }
    }

    // Shaker and wood block.
    if (spec.tick) {
      for (let s = 0; s < 16; s++) {
        if (spec.tick.pattern[s] === '.') continue;
        put(dryBus, rate, at(b, s), 0.08, 0.5 + 0.2 * (s % 8 === 0 ? 0 : s % 2 ? 1 : -1), 0.25 * spec.tick.level, tick(rate, 700 + b * 16 + s), true);
      }
    }
    if (spec.wood) {
      for (let s = 0; s < 16; s++) {
        if (spec.wood.pattern[s] === '.') continue;
        put(dryBus, rate, at(b, s), 0.08, 0.5, 0.2 * spec.wood.level, wood, true);
      }
    }

    // Arpeggio.
    if (spec.arp) {
      for (let s = 0; s < 16; s++) {
        const ch = spec.arp.pattern[s];
        if (ch === '.') continue;
        const m = chord.tones[Math.min(Number(ch), chord.tones.length - 1)] + spec.arp.octave + 12;
        const acc = s % 4 === 0 ? 1 : 0.75;
        const v = spec.arp.voice === 'glock' ? glock(hz(m)) : marimba(hz(m));
        put(wet, rate, at(b, s), 1.2, s % 2 === 0 ? 0.38 : 0.62, 0.14 * spec.arp.level * acc * (0.92 + 0.16 * rnd()), v, true);
      }
    }

    // The hook.
    if (spec.mel) {
      for (let s = 0; s < 16; s++) {
        const m = melody[b][s];
        if (!m) continue;
        put(wet, rate, at(b, s), 1.2, 0.5, 0.26 * spec.mel.level * (s % 4 === 0 ? 1 : 0.85), melVoice(spec.mel.voice, hz(m)), true);
      }
    }
  }

  for (const [b, s, nm] of spec.bells ?? []) put(wet, rate, at(b, s), 2.5, 0.5, 0.12, glock(hz(midiOf(nm))), true);

  // Drone: whole-loop tones whose loudness rises and falls a whole number of times per loop (so it loops exactly).
  for (const [nm, level, cycles, ph] of spec.drone ?? []) {
    const f = hz(midiOf(nm));
    put(dryBus, rate, 0, loopSec, 0.5, 0.1 * level, (t) => (0.5 + 0.5 * Math.sin(TAU * cycles * (t / loopSec) + ph)) ** 1.5 * (Math.sin(TAU * f * t) + 0.2 * Math.sin(TAU * 2 * f * t)), false);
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
  for (const ch of out) {
    circularHighpass(ch, rate, 140); // nothing a laptop speaker can only rattle
    circularPeak(ch, rate, 2000, -7, 0.6); // room for the voice (speech lives at 1 to 4 kHz)
    circularLowpass(ch, rate, spec.lp ?? 3200);
  }

  // Equal loudness for every bed (then the bed's own `level`).
  const rms = rmsOf(out[0], out[1]);
  const pk = peakOf(out[0], out[1]);
  if (rms > 0) {
    const k = Math.min(BED_RMS / rms, 0.9 / pk) * (spec.level ?? 1);
    for (const ch of out) for (let i = 0; i < n; i++) ch[i] *= k;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Jingles: [length in seconds, builder]. The builder adds notes to a bus; the loudness is then set (RMS 0.12, peak at most 0.8).
// ---------------------------------------------------------------------------------------------------------------

type JingleBuild = (b: Bus, rate: number) => void;
const note = (b: Bus, rate: number, at: number, len: number, pan: number, gain: number, v: Voice): void => put(b, rate, at, len, pan, gain, v, false);
const chordPad = (b: Bus, rate: number, at: number, len: number, names: string[], gain: number, rise: number): void => {
  names.forEach((nm, k) => note(b, rate, at, len, 0.3 + 0.4 * (k % 2), gain, pad(hz(midiOf(nm)), len, rise)));
};
const run = (b: Bus, rate: number, at: number, gap: number, names: string[], voice: MelVoice, gain: number, len = 1): void =>
  names.forEach((nm, i) => note(b, rate, at + i * gap, len, 0.35 + 0.1 * (i % 4), gain, melVoice(voice, hz(midiOf(nm)))));

const JINGLES: Record<JingleName, [number, JingleBuild]> = {
  // Quick rising xylophone, a happy strum and a sparkle on top.
  win: [
    2.4,
    (b, r) => {
      run(b, r, 0, 0.09, ['C5', 'E5', 'G5', 'C6'], 'xylo', 0.34);
      strum(b, r, 0.4, chordNotes('C').tones, 'd', 0.14, 30, false);
      run(b, r, 0.45, 0.07, ['E6', 'G6', 'C7'], 'glock', 0.12);
      note(b, r, 0.4, 1.0, 0.5, 0.3, glock(hz(midiOf('C6'))));
    },
  ],
  // "Wah wah wah waaah" with soft marimba steps down, then a sagging bwomp.
  fail: [
    2.8,
    (b, r) => {
      run(b, r, 0, 0.34, ['Bb4', 'A4', 'Ab4'], 'marimba', 0.4, 0.5);
      note(b, r, 1.08, 1.5, 0.5, 0.3, slide(r, hz(midiOf('G4')), -2.5, 1.1, 0.01));
      note(b, r, 1.08, 1.5, 0.5, 0.18, pizz(hz(midiOf('G3'))));
    },
  ],
  // A shimmer rising to a strum and a bell: "here it is".
  reveal: [
    3.0,
    (b, r) => {
      run(b, r, 0, 0.12, ['G5', 'C6', 'E6'], 'glock', 0.26, 0.8);
      strum(b, r, 0.5, chordNotes('C').tones, 'd', 0.14, 50, false);
      note(b, r, 0.5, 2.4, 0.5, 0.3, glock(hz(midiOf('C6'))));
      note(b, r, 0.5, 2.4, 0.4, 0.15, glock(hz(midiOf('G6'))));
      chordPad(b, r, 0.4, 2.4, ['C4', 'E4', 'G4'], 0.06, 0.3);
    },
  ],
  // A wrong note on a bell, a low pizzicato, a minor strum: "wait, what?"
  twist: [
    2.6,
    (b, r) => {
      note(b, r, 0, 1.4, 0.4, 0.3, glock(hz(midiOf('F#5'))));
      note(b, r, 0.02, 1.4, 0.6, 0.3, glock(hz(midiOf('C5'))));
      note(b, r, 0, 1.0, 0.5, 0.35, pizz(hz(midiOf('C3'))));
      note(b, r, 0.55, 1.4, 0.5, 0.25, glock(hz(midiOf('Eb5'))));
      strum(b, r, 0.55, chordNotes('Cm').tones, 'd', 0.12, 70, false);
      chordPad(b, r, 0.5, 2.0, ['C4', 'Eb4', 'G4'], 0.06, 0.5);
    },
  ],
  // Four notes going up, the last one bends up and hangs.
  question: [
    1.8,
    (b, r) => {
      run(b, r, 0, 0.16, ['C5', 'D5', 'E5', 'G5'], 'marimba', 0.38, 0.6);
      note(b, r, 0.66, 1.1, 0.55, 0.3, slide(r, hz(midiOf('A5')), 2, 0.4));
    },
  ],
  // Tiptoe: soft plucks with wood ticks between.
  sneak: [
    2.8,
    (b, r) => {
      ['C4', 'Eb4', 'G4', 'Eb4', 'B3', 'D4', 'C4', 'G3'].forEach((nm, i) => {
        note(b, r, i * 0.3, 0.5, 0.35 + 0.3 * (i % 2), 0.4, pizz(hz(midiOf(nm)) * 2));
        note(b, r, i * 0.3 + 0.15, 0.08, 0.5, 0.1, wood);
      });
    },
  ],
  // Three slow bars falling, then a soft minor strum.
  sad: [
    3.8,
    (b, r) => {
      run(b, r, 0, 0.85, ['G5', 'Eb5', 'C5'], 'marimba', 0.4, 1.6);
      strum(b, r, 1.7, chordNotes('Cm').tones, 'd', 0.1, 90, false);
      chordPad(b, r, 1.7, 2.0, ['C4', 'Eb4', 'G4'], 0.06, 0.6);
    },
  ],
  // A tiny lullaby on the marimba and a happy strum at the end.
  cozy: [
    3.2,
    (b, r) => {
      run(b, r, 0, 0.3, ['C5', 'E5', 'G5', 'E5', 'C5', 'G4', 'C5'], 'marimba', 0.36, 1.2);
      strum(b, r, 2.0, chordNotes('Cmaj7').tones, 'd', 0.12, 110, false);
      note(b, r, 2.0, 1.0, 0.5, 0.2, glock(hz(midiOf('E6'))));
    },
  ],
};

export const jingleSeconds = (name: JingleName): number => JINGLES[name][0];

const JINGLE_RMS = 0.12;

function renderJingle(name: JingleName, rate: number): Stereo {
  const [len, build] = JINGLES[name];
  const n = Math.round(len * rate);
  const bus = newBus(n);
  build(bus, rate);
  circularEcho(bus, Math.round(0.24 * rate), 0.2, 0.2); // a short room
  const out: Stereo = [bus.l, bus.r];
  for (const ch of out) {
    circularHighpass(ch, rate, 140);
    circularPeak(ch, rate, 2000, -5, 0.6);
    circularLowpass(ch, rate, 4500);
  }
  // Equal loudness: RMS 0.12 (but the peak never goes above 0.8).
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

/** A jingle (jingleSeconds(name) seconds, stereo, RMS about 0.12, peak at most 0.8). */
export function synthJingle(name: JingleName, rate: number): Stereo {
  if (!JINGLE_NAMES.includes(name)) throw new Error(`Unknown jingle "${name as string}". Use one of: ${JINGLE_NAMES.join(', ')}`);
  const key = `${name}@${rate}`;
  let j = JINGLE_CACHE.get(key);
  if (!j) JINGLE_CACHE.set(key, (j = renderJingle(name, rate)));
  return j;
}

/** For the music-sheet scene: what each bed is. */
export const BGM_INFO: Record<BgmName, string> = {
  cozy: 'warm, slow, safe: ukulele chuck + marimba',
  curious: 'bouncy, nosy: xylophone + calypso strum',
  hopeful: 'sunny, rising: glockenspiel + strum',
  bright: 'quick, cheerful: oom-pah + xylophone',
  sneaky: 'tiptoe: pizzicato + wood ticks',
  tense: 'something is coming: ostinato + bells',
  sad: 'slow, soft, minor: music box',
  dread: 'wrong, quiet: low hum + creeping marimba',
};
export const bgmBpm = (name: BgmName): number => BEDS[name].bpm;
export const bgmKey = (name: BgmName): string => BEDS[name].key;
