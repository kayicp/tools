/**
 * Review scene for the accessories kit (T6 rest). Not a story. Everything comes from the registries,
 * so a new accessory added in accessories.ts shows up here by itself.
 * cast-accessories: one page per accessory (2 s each), the accessory on every character in a grid.
 * Even characters wear the default color, odd ones the second color.
 */
import { H, W, defineScene, g, text } from '../../engine';
import { makeMeadow } from '../backgrounds/meadow';
import { dressUp } from '../dress';
import { ACCESSORIES, CHARACTERS } from '../registry';

const PAGE = 2;

export const castAccessories = defineScene({
  id: 'cast-accessories',
  title: 'Cast: accessories (one page per accessory, 2 s each)',
  duration: Math.max(1, Object.keys(ACCESSORIES).length) * PAGE,
  build() {
    const bg = makeMeadow();
    const ids = Object.keys(CHARACTERS);
    const accs = Object.keys(ACCESSORIES);
    const cols = 3;
    const rows = Math.ceil(ids.length / cols);
    const cellW = W / cols;
    const rowH = H / rows;
    const k = Math.min(cellW / 400, rowH / 640);
    // one set of characters per accessory (each page has its own, so nothing is undressed or redressed while playing)
    const pages = accs.map((acc, a) => {
      const colors = ACCESSORIES[acc].colors;
      const cast = ids.map((id, i) => {
        const c = CHARACTERS[id].make({ seed: i + 1 });
        c.root.set({ x: cellW * ((i % cols) + 0.5), y: rowH * (Math.floor(i / cols) + 0.9), scale: k, important: true });
        dressUp(c, [i % 2 === 0 ? acc : `${acc}:${colors[1] ?? colors[0]}`], () => undefined);
        return c;
      });
      const label = text(acc, { x: W / 2, y: 40, size: 38, fill: '#ffffff', stroke: { color: '#1d3a4a', width: 8, behind: true } });
      return { root: g({ name: acc }, [...cast.map((c) => c.root), label]), cast, a };
    });
    const root = g({ name: 'root' }, [bg.root, ...pages.map((p) => p.root)]);
    return {
      root,
      background: '#7fd3f5',
      update(t: number) {
        bg.update?.(t);
        const now = Math.min(accs.length - 1, Math.floor(t / PAGE));
        for (const p of pages) {
          p.root.visible = p.a === now;
          if (p.a === now) for (const c of p.cast) c.apply({ expr: 'happy' }, t);
        }
      },
    };
  },
});
