/** A low stone arch, dark walls, black-green water across the whole floor with floating carrots and a bright ripple line that drifts sideways. Moods dark morning. */
import { H, W, g, rect, rng, shape, type Component, type Item } from '../../engine';
import { tones } from '../style';
import { lump, pick, placeGrade } from './place-kit';

export const FLOODED_TUNNEL_MOODS = ['dark', 'morning'];

export function makeFloodedTunnel(o: { mood?: string; seed?: number } = {}): Component {
  const mood = pick(o.mood, FLOODED_TUNNEL_MOODS);
  const c = placeGrade(mood);
  const rand = rng(o.seed ?? 16);
  const root = g({ name: 'flooded-tunnel' });
  const stone = tones(c('#5a5a5e'));
  root.add(shape(rect(0, 0, W, H), { fill: c('#2a2a2e') }));
  // far end of the tunnel: black in the dark, pale daylight in the morning
  root.add(shape('M200 960V470Q200 250 540 250T880 470V960z', { fill: stone.dark }), shape('M250 960V480Q250 300 540 300T830 480V960z', { fill: mood === 'morning' ? '#e2f4e8' : '#05080a' }));
  // stone blocks of the arch
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + (i / 10) * Math.PI, rx = 340, ry = 250;
    const x = 540 + Math.cos(a) * rx, y = 480 + Math.sin(a) * ry;
    root.add(shape(lump(x - 34, y - 28, 68, 56, 40 + i, 4), { fill: stone.base }), shape(lump(x - 30, y - 24, 16, 48, 60 + i, 2), { fill: stone.light, opacity: 0.6 }));
  }
  for (let i = 0; i < 14; i++) root.add(shape(lump(rand() * 120, 330 + i * 40, 90 + rand() * 40, 32, 80 + i, 3), { fill: stone.base, opacity: 0.8 }), shape(lump(960 - rand() * 120, 330 + i * 40, 90 + rand() * 40, 32, 100 + i, 3), { fill: stone.base, opacity: 0.8 }));
  // water over the whole floor
  const water = tones(c('#4b6b5e'));
  root.add(shape(rect(0, 700, W, H - 700 + 20), { fill: water.dark }), shape(rect(0, 712, W, H - 712 + 20), { fill: water.base }), shape(rect(0, 700, W, 10), { fill: water.light, opacity: 0.6 }));
  // floating carrots (bob a little)
  const carrots: { it: Item; y: number; ph: number }[] = [];
  const spots: [number, number, number][] = [[120, 800, -12], [330, 900, 8], [560, 770, 5], [790, 905, -6], [960, 810, 10]];
  spots.forEach(([x, y, tilt], i) => {
    const it = g({ x, y, rotation: tilt }, [shape('M-60 0Q0 -24 66 -5Q0 24 -60 0z', { fill: '#c97a2b' }), shape('M-50 -3Q0 -17 54 -5Q0 3 -50 -3z', { fill: '#e89a4a', opacity: 0.8 }), shape('M-60 0l-30 -20l8 20l-8 20z', { fill: '#6b8f4a' })]);
    root.add(it);
    carrots.push({ it, y, ph: i * 1.3 });
  });
  // the bright ripple line: dashes that drift sideways and wrap around (loop)
  const dashes: { s: Item; x: number }[] = [];
  const N = 9, SPAN = 220;
  for (let i = 0; i < N; i++) {
    const s = shape(`M0 0Q50 -14 120 0Q50 10 0 0z`, { y: 820 + (i % 2) * 6, fill: mood === 'morning' ? '#ffffff' : '#d8fff0', opacity: 0.95 });
    root.add(s);
    dashes.push({ s, x: i * SPAN - 200 });
  }
  return {
    root,
    update(t: number) {
      for (const d of dashes) d.s.x = ((((d.x + t * 40) % (N * SPAN)) + N * SPAN) % (N * SPAN)) - 200;
      for (const k of carrots) k.it.y = k.y + Math.sin(t * 1.2 + k.ph) * 4;
    },
  };
}
