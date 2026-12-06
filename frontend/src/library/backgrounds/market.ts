/** An open-air market: two striped stalls with produce, bunting across the top, far houses, cobblestones. */
import { W, circle, g, organic, rect, rng, shape, type Component, type Item } from '../../engine';
import { tones } from '../style';
import { awning, building, grader, makeSky, type Mood } from './kit';

export function makeMarket(o: { mood?: Mood; seed?: number } = {}): Component {
  const mood = o.mood ?? 'day';
  const c = grader(mood);
  const rand = rng(o.seed ?? 61);
  const sky = makeSky(mood, { seed: o.seed ?? 61, horizon: 900, clouds: 2 });
  const root = g({ name: 'market' }, [sky.root]);
  const GROUND = 960;

  [[120, 330, '#f7c59a', '#b5543d'], [430, 280, '#bcd7ee', '#5a6fa8'], [760, 360, '#f2a3b8', '#8a5aa8'], [1010, 300, '#c9e3a0', '#4a8a6a']].forEach(([x, h, base, roof], i) => {
    const b = building(250, Number(h), { seed: 600 + i, rows: 2, cols: 2, base: c(String(base)), roof: c(String(roof)), glass: c('#bfe6f7'), lit: mood === 'day' ? c('#bfe6f7') : '#ffd96a', litAmount: mood === 'day' ? 0 : 0.5, c });
    b.item.set({ x: Number(x), y: GROUND - 60 });
    root.add(b.item);
  });

  root.add(shape(rect(-10, GROUND - 60, W + 20, 2000), { fill: c('#cdbb9c') }), shape(rect(-10, GROUND - 60, W + 20, 18), { fill: c('#e3d3b6') }));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) root.add(shape(organic(46, 17, 800 + r * 20 + i, 0.1), { x: i * 130 + (r % 2) * 65, y: GROUND + 16 + r * 62, fill: c('#b8a583') }));
  for (let i = 0; i < 6; i++) root.add(shape(organic(80 + rand() * 80, 12, 70 + i, 0.1), { x: rand() * W, y: 1250 + rand() * 600, fill: c('#bfac8a') }));

  const wood = tones(c('#a8683a'), { dark: c('#6e4020'), light: c('#c98b5a') });
  const stall = (cx: number, a: string, b: string, fruit: string[], flip: number): void => {
    root.add(shape(rect(cx - 140, 560, 12, 400), { fill: wood.dark }), shape(rect(cx + 128, 560, 12, 400), { fill: wood.dark }));
    root.add(shape(rect(cx - 150, 760, 300, 210), { fill: wood.dark }), shape(rect(cx - 150, 760, 296, 200), { fill: wood.base }), shape(rect(cx - 150, 760, 300, 24), { fill: wood.light }));
    for (let i = 0; i < 4; i++) root.add(shape(rect(cx - 120 + i * 80, 800, 8, 150), { fill: wood.dark, opacity: 0.55 }));
    const aw = awning(320, 56, c(a), c(b), c('#7a3030'), 8);
    aw.set({ x: cx, y: 540 });
    root.add(aw);
    // produce piles on the counter
    fruit.forEach((col, k) => {
      const t = tones(c(col));
      const px = cx - 92 + k * 92;
      for (let j = 0; j < 6; j++) {
        const fx = px + ((j % 3) - 1) * 24 + (j > 2 ? 12 : 0);
        const fy = 748 - (j > 2 ? 22 : 0) + flip * 0;
        root.add(shape(circle(fx, fy, 19), { fill: t.dark }), shape(circle(fx - 2, fy - 2, 16), { fill: t.base }), shape(organic(6, 3.5, 40 + j, 0.1), { x: fx - 7, y: fy - 9, rotation: -30, fill: t.light }));
      }
      root.add(shape(`M${px - 48} 748h96l-8 30h-80z`, { fill: c('#d8a35f') }));
    });
  };
  stall(150, '#e34b4b', '#fff4dc', ['#e34b4b', '#ffb33a', '#7fd64a'], 0);
  stall(930, '#2f7bd5', '#fff4dc', ['#ffd23f', '#8a4fc7', '#ff8a4a'], 1);

  // bunting
  const flags: Item[] = [];
  const cols = ['#e34b4b', '#ffd23f', '#3a7bd5', '#2f9d6a', '#f2788f'];
  const sag = (x: number): number => 300 + 90 * Math.sin((x / W) * Math.PI);
  root.add(shape(`M-10 ${sag(0) - 4}Q540 ${sag(540) + 90} 1090 ${sag(0) - 4}`, { fill: null, stroke: { color: c('#4a3a2a'), width: 5 } }));
  for (let i = 0; i < 12; i++) {
    const x = 60 + i * 87;
    const fl = g({ x, y: 296 + 90 * Math.sin(((x + 20) / W) * Math.PI) + 8 }, [shape('M-24 0h48l-24 56z', { fill: c(cols[i % 5]) })]);
    flags.push(fl);
    root.add(fl);
  }

  return {
    root,
    update(t: number) {
      sky.update?.(t);
      flags.forEach((f, i) => (f.rotation = Math.sin(t * 2.2 + i * 0.8) * 7));
    },
  };
}
