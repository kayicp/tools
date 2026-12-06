/**
 * Browser side of `node tools/golden.mjs` (T17). Not part of the app. It renders fixed stills and times frames.
 * Everything here is deterministic: same code + same browser = same pixels.
 */
import css600 from '@fontsource/fredoka/600.css?inline';
import css700 from '@fontsource/fredoka/700.css?inline';
import { Renderer, loadFonts, type Beat, type Item } from '../../src/engine';
import { ACTION_NAMES } from '../../src/library/actions';
import { EXPRESSIONS } from '../../src/library/characters/critter';
import { BACKGROUNDS, CAMS, FX, TRANSITIONS } from '../../src/library/registry';
import { scenes } from '../../src/library/scenes';

export interface StillSpec {
  scene: string;
  t: number;
  /** 1 = 1080x1920. Stills use 0.5 (540x960): small files, enough to see faces. */
  scale: number;
  /** Direction rows for script-driven scenes (duo, stage): one beat from 0 to 3 s per string. */
  dirs?: string[];
}

function instance(spec: { scene: string; dirs?: string[] }) {
  const def = scenes.find((s) => s.id === spec.scene);
  if (!def) throw new Error(`no scene "${spec.scene}"`);
  const inst = def.build();
  if (spec.dirs) {
    const beats: Beat[] = spec.dirs.map((dir, i) => ({ line: i + 1, start: i * 3, end: i * 3 + 3, dir }));
    inst.setBeats?.(beats);
  }
  return inst;
}

/** Small fixed hash of the pixels (crypto.subtle is not available on a blank page). Same pixels = same text. */
function hashPixels(data: Uint8ClampedArray): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < data.length; i++) {
    h1 = Math.imul(h1 ^ data[i], 2654435761);
    h2 = Math.imul(h2 ^ data[i], 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

/** What one frame has to draw: visible items, and the expensive kinds (offscreen layers, CSS filters, clips). */
function countItems(root: Item, parentVisible = true): { items: number; layers: number; filters: number; clips: number } {
  const out = { items: 0, layers: 0, filters: 0, clips: 0 };
  const walk = (it: Item): void => {
    if (!it.visible) return;
    out.items++;
    if (it.layer) out.layers++;
    if (it.filter) out.filters++;
    if (it.clip) out.clips++;
    for (const c of it.children) walk(c);
  };
  if (parentVisible) walk(root);
  return out;
}

const api = {
  async init(): Promise<void> {
    for (const css of [css600, css700]) {
      const style = document.createElement('style');
      style.textContent = css;
      document.head.appendChild(style);
    }
    await loadFonts(['600 40px Fredoka', '700 40px Fredoka']);
  },
  /** What exists right now, read from the registries, so new things get golden stills without editing the tool. */
  catalog() {
    return {
      faces: [...EXPRESSIONS] as string[],
      actions: [...ACTION_NAMES],
      backgrounds: Object.values(BACKGROUNDS).map((b) => ({ id: b.id, moods: (b.moods ?? ['day']) as string[] })),
      fx: Object.values(FX).map((f) => ({ id: f.id, dur: f.dur })),
      cams: Object.keys(CAMS),
      trans: Object.keys(TRANSITIONS),
    };
  },
  still(spec: StillSpec): { png: string; hash: string } {
    const r = new Renderer(spec.scale);
    r.draw(instance(spec), spec.t);
    const px = r.ctx.getImageData(0, 0, r.canvas.width, r.canvas.height).data;
    return { png: r.canvas.toDataURL('image/png'), hash: hashPixels(px) };
  },
  /** Share of pixels that differ by more than 8 (of 255) in any channel. 1 = everything. */
  async diff(png: string, baselinePng: string): Promise<number> {
    const load = (src: string) =>
      new Promise<HTMLImageElement>((ok, bad) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = () => bad(new Error('image did not load'));
        im.src = src;
      });
    const [a, b] = await Promise.all([load(png), load(baselinePng)]);
    if (a.width !== b.width || a.height !== b.height) return 1;
    const read = (im: HTMLImageElement) => {
      const c = document.createElement('canvas');
      c.width = im.width;
      c.height = im.height;
      const x = c.getContext('2d', { willReadFrequently: true });
      if (!x) throw new Error('no 2d canvas');
      x.drawImage(im, 0, 0);
      return x.getImageData(0, 0, c.width, c.height).data;
    };
    const da = read(a);
    const db = read(b);
    let n = 0;
    for (let i = 0; i < da.length; i += 4) {
      if (Math.abs(da[i] - db[i]) > 8 || Math.abs(da[i + 1] - db[i + 1]) > 8 || Math.abs(da[i + 2] - db[i + 2]) > 8) n++;
    }
    return n / (da.length / 4);
  },
  /** Milliseconds per frame over `frames` frames at 30 fps, including a 1-pixel readback so the GPU/CPU work really finishes. */
  timing(spec: { scene: string; dirs?: string[]; scale: number }, frames: number): { avg: number; p95: number; max: number } {
    const r = new Renderer(spec.scale);
    const inst = instance(spec);
    const ms: number[] = [];
    r.draw(inst, 0); // warm-up: caches, first-use allocations
    for (let i = 0; i < frames; i++) {
      const t0 = performance.now();
      r.draw(inst, 0.5 + i / 30);
      r.ctx.getImageData(0, 0, 1, 1);
      ms.push(performance.now() - t0);
    }
    ms.sort((a, b) => a - b);
    const avg = ms.reduce((s, v) => s + v, 0) / ms.length;
    return { avg, p95: ms[Math.floor(0.95 * (ms.length - 1))], max: ms[ms.length - 1], ...countItems(inst.root) };
  },
};

export type GoldenApi = typeof api;
(window as unknown as { golden: GoldenApi }).golden = api;
