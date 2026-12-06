/** Review scene for the backgrounds kit. Not a story. Every background in every mood, small, with its id. */
import { H, W, defineScene, g, rect, shape, text } from '../../engine';
import { BACKGROUNDS, type Mood } from '../registry';

const MOODS: Mood[] = ['day', 'sunset', 'night'];
const COLS = 5;
const CELL_W = W / COLS; // 216
const K = CELL_W / W; // 0.2
const CELL_H = H * K; // 384

export const bgSheet = defineScene({
  id: 'bg-sheet',
  title: 'Backgrounds: every one, every mood',
  duration: 6,
  build() {
    const defs = Object.values(BACKGROUNDS);
    const cells: { update?: (t: number) => void }[] = [];
    const root = g({ name: 'root' }, [shape(rect(0, 0, W, H), { fill: '#1d3a4a' })]);
    let n = 0;
    for (const def of defs) {
      for (const mood of MOODS) {
        if (mood !== 'day' && !(def.moods ?? []).includes(mood)) continue;
        const comp = def.make({ mood, seed: 7 });
        const col = n % COLS;
        const row = Math.floor(n / COLS);
        const cell = g({ x: col * CELL_W, y: row * CELL_H, scale: K, clip: `M0 0h${W}v${H}h${-W}z` }, [comp.root]);
        root.add(cell, text(`${def.id}:${mood}`, { x: col * CELL_W + CELL_W / 2, y: row * CELL_H + 18, size: 18, fill: '#ffffff', stroke: { color: '#1d3a4a', width: 5, behind: true } }));
        cells.push(comp);
        n++;
      }
    }
    return {
      root,
      background: '#1d3a4a',
      update(t: number) {
        for (const c of cells) c.update?.(t);
      },
    };
  },
});
