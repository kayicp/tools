/** Review scene for the props kit. Not a story. Shows every prop with its id. */
import { H, W, defineScene, g, rect, shape, text } from '../../engine';
import { PROP_KIT } from '../props';

const COLS = 5;
const CELL_W = 200;
const CELL_H = 250;

export const propSheet = defineScene({
  id: 'prop-sheet',
  title: 'Props: every prop',
  duration: 6,
  build() {
    const left = (W - COLS * CELL_W) / 2 + CELL_W / 2;
    const items = PROP_KIT.map((def, i) => {
      const p = def.make();
      const x = left + (i % COLS) * CELL_W;
      const y = 340 + Math.floor(i / COLS) * CELL_H;
      p.root.set({ x, y });
      const name = text(def.id, { x, y: y + 112, size: 26, fill: '#1d3a4a' });
      return { p, node: g({}, [p.root, name]) };
    });
    return {
      root: g({ name: 'root' }, [shape(rect(0, 0, W, H), { fill: '#9fd9ef' }), ...items.map((it) => it.node)]),
      background: '#9fd9ef',
      update(t: number) {
        for (const it of items) it.p.update?.(t);
      },
    };
  },
});
