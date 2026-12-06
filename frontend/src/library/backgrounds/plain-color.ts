/** Plain backdrop: one flat color, a floor band, and a few slow flat bubbles. For scenes where the scenery must not compete. */
import { H, W, circle, g, organic, rect, rng, shape, type Component, type Item } from '../../engine';
import { strip, type Mood } from './kit';

export function makePlainColor(o: { mood?: Mood; seed?: number } = {}): Component {
  const mood = o.mood ?? 'day';
  // Own colors per mood: warm creams turn grey if graded to night.
  const k = { day: ['#ffe7a6', '#ffd77a', '#f7c968', '#ffe19a', '#eebb55', '#fff2c4'], sunset: ['#ffc09a', '#ffa87e', '#f09070', '#ffd0a8', '#e07e62', '#ffe0c0'], night: ['#27368c', '#31429e', '#1b2a6b', '#3a4cae', '#16225e', '#4a5cc0'] }[mood];
  const rand = rng(o.seed ?? 21);
  const root = g({ name: 'plain-color' });
  root.add(shape(rect(0, 0, W, H), { fill: k[0] }), shape(strip(940, 90, 6, 3), { fill: k[1] }));
  root.add(shape(`M-120 1010Q540 990 1200 1010V${H}H-120z`, { fill: k[2] }), shape(`M-120 1010Q540 990 1200 1010V1030Q540 1010 -120 1030z`, { fill: k[3] }));
  for (let i = 0; i < 7; i++) root.add(shape(organic(90 + rand() * 90, 14 + rand() * 12, 40 + i, 0.12), { x: rand() * W, y: 1120 + rand() * 640, fill: k[4] }));
  const dots: { item: Item; x: number; y: number; sp: number; ph: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const item = shape(circle(0, 0, 10 + rand() * 22), { fill: (i % 2 ? k[5] : k[1]) });
    root.add(item);
    dots.push({ item, x: rand() * W, y: 200 + rand() * 760, sp: 0.02 + rand() * 0.03, ph: rand() });
  }
  return {
    root,
    update(t: number) {
      for (const d of dots) {
        const k = (d.ph + t * d.sp) % 1;
        d.item.x = d.x + Math.sin(t * 0.8 + d.ph * 9) * 18;
        d.item.y = d.y - k * 240 + 120;
        d.item.opacity = Math.sin(k * Math.PI);
      }
    },
  };
}
