/** Props (request book RQ): paint-pot, brush, nail, hammer, blue-door, ladder, bucket, purse, coin-tin, shift-bell, iron-bracket, carrot. */
import { clamp, ease, g, lerp, organic, shape } from '../../engine';
import { tones } from '../style';
import { cut, cutPath, patch, prop, slab, tube } from './kit';

const red = tones('#B3231F', { dark: '#7d1713', light: '#d4453a' });
const tin = tones('#8C8C8C', { dark: '#5f5f5f', light: '#bdbdbd' });
const iron = tones('#4A4237', { dark: '#2e2922', light: '#6a6050' });
const pale = tones('#C9A66B', { dark: '#9c7b4a', light: '#e6cf9f' });
const mud = tones('#6B4A2F', { dark: '#472f1d', light: '#8c6644' });
const blue = tones('#2E5FA3', { dark: '#1d3f73', light: '#5185c9' });
const gold = tones('#E8B84B', { dark: '#b88a22', light: '#fbe08c' });
const rail = tones('#9C7B4A', { dark: '#6e5330', light: '#c4a672' });
const carrotC = tones('#C97A2B', { dark: '#8f4f16', light: '#e89e55' });
const leaf = tones('#6B8F4A', { dark: '#466430', light: '#93b672' });

/** A dented tin pot full of thick red paint, red smears down the side, one drip every 2 s. */
export const paintPot = prop('paint-pot', (seed) => {
  const drip = g({}, [shape('M0 0V9Q0 15 5 15Q10 15 10 9V0Z', { fill: red.base })]);
  return {
    parts: [
      shape('M-38 -20Q-62 -52 0 -64Q62 -52 38 -20', { stroke: { color: iron.base, width: 3.5, cap: 'round' } }),
      cut(cutPath([[-42, -28], [42, -28], [35, 52], [-35, 52]], 10, seed, 1.6), tin, 8, [
        patch(-30, 4, 5, 22, tin.light, seed + 1, 4),
        patch(24, 30, 9, 6, tin.dark, seed + 2),
        shape('M-14 -24V6Q-12 20 -9 6V-24Z', { fill: red.base }),
        shape('M10 -24V26Q13 36 17 22V-24Z', { fill: red.base }),
      ]),
      cut(organic(44, 13, seed + 3, 0.03), red, 5),
      patch(-14, -30, 14, 3, red.light, seed + 4, -6),
      g({ x: 30, y: -24 }, [drip]),
    ].map((it, i) => (i === 4 ? g({ y: -2 }, [it]) : g({ y: 10 }, [it]))),
    update(t: number) {
      const p = (t % 2) / 2;
      drip.y = lerp(0, 44, ease.inQuad(p));
      drip.opacity = 1 - clamp((p - 0.8) / 0.2);
      drip.scaleY = 0.6 + 0.6 * p;
    },
    grip: { x: 46, y: -10 },
  };
});

/** A short wooden brush, tip down and pointed, fat tip loaded with red. Hovers. */
export const brush = prop('brush', (seed) => {
  const all = g({ rotation: 14, originY: -20 }, [
    cut(cutPath([[-10, -100], [10, -100], [8, -8], [-8, -8]], 7, seed, 1), pale, 6),
    patch(-4, -60, 2.4, 36, pale.light, seed + 1, 2),
    cut(slab(0, 8, 24, 32, 4, seed + 2), iron, 5),
    cut(cutPath([[-13, 22], [13, 22], [15, 52], [9, 80], [0, 100], [-9, 80], [-15, 52]], 8, seed + 3, 1), tones('#d8c8a0', { dark: '#a89466' }), 6),
    shape('M-14 54Q-16 80 -8 82L0 100L8 82Q16 80 14 54Q0 48 -14 54Z', { fill: red.dark }),
    shape('M-13 54Q-15 78 -7 80L0 97L7 80Q14 78 13 54Q0 49 -13 54Z', { fill: red.base }),
    patch(-5, 66, 2.5, 10, red.light, seed + 4, 4),
  ]);
  return {
    parts: [g({ y: 0 }, [all])],
    update(t: number) {
      all.y = Math.sin(t * 2.2) * 5;
      all.rotation = 14 + Math.sin(t * 1.6) * 2.5;
    },
    grip: { x: 0, y: -60 },
  };
});

/** A single iron nail with a flat round head and a slightly bent point. */
export const nail = prop('nail', (seed) => ({
  parts: [
    cut(cutPath([[-4.5, -24], [4.5, -24], [4.5, 18], [8, 31], [1, 32], [-4.5, 20]], 2, seed, 0.5), iron, 3),
    cut(organic(16, 6, seed + 1, 0.04), iron, 3),
    patch(-5, -28, 6, 1.8, iron.light, seed + 2, -6),
  ].map((it, i) => (i === 1 ? g({ y: -26 }, [it]) : it)),
  grip: { x: 0, y: -26 },
}));

/** A small iron hammer, held end up. Swings down and back twice after it appears. */
export const hammer = prop('hammer', (seed) => {
  const swing = g({ originY: 74 }, [
    cut(slab(0, 22, 16, 106, 6, seed), pale, 5),
    patch(-3, 14, 2.2, 38, pale.light, seed + 1, 2),
    cut(cutPath([[-40, -48], [26, -48], [34, -40], [34, -20], [26, -12], [-40, -12], [-30, -30]], 6, seed + 2, 1.2), iron, 7),
    shape('M26 -44L50 -38L50 -22L26 -16Z', { fill: iron.dark }),
    patch(-18, -40, 12, 3, iron.light, seed + 3, -4),
  ]);
  let t0 = 0;
  const upd = (t: number): void => {
    const s = t - t0 - 0.5;
    let r = 0;
    for (let k = 0; k < 2; k++) {
      const p = s - k * 0.45;
      if (p >= 0 && p < 0.25) r = 62 * ease.inCubic(p / 0.25);
      else if (p >= 0.25 && p < 0.45) r = 62 * (1 - ease.outCubic((p - 0.25) / 0.2));
    }
    swing.rotation = r;
  };
  upd(0);
  return {
    parts: [swing],
    start(t: number) {
      t0 = t;
    },
    update: upd,
    grip: { x: 0, y: 60 },
  };
});

/** A small plank door, hinges at the top, a brass hook, three chalk marks low down. */
export const blueDoor = prop('blue-door', (seed) => {
  const planks: string[] = [];
  for (const x of [-26, 0, 26]) planks.push(`M${x} -112V58`);
  return {
    parts: [
      cut(slab(0, -26, 104, 182, 8, seed, 1.6), blue, 9, [
        shape(planks.join(''), { stroke: { color: blue.dark, width: 3 } }),
        patch(-38, -60, 5, 52, blue.light, seed + 1, 2),
        shape('M-26 38l10 -8M-4 40l9 -9M18 38l10 -8', { stroke: { color: '#F4EEDC', width: 4.5, cap: 'round' } }),
      ]),
      cut(slab(-24, -98, 34, 11, 3, seed + 2), iron, 3),
      cut(slab(24, -98, 34, 11, 3, seed + 3), iron, 3),
      patch(-38, -98, 2.4, 2.4, iron.light, seed + 4),
      patch(38, -98, 2.4, 2.4, iron.light, seed + 5),
      tube('M30 -20q14 0 14 12q0 10 -10 10', 6, gold),
    ].map((it) => g({ y: 7 }, [it])),
    grip: { x: 44, y: -10 },
  };
});

/** A wooden step ladder, one and a half characters tall, leaning a little, dark foot caps. */
export const ladder = prop('ladder', (seed) => {
  const rungs: ReturnType<typeof cut>[] = [];
  for (let i = 0; i < 6; i++) rungs.push(cut(slab(0, -330 + i * 72, 92, 15, 4, seed + 10 + i), rail, 4));
  return {
    parts: [
      g({ originY: 65, rotation: 3 }, [
        cut(slab(-46, -163, 15, 456, 5, seed), rail, 5, [patch(-3, -150, 2.4, 190, rail.light, seed + 1, 1)]),
        cut(slab(46, -163, 15, 456, 5, seed + 2), rail, 5, [patch(-3, -150, 2.4, 190, rail.light, seed + 3, 1)]),
        ...rungs,
        cut(slab(-46, 58, 20, 14, 4, seed + 4), iron, 3),
        cut(slab(46, 58, 20, 14, 4, seed + 5), iron, 3),
      ]),
    ],
    grip: { x: 0, y: -140 },
  };
});

/** A dented tin bucket, thick mud over the rim and running down the side. Use `tilt` to pour. */
export const bucket = prop('bucket', (seed) => ({
  parts: [
    shape('M-46 -58Q-16 -128 48 -62', { stroke: { color: iron.base, width: 4, cap: 'round' } }),
    cut(cutPath([[-52, -56], [52, -56], [42, 62], [-42, 62]], 10, seed, 1.6), tin, 9, [
      patch(-36, 0, 5, 40, tin.light, seed + 1, 3),
      patch(22, 38, 10, 7, tin.dark, seed + 2),
      shape('M-30 -50V6Q-27 24 -22 8V-50Z', { fill: mud.base }),
      shape('M8 -50V30Q12 46 18 28V-50Z', { fill: mud.base }),
      shape('M34 -50V-6Q37 6 41 -4V-50Z', { fill: mud.dark }),
    ]),
    cut(organic(53, 12, seed + 3, 0.03), mud, 4),
    patch(-14, -60, 14, 3, mud.light, seed + 4, -6),
  ].map((it, i) => (i === 0 ? it : g({ y: 4 }, [it]))),
  grip: { x: 54, y: -40 },
}));

/** A fat brown cloth purse with a gathered neck and a drawstring with two loose ends. */
export const purse = prop('purse', (seed) => ({
  parts: [
    cut(organic(46, 40, seed, 0.04), mud, 9, [patch(-18, -10, 6, 14, mud.light, seed + 1, 20), shape('M-36 20Q-10 32 20 28', { stroke: { color: mud.dark, width: 3 } })]),
    cut(cutPath([[-14, -52], [14, -52], [28, -8], [-28, -8]], 8, seed + 2, 1.2), mud, 5),
    shape('M-22 -44Q0 -36 22 -44', { stroke: { color: mud.dark, width: 6 } }),
    shape('M-20 -46Q0 -39 20 -46', { stroke: { color: pale.base, width: 3.5 } }),
    tube('M6 -42Q26 -52 30 -30', 4.5, pale),
    tube('M0 -42Q-18 -50 -26 -26', 4.5, pale),
  ].map((it) => g({ y: 18 }, [it])),
  grip: { x: 0, y: -10 },
}));

/** A small dented tin, no lid, three gold coins at the bottom, one bent rim. */
export const coinTin = prop('coin-tin', (seed) => ({
  parts: [
    cut(cutPath([[-32, -18], [32, -18], [27, 26], [-27, 26]], 6, seed, 1.2), tin, 6, [patch(-22, 4, 3, 14, tin.light, seed + 1, 3), patch(16, 18, 6, 4, tin.dark, seed + 2)]),
    shape('M-34 -20Q0 -34 34 -20Q30 -12 0 -10Q-30 -12 -34 -20Z', { fill: tin.dark }),
    shape(`M-30 -19Q0 -30 30 -19Q26 -12 0 -10Q-26 -12 -30 -19Z`, { fill: '#2a2a2a' }),
    cut(organic(8, 4, seed + 3, 0.04), gold, 2),
    cut(organic(8, 4, seed + 4, 0.04), gold, 2),
    cut(organic(8, 4, seed + 5, 0.04), gold, 2),
    shape('M10 -29Q24 -30 34 -20', { stroke: { color: tin.light, width: 3.5, cap: 'round' } }),
  ].map((it, i) => (i === 3 ? g({ x: -12, y: -14 }, [it]) : i === 4 ? g({ x: 2, y: -13 }, [it]) : i === 5 ? g({ x: 15, y: -15 }, [it]) : g({ y: 8 }, [it]))),
  grip: { x: 0, y: 0 },
}));

/** A small dark iron bell hung from a short beam with a pull rope. Use `ring`. */
export const shiftBell = prop('shift-bell', (seed) => ({
  parts: [
    cut(slab(0, -42, 64, 10, 3, seed), pale, 4),
    tube('M0 -36V-26', 5, iron),
    cut(cutPath([[-12, -28], [12, -28], [22, 10], [34, 28], [-34, 28], [-22, 10]], 12, seed + 1, 1), iron, 7),
    shape('M-35 28H35', { stroke: { color: '#C9C2B2', width: 5, cap: 'round' } }),
    patch(-8, -6, 3, 14, iron.light, seed + 2, 6),
    patch(0, 30, 6, 6, iron.dark, seed + 3),
    shape('M0 32Q-6 44 0 52Q6 58 0 66', { stroke: { color: pale.base, width: 3.5, cap: 'round' } }),
  ].map((it) => g({ y: 2 }, [it])),
  grip: { x: 0, y: 60 },
}));

/** A bare iron angle bracket bolted to the wall with a pale dust ring around it, nothing on it. */
export const ironBracket = prop('iron-bracket', (seed) => ({
  parts: [
    patch(-6, 0, 32, 36, '#cbc6b9', seed, 0),
    patch(-6, 0, 24, 28, '#dad6ca', seed + 1, 0),
    cut(cutPath([[-22, -30], [-8, -30], [-8, 14], [28, 14], [28, 28], [-22, 28]], 3, seed + 2, 0.6), iron, 4),
    shape('M-8 8L14 14', { stroke: { color: iron.dark, width: 4 } }),
    patch(-15, -18, 3, 3, '#8d8372', seed + 3),
    patch(-15, 14, 3, 3, '#8d8372', seed + 4),
    patch(-16, -24, 2, 5, iron.light, seed + 5, 3),
  ],
  grip: { x: 0, y: 0 },
}));

/** An orange carrot with three green tops and two ridge lines. */
export const carrot = prop('carrot', (seed) => ({
  parts: [
    g({ rotation: 18 }, [
      cut(cutPath([[-22, -38], [22, -38], [10, 38], [0, 56], [-9, 36]], 9, seed, 1.2), carrotC, 8, [
        shape('M-14 -18Q-4 -14 6 -18M-10 6Q0 10 8 6', { stroke: { color: carrotC.dark, width: 3, cap: 'round' } }),
        patch(-12, -16, 3, 16, carrotC.light, seed + 1, 8),
      ]),
      cut(cutPath([[0, -36], [-6, -66], [0, -80], [6, -66]], 3, seed + 2, 0.6), leaf, 3),
      g({ rotation: -26, y: 0 }, [cut(cutPath([[0, -36], [-6, -62], [0, -76], [6, -62]], 3, seed + 3, 0.6), leaf, 3)]),
      g({ rotation: 28, y: 0 }, [cut(cutPath([[0, -36], [-6, -58], [0, -70], [6, -58]], 3, seed + 4, 0.6), leaf, 3)]),
    ]),
  ].map((it) => g({ y: 6 }, [it])),
  grip: { x: 0, y: 0 },
}));
