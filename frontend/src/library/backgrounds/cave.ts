/** A cave: layered rock, stalactites, glowing crystals that pulse, a light shaft, drips and dust. */
import { W, g, organic, polygon, rect, rng, shape, type Component, type Item } from '../../engine';
import { tones } from '../style';
import { grader, mix, strip, wavy, type Mood } from './kit';

export function makeCave(o: { mood?: Mood; seed?: number } = {}): Component {
  const mood = o.mood ?? 'day';
  const c = grader(mood);
  const rand = rng(o.seed ?? 71);
  const root = g({ name: 'cave' });
  const rock = tones(c('#6a5f8c'), { dark: c('#463e66'), light: c('#8479a8') });
  root.add(shape(rect(0, 0, W, 1920), { fill: c('#3a3358') }), shape(wavy(430, 40, 3), { fill: c('#463e68') }), shape(wavy(700, 40, 4), { fill: c('#524978') }));

  // light shaft from a hole above
  const shaft = g({ x: 560, y: -40 }, [shape(polygon([[-80, 0], [80, 0], [250, 1080], [-170, 1080]]), { fill: mood === 'night' ? '#9fb4ff' : '#fff2b0', opacity: mood === 'night' ? 0.1 : 0.17 })]);
  root.add(shaft);

  // stalactites
  const tites = (seed: number, y: number, hMin: number, hMax: number, col: string): void => {
    const r = rng(seed);
    let x = -40;
    while (x < W + 40) {
      const w = 90 + r() * 110;
      const h = hMin + r() * (hMax - hMin);
      root.add(shape(polygon([[x, y], [x + w, y], [x + w * (0.4 + r() * 0.2), y + h]]), { fill: col }));
      x += w * 0.8;
    }
  };
  tites(7, -10, 150, 330, c('#4a4170'));
  tites(8, -10, 90, 220, rock.base);
  root.add(shape(strip(-20, 80, 10, 5), { fill: rock.dark }));

  // side walls
  root.add(shape(organic(190, 640, 11, 0.06), { x: -60, y: 640, fill: rock.dark }), shape(organic(170, 620, 12, 0.06), { x: -70, y: 620, fill: rock.base }), shape(organic(190, 640, 13, 0.06), { x: W + 60, y: 650, fill: rock.dark }), shape(organic(170, 620, 14, 0.06), { x: W + 70, y: 630, fill: rock.base }));

  // floor (quiet)
  root.add(shape(wavy(965, 10, 6), { fill: c('#3d3560') }), shape(strip(965, 30, 6, 9), { fill: c('#5a5086') }));
  for (let i = 0; i < 9; i++) root.add(shape(organic(40 + rand() * 80, 12 + rand() * 14, 90 + i, 0.14), { x: rand() * W, y: 1060 + rand() * 780, fill: c('#332c52') }));

  // crystals
  const crystals: { item: Item; ph: number }[] = [];
  const cluster = (x: number, y: number, col: string, seed: number, big: number): void => {
    const r = rng(seed);
    const grp = g({ x, y });
    const ring = shape(organic(150 * big, 90 * big, seed, 0.02), { y: -60 * big, fill: mix(col, c('#3a3358'), 0.8), opacity: 0.6 });
    grp.add(ring);
    for (let i = 0; i < 4; i++) {
      const w = (26 + r() * 20) * big;
      const h = (110 + r() * 120) * big;
      const x0 = (i - 1.5) * 38 * big;
      const t = tones(col);
      const lean = (r() - 0.5) * 40;
      grp.add(shape(polygon([[x0 - w / 2, 0], [x0 - w / 2 + lean, -h * 0.78], [x0 + lean, -h], [x0 + w / 2 + lean, -h * 0.78], [x0 + w / 2, 0]]), { fill: t.dark }), shape(polygon([[x0 - w / 2 + 3, -4], [x0 - w / 2 + lean + 3, -h * 0.76], [x0 + lean - 2, -h + 6], [x0 + lean * 0.4, -4]]), { fill: t.base }), shape(polygon([[x0 - w / 2 + 6, -h * 0.2], [x0 - w / 2 + lean + 6, -h * 0.7], [x0 - w / 2 + lean + 13, -h * 0.68], [x0 - w / 2 + 13, -h * 0.2]]), { fill: t.light }));
    }
    crystals.push({ item: ring, ph: seed });
    root.add(grp);
  };
  cluster(110, 985, '#4fe0e8', 21, 1.2);
  cluster(990, 975, '#f58fd0', 22, 1.1);
  cluster(880, 790, '#7ef0a8', 23, 0.55);
  cluster(190, 640, '#f5d86a', 24, 0.5);

  const motes: { item: Item; x: number; y: number; ph: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const item = shape(organic(4, 4, 40 + i, 0.05), { fill: mood === 'night' ? '#b8c8ff' : '#fff2b0' });
    root.add(item);
    motes.push({ item, x: 420 + rand() * 360, y: 200 + rand() * 800, ph: rand() * 6 });
  }
  const drops = [0, 1].map((i) => {
    const item = shape(organic(5, 8, 60 + i, 0.05), { fill: c('#7fd3f5') });
    root.add(item);
    return { item, x: 320 + i * 400, y0: 260 + i * 50, ph: i * 1.7 };
  });

  return {
    root,
    update(t: number) {
      shaft.rotation = Math.sin(t * 0.35) * 1.2;
      for (const cr of crystals) cr.item.scale = 0.92 + 0.1 * Math.sin(t * 1.8 + cr.ph);
      for (const m of motes) {
        m.item.x = m.x + Math.sin(t * 0.5 + m.ph) * 26;
        m.item.y = m.y - ((t * 14 + m.ph * 30) % 160);
        m.item.opacity = 0.35 + 0.35 * Math.sin(t * 1.4 + m.ph);
      }
      for (const d of drops) {
        const k = ((t * 0.5 + d.ph) % 2) / 2;
        d.item.x = d.x;
        d.item.y = d.y0 + k * k * 700;
        d.item.opacity = k < 0.05 ? 0 : 1;
      }
    },
  };
}
