/**
 * Sound kit 2 (T14): 41 more synthesized sounds. Generic, no story. Same rules as sfx.ts:
 * deterministic, no audio files. Add a sound: add its name to SFX2_NAMES and a recipe to RECIPES2.
 * Every recipe goes through P(peak, ...), which scales the finished sound so its loudest sample is `peak`
 * (so loudness is decided in one place, not by guesswork inside each recipe). Sustained tones (honk, slide, alarm, power-up) get a LOWER peak than clicks because they sound louder at the same peak: this balance is a guess until someone listens.
 * NOBODY HAS LISTENED TO THESE YET: scene "sound-sheet" in the Studio plays them one by one.
 */
import { TAU, air, bell, chip, env, gate, harm, hiss, render, sweep } from './synth';

export const SFX2_NAMES = [
  // glides and gags
  'slide-up', 'slide-down', 'squeak', 'honk', 'rimshot', 'fail', 'win',
  // hits
  'bonk', 'splat', 'smack', 'crash', 'slam', 'knock', 'creak',
  // small machines
  'tick', 'tock', 'alarm', 'camera-click', 'zip', 'blip', 'laser', 'power-up', 'power-down', 'typing', 'notify',
  // water and pops
  'bubble', 'drip', 'gulp', 'pop-high', 'pop-low', 'pop-double',
  // magic and bells
  'magic-up', 'magic-down', 'bell',
  // feet and air
  'step-soft', 'step-hard', 'step-grass', 'whoosh-low', 'whoosh-fast', 'whoosh-up', 'whoosh-down',
] as const;
export type Sfx2Name = (typeof SFX2_NAMES)[number];

type Recipe = (rate: number) => Float32Array;

/** Scale the finished sound so its loudest sample is `peak`. */
const P =
  (peak: number, f: Recipe): Recipe =>
  (rate) => {
    const b = f(rate);
    let m = 0;
    for (let i = 0; i < b.length; i++) m = Math.max(m, Math.abs(b[i]));
    if (m > 0) {
      const k = peak / m;
      for (let i = 0; i < b.length; i++) b[i] *= k;
    }
    return b;
  };

const smooth = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));

/** Harmonic tone whose pitch moves (phase is accumulated). */
const harmSweep = (rate: number, freq: (t: number) => number, amps: number[]): ((t: number) => number) => {
  let ph = 0;
  return (t) => {
    ph += (TAU * freq(t)) / rate;
    let s = 0;
    for (let k = 0; k < amps.length; k++) s += amps[k] * Math.sin((k + 1) * ph);
    return s;
  };
};

/** Retro square-ish tone whose pitch moves. */
const chipSweep = (rate: number, freq: (t: number) => number, hard = 4): ((t: number) => number) => {
  let ph = 0;
  return (t) => {
    ph += (TAU * freq(t)) / rate;
    return Math.tanh(hard * Math.sin(ph));
  };
};

/** A note with a short attack and release inside [at, at + len); `decay` > 0 makes it fade while held. */
const note = (t: number, at: number, len: number, decay = 0): number => {
  const x = t - at;
  return x < 0 || x > len ? 0 : Math.min(1, x / 0.01, (len - x) / 0.04) * Math.exp(-x * decay);
};

const SAW = [1, 1 / 2, 1 / 3, 1 / 4, 1 / 5, 1 / 6, 1 / 7, 1 / 8];

export const RECIPES2: Record<Sfx2Name, Recipe> = {
  // ---------- glides and gags ----------
  'slide-up': P(0.4, (r) => {
    const s = sweep(r, (t) => (500 + 1500 * smooth(t / 0.7)) * (1 + 0.012 * Math.sin(TAU * 6 * t)));
    const b = air(r, 101, () => 3000);
    return render(r, 0.8, (t) => (0.8 * s(t) + 0.15 * b(t)) * Math.min(1, t / 0.04) * (t < 0.7 ? 1 : Math.exp(-(t - 0.7) * 30)));
  }),
  'slide-down': P(0.4, (r) => {
    const s = sweep(r, (t) => (2000 - 1500 * smooth(t / 0.7)) * (1 + 0.012 * Math.sin(TAU * 6 * t)));
    const b = air(r, 103, () => 3000);
    return render(r, 0.8, (t) => (0.8 * s(t) + 0.15 * b(t)) * Math.min(1, t / 0.04) * (t < 0.7 ? 1 : Math.exp(-(t - 0.7) * 30)));
  }),
  squeak: P(0.4, (r) => {
    const s = sweep(r, (t) => (900 + 1200 * Math.min(1, t / 0.09) - 300 * clamp01((t - 0.09) / 0.13)) * (1 + 0.02 * Math.sin(TAU * 30 * t)));
    return render(r, 0.22, (t) => Math.tanh(1.8 * s(t)) * Math.sqrt(Math.sin((Math.PI * t) / 0.22)));
  }),
  honk: P(0.45, (r) => {
    const h = harmSweep(r, (t) => 340 - 30 * Math.min(1, t / 0.1), [1, 0, 0.6, 0, 0.4, 0, 0.25, 0, 0.15]);
    return render(r, 0.4, (t) => h(t) * gate(t, 0, 0.36, 0.012));
  }),
  rimshot: P(0.8, (r) => {
    const h = hiss(r, 107, () => 1500);
    const h2 = hiss(r, 109, () => 5000);
    const s = sweep(r, () => 200);
    const hit = (t: number): number => env(t, 0.001, 28) + env(t - 0.2, 0.001, 28);
    return render(r, 1.3, (t) => 0.9 * h(t) * hit(t) + 0.5 * s(t) * hit(t) + 0.7 * h2(t) * env(t - 0.42, 0.002, 5));
  }),
  fail: P(0.45, (r) => {
    // Sad trombone: three short notes stepping down, then a long one that sags and wobbles.
    const notes: [number, number, number][] = [[0, 0.32, 311], [0.34, 0.32, 294], [0.68, 0.32, 277], [1.02, 0.6, 262]];
    const noteAt = (t: number): [number, number, number] => notes.filter((n) => t >= n[0]).pop() ?? notes[0];
    const f = (t: number): number => {
      const [at, , hz] = noteAt(t);
      const x = t - at;
      return at > 1 ? hz * (1 - 0.12 * clamp01((x - 0.2) / 0.35)) * (1 + 0.02 * Math.sin(TAU * 6 * x)) : hz;
    };
    const saw = harmSweep(r, f, SAW);
    const dark = sweep(r, f);
    return render(r, 1.65, (t) => {
      const [at, len] = noteAt(t);
      const x = t - at;
      const bright = 0.25 + 0.75 * Math.sin((Math.PI * Math.min(x, len)) / len) ** 2;
      const amp = at > 1 ? note(t, at, len, 1.5) : note(t, at, len);
      return amp * (dark(t) * (1 - bright) + 0.5 * saw(t) * bright);
    });
  }),
  win: P(0.6, (r) =>
    render(r, 1.3, (t) => {
      const tone = (at: number, f: number, len: number, decay: number): number => note(t, at, len, decay) * harm(f, t, [1, 0.3, 0.12]);
      return (
        tone(0, 523, 0.13, 0) + tone(0.12, 659, 0.13, 0) + tone(0.24, 784, 0.13, 0) +
        0.6 * (tone(0.36, 784, 0.9, 2) + tone(0.36, 1047, 0.9, 2) + tone(0.36, 1319, 0.9, 2))
      );
    }),
  ),

  // ---------- hits ----------
  bonk: P(0.8, (r) => {
    const s = sweep(r, (t) => 215 + 115 * Math.exp(-t * 40));
    const s2 = sweep(r, () => 760);
    const n = hiss(r, 111, () => 1500);
    return render(r, 0.3, (t) => s(t) * env(t, 0.002, 22) + 0.3 * s2(t) * env(t, 0.002, 35) + 0.4 * n(t) * env(t, 0.001, 150));
  }),
  splat: P(0.8, (r) => {
    const a = air(r, 113, (t) => 1500 * Math.exp(-t * 9) + 250);
    const s = sweep(r, (t) => 50 + 60 * Math.exp(-t * 30));
    return render(r, 0.4, (t) => 1.6 * a(t) * (0.6 + 0.4 * Math.sin(TAU * 35 * t)) * env(t, 0.004, 9) + 0.6 * s(t) * env(t, 0.002, 18));
  }),
  smack: P(0.8, (r) => {
    const h = hiss(r, 115, () => 1800);
    const s = sweep(r, (t) => 110 + 110 * Math.exp(-t * 40));
    return render(r, 0.14, (t) => h(t) * env(t, 0.001, 60) + 0.5 * s(t) * env(t, 0.001, 50));
  }),
  crash: P(0.8, (r) => {
    const h = hiss(r, 117, () => 1500);
    const parts = [3150, 4410, 5230, 6870, 8120];
    return render(r, 1.3, (t) => 0.8 * h(t) * env(t, 0.002, 3.5) + parts.reduce((sum, f, i) => sum + 0.12 * Math.sin(TAU * f * t) * env(t, 0.002, 4 + i), 0));
  }),
  slam: P(0.9, (r) => {
    const s = sweep(r, (t) => 38 + 55 * Math.exp(-t * 18));
    const a = air(r, 119, () => 350);
    const h = hiss(r, 121, () => 2000);
    return render(r, 0.7, (t) => s(t) * env(t, 0.002, 7) + 1.2 * a(t) * env(t, 0.002, 12) + 0.5 * h(t) * env(t, 0.001, 80));
  }),
  knock: P(0.75, (r) => {
    const s = sweep(r, () => 210);
    const h = hiss(r, 123, () => 1200);
    const tap = (t: number): number => env(t, 0.001, 45) + env(t - 0.17, 0.001, 45);
    return render(r, 0.45, (t) => s(t) * tap(t) + 0.4 * h(t) * (env(t, 0.0005, 200) + env(t - 0.17, 0.0005, 200)));
  }),
  creak: P(0.5, (r) => {
    const f = (t: number): number => 150 + 50 * Math.sin(TAU * 2.1 * t) + 30 * Math.sin(TAU * 5.3 * t + 1) + 60 * t;
    const saw = harmSweep(r, f, [1, 0.5, 0.33, 0.25, 0.2, 0.16, 0.14, 0.12, 0.1, 0.09]);
    const n = air(r, 125, () => 1500);
    return render(r, 1.0, (t) => {
      const am = 0.5 + 0.5 * Math.sin(TAU * 14 * t + 2 * Math.sin(TAU * 3 * t));
      return (0.35 * saw(t) * am + 0.1 * n(t)) * Math.min(1, t / 0.05) * Math.min(1, (1 - t) / 0.15);
    });
  }),

  // ---------- small machines ----------
  tick: P(0.5, (r) => {
    const h = hiss(r, 127, () => 2500);
    return render(r, 0.06, (t) => 0.7 * Math.sin(TAU * 2200 * t) * env(t, 0.0005, 90) + 0.3 * h(t) * env(t, 0.0005, 200));
  }),
  tock: P(0.5, (r) => {
    const h = hiss(r, 129, () => 1500);
    return render(r, 0.07, (t) => 0.7 * Math.sin(TAU * 1500 * t) * env(t, 0.0005, 70) + 0.3 * h(t) * env(t, 0.0005, 200));
  }),
  alarm: P(0.4, (r) => render(r, 0.95, (t) => chip(1800, t, 3) * gate(t % 0.15, 0, 0.09, 0.004) * (t < 0.9 ? 1 : 0))),
  'camera-click': P(0.7, (r) => {
    const h = hiss(r, 131, () => 2500);
    return render(r, 0.2, (t) =>
      0.8 * h(t) * env(t, 0.0005, 150) + 0.4 * Math.sin(TAU * 1400 * t) * env(t, 0.0005, 120) +
      0.6 * h(t) * env(t - 0.055, 0.0005, 110) + 0.3 * Math.sin(TAU * 900 * t) * env(t - 0.055, 0.0005, 100),
    );
  }),
  zip: P(0.6, (r) => {
    const h = hiss(r, 133, (t) => 1500 + 5000 * (t / 0.5));
    let ph = 0;
    return render(r, 0.5, (t) => {
      ph += (TAU * (70 + 80 * (t / 0.5))) / r;
      return 1.2 * h(t) * Math.max(0, Math.sin(ph)) ** 3 * gate(t, 0, 0.5, 0.03);
    });
  }),
  blip: P(0.35, (r) => render(r, 0.09, (t) => chip(1300, t, 3) * (1 - t / 0.09))),
  laser: P(0.45, (r) => {
    const s = sweep(r, (t) => 3000 * Math.exp(-t * 9) + 200);
    return render(r, 0.3, (t) => Math.tanh(2.5 * s(t)) * env(t, 0.002, 6));
  }),
  'power-up': P(0.35, (r) => {
    const notes = [262, 330, 392, 523, 659, 784];
    const s = chipSweep(r, (t) => notes[Math.min(5, Math.floor(t / 0.07))]);
    return render(r, 0.6, (t) => {
      const i = Math.min(5, Math.floor(t / 0.07));
      const x = t - i * 0.07;
      return s(t) * (i < 5 ? Math.min(1, x / 0.004) * (1 - 0.3 * (x / 0.07)) : Math.exp(-x * 7));
    });
  }),
  'power-down': P(0.35, (r) => {
    const notes = [784, 659, 523, 392, 262, 196];
    const s = chipSweep(r, (t) => notes[Math.min(5, Math.floor(t / 0.08))] * (1 - 0.15 * ((t % 0.08) / 0.08)));
    return render(r, 0.7, (t) => {
      const i = Math.min(5, Math.floor(t / 0.08));
      const x = t - i * 0.08;
      return s(t) * (i < 5 ? Math.min(1, x / 0.004) * (1 - 0.3 * (x / 0.08)) : Math.exp(-x * 5));
    });
  }),
  typing: P(0.5, (r) => {
    const keys = [0.02, 0.13, 0.2, 0.34, 0.43, 0.52];
    const h = hiss(r, 135, () => 1200);
    return render(r, 0.6, (t) =>
      keys.reduce((sum, k, i) => sum + 0.7 * h(t) * env(t - k, 0.0005, 110) * (i % 2 ? 0.8 : 1) + 0.25 * Math.sin(TAU * (900 + 150 * (i % 3)) * t) * env(t - k, 0.0005, 150), 0),
    );
  }),
  notify: P(0.5, (r) => render(r, 0.9, (t) => 0.5 * bell(t, 880, 6) + 0.5 * bell(t - 0.13, 1319, 5))),

  // ---------- water and pops ----------
  bubble: P(0.6, (r) => {
    const s = sweep(r, (t) => 300 + 800 * Math.min(1, t / 0.08));
    return render(r, 0.25, (t) => 0.8 * s(t) * env(t, 0.003, 16));
  }),
  drip: P(0.55, (r) => {
    const s = sweep(r, (t) => 1000 + 700 * Math.exp(-t * 30));
    return render(r, 0.3, (t) => s(t) * env(t, 0.001, 22));
  }),
  gulp: P(0.45, (r) => {
    const s = sweep(r, (t) => (t < 0.12 ? 220 - 90 * (t / 0.12) : 130 + 110 * clamp01((t - 0.12) / 0.13)));
    const a = air(r, 137, () => 400);
    return render(r, 0.3, (t) => {
      const bump = Math.sin((Math.PI * Math.min(t, 0.28)) / 0.28);
      return (0.8 * s(t) + 0.3 * a(t)) * bump;
    });
  }),
  'pop-high': P(0.6, (r) => {
    const s = sweep(r, (t) => 700 + 1900 * Math.min(1, t / 0.04));
    return render(r, 0.12, (t) => s(t) * env(t, 0.001, 35));
  }),
  'pop-low': P(0.7, (r) => {
    const s = sweep(r, (t) => 110 + 450 * Math.min(1, t / 0.05));
    return render(r, 0.18, (t) => s(t) * env(t, 0.001, 22));
  }),
  'pop-double': P(0.6, (r) => {
    const a = sweep(r, (t) => 600 + 1500 * Math.min(1, t / 0.04));
    const b = sweep(r, (t) => 800 + 1900 * Math.min(1, Math.max(0, t - 0.11) / 0.04));
    return render(r, 0.3, (t) => a(t) * env(t, 0.001, 35) + b(t) * env(t - 0.11, 0.001, 35));
  }),

  // ---------- magic and bells ----------
  'magic-up': P(0.5, (r) => {
    const fs = [1047, 1319, 1568, 1760, 2093, 2637, 3136];
    const h = hiss(r, 139, () => 6000);
    return render(r, 1.1, (t) => fs.reduce((sum, f, i) => sum + 0.22 * bell(t - i * 0.07, f, 6), 0) + 0.05 * h(t) * env(t, 0.01, 3));
  }),
  'magic-down': P(0.5, (r) => {
    const fs = [3136, 2637, 2093, 1760, 1568, 1319, 1047, 784];
    const h = hiss(r, 141, () => 6000);
    return render(r, 1.2, (t) => fs.reduce((sum, f, i) => sum + 0.22 * bell(t - i * 0.07, f, 6), 0) + 0.05 * h(t) * env(t, 0.01, 3));
  }),
  bell: P(0.55, (r) => {
    const h = hiss(r, 143, () => 3000);
    return render(r, 1.6, (t) => 0.5 * bell(t, 784, 2.2) + 0.25 * bell(t, 1568.5, 3) + 0.2 * Math.sin(TAU * 2090 * t) * Math.exp(-t * 6) + 0.2 * h(t) * env(t, 0.0005, 200));
  }),

  // ---------- feet and air ----------
  'step-soft': P(0.4, (r) => {
    const a = air(r, 145, () => 600);
    const s = sweep(r, (t) => 80 + 60 * Math.exp(-t * 40));
    return render(r, 0.12, (t) => 1.4 * a(t) * env(t, 0.002, 45) + 0.5 * s(t) * env(t, 0.002, 35));
  }),
  'step-hard': P(0.55, (r) => {
    const h = hiss(r, 147, () => 1200);
    const s = sweep(r, (t) => 90 + 40 * Math.exp(-t * 40));
    return render(r, 0.14, (t) => 0.8 * h(t) * env(t, 0.0005, 70) + 0.7 * s(t) * env(t, 0.001, 38));
  }),
  'step-grass': P(0.45, (r) => {
    const h = hiss(r, 149, () => 2500);
    const a = air(r, 151, () => 300);
    const bursts: [number, number][] = [[0, 0.7], [0.025, 0.5], [0.05, 0.6], [0.09, 0.35]];
    return render(r, 0.18, (t) => bursts.reduce((sum, [b, g]) => sum + g * h(t) * env(t - b, 0.0005, 90), 0) + 0.8 * a(t) * env(t, 0.002, 30));
  }),
  'whoosh-low': P(0.7, (r) => {
    const a = air(r, 153, (t) => 150 + 700 * Math.sin((Math.PI * t) / 0.8) ** 2);
    return render(r, 0.8, (t) => 1.8 * a(t) * Math.sin((Math.PI * t) / 0.8) ** 2);
  }),
  'whoosh-fast': P(0.7, (r) => {
    const a = air(r, 155, (t) => 800 + 7000 * (t / 0.2));
    return render(r, 0.2, (t) => 1.3 * a(t) * Math.sin((Math.PI * t) / 0.2));
  }),
  'whoosh-up': P(0.7, (r) => {
    const a = air(r, 157, (t) => 250 + 6000 * (t / 0.55) ** 2);
    return render(r, 0.55, (t) => {
      const x = t / 0.55;
      return 1.5 * a(t) * Math.sin((Math.PI / 2) * x) ** 2 * (x < 0.85 ? 1 : (1 - x) / 0.15);
    });
  }),
  'whoosh-down': P(0.7, (r) => {
    const a = air(r, 159, (t) => 250 + 6000 * (1 - t / 0.55) ** 2);
    return render(r, 0.55, (t) => {
      const x = t / 0.55;
      return 1.5 * a(t) * Math.cos((Math.PI / 2) * x) ** 2 * Math.min(1, x / 0.06);
    });
  }),
};
