/** Sunny meadow in the flat 3-tone style. Everything moves with the wind: sun rays turn, clouds drift, trees, grass and daisies sway, petals blow past, butterflies flutter. Not important content. */
import { H, W, circle, g, organic, rect, rng, shape, smooth, type Component, type Item } from '../../engine';
import { tones, vol } from '../style';
import { glow, grader, makeSky, recolor, type Mood } from './kit';

type Pt = [number, number];

/** -1..1. A gust that travels left to right, so neighbours do not move in step. Pure. */
const wind = (t: number, x: number): number =>
  (0.7 * Math.sin(2.2 * t - x / 160) + 0.3 * Math.sin(3.9 * t - x / 90 + 1)) * (0.75 + 0.25 * Math.sin(0.6 * t - x / 500));

export function makeMeadow(opts: { seed?: number; mood?: Mood } = {}): Component {
  const mood = opts.mood ?? 'day';
  const rand = rng(opts.seed ?? 11);
  const root = g({ name: 'meadow' });
  const rays = g({ x: 850, y: 330 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const long = i % 2 === 0;
    rays.add(shape(organic(long ? 46 : 28, long ? 15 : 12, 20 + i, 0.06), { x: Math.cos(a) * (long ? 178 : 160), y: Math.sin(a) * (long ? 178 : 160), rotation: (a * 180) / Math.PI, fill: '#fff4bd' }));
  }
  const sunDisc = g({ x: 850, y: 330 }, [
    shape(organic(122, 122, 6, 0.01), { fill: '#fff4bd' }),
    shape(organic(100, 100, 7, 0.01), { fill: '#ffe680' }),
  ]);
  const dayRoot = g({ name: 'keep-sky' }, [
    shape(rect(0, 0, W, H), { fill: '#7fd3f5' }),
    shape(organic(900, 360, 3, 0.03), { x: 540, y: 1000, fill: '#a2e3fa' }),
    shape(organic(820, 250, 4, 0.03), { x: 520, y: 1020, fill: '#c6effc' }),
    shape(organic(215, 215, 5, 0.01), { x: 850, y: 330, fill: '#c9effb' }),
    rays,
    sunDisc,
  ]);
  root.add(dayRoot);

  const cloudT = tones('#ffffff', { dark: '#c3dff5', light: '#ffffff' });
  const clouds: Item[] = [];
  for (let i = 0; i < 4; i++) {
    const c = g({ y: 380 + i * 130, scale: 0.8 + rand() * 0.6 });
    for (let k = 0; k < 4; k++) {
      const r = 44 + rand() * 34;
      c.add(vol(r * 1.25, r, cloudT, { x: (k - 1.5) * 64, y: -Math.abs(k - 1.5) * 14, seed: 200 + i * 10 + k, light: false, inset: 0.9 }));
    }
    clouds.push(c);
    root.add(c);
  }

  const hillPts = (yBase: number, amp: number, seed: number): Pt[] => {
    const r = rng(seed);
    const pts: Pt[] = [];
    for (let x = -120; x <= W + 120; x += 200) pts.push([x, yBase + Math.sin(x / 260 + seed) * amp + (r() - 0.5) * amp * 0.7]);
    return pts;
  };
  const yAt = (pts: Pt[], x: number): number => {
    for (let i = 0; i < pts.length - 1; i++) {
      if (x >= pts[i][0] && x <= pts[i + 1][0]) {
        const k = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]);
        return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k;
      }
    }
    return pts[0][1];
  };
  const close = (pts: Pt[]): string => `${smooth(pts, false)}L${W + 120} ${H}L-120 ${H}z`;
  const hill = (yBase: number, amp: number, seed: number, base: string, light: string, dark: string, blotches: number): Pt[] => {
    const pts = hillPts(yBase, amp, seed);
    root.add(shape(close(pts), { fill: base }));
    const band: Pt[] = [...pts.map(([x, y]): Pt => [x, y + 10]), ...pts.map(([x, y], i): Pt => [x, y + 44 + ((i * 37) % 19)]).reverse()];
    root.add(shape(smooth(band, true), { fill: light }));
    for (let i = 0; i < blotches; i++) {
      root.add(shape(organic(60 + rand() * 120, 12 + rand() * 24, 300 + seed * 10 + i, 0.12), { x: rand() * W, y: yBase + 90 + rand() * (H - yBase - 140), fill: dark }));
    }
    return pts;
  };

  /** Things that bend in the wind: rotated around their base. */
  const sway: { item: Item; x: number; deg: number }[] = [];

  const far = hill(900, 28, 1, '#9ddf6a', '#b4ea85', '#87cd55', 4);
  const bushT = tones('#5fc43a', { dark: '#3a9a26', light: '#8be063' });
  const trunkT = tones('#9a6a35', { dark: '#6e4620', light: '#b98648' });
  for (let i = 0; i < 6; i++) {
    const x = 70 + i * 185 + rand() * 60;
    const y = yAt(far, x) + 8;
    const crown = g({ x, y: y - 24 }, [vol(54, 48, bushT, { y: -38, seed: 410 + i })]);
    sway.push({ item: crown, x, deg: 5 });
    root.add(vol(11, 28, trunkT, { x, y: y - 14, seed: 400 + i, light: false }), crown);
  }
  hill(990, 24, 2, '#7fd64a', '#98e262', '#63bb35', 7);
  const near = hill(1110, 20, 3, '#6bcb3b', '#84d953', '#52ae2a', 14);

  const blade = 'M-5 0Q-4 -20 2 -34Q2 -16 6 0z';
  for (let i = 0; i < 26; i++) {
    const x = rand() * W;
    const y = yAt(near, x) + 30 + rand() * 560;
    const tuft = g({ x, y, scale: 0.8 + rand() * 0.7 }, [
      shape(blade, { x: -9, rotation: -22, fill: '#52ae2a' }),
      shape(blade, { x: 9, rotation: 20, fill: '#52ae2a' }),
      shape(blade, { scaleY: 1.25, fill: '#84d953' }),
    ]);
    sway.push({ item: tuft, x, deg: 14 });
    root.add(tuft);
  }

  const petalShadow = '#b7dba4';
  for (let i = 0; i < 18; i++) {
    const x = rand() * W;
    const y = yAt(near, x) + 60 + rand() * 600;
    const s = Math.max(0.6, 0.7 + ((y - 1160) / 640) * 1.1);
    const head = g();
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2 + rand() * 0.3;
      head.add(shape(organic(11, 6.5, 500 + i * 7 + p, 0.08), { x: Math.cos(a) * 13 + 3, y: Math.sin(a) * 13 + 5, rotation: (a * 180) / Math.PI, fill: petalShadow }));
    }
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2 + rand() * 0.3;
      head.add(shape(organic(11, 6.5, 600 + i * 7 + p, 0.08), { x: Math.cos(a) * 13, y: Math.sin(a) * 13, rotation: (a * 180) / Math.PI, fill: '#ffffff' }));
    }
    head.add(shape(circle(1.5, 2, 7), { fill: '#f2a516' }), shape(circle(0, 0, 6), { fill: '#ffd23f' }));
    // The stem's foot is the pivot, so the head swings and the foot stays put.
    const stem = 36;
    head.y = -stem;
    const f = g({ x, y: y + stem * s, scale: s }, [shape(rect(-3, -stem, 6, stem), { fill: '#3f9a22' }), head]);
    sway.push({ item: f, x, deg: 22 });
    root.add(f);
  }

  const petals = Array.from({ length: 9 }, (_, i) => {
    const item = shape(organic(13, 7, 700 + i, 0.1), { fill: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffc2d4' : '#b4ea85' });
    root.add(item);
    return { item, y: 480 + rand() * 900, speed: 0.07 + rand() * 0.06, phase: rand() };
  });

  const butterflies = [
    { x: 250, y: 450, color: '#ff9ec0', phase: 0 },
    { x: 760, y: 1240, color: '#ffd23f', phase: 2.4 },
  ].map((b, i) => {
    const wing = (side: number): Item =>
      g({}, [
        shape(organic(17, 14, 800 + i, 0.08), { x: side * 16, y: -7, fill: b.color }),
        shape(organic(11, 10, 810 + i, 0.08), { x: side * 11, y: 10, fill: b.color }),
      ]);
    const wings = [wing(-1), wing(1)];
    const item = g({}, [...wings, shape(organic(4, 16, 820 + i, 0.05), { fill: '#4a2412' })]);
    root.add(item);
    return { ...b, item, wings };
  });

  // Moods: same drawing, new colors. The day sky is swapped for the shared sky; at night the butterflies sleep and fireflies come out.
  const flies: { item: Item; x: number; y: number; ph: number }[] = [];
  let sky: Component | null = null;
  if (mood !== 'day') {
    recolor(root, grader(mood));
    dayRoot.visible = false;
    sky = makeSky(mood, { seed: opts.seed ?? 11, horizon: 900, clouds: 0 });
    sky.root.parent = root;
    root.children.unshift(sky.root);
    if (mood === 'night') {
      for (const b of butterflies) b.item.visible = false;
      for (let i = 0; i < 12; i++) {
        const item = shape(organic(6, 6, 90 + i, 0.05), { fill: glow(mood, '#ffd96a') });
        item.name = 'keep-fly';
        root.add(item);
        flies.push({ item, x: rand() * W, y: 1000 + rand() * 300, ph: rand() * 6 });
      }
    }
  }

  return {
    root,
    update(t: number) {
      sky?.update?.(t);
      for (const f of flies) {
        f.item.x = f.x + Math.sin(t * 0.7 + f.ph) * 60;
        f.item.y = f.y + Math.sin(t * 1.1 + f.ph * 2) * 40;
        f.item.opacity = Math.max(0, Math.sin(t * 2 + f.ph * 3)) ** 2;
      }
      rays.rotation = t * 14;
      sunDisc.scale = 1 + 0.025 * Math.sin(t * 2);
      clouds.forEach((c, i) => {
        c.x = ((i * 330 + t * (8 + i * 4)) % (W + 500)) - 250;
      });
      for (const s of sway) s.item.rotation = s.deg * (0.25 + 0.75 * wind(t, s.x));
      for (const p of petals) {
        const k = (p.phase + t * p.speed) % 1;
        p.item.x = -80 + k * (W + 160);
        p.item.y = p.y + k * 220 + Math.sin(t * 2.3 + p.phase * 9) * 34;
        p.item.rotation = t * 140 + p.phase * 360;
        p.item.scaleY = 0.35 + 0.65 * Math.abs(Math.sin(t * 3 + p.phase * 7));
      }
      for (const b of butterflies) {
        b.item.x = b.x + Math.sin(t * 0.55 + b.phase) * 170;
        b.item.y = b.y + Math.sin(t * 1.4 + b.phase) * 48 + Math.sin(t * 7 + b.phase) * 6;
        b.item.rotation = Math.cos(t * 0.55 + b.phase) * 18;
        const flap = 0.2 + 0.8 * Math.abs(Math.sin(t * 9 + b.phase));
        for (const w of b.wings) w.scaleX = flap;
      }
    },
  };
}
