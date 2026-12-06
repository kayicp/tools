/** A cartoon street: far skyline, a row of shops with windows and awnings, sidewalk, road, lamp posts. Lit windows at sunset and night. */
import { W, g, organic, rect, rng, shape, type Component, type Item, type Shape } from '../../engine';
import { tones } from '../style';
import { awning, building, glow, grader, makeSky, mix, type Mood } from './kit';

export function makeTownStreet(o: { mood?: Mood; seed?: number } = {}): Component {
  const mood = o.mood ?? 'day';
  const c = grader(mood);
  const rand = rng(o.seed ?? 41);
  const sky = makeSky(mood, { seed: o.seed ?? 41, horizon: 900, clouds: 3 });
  const root = g({ name: 'town-street' }, [sky.root]);
  const GROUND = 940;

  // far skyline: plain pale blocks
  const farC = c('#a9c4e4');
  for (let x = -20; x < W + 40; ) {
    const w = 90 + rand() * 90;
    const h = 150 + rand() * 230;
    root.add(shape(rect(x, GROUND - h, w, h + 20), { fill: farC }), shape(rect(x, GROUND - h, w * 0.3, h + 20), { fill: mix(farC, '#ffffff', 0.18) }));
    x += w + 6;
  }

  const wins: { item: Shape; lit: boolean; ph: number }[] = [];
  const palette = ['#ffb36b', '#7ec8e3', '#f78fa7', '#ffd36b', '#9bd37a'];
  const widths = [250, 220, 270, 230, 240];
  let x = 30;
  const flagSpots: Item[] = [];
  widths.forEach((w, i) => {
    const h = 400 + ((i * 97) % 170);
    const b = building(w, h, {
      seed: 400 + i,
      rows: Math.max(2, Math.round((h - 150) / 120)),
      cols: w > 240 ? 3 : 2,
      base: c(palette[i % palette.length]),
      roof: c(['#b5543d', '#5a6fa8', '#8a5aa8', '#c0463a', '#4a8a6a'][i]),
      glass: c('#bfe6f7'),
      lit: glow(mood, '#bfe6f7'),
      litAmount: mood === 'day' ? 0 : 0.55,
      door: false,
      c,
    });
    const bx = x + w / 2;
    b.item.set({ x: bx, y: GROUND + 20 });
    root.add(b.item);
    for (const w2 of b.windows) wins.push({ ...w2, ph: rand() });
    // shop door and awning on the ground floor
    root.add(shape(`M${bx - 30} ${GROUND + 20}v-120q0 -36 30 -36t30 36v120z`, { fill: tones(c('#8a5a30')).dark }), shape(`M${bx - 23} ${GROUND + 20}v-114q0 -28 23 -28t23 28v114z`, { fill: c('#b97b45') }), shape(organic(5, 5, 7 + i, 0.05), { x: bx + 12, y: GROUND - 50, fill: glow(mood, '#ffe18a') }));
    const aw = awning(w * 0.78, 40, c(['#e34b4b', '#3a7bd5', '#e8a33a', '#2f9d6a', '#8a4fc7'][i]), c('#fff4dc'), c('#7a3030'), 7);
    aw.set({ x: bx, y: GROUND - 205 });
    root.add(aw);
    if (i === 1) flagSpots.push(g({ x: bx + w / 2 - 20, y: GROUND + 20 - h - 30 }));
    x += w + 8;
  });

  // flag on the second roof
  const flag = g({ x: 0, y: 0 }, [shape('M0 0h50q-10 14 0 28h-50z', { fill: c('#e34b4b') })]);
  const pole = g({ x: 0, y: 0 }, [shape(rect(-3, -20, 6, 80), { fill: c('#6b4a2a') }), flag]);
  flagSpots[0].add(pole);
  flag.x = 3;
  flag.y = -20;
  root.add(flagSpots[0]);

  // sidewalk and road: quiet
  const walk = tones(c('#d9d4cc'), { dark: c('#b0aaa2'), light: c('#ebe7e0') });
  root.add(shape(rect(-10, GROUND + 18, W + 20, 120), { fill: walk.dark }), shape(rect(-10, GROUND + 18, W + 20, 100), { fill: walk.base }), shape(rect(-10, GROUND + 18, W + 20, 22), { fill: walk.light }));
  root.add(shape(rect(-10, GROUND + 138, W + 20, 1000), { fill: c('#6b7686') }), shape(rect(-10, GROUND + 138, W + 20, 16), { fill: c('#8a94a3') }));
  for (let i = 0; i < 6; i++) root.add(shape(organic(80 + rand() * 80, 12, 70 + i, 0.1), { x: rand() * W, y: 1220 + rand() * 600, fill: c('#5f6a7a') }));
  for (let i = 0; i < 5; i++) root.add(shape(rect(i * 260 + 40, 1500, 150, 18), { fill: c('#f1e7b8') }));

  // lamp posts (light up when not day)
  for (const lx of [75, 1000]) {
    const lamp = g({ x: lx, y: GROUND + 100 });
    lamp.add(shape(rect(-6, -300, 12, 300), { fill: c('#2f3b4a') }), shape(organic(26, 22, 80, 0.05), { y: -310, fill: c('#2f3b4a') }));
    if (mood !== 'day') lamp.add(shape(organic(92, 92, 81, 0.01), { y: -312, fill: '#ffd96a', opacity: 0.2 }), shape(organic(54, 54, 82, 0.01), { y: -312, fill: '#ffe48a', opacity: 0.35 }));
    lamp.add(shape(organic(17, 17, 83, 0.03), { y: -312, fill: glow(mood, '#fff4c2') }));
    root.add(lamp);
  }

  return {
    root,
    update(t: number) {
      sky.update?.(t);
      flag.scaleX = 0.8 + 0.2 * Math.sin(t * 5);
      flag.rotation = Math.sin(t * 3) * 4;
      if (mood === 'night') for (const w of wins) w.item.fill = w.lit && Math.sin(t * 0.7 + w.ph * 40) > -0.97 ? glow(mood, '#bfe6f7') : c('#bfe6f7');
    },
  };
}
