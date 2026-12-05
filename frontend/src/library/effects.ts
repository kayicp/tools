/**
 * Effects (T7). Words: fx:<id> or fx:<id>@<slot>, optional *1.5 size. Contract: see FxDef in registry.ts.
 * Flat shapes, seeded, and every update(s) is a pure function of s. Shapes are made once; update only moves them.
 * Local effects are drawn around (0,0) = face height at the slot (AIR_Y). Screen effects cover the whole stage.
 * Screen effects sit inside the camera world, so a zoomed camera zooms them too.
 * Add one: add an entry to FX_KIT. It shows up in scripts and in the Studio help by itself.
 */
import { AIR_Y, GROUND_Y, H, TAU, W, circle, clamp, ease, g, organic, polygon, rect, rng, shape, star, type Item } from '../engine';
import { tones, vol } from './style';
import type { FxDef } from './registry';

/** From face height down to the ground line. */
const FEET = GROUND_Y - AIR_Y;
const CONFETTI = ['#ff5d73', '#ffd23f', '#4cc9f0', '#80ed99', '#b388ff', '#ff9f1c'];
const HEART = 'M0 22C-34 -2 -28 -30 -13 -29C-5 -28 0 -20 0 -15C0 -20 5 -28 13 -29C28 -30 34 -2 0 22Z';

type Rand = () => number;
type Update = (s: number) => void;

/** 0..n-1 mapped. */
const many = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
/** Pops in with a small overshoot. */
const popIn = (s: number, d = 0.25): number => (s <= 0 ? 0 : ease.outBack(clamp(s / d)));
/** 1, then down to 0 during the last d seconds before `end`. */
const popOut = (s: number, end: number, d = 0.25): number => clamp((end - s) / d);
/** Always 0..m, also for negative v. */
const mod = (v: number, m: number): number => ((v % m) + m) % m;
/** A scale of exactly 0 is avoided: hide instead. */
const size = (it: Item, k: number): void => {
  it.visible = k > 0.002;
  it.scale = k;
};

/** Around (0,0), moved down by `y`, scaled by the script's *size. */
const local = (id: string, dur: number, build: (box: Item, rand: Rand) => Update, y = 0): FxDef => ({
  id,
  dur,
  make({ seed, scale = 1 }) {
    const box = g({ scale });
    const root = g({}, [g({ y }, [box])]);
    return { root, update: build(box, rng(seed)) };
  },
});
/** Covers the stage. *size makes the pieces bigger. */
const screen = (id: string, dur: number, build: (box: Item, rand: Rand, k: number) => Update): FxDef => ({
  id,
  dur,
  area: 'screen',
  make({ seed, scale = 1 }) {
    const root = g({});
    return { root, update: build(root, rng(seed), scale) };
  },
});

const heart = (): Item =>
  g({}, [
    shape(HEART, { fill: '#c9184a' }),
    shape(HEART, { x: -1.5, y: -2.5, scale: 0.86, fill: '#ff4d6d' }),
    shape(organic(6, 4, 3, 0.03), { x: -12, y: -18, rotation: -30, fill: '#ff99ac' }),
  ]);
const goldStar = (r: number): Item =>
  g({}, [
    shape(star(0, 0, r, r * 0.5), { fill: '#e8930c' }),
    shape(star(0, 0, r * 0.8, r * 0.42), { x: -1, y: -2, fill: '#ffd23f' }),
    shape(circle(-r * 0.18, -r * 0.22, r * 0.12), { fill: '#fff3b0' }),
  ]);

/** Puffs that merge into ONE cloud: every dark rim lies under every light fill. move() places both halves. */
const cloud = (box: Item, dark: string, light: string) => {
  const under = g({});
  const over = g({});
  const lit = g({});
  box.add(under, over, lit);
  return (r: number, seed: number) => {
    const a = shape(organic(r, r * 0.9, seed, 0.08), { fill: dark });
    const b = shape(organic(r * 0.95, r * 0.84, seed, 0.08), { fill: light });
    under.add(a);
    over.add(b);
    // Third tone: a highlight on every third puff.
    const c = shape(organic(r * 0.3, r * 0.17, seed + 1, 0.08), { rotation: -24, fill: '#ffffff' });
    if (seed % 3 === 0) lit.add(c);
    return (x: number, y: number, k: number): void => {
      a.x = x + 5;
      a.y = y + 8;
      b.x = x;
      b.y = y;
      size(a, k);
      size(b, k);
      c.x = x - r * 0.32 * k;
      c.y = y - r * 0.45 * k;
      size(c, k);
    };
  };
};

/** A big mark (! or ?) that pops in above the head, wiggles, and shrinks away. */
const mark = (id: string, parts: (fill: string) => Item[]): FxDef =>
  local(
    id,
    1.2,
    (box) => {
      // Dark copy behind, shifted down-right: the flat rim.
      const m = g({}, [g({ x: 7, y: 9 }, parts('#c76b00')), g({}, parts('#ffd23f'))]);
      box.add(m);
      return (s) => {
        size(m, popIn(s, 0.22) * popOut(s, 1.2, 0.18));
        m.rotation = Math.sin(s * 22) * 10 * clamp(1 - s / 0.7);
      };
    },
    -190,
  );

export const FX_KIT: FxDef[] = [
  screen('confetti', 3, (box, rand, k) => {
    const bits = many(80, (i) => {
      const it = shape(rect(-11 * k, -18 * k, 22 * k, 36 * k), { fill: CONFETTI[i % CONFETTI.length] });
      box.add(it);
      return { it, x: rand() * W, y: -750 + rand() * 800, v: 650 + rand() * 450, a: rand() * TAU, f: 5 + rand() * 7, r: (rand() - 0.5) * 500 };
    });
    return (s) => {
      for (const b of bits) {
        b.it.x = b.x + Math.sin(b.a + s * 3) * 40;
        b.it.y = b.y + b.v * s;
        b.it.rotation = b.r * s;
        b.it.scaleX = Math.cos(b.a + s * b.f); // flutter
      }
    };
  }),

  local('sparkle', 1.2, (box, rand) => {
    const bits = many(9, (i) => {
      const a = (i / 9) * TAU + rand() * 0.5;
      const d = 130 + rand() * 100;
      const r = 46 + rand() * 34;
      const it = g({ x: Math.cos(a) * d, y: Math.sin(a) * d * 0.85 }, [
        shape(star(3, 5, r, r * 0.34, 4), { fill: '#e8930c' }),
        shape(star(0, 0, r, r * 0.32, 4), { fill: '#ffd23f' }),
        shape(star(0, 0, r * 0.55, r * 0.18, 4), { fill: '#fffbe6' }),
      ]);
      box.add(it);
      return { it, at: rand() * 0.6 };
    });
    return (s) => {
      for (const b of bits) {
        const u = clamp((s - b.at) / 0.55);
        size(b.it, Math.sin(u * Math.PI));
        b.it.rotation = u * 70;
      }
    };
  }),

  screen('coin-rain', 2.5, (box, rand, k) => {
    const gold = tones('#ffc425');
    const bits = many(30, (i) => {
      const it = g({}, [vol(34 * k, 34 * k, gold, { seed: 500 + i, wobble: 0.02 }), shape(rect(-5 * k, -15 * k, 10 * k, 30 * k), { fill: gold.dark })]);
      box.add(it);
      return { it, x: 60 + rand() * (W - 120), at: rand() * 1.2, v: 700 + rand() * 350, a: rand() * TAU, f: 6 + rand() * 6 };
    });
    return (s) => {
      for (const b of bits) {
        const u = s - b.at;
        b.it.visible = u >= 0;
        b.it.x = b.x;
        b.it.y = -60 + b.v * u + 600 * u * u;
        b.it.scaleX = Math.cos(b.a + u * b.f); // spinning
      }
    };
  }),

  local(
    'dust-puff',
    0.7,
    (box, rand) => {
      const puff = cloud(box, '#d9c39a', '#f2e3c2');
      const bits = many(10, (i) => {
        const side = i % 2 === 0 ? 1 : -1;
        const move = puff(30 + rand() * 28, 600 + i);
        return { move, dx: side * (70 + rand() * 170), dy: -(10 + rand() * 70) };
      });
      return (s) => {
        const u = clamp(s / 0.7);
        const e = ease.outCubic(u);
        for (const b of bits) {
          b.move(b.dx * e, b.dy * e, Math.sin(Math.min(1, u * 0.85 + 0.15) * Math.PI) * 1.1);
        }
      };
    },
    FEET,
  ),

  local('impact-lines', 0.5, (box, rand) => {
    const bits = many(16, (i) => {
      const len = 70 + rand() * 60;
      const line = shape(polygon([[0, -3], [len, -13], [len, 13], [0, 3]]), { fill: i % 2 ? '#ffffff' : '#ffd23f' });
      const arm = g({ rotation: (i / 16) * 360 + rand() * 10 }, [line]);
      box.add(arm);
      return { line, r: 180 + rand() * 30 };
    });
    return (s) => {
      const u = clamp(s / 0.5);
      for (const b of bits) {
        b.line.x = b.r + ease.outCubic(u) * 80;
        b.line.scaleX = 1 - u * u;
        b.line.scaleY = 1 - u * u;
        b.line.visible = u < 0.98;
      }
    };
  }),

  screen('speed-lines', 1, (box, rand, k) => {
    const bits = many(28, (i) => {
      const len = 180 + rand() * 300;
      // Top and bottom bands only: faces stay clear.
      const y = i % 2 ? 270 + rand() * 260 : 940 + rand() * 520;
      const it = shape(polygon([[0, 0], [len, -6 * k], [len, 6 * k]]), { y, fill: '#ffffff' });
      box.add(it);
      return { it, len, x: rand() * (W + 480), v: 2600 + rand() * 1500 };
    });
    return (s) => {
      box.opacity = Math.min(clamp(s / 0.1), popOut(s, 1, 0.2)) * 0.9;
      for (const b of bits) b.it.x = mod(b.x - b.v * s, W + 480) - b.len;
    };
  }),

  local('hearts', 1.8, (box, rand) => {
    const bits = many(9, (i) => {
      const it = heart();
      box.add(it);
      return { it, x: (i % 2 ? 1 : -1) * (60 + rand() * 150), y: 40 - rand() * 90, at: i * 0.1, k: 1.1 + rand() * 0.9, a: rand() * TAU };
    });
    return (s) => {
      for (const b of bits) {
        const u = s - b.at;
        b.it.x = b.x + Math.sin(b.a + u * 5) * 22;
        b.it.y = b.y - 190 * Math.max(0, u);
        size(b.it, b.k * popIn(u) * popOut(u, 0.95));
      }
    };
  }),

  local(
    'stars',
    2,
    (box) => {
      // Dizzy: stars circling over the head. The ones at the back are smaller.
      const bits = many(5, (i) => {
        const it = goldStar(48);
        box.add(it);
        return { it, a: (i / 5) * TAU };
      });
      return (s) => {
        const k = popIn(s) * popOut(s, 2);
        for (const b of bits) {
          const a = b.a + s * 5;
          b.it.x = Math.cos(a) * 165;
          b.it.y = Math.sin(a) * 42;
          b.it.rotation = s * 140;
          size(b.it, k * (1 + 0.25 * Math.sin(a)));
        }
      };
    },
    -135,
  ),

  local(
    'smoke-puff',
    1,
    (box, rand) => {
      // Big enough to hide a whole character for a moment: use it to make things appear or vanish.
      const puff = cloud(box, '#c3c9dd', '#eef0f8');
      const bits = many(15, (i) => {
        const move = puff(80 + rand() * 45, 700 + i);
        // 5 in the middle column, 10 in a ring around it.
        const a = ((i - 5) / 10) * TAU;
        const mid = i < 5;
        return { move, x: mid ? (rand() - 0.5) * 60 : Math.cos(a) * 130, y: mid ? -170 + i * 85 : Math.sin(a) * 185 };
      });
      return (s) => {
        const e = ease.outCubic(clamp(s / 0.25));
        const k = popIn(s, 0.2) * popOut(s, 1, 0.5);
        for (const b of bits) {
          const drift = 1 + 0.35 * clamp((s - 0.4) / 0.6);
          b.move(b.x * e * drift, b.y * e * drift, k);
        }
      };
    },
    120,
  ),

  local('shockwave-ring', 0.6, (box) => {
    const ring = shape('', { fill: '#ffffff', evenOdd: true });
    box.add(ring);
    return (s) => {
      const u = clamp(s / 0.6);
      const r = 60 + ease.outCubic(u) * 440;
      ring.d = circle(0, 0, r) + circle(0, 0, r - Math.max(0.5, 55 * (1 - u)));
      ring.opacity = 1 - u * u;
    };
  }),

  screen('flash', 0.5, (box) => {
    const panel = shape(rect(0, 0, W, H), { fill: '#ffffff' });
    box.add(panel);
    return (s) => {
      panel.opacity = 1 - ease.outQuad(clamp(s / 0.5));
    };
  }),

  screen('vignette', 3, (box) => {
    // Two flat dark steps around an oval window. No gradient.
    const step = (rx: number, ry: number): Item =>
      shape(rect(0, 0, W, H) + organic(rx, ry, 3, 0, 12).replace(/(-?[\d.]+) (-?[\d.]+)/g, (_m, x: string, y: string) => `${+x + W / 2} ${+y + 780}`), {
        fill: '#1f1a2e',
        evenOdd: true,
        opacity: 0.22,
      });
    box.add(step(640, 880), step(520, 700));
    return (s) => {
      box.opacity = Math.min(clamp(s / 0.3), popOut(s, 3, 0.4));
    };
  }),

  screen('rain', 3, (box, rand, k) => {
    const bits = many(90, () => {
      const len = 55 + rand() * 55;
      const it = shape(rect(-4 * k, 0, 8 * k, len), { rotation: 12, fill: rand() < 0.4 ? '#f2fbff' : '#4f93d6' });
      box.add(it);
      return { it, x: rand() * (W + 400), y: rand() * (H + 200), v: 1700 + rand() * 600 };
    });
    return (s) => {
      box.opacity = Math.min(clamp(s / 0.2), popOut(s, 3, 0.3));
      for (const b of bits) {
        const y = b.y + b.v * s;
        b.it.y = mod(y, H + 200) - 150;
        b.it.x = mod(b.x - y * 0.21, W + 400) - 200;
      }
    };
  }),

  screen('snow', 3, (box, rand, k) => {
    const bits = many(70, (i) => {
      const r = (9 + rand() * 14) * k;
      const it = shape(organic(r, r, 800 + i, 0.08), { fill: i % 4 ? '#ffffff' : '#dbe6ff' });
      box.add(it);
      return { it, x: rand() * W, y: rand() * (H + 80), v: 120 + r * 9, a: rand() * TAU };
    });
    return (s) => {
      box.opacity = Math.min(clamp(s / 0.3), popOut(s, 3, 0.4));
      for (const b of bits) {
        b.it.y = mod(b.y + b.v * s, H + 80) - 40;
        b.it.x = b.x + Math.sin(b.a + s * 2) * 28;
      }
    };
  }),

  local('bubbles', 2.2, (box, rand) => {
    const bits = many(12, (i) => {
      const r = 30 + rand() * 38;
      const it = g({}, [
        shape(circle(0, 0, r), { fill: '#d6f6ff', opacity: 0.35 }),
        shape(circle(0, 0, r) + circle(-2, -3, r * 0.82), { fill: '#2f9fd0', evenOdd: true }),
        shape(organic(r * 0.24, r * 0.16, 900 + i, 0.03), { x: -r * 0.4, y: -r * 0.45, rotation: -35, fill: '#ffffff' }),
      ]);
      box.add(it);
      return { it, x: (rand() - 0.5) * 480, y: 120 + rand() * 160, at: i * 0.11, v: 150 + rand() * 100, a: rand() * TAU, life: 0.7 + rand() * 0.25 };
    });
    return (s) => {
      for (const b of bits) {
        const u = s - b.at;
        b.it.x = b.x + Math.sin(b.a + u * 4) * 20;
        b.it.y = b.y - b.v * Math.max(0, u);
        // Grows in, then swells quickly and is gone (the pop).
        size(b.it, u < 0 || u > b.life ? 0 : popIn(u) * (1 + 0.5 * clamp((u - b.life + 0.1) / 0.1)));
      }
    };
  }),

  local(
    'zzz',
    2.4,
    (box) => {
      const Z = polygon([[-26, -30], [26, -30], [26, -17], [-6, 17], [26, 17], [26, 30], [-26, 30], [-26, 17], [6, -17], [-26, -17]]);
      const bits = many(3, (i) => {
        const it = g({}, [shape(Z, { x: 5, y: 6, fill: '#3a4a9f' }), shape(Z, { fill: '#9fb4ff' })]);
        box.add(it);
        return { it, at: i * 0.45 };
      });
      return (s) => {
        for (const b of bits) {
          const u = clamp((s - b.at) / 1.4);
          b.it.x = 130 + u * 150 + Math.sin(u * 8) * 14;
          b.it.y = -u * 250;
          b.it.rotation = Math.sin(u * 6) * 12;
          size(b.it, (1 + u * 1.2) * popIn(s - b.at) * popOut(u, 1, 0.2));
        }
      };
    },
    -90,
  ),

  mark('exclamation-pop', (fill) => [
    shape(polygon([[-30, -92], [30, -92], [15, 25], [-15, 25]]), { fill }),
    shape(organic(24, 23, 11, 0.03), { y: 70, fill }),
  ]),
  mark('question-pop', (fill) => [
    shape('M-40 -52C-40 -108 48 -108 46 -54C45 -22 2 -22 0 22', { stroke: { color: fill, width: 36, cap: 'round' } }),
    shape(organic(24, 23, 12, 0.03), { y: 74, fill }),
  ]),

  screen('fireworks', 2.5, (box, rand, k) => {
    const bursts = many(4, (n) => {
      const x = 230 + ((n * 0.37 + rand() * 0.2) % 1) * 600;
      const y = 360 + rand() * 120;
      const fill = CONFETTI[(n * 2 + Math.floor(rand() * 2)) % CONFETTI.length];
      const bits = many(22, (i) => {
        const a = (i / 22) * TAU + rand() * 0.15;
        const it = shape(star(0, 0, 30 * k, 12 * k, 4), { fill: i % 3 ? fill : '#fff3b0' });
        box.add(it);
        return { it, dx: Math.cos(a), dy: Math.sin(a), d: i % 2 ? 230 : 140 };
      });
      return { x, y, at: n * 0.45, bits };
    });
    return (s) => {
      for (const b of bursts) {
        const u = clamp((s - b.at) / 1.1);
        const e = ease.outCubic(u);
        for (const p of b.bits) {
          p.it.x = b.x + p.dx * p.d * e;
          p.it.y = b.y + p.dy * p.d * e + 90 * u * u;
          p.it.rotation = u * 180;
          size(p.it, s < b.at || u >= 1 ? 0 : 1.2 * (1 - u * u));
        }
      }
    };
  }),

  local(
    'spotlight',
    2.5,
    (box) => {
      // Dark everywhere except a round window that closes in on the slot.
      const dark = shape('', { fill: '#120f1f', evenOdd: true });
      box.add(dark);
      return (s) => {
        const r = 1100 - 830 * ease.outCubic(clamp(s / 0.5));
        dark.d = rect(-2500, -2500, 5000, 5000) + circle(0, 0, r);
        dark.opacity = 0.78 * Math.min(clamp(s / 0.2), popOut(s, 2.5, 0.3));
      };
    },
    100,
  ),
];
