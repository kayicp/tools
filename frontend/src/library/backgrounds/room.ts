/** A cozy room: striped wallpaper, window with curtains, framed pictures, bookshelf, plant, wooden floor, rug. */
import { W, circle, g, organic, rect, rng, shape, type Component, type Item } from '../../engine';
import { tones, vol } from '../style';
import { grader, windowFrame, type Mood } from './kit';

export function makeRoom(o: { mood?: Mood; seed?: number } = {}): Component {
  const mood = o.mood ?? 'day';
  const c = grader(mood);
  const root = g({ name: 'room' });
  root.add(shape(rect(0, 0, W, 1920), { fill: c('#c9e6dc') }));
  for (let i = 0; i < 7; i++) root.add(shape(rect(i * 160 + 40, 0, 80, 940), { fill: c('#b3d9cc') }));
  root.add(shape(rect(0, 900, W, 70), { fill: c('#8fb8aa') }), shape(rect(0, 900, W, 56), { fill: c('#fbf6ea') }), shape(rect(0, 900, W, 12), { fill: '#ffffff', opacity: 0.6 }));
  root.add(shape(rect(0, 968, W, 1000), { fill: c('#d9a56b') }), shape(rect(0, 968, W, 16), { fill: c('#efc08a') }));
  for (let i = 0; i < 8; i++) root.add(shape(rect(i * 140 + 30, 984, 7, 140), { fill: c('#b98550') }));
  for (let i = 0; i < 8; i++) root.add(shape(rect(i * 140 - 40, 1124, 7, 160), { fill: c('#b98550') }));

  // rug (lower area, quiet)
  root.add(shape(organic(420, 130, 5, 0.03), { x: 540, y: 1290, fill: c('#e07a8a') }), shape(organic(380, 108, 6, 0.03), { x: 540, y: 1290, fill: c('#f4b0b8') }), shape(organic(300, 80, 7, 0.03), { x: 540, y: 1290, fill: c('#e07a8a') }));

  // window
  const win = windowFrame(mood, 280, 330, c, 9);
  win.root.set({ x: 400, y: 210 });
  root.add(win.root);
  const cT = tones(c('#f08aa8'));
  const curtains = [-1, 1].map((s) => {
    const cu = g({ x: s < 0 ? 392 : 688, y: 190 }, [shape(`M0 0h${s * 56}q${s * 18} 180 ${s * 8} 400h${-s * 66}z`, { fill: cT.dark }), shape(`M0 0h${s * 44}q${s * 16} 180 ${s * 6} 380h${-s * 52}z`, { fill: cT.base })]);
    root.add(cu);
    return cu;
  });

  // framed pictures: a hill + sun picture, and a small one
  const frame = (x: number, y: number, w: number, h: number, seed: number): void => {
    const f = tones(c('#a8683a'), { dark: c('#6e4020'), light: c('#c98b5a') });
    root.add(shape(rect(x - 10, y - 10, w + 20, h + 20), { fill: f.dark }), shape(rect(x - 10, y - 10, w + 14, h + 14), { fill: f.base }), shape(rect(x, y, w, h), { fill: c('#fff3d6') }));
    root.add(shape(circle(x + w * 0.7, y + h * 0.3, w * 0.12), { fill: c('#ffd23f') }), shape(`M${x} ${y + h}L${x} ${y + h * 0.65}Q${x + w * 0.4} ${y + h * 0.4} ${x + w} ${y + h * 0.7}L${x + w} ${y + h}z`, { fill: c(seed % 2 ? '#7fd64a' : '#6bb3d9') }));
  };
  frame(90, 230, 170, 210, 1);
  frame(790, 250, 120, 120, 2);
  frame(840, 430, 140, 110, 3);

  // bookshelf, far left
  const shelfT = tones(c('#a8683a'), { dark: c('#6e4020'), light: c('#c98b5a') });
  root.add(shape(rect(18, 520, 220, 450), { fill: shelfT.dark }), shape(rect(26, 528, 204, 434), { fill: c('#8a5232') }));
  const bookCols = ['#e34b4b', '#3a7bd5', '#e8a33a', '#2f9d6a', '#8a4fc7', '#f2788f'];
  for (let r = 0; r < 3; r++) {
    const rr = rng(70 + r);
    let x = 34;
    const yb = 650 + r * 150;
    while (x < 215) {
      const bw = 16 + rr() * 14;
      const bh = 70 + rr() * 50;
      const t = tones(c(bookCols[Math.floor(rr() * 6)]));
      root.add(shape(rect(x, yb - bh, bw, bh), { fill: t.dark }), shape(rect(x + 2, yb - bh + 3, bw - 7, bh - 6), { fill: t.base }));
      x += bw + 3;
    }
    root.add(shape(rect(26, yb, 204, 12), { fill: shelfT.light }));
  }

  // plant on a stool, far right
  const potT = tones(c('#e8855a'));
  const leafT = tones(c('#4fb86a'));
  const plant = g({ x: 975, y: 965 });
  root.add(shape(rect(940, 850, 70, 12), { fill: shelfT.base }), shape(rect(950, 860, 8, 108), { fill: shelfT.dark }), shape(rect(992, 860, 8, 108), { fill: shelfT.dark }));
  const leaves: Item[] = [];
  for (let i = 0; i < 5; i++) {
    const lf = g({ x: 0, y: -116, rotation: -40 + i * 20 }, [vol(22, 70, leafT, { y: -62, seed: 80 + i, light: false })]);
    leaves.push(lf);
    plant.add(lf);
  }
  plant.add(vol(44, 34, potT, { y: -90, seed: 90, light: false }));
  root.add(plant);
  plant.set({ y: 850 });
  if (mood !== 'day') root.add(shape(organic(190, 120, 3, 0.01), { x: 960, y: 760, fill: '#ffd96a', opacity: 0.18 }));

  return {
    root,
    update(t: number) {
      win.update?.(t);
      curtains.forEach((cu, i) => (cu.scaleX = 1 + Math.sin(t * 1.2 + i * 2.5) * 0.04));
      leaves.forEach((l, i) => (l.rotation = -40 + i * 20 + Math.sin(t * 1.6 + i) * 3));
    },
  };
}
