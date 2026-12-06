/** Inside a small shop: wall, wooden counter, shelves with jars and boxes, a window, hanging lamps, plank floor. */
import { W, g, organic, rect, rng, shape, type Component, type Item } from '../../engine';
import { tones } from '../style';
import { glow, grader, windowFrame, type Mood } from './kit';

export function makeShopInterior(o: { mood?: Mood; seed?: number } = {}): Component {
  const mood = o.mood ?? 'day';
  const c = grader(mood);
  const root = g({ name: 'shop-interior' });
  const wall = tones(c('#f4dba9'), { dark: c('#dfc085'), light: c('#fff0cc') });
  const wood = tones(c('#b9764a'), { dark: c('#8a5232'), light: c('#d49563') });
  root.add(shape(rect(0, 0, W, 1920), { fill: wall.base }));
  for (let i = 0; i < 8; i++) root.add(shape(rect(i * 150 + 20, 0, 60, 800), { fill: wall.light, opacity: 0.45 }));
  root.add(shape(rect(0, 770, W, 200), { fill: wood.dark }), shape(rect(0, 770, W, 188), { fill: wood.base }), shape(rect(0, 770, W, 18), { fill: wood.light }));
  for (let i = 0; i < 9; i++) root.add(shape(rect(i * 125 + 20, 800, 8, 150), { fill: wood.dark, opacity: 0.5 }));

  // floor: wide planks, joints staggered per row
  root.add(shape(rect(0, 958, W, 1000), { fill: c('#c98b5a') }), shape(rect(0, 958, W, 20), { fill: c('#e0a874') }));
  for (let r = 0; r < 6; r++) {
    const y = 978 + r * 150;
    root.add(shape(rect(0, y + 140, W, 8), { fill: c('#a9683f') }));
    for (let i = 0; i < 4; i++) root.add(shape(rect(((i * 330 + r * 140) % 1200) - 60, y, 8, 142), { fill: c('#a9683f') }));
  }

  // window
  const win = windowFrame(mood, 300, 330, c, 5);
  win.root.set({ x: 390, y: 190 });
  root.add(win.root);
  const curtainT = tones(c('#e0566a'));
  const curtains = [-1, 1].map((s) => {
    const cu = g({ x: s < 0 ? 380 : 700, y: 170, originX: 0, originY: 0 }, [shape(`M0 0h${s * 50}q${s * 16} 200 ${s * 10} 380h${-s * 62}z`, { fill: curtainT.dark }), shape(`M0 0h${s * 40}q${s * 14} 200 ${s * 8} 360h${-s * 50}z`, { fill: curtainT.base })]);
    root.add(cu);
    return cu;
  });

  // shelves with jars and boxes
  const shelf = (x: number, y: number, w: number, seed: number): void => {
    const r = rng(seed);
    root.add(shape(rect(x, y, w, 16), { fill: wood.dark }), shape(rect(x, y, w, 11), { fill: wood.light }));
    let cx = x + 18;
    while (cx < x + w - 50) {
      const bw = 34 + r() * 36;
      const bh = 50 + r() * 60;
      const col = ['#e34b4b', '#3a7bd5', '#e8a33a', '#2f9d6a', '#8a4fc7', '#f2788f'][Math.floor(r() * 6)];
      const t = tones(c(col));
      if (r() < 0.5) {
        root.add(shape(organic(bw / 2, bh / 2, Math.floor(r() * 99), 0.04), { x: cx + bw / 2, y: y - bh / 2, fill: t.dark }), shape(organic(bw / 2 - 5, bh / 2 - 5, Math.floor(r() * 99), 0.04), { x: cx + bw / 2 - 2, y: y - bh / 2 - 2, fill: t.base }), shape(rect(cx + bw / 2 - 10, y - bh - 6, 20, 10), { fill: c('#7a4a2a') }));
      } else {
        root.add(shape(rect(cx, y - bh, bw, bh), { fill: t.dark }), shape(rect(cx + 2, y - bh + 2, bw - 8, bh - 6), { fill: t.base }), shape(rect(cx + 2, y - bh + 2, bw * 0.25, bh - 6), { fill: t.light }));
      }
      cx += bw + 10;
    }
  };
  shelf(30, 400, 300, 1);
  shelf(30, 600, 300, 2);
  shelf(750, 400, 300, 3);
  shelf(750, 600, 300, 4);

  // hanging lamps
  const lamps: Item[] = [];
  for (const lx of [210, 870]) {
    const lamp = g({ x: lx, y: 0, originX: 0, originY: 0 });
    lamp.add(shape(rect(-3, 0, 6, 150), { fill: c('#4a3a2a') }), shape('M-60 210Q-60 160 0 156Q60 160 60 210z', { fill: c('#e8a33a') }), shape('M-48 206Q-48 170 0 166Q-10 190 -20 206z', { fill: c('#f4c46a') }));
    if (mood !== 'day') lamp.add(shape(organic(120, 70, 9, 0.01), { y: 262, fill: '#ffd96a', opacity: 0.2 }));
    lamp.add(shape(organic(20, 14, 10, 0.05), { y: 214, fill: glow(mood, '#fff4c2') }));
    root.add(lamp);
    lamps.push(lamp);
  }
  if (mood === 'sunset') root.add(shape('M420 980L680 980L900 1500L330 1500z', { fill: '#ffd28a', opacity: 0.22 }));

  return {
    root,
    update(t: number) {
      win.update?.(t);
      lamps.forEach((l, i) => (l.rotation = Math.sin(t * 1.3 + i * 2) * 2.2));
      curtains.forEach((cu, i) => (cu.scaleX = 1 + Math.sin(t * 1.1 + i * 3) * 0.04));
    },
  };
}
