/**
 * Browser side of `node tools/shot.mjs` (S21). Not part of the app. Renders any scene at any time with any script rows.
 */
import css600 from '@fontsource/fredoka/600.css?inline';
import css700 from '@fontsource/fredoka/700.css?inline';
import { Renderer, auditSafeZones, loadFonts, type Beat, type SceneDef } from '../../src/engine';
import { ACTION_NAMES } from '../../src/library/actions';
import { CAMS, CHARACTERS, FX, PROPS } from '../../src/library/registry';
import { scenes } from '../../src/library/scenes';
import { registerCustom } from '../../src/library/custom';

(window as unknown as Record<string, unknown>).shot = {
  /** What exists right now (for building job lists). */
  names() {
    return { props: Object.keys(PROPS), fx: Object.keys(FX), cams: Object.keys(CAMS), characters: Object.keys(CHARACTERS), actions: [...ACTION_NAMES], scenes: scenes.map((x) => x.id) };
  },
  /** The Studio's Create > Apply: make characters from pasted CREATE lines. Returns what was made and the warnings. */
  create(text: string) {
    return registerCustom(text);
  },
  async init() {
    for (const css of [css600, css700]) {
      const s = document.createElement('style');
      s.textContent = css;
      document.head.appendChild(s);
    }
    await loadFonts(['600 40px Fredoka', '700 40px Fredoka']);
  },
  /** dirs = script rows, row i is a beat from 3*i to 3*i+3 s (so look at t = 3*i + 1.5 for row i). Returns the PNG and the director's warnings. */
  one(scene: string, t: number, scale: number, dirs?: string[]) {
    const def = scenes.find((x) => x.id === scene);
    if (!def) throw new Error('no scene ' + scene);
    const inst = def.build();
    let warn: string[] = [];
    if (dirs) {
      const beats: Beat[] = dirs.map((dir, i) => ({ line: i + 1, start: i * 3, end: i * 3 + 3, dir }));
      warn = (inst.setBeats?.(beats) as string[] | undefined) ?? [];
    }
    const r = new Renderer(scale);
    r.draw(inst, t);
    return { url: r.canvas.toDataURL('image/png'), warn, dur: def.duration };
  },
  /** The Studio's "Audit safe zones" for script rows (3 s per row). Returns the zones that an important item touches, with times. */
  audit(scene: string, dirs: string[]) {
    const def = scenes.find((x) => x.id === scene);
    if (!def) throw new Error('no scene ' + scene);
    const beats: Beat[] = dirs.map((dir, i) => ({ line: i + 1, start: i * 3, end: i * 3 + 3, dir }));
    const directed: SceneDef = {
      ...def,
      duration: dirs.length * 3,
      build: () => {
        const inst = def.build();
        inst.setBeats?.(beats);
        return inst;
      },
    };
    return auditSafeZones(directed).map((v) => `${v.zone} ${v.firstTime.toFixed(1)}-${v.lastTime.toFixed(1)}s`);
  },
};
