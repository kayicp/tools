/**
 * Synthesized sound effects. No audio files. Pure and deterministic: same name = same samples,
 * so preview and export are identical. Add a sound: add a name and a recipe to RECIPES.
 * Sound kit 2 (T14) lives in sfx2.ts and is merged in below: SFX_NAMES and synthSfx cover both kits.
 * A scene plays them by returning `sfx: [{ t: 1.2, name: 'pop' }]` from build().
 */
import { rng } from '../math';
import { RECIPES2, SFX2_NAMES, type Sfx2Name } from './sfx2';

const SFX1_NAMES = ['pop', 'boing', 'coin', 'whoosh', 'swoosh', 'thud', 'sparkle', 'ding', 'sad', 'click',
  'step', 'grab', 'poof', 'kaching', 'tada', 'wrong', 'scratch', 'drumroll', 'heartbeat', 'rise', 'fall', 'splash'] as const;
type Sfx1Name = (typeof SFX1_NAMES)[number];
export const SFX_NAMES = [...SFX1_NAMES, ...SFX2_NAMES] as const;
export type SfxName = Sfx1Name | Sfx2Name;

export interface SfxCue {
  /** Scene seconds. */
  t: number;
  name: SfxName;
  /** 0..1. Default 1. */
  gain?: number;
}

const TAU = Math.PI * 2;
type Gen = (t: number, i: number) => number;

const render = (rate: number, dur: number, gen: Gen): Float32Array => {
  const n = Math.round(rate * dur);
  const out = new Float32Array(n);
  // 3ms fade in and 10ms fade out: no clicks at the edges.
  for (let i = 0; i < n; i++) out[i] = gen(i / rate, i) * Math.min(1, i / (rate * 0.003), (n - 1 - i) / (rate * 0.01));
  return out;
};

/** Sine whose frequency changes over time (phase is accumulated inside one render). */
const sweep = (rate: number, freq: (t: number) => number): ((t: number) => number) => {
  let phase = 0;
  return (t) => {
    phase += (TAU * freq(t)) / rate;
    return Math.sin(phase);
  };
};

const noise = (seed: number): (() => number) => {
  const r = rng(seed);
  return () => r() * 2 - 1;
};

/** Noise through a low-pass whose cutoff moves: the "air" sound. */
const air = (rate: number, seed: number, cutoff: (t: number) => number): ((t: number) => number) => {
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

const bell = (t: number, f: number, decay: number): number =>
  t < 0 ? 0 : (Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 8)) * Math.exp(-t * decay);

const RECIPES: Record<Sfx1Name, (rate: number) => Float32Array> = {
  pop: (r) => {
    const s = sweep(r, (t) => 280 + 900 * Math.min(1, t / 0.07));
    return render(r, 0.12, (t) => 0.8 * s(t) * Math.exp(-t * 28));
  },
  boing: (r) => {
    const s = sweep(r, (t) => 170 + 260 * t + 90 * Math.sin(TAU * 14 * t) * Math.exp(-t * 5));
    return render(r, 0.5, (t) => 0.7 * s(t) * Math.exp(-t * 6));
  },
  coin: (r) => render(r, 0.55, (t) => 0.35 * bell(t, 1319, 14) + 0.45 * bell(t - 0.07, 1976, 8)),
  whoosh: (r) => {
    const a = air(r, 11, (t) => 300 + 3500 * Math.sin((Math.PI * t) / 0.5) ** 2);
    return render(r, 0.5, (t) => 1.3 * a(t) * Math.sin((Math.PI * t) / 0.5) ** 2);
  },
  swoosh: (r) => {
    const a = air(r, 23, (t) => 900 + 6000 * (t / 0.25));
    return render(r, 0.25, (t) => 1.2 * a(t) * Math.sin((Math.PI * t) / 0.25));
  },
  thud: (r) => {
    const s = sweep(r, (t) => 55 + 120 * Math.exp(-t * 30));
    const a = air(r, 5, () => 500);
    return render(r, 0.3, (t) => 0.9 * s(t) * Math.exp(-t * 14) + a(t) * Math.exp(-t * 40));
  },
  sparkle: (r) =>
    render(r, 0.9, (t) =>
      [2093, 2637, 3136, 2349, 3520].reduce((sum, f, i) => sum + 0.18 * bell(t - i * 0.08, f, 9), 0),
    ),
  ding: (r) => render(r, 1.1, (t) => 0.55 * bell(t, 1047, 4)),
  sad: (r) => {
    // Four falling notes, the last one long and wobbly.
    const notes = [392, 370, 349, 330];
    const s = sweep(r, (t) => {
      const i = Math.min(3, Math.floor(t / 0.28));
      return notes[i] * (i === 3 ? 1 + 0.025 * Math.sin(TAU * 6 * t) : 1);
    });
    return render(r, 1.5, (t) => {
      const i = Math.min(3, Math.floor(t / 0.28));
      const local = t - i * 0.28;
      const env = Math.min(1, local / 0.03) * (i === 3 ? Math.exp(-local * 2) : Math.min(1, (0.28 - local) / 0.04));
      const x = s(t);
      return 0.45 * env * (x + 0.3 * x * x * x);
    });
  },
  click: (r) => {
    const n = noise(3);
    return render(r, 0.04, (t) => (0.5 * n() + 0.5 * Math.sin(TAU * 1800 * t)) * Math.exp(-t * 160));
  },
  step: (r) => {
    const a = air(r, 31, () => 900);
    const s = sweep(r, (t) => 90 + 80 * Math.exp(-t * 50));
    return render(r, 0.09, (t) => 0.8 * a(t) * Math.exp(-t * 60) + 0.4 * s(t) * Math.exp(-t * 45));
  },
  grab: (r) => {
    const s = sweep(r, (t) => 500 - 2200 * Math.min(t, 0.12));
    const a = air(r, 37, () => 2500);
    return render(r, 0.14, (t) => 0.5 * s(t) * Math.exp(-t * 25) + 0.8 * a(t) * Math.exp(-t * 50));
  },
  poof: (r) => {
    const a = air(r, 41, (t) => 2500 * Math.exp(-t * 8) + 200);
    return render(r, 0.4, (t) => 1.8 * a(t) * Math.exp(-t * 9));
  },
  kaching: (r) => {
    const n = air(r, 43, () => 5000);
    // Drawer rattle, then two bright bells.
    return render(r, 0.9, (t) => (t < 0.09 ? 0.7 * n(t) : 0) + 0.3 * bell(t - 0.08, 1568, 7) + 0.35 * bell(t - 0.17, 2093, 6));
  },
  tada: (r) =>
    render(r, 1.2, (t) => {
      const note = (at: number, f: number, len: number): number => {
        const x = t - at;
        if (x < 0 || x > len) return 0;
        const env = Math.min(1, x / 0.02, (len - x) / 0.08);
        return env * (Math.sin(TAU * f * x) + 0.35 * Math.sin(TAU * 2 * f * x) + 0.2 * Math.sin(TAU * 3 * f * x));
      };
      return 0.2 * note(0, 523, 0.14) + 0.16 * (note(0.17, 659, 1) + note(0.17, 784, 1) + note(0.17, 1047, 1));
    }),
  wrong: (r) => {
    const s = sweep(r, () => 140);
    return render(r, 0.55, (t) => (t > 0.22 && t < 0.28 ? 0 : 0.45 * Math.tanh(4 * s(t))));
  },
  scratch: (r) => {
    const a = air(r, 47, (t) => 600 + 3000 * Math.abs(Math.sin(t * 22)));
    const s = sweep(r, (t) => 200 + 600 * Math.abs(Math.sin(t * 22)));
    return render(r, 0.42, (t) => (1.4 * a(t) + 0.25 * s(t)) * Math.abs(Math.sin(t * 22)));
  },
  drumroll: (r) => {
    const a = air(r, 53, () => 1800);
    return render(r, 1.5, (t) => {
      const hit = Math.exp(-((t * 24) % 1) * 4);
      return t < 1.3 ? 1.3 * a(t) * hit * (0.35 + 0.65 * (t / 1.3)) : 2.2 * a(t) * Math.exp(-(t - 1.3) * 18);
    });
  },
  heartbeat: (r) => {
    const s = sweep(r, () => 58);
    const hit = (x: number): number => (x < 0 ? 0 : Math.min(1, x / 0.01) * Math.exp(-x * 18));
    return render(r, 1.0, (t) => 0.9 * s(t) * (hit(t) + 0.7 * hit(t - 0.28)));
  },
  rise: (r) => {
    const s = sweep(r, (t) => 300 + 900 * t * t);
    return render(r, 0.9, (t) => 0.4 * s(t) * Math.min(1, t / 0.2));
  },
  fall: (r) => {
    const s = sweep(r, (t) => 1300 - 1000 * (t / 0.9) + 25 * Math.sin(TAU * 11 * t));
    return render(r, 0.9, (t) => 0.4 * s(t));
  },
  splash: (r) => {
    const a = air(r, 59, (t) => 5000 * Math.exp(-t * 5) + 400);
    return render(r, 0.6, (t) => 1.5 * a(t) * Math.exp(-t * 6));
  },
};

export const synthSfx = (name: SfxName, rate: number): Float32Array => {
  const recipe = Object.hasOwn(RECIPES, name) ? RECIPES[name as Sfx1Name] : RECIPES2[name as Sfx2Name];
  if (!recipe) throw new Error(`Unknown sound effect "${name}". Use one of: ${SFX_NAMES.join(', ')}`);
  return recipe(rate);
};
