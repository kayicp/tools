/**
 * Shared parts for every background (T5). One set of shapes, three moods: the same drawing code runs with a
 * different palette. Flat colors only (docs/STYLE_GUIDE.md). Everything is seeded and a pure function of t.
 */
import { H, Shape, W, g, organic, rect, rng, shape, smooth, star, type Component, type Item } from '../../engine';
import { tones, vol } from '../style';

export type Mood = 'day' | 'sunset' | 'night';
export type Pt = [number, number];
/** Turns a "day" color into the color for this mood. Use it on every hex color you write. */
export type Grade = (hex: string) => string;

const HEX = /^#[0-9a-f]{6}$/i;
const ch = (v: number, s: number): number => (v >> s) & 255;

/** Blend two #rrggbb colors, returns #rrggbb. */
export function mix(a: string, b: string, k: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const f = (s: number): string =>
    Math.round(ch(pa, s) + (ch(pb, s) - ch(pa, s)) * k)
      .toString(16)
      .padStart(2, '0');
  return '#' + f(16) + f(8) + f(0);
}

/** The color filter for a mood. day = unchanged. sunset = warm orange cast. night = dark blue cast. */
export function grader(mood: Mood): Grade {
  if (mood === 'day') return (h) => h;
  if (mood === 'sunset') return (h) => mix(mix(h, '#ff8a4a', 0.2), '#5a1a6a', 0.12);
  return (h) => mix(mix(h, '#1a2c88', 0.56), '#050a26', 0.1);
}

/** Recolor every flat hex fill under `root` (used to give old art a mood). Skips items whose name starts with "keep". */
export function recolor(root: Item, c: Grade): void {
  if (root.name.startsWith('keep')) return;
  if (root instanceof Shape && typeof root.fill === 'string' && HEX.test(root.fill)) root.fill = c(root.fill);
  for (const k of root.children) recolor(k, c);
}

/** Lit window / lamp color: yellow when it is not day. */
export const glow = (mood: Mood, dayColor: string): string => (mood === 'day' ? dayColor : '#ffd96a');

/** A flat band with a gently wavy top edge, running to the bottom of the stage. */
export function wavy(y: number, amp: number, seed: number, step = 200): string {
  const r = rng(seed);
  const pts: Pt[] = [];
  for (let x = -120; x <= W + 120; x += step) pts.push([x, y + (r() - 0.5) * 2 * amp]);
  return `${smooth(pts, false)}L${pts[pts.length - 1][0]} ${H}L-120 ${H}z`;
}

/** A flat band with a wavy top edge but only `h` tall (not to the bottom). */
export function strip(y: number, h: number, amp: number, seed: number): string {
  const r = rng(seed);
  const top: Pt[] = [];
  for (let x = -120; x <= W + 120; x += 200) top.push([x, y + (r() - 0.5) * 2 * amp]);
  const bot: Pt[] = top.map(([x, yy]): Pt => [x, yy + h + (r() - 0.5) * amp]).reverse();
  return smooth([...top, ...bot], true);
}

/** Rock / building block: slightly tilted rounded slab with dark rim, base, light strip. Origin = bottom center. */
export function slab(w: number, h: number, t: { dark: string; base: string; light: string }, seed: number, o: { x?: number; y?: number; light?: boolean } = {}): Item {
  const r = rng(seed);
  const j = (): number => (r() - 0.5) * 6;
  const box = (x0: number, y0: number, x1: number, y1: number): string => `M${x0 + j()} ${y0 + j()}L${x1 + j()} ${y0 + j()}L${x1 + j()} ${y1}L${x0 + j()} ${y1}z`;
  const parts: Item[] = [shape(box(-w / 2, -h, w / 2, 0), { fill: t.dark }), shape(box(-w / 2 + 3, -h + 4, w / 2 - 12, -9), { fill: t.base })];
  if (o.light !== false) parts.push(shape(box(-w / 2 + 3, -h + 4, -w / 2 + Math.max(10, w * 0.14), -h * 0.45), { fill: t.light }));
  return g({ x: o.x, y: o.y }, parts);
}

/* ---------------- sky ---------------- */

export interface SkyOpts {
  seed?: number;
  /** y where the sky meets the land (bands stop mattering below it). */
  horizon?: number;
  clouds?: number;
  /** Day sun and night moon position. */
  bodyX?: number;
  bodyY?: number;
}

/** Sky for a mood: 3 flat bands, sun (day), big low sun (sunset) or moon + twinkling stars (night), flat clouds. Fills the whole stage. */
export function makeSky(mood: Mood, o: SkyOpts = {}): Component {
  const rand = rng(o.seed ?? 5);
  const hz = o.horizon ?? 1000;
  const bx = o.bodyX ?? 850;
  const by = o.bodyY ?? 330;
  const root = g({ name: 'sky' });
  const bands = {
    day: ['#7fd3f5', '#a2e3fa', '#c6effc'],
    sunset: ['#5f4fa8', '#e2709c', '#ffb98a'],
    night: ['#0c1544', '#17236a', '#27368c'],
  }[mood];
  root.add(shape(rect(0, 0, W, H), { fill: bands[0] }), shape(wavy(hz * 0.5, 14, 31), { fill: bands[1] }), shape(wavy(hz * 0.78, 14, 32), { fill: bands[2] }));

  let spin: Item | null = null;
  let pulse: Item | null = null;
  const stars: Item[] = [];
  if (mood === 'day') {
    root.add(shape(organic(215, 215, 5, 0.01), { x: bx, y: by, fill: '#c9effb' }));
    spin = g({ x: bx, y: by });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const long = i % 2 === 0;
      spin.add(shape(organic(long ? 46 : 28, long ? 15 : 12, 20 + i, 0.06), { x: Math.cos(a) * (long ? 178 : 160), y: Math.sin(a) * (long ? 178 : 160), rotation: (a * 180) / Math.PI, fill: '#fff4bd' }));
    }
    pulse = g({ x: bx, y: by }, [shape(organic(122, 122, 6, 0.01), { fill: '#fff4bd' }), shape(organic(100, 100, 7, 0.01), { fill: '#ffe680' })]);
    root.add(spin, pulse);
  } else if (mood === 'sunset') {
    const sy = hz - 190;
    pulse = g({ x: bx - 90, y: sy }, [
      shape(organic(330, 330, 8, 0.01), { fill: '#f58fa0' }),
      shape(organic(250, 250, 9, 0.01), { fill: '#ffa77e' }),
      shape(organic(170, 170, 10, 0.01), { fill: '#ffd28a' }),
      shape(organic(120, 120, 11, 0.01), { fill: '#fff1c2' }),
    ]);
    root.add(pulse);
  } else {
    root.add(
      shape(organic(190, 190, 12, 0.01), { x: bx, y: by, fill: '#233084' }),
      shape(organic(98, 98, 13, 0.012), { x: bx, y: by, fill: '#e6dca8' }),
      shape(organic(91, 91, 14, 0.012), { x: bx - 4, y: by - 4, fill: '#fff6d2' }),
      shape(organic(22, 17, 15, 0.1), { x: bx - 28, y: by - 18, fill: '#efe5b6' }),
      shape(organic(15, 12, 16, 0.1), { x: bx + 30, y: by + 24, fill: '#efe5b6' }),
      shape(organic(11, 9, 17, 0.1), { x: bx + 24, y: by - 40, fill: '#efe5b6' }),
    );
    for (let i = 0; i < 34; i++) {
      const s = shape(star(0, 0, 7 + rand() * 9, 2.2, 4), { x: 40 + rand() * (W - 80), y: 40 + rand() * (hz * 0.8), fill: i % 4 === 0 ? '#ffe9a0' : '#ffffff' });
      stars.push(s);
      root.add(s);
    }
  }

  const ct =
    mood === 'day' ? tones('#ffffff', { dark: '#c3dff5', light: '#ffffff' }) : mood === 'sunset' ? tones('#ffd3c6', { dark: '#e58fa6', light: '#fff0e6' }) : tones('#4a5cb0', { dark: '#34429a', light: '#5f72c6' });
  const clouds: Item[] = [];
  const n = o.clouds ?? 4;
  for (let i = 0; i < n; i++) {
    const c = g({ y: 360 + i * 120 + rand() * 40, scale: 0.8 + rand() * 0.6 });
    for (let k = 0; k < 4; k++) {
      const r = 44 + rand() * 34;
      c.add(vol(r * 1.25, r, ct, { x: (k - 1.5) * 64, y: -Math.abs(k - 1.5) * 14, seed: 200 + i * 10 + k, light: false, inset: 0.9 }));
    }
    clouds.push(c);
    root.add(c);
  }

  return {
    root,
    update(t: number) {
      if (spin) spin.rotation = t * 14;
      if (pulse) pulse.scale = 1 + 0.025 * Math.sin(t * 2);
      clouds.forEach((c, i) => {
        c.x = ((i * 330 + t * (8 + i * 4)) % (W + 500)) - 250;
      });
      stars.forEach((s, i) => {
        const k = 0.55 + 0.45 * Math.abs(Math.sin(t * (1.1 + (i % 5) * 0.35) + i * 1.7));
        s.scale = k;
        s.rotation = i * 17 + t * 6;
      });
    },
  };
}

/* ---------------- shared shapes ---------------- */

/** Lumpy hill across the stage. Adds a base shape, a lighter band along the crest and dark blotches to `root`. Returns the crest points. */
export function hill(root: Item, yBase: number, amp: number, seed: number, t: { dark: string; base: string; light: string }, blotches: number): Pt[] {
  const r = rng(seed);
  const pts: Pt[] = [];
  for (let x = -120; x <= W + 120; x += 200) pts.push([x, yBase + Math.sin(x / 260 + seed) * amp + (r() - 0.5) * amp * 0.7]);
  root.add(shape(`${smooth(pts, false)}L${W + 120} ${H}L-120 ${H}z`, { fill: t.base }));
  const band: Pt[] = [...pts.map(([x, y]): Pt => [x, y + 10]), ...pts.map(([x, y], i): Pt => [x, y + 44 + ((i * 37) % 19)]).reverse()];
  root.add(shape(smooth(band, true), { fill: t.light }));
  for (let i = 0; i < blotches; i++) {
    root.add(shape(organic(60 + r() * 120, 12 + r() * 24, 300 + seed * 10 + i, 0.12), { x: r() * W, y: yBase + 90 + r() * (H - yBase - 140), fill: t.dark }));
  }
  return pts;
}

/** Height of a crest (from hill()) at x. */
export function crestY(pts: Pt[], x: number): number {
  for (let i = 0; i < pts.length - 1; i++) {
    if (x >= pts[i][0] && x <= pts[i + 1][0]) return pts[i][1] + ((pts[i + 1][1] - pts[i][1]) * (x - pts[i][0])) / (pts[i + 1][0] - pts[i][0]);
  }
  return pts[0][1];
}

/** Scalloped striped awning, hanging from y=0, centered on x=0. Colors alternate. */
export function awning(w: number, h: number, a: string, b: string, shade: string, stripes = 6): Item {
  const sw = w / stripes;
  const out = g();
  out.add(shape(`M${-w / 2 - 6} -10h${w + 12}v18h${-(w + 12)}z`, { fill: shade }));
  for (let i = 0; i < stripes; i++) {
    const x0 = -w / 2 + i * sw;
    const x1 = x0 + sw;
    out.add(shape(`M${x0} 0L${x1} 0L${x1 + (i - stripes / 2 + 0.5) * 1.5} ${h}A${sw / 2} ${sw / 2} 0 0 1 ${x0 + (i - stripes / 2 - 0.5) * 1.5 + 1.5} ${h}z`, { fill: i % 2 ? b : a }));
  }
  out.add(shape(`M${-w / 2} 0h${w}v8h${-w}z`, { fill: shade, opacity: 0.35 }));
  return out;
}

export interface BuildingOpts {
  seed: number;
  /** Window rows / columns. */
  rows: number;
  cols: number;
  base: string;
  roof: string;
  /** Window glass color (already graded). */
  glass: string;
  /** Lit window color (already graded or glow()). */
  lit: string;
  litAmount: number;
  door?: boolean;
  c: Grade;
}

/** One flat building. Origin = bottom center. Returns the item and its window shapes (so a scene can flicker them). */
export function building(w: number, h: number, o: BuildingOpts): { item: Item; windows: { item: Shape; lit: boolean }[] } {
  const r = rng(o.seed);
  const t = tones(o.base);
  const item = g();
  const windows: { item: Shape; lit: boolean }[] = [];
  item.add(slab(w, h, t, o.seed, {}));
  item.add(slab(w + 22, 34, tones(o.roof), o.seed + 1, { y: -h + 8, light: false }));
  const gx = (w - 50) / o.cols;
  const gy = (h - 150) / o.rows;
  for (let rr = 0; rr < o.rows; rr++) {
    for (let cc = 0; cc < o.cols; cc++) {
      const ww = Math.min(58, gx * 0.62);
      const wh = Math.min(76, gy * 0.6);
      const x = -w / 2 + 25 + gx * (cc + 0.5);
      const y = -h + 62 + gy * (rr + 0.5);
      const lit = r() < o.litAmount;
      item.add(shape(`M${x - ww / 2 - 6} ${y - wh / 2 - 6}h${ww + 12}v${wh + 12}h${-(ww + 12)}z`, { fill: t.dark }));
      const glass = shape(`M${x - ww / 2} ${y - wh / 2}h${ww}v${wh}h${-ww}z`, { fill: lit ? o.lit : o.glass });
      item.add(glass, shape(`M${x - ww / 2} ${y - wh / 2}h${ww * 0.34}v${wh}h${-ww * 0.34}z`, { fill: '#ffffff', opacity: 0.22 }));
      windows.push({ item: glass, lit });
    }
  }
  if (o.door) item.add(shape(`M${-26} 0v-96q0 -30 26 -30t26 30v96z`, { fill: tones(o.roof).dark }), shape(`M${-20} 0v-92q0 -24 20 -24t20 24v92z`, { fill: o.c('#a8683a') }));
  return { item, windows };
}

/** What you see through a window: sky bands, sun or moon, a cloud (day/sunset) or stars (night). Origin = top-left of the window. */
export function windowView(mood: Mood, w: number, h: number, seed = 3): Component {
  const rand = rng(seed);
  const bands = { day: ['#7fd3f5', '#a2e3fa'], sunset: ['#5f4fa8', '#ffb98a'], night: ['#0c1544', '#27368c'] }[mood];
  const view = g({ clip: rect(0, 0, w, h) }, [shape(rect(0, 0, w, h), { fill: bands[0] }), shape(rect(0, h * 0.55, w, h), { fill: bands[1] })]);
  const bodyX = w * 0.7;
  if (mood === 'day') view.add(shape(organic(w * 0.13, w * 0.13, 4, 0.01), { x: bodyX, y: h * 0.28, fill: '#fff4bd' }), shape(organic(w * 0.1, w * 0.1, 5, 0.01), { x: bodyX, y: h * 0.28, fill: '#ffe680' }));
  else if (mood === 'sunset') view.add(shape(organic(w * 0.2, w * 0.2, 4, 0.01), { x: w * 0.4, y: h * 0.82, fill: '#ffd28a' }), shape(organic(w * 0.12, w * 0.12, 5, 0.01), { x: w * 0.4, y: h * 0.82, fill: '#fff1c2' }));
  else view.add(shape(organic(w * 0.11, w * 0.11, 4, 0.01), { x: bodyX, y: h * 0.27, fill: '#fff6d2' }), shape(organic(w * 0.03, w * 0.025, 5, 0.1), { x: bodyX - 10, y: h * 0.25, fill: '#efe5b6' }));
  const stars: Item[] = [];
  if (mood === 'night')
    for (let i = 0; i < 9; i++) {
      const s = shape(star(0, 0, 6 + rand() * 4, 1.8, 4), { x: 12 + rand() * (w - 24), y: 12 + rand() * h * 0.6, fill: '#ffffff' });
      stars.push(s);
      view.add(s);
    }
  const ct = mood === 'day' ? '#ffffff' : mood === 'sunset' ? '#ffd3c6' : '#3a4a9a';
  const cloud = g({ y: h * 0.45 }, [shape(organic(w * 0.2, w * 0.07, 6, 0.08), { fill: ct }), shape(organic(w * 0.13, w * 0.08, 7, 0.08), { x: -w * 0.07, y: -w * 0.04, fill: ct })]);
  view.add(cloud);
  return {
    root: view,
    update(t: number) {
      cloud.x = ((t * 14 + w * 0.3) % (w + 200)) - 100;
      stars.forEach((s, i) => (s.scale = 0.55 + 0.45 * Math.abs(Math.sin(t * (1 + (i % 4) * 0.4) + i * 2))));
    },
  };
}

/** Window frame + glass view + cross bars. Origin = top-left of the glass. */
export function windowFrame(mood: Mood, w: number, h: number, c: Grade, seed = 3): Component {
  const view = windowView(mood, w, h, seed);
  const wood = tones(c('#a8683a'), { dark: c('#6e4020'), light: c('#c98b5a') });
  const root = g({}, [
    shape(rect(-16, -16, w + 32, h + 44), { fill: wood.dark }),
    shape(rect(-16, -16, w + 26, h + 36), { fill: wood.base }),
    view.root,
    shape(rect(w / 2 - 6, 0, 12, h), { fill: wood.base }),
    shape(rect(0, h / 2 - 6, w, 12), { fill: wood.base }),
    shape(rect(-26, h + 6, w + 52, 22), { fill: wood.light }),
    shape(rect(-26, h + 20, w + 52, 8), { fill: wood.dark }),
  ]);
  return { root, update: view.update };
}
