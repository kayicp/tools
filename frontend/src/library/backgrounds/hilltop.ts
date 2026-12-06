/** A grassy hilltop with mountains far away, one tree, wind in the grass, birds (day), fireflies (night). */
import { W, g, organic, polygon, rect, rng, shape, type Component, type Item } from '../../engine';
import { tones, vol } from '../style';
import { crestY, grader, hill, glow, makeSky, type Mood, type Pt } from './kit';

const wind = (t: number, x: number): number => 0.7 * Math.sin(2 * t - x / 160) + 0.3 * Math.sin(3.7 * t - x / 90 + 1);

export function makeHilltop(o: { mood?: Mood; seed?: number } = {}): Component {
  const mood = o.mood ?? 'day';
  const c = grader(mood);
  const rand = rng(o.seed ?? 31);
  const sky = makeSky(mood, { seed: o.seed ?? 31, horizon: 900, clouds: 3 });
  const root = g({ name: 'hilltop' }, [sky.root]);

  // mountains: a dark body, a lit left face
  const range = (yBase: number, base: string, lit: string, seed: number, count: number): void => {
    const r = rng(seed);
    for (let i = 0; i < count; i++) {
      const cx = -80 + (i + r() * 0.5) * ((W + 160) / count);
      const w = 300 + r() * 160;
      const h = 190 + r() * 150;
      const top: Pt = [cx + (r() - 0.5) * 50, yBase - h];
      root.add(shape(polygon([[cx - w / 2, yBase + 40], top, [cx + w / 2, yBase + 40]]), { fill: c(base) }));
      root.add(shape(polygon([[cx - w / 2, yBase + 40], top, [top[0] + 14, yBase - h * 0.35], [cx - w * 0.1, yBase + 40]]), { fill: c(lit) }));
    }
    root.add(shape(rect(-10, yBase + 30, W + 20, 200), { fill: c(base) }));
  };
  range(900, '#9ab6dc', '#b4cdea', 5, 4);
  range(940, '#7fa4d0', '#9bbbe0', 9, 5);

  const far = hill(root, 1000, 22, 2, tones(c('#8ad65a'), { dark: c('#6cc044'), light: c('#a2e270') }), 3);
  const near = hill(root, 1110, 18, 3, tones(c('#6bcb3b'), { dark: c('#52ae2a'), light: c('#84d953') }), 12);

  // lone tree on the far hill
  const tx = 95;
  const ty = crestY(far, tx) + 6;
  const trunkT = tones(c('#9a6a35'), { dark: c('#6e4620'), light: c('#b98648') });
  const leafT = tones(c('#5fc43a'), { dark: c('#3a9a26'), light: c('#8be063') });
  const crown = g({ x: tx, y: ty - 250 }, [vol(150, 128, leafT, { seed: 60 }), vol(96, 80, leafT, { x: -90, y: 50, seed: 64, light: false }), vol(100, 84, leafT, { x: 96, y: 56, seed: 66, light: false })]);
  root.add(vol(24, 120, trunkT, { x: tx, y: ty - 100, seed: 61, light: false }), crown);

  const sway: { item: Item; x: number; deg: number }[] = [{ item: crown, x: tx, deg: 3 }];
  const blade = 'M-5 0Q-4 -20 2 -34Q2 -16 6 0z';
  for (let i = 0; i < 18; i++) {
    const x = rand() * W;
    const y = crestY(near, x) + 28 + rand() * 330;
    const tuft = g({ x, y, scale: 0.8 + rand() * 0.6 }, [shape(blade, { x: -9, rotation: -22, fill: c('#52ae2a') }), shape(blade, { x: 9, rotation: 20, fill: c('#52ae2a') }), shape(blade, { scaleY: 1.25, fill: c('#84d953') })]);
    sway.push({ item: tuft, x, deg: 14 });
    root.add(tuft);
  }

  const birds: { item: Item; wings: Item[]; y: number; ph: number }[] = [];
  const flies: { item: Item; x: number; y: number; ph: number }[] = [];
  if (mood !== 'night') {
    for (let i = 0; i < 3; i++) {
      const wl = shape('M0 0Q-14 -14 -30 -2Q-14 -6 0 4z', { fill: c('#3b4a66') });
      const wr = shape('M0 0Q14 -14 30 -2Q14 -6 0 4z', { fill: c('#3b4a66') });
      const item = g({ scale: 0.9 - i * 0.12 }, [wl, wr]);
      root.add(item);
      birds.push({ item, wings: [wl, wr], y: 330 + i * 70, ph: i * 0.31 });
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const item = shape(organic(6, 6, 90 + i, 0.05), { fill: glow(mood, '#ffd96a') });
      root.add(item);
      flies.push({ item, x: rand() * W, y: 940 + rand() * 280, ph: rand() * 6 });
    }
  }

  return {
    root,
    update(t: number) {
      sky.update?.(t);
      for (const s of sway) s.item.rotation = s.deg * (0.25 + 0.75 * wind(t, s.x));
      for (const b of birds) {
        const k = (b.ph + t * 0.05) % 1;
        b.item.x = -60 + k * (W + 120);
        b.item.y = b.y + Math.sin(t * 1.3 + b.ph * 9) * 24;
        const f = 0.3 + 0.7 * Math.abs(Math.sin(t * 7 + b.ph * 5));
        for (const w of b.wings) w.scaleY = f;
      }
      for (const f of flies) {
        f.item.x = f.x + Math.sin(t * 0.7 + f.ph) * 60;
        f.item.y = f.y + Math.sin(t * 1.1 + f.ph * 2) * 40;
        f.item.opacity = Math.max(0, Math.sin(t * 2 + f.ph * 3)) ** 2;
      }
    },
  };
}
