/**
 * Engine demo. Not a story: it exists to prove the engine works and to show
 * the techniques (gradients, layered shading, clip, shadows, tweens, captions,
 * seeded randomness). Copy its structure for new scenes.
 */
import {
  Captions,
  H,
  Timeline,
  W,
  blob,
  circle,
  defineScene,
  ellipse,
  g,
  linear,
  radial,
  rect,
  rng,
  shape,
  star,
  type Item,
} from '../../engine';

/** A glossy coin built from 5 layers: rim, face, emboss, highlight, outline. */
function makeCoin(r: number): Item {
  return g({ name: 'coin' }, [
    shape(circle(0, 0, r), { fill: linear(-r, -r, r, r, [[0, '#fff3b0'], [0.45, '#ffc933'], [1, '#d98400']]) }),
    shape(circle(0, 0, r * 0.82), {
      fill: radial(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r * 0.9, [[0, '#ffe680'], [1, '#f2a516']]),
      stroke: { color: '#c77700', width: r * 0.04 },
    }),
    shape(star(0, 0, r * 0.46, r * 0.2, 5), {
      fill: linear(0, -r * 0.5, 0, r * 0.5, [[0, '#d98400'], [1, '#ffb81c']]),
    }),
    shape(
      `M${-r * 0.62} ${-r * 0.2}Q${-r * 0.5} ${-r * 0.62} ${-r * 0.1} ${-r * 0.7}Q${-r * 0.45} ${-r * 0.45} ${-r * 0.62} ${-r * 0.2}z`,
      { fill: 'rgba(255,255,255,0.65)' },
    ),
    shape(circle(0, 0, r), { fill: null, stroke: { color: '#b86a00', width: r * 0.05 } }),
  ]);
}

export const demo = defineScene({
  id: 'demo',
  title: 'Engine demo: coins',
  duration: 10,
  build() {
    const tl = new Timeline();
    const root = g({ name: 'root' });

    // Background (NOT important: it may sit under TikTok's UI)
    const sky = shape(rect(0, 0, W, H), {
      fill: linear(0, 0, 0, H, [[0, '#6fd0ff'], [0.5, '#bfeaff'], [0.75, '#fff3c4']]),
    });
    const sun = shape(circle(840, 420, 260), {
      fill: radial(840, 420, 0, 840, 420, 260, [[0, 'rgba(255,250,210,1)'], [0.35, 'rgba(255,230,120,0.85)'], [1, 'rgba(255,230,120,0)']]),
    });
    const clouds = [0, 1, 2].map((i) =>
      shape(blob(0, 0, 90 + i * 25, i + 3, 0.12, 9), {
        y: 430 + i * 120,
        scaleX: 1.7,
        fill: linear(0, -90, 0, 90, [[0, '#ffffff'], [1, '#dbefff']]),
      }),
    );
    const hillBack = shape(`M0 1180Q260 1060 560 1130T1080 1090V${H}H0z`, {
      fill: linear(0, 1060, 0, 1500, [[0, '#9be45f'], [1, '#58b02c']]),
    });
    const hillFront = shape(`M0 1320Q300 1210 640 1290T1080 1260V${H}H0z`, {
      fill: linear(0, 1220, 0, 1700, [[0, '#7fd64a'], [1, '#3f9a22']]),
    });

    // Hero coin. heroPos pops in (timeline). hero spins and bobs (update).
    const groundShadow = shape(ellipse(0, 0, 170, 34), {
      x: 490,
      y: 1010,
      fill: 'rgba(30,70,10,0.35)',
      filter: 'blur(10px)',
    });
    const hero = makeCoin(170);
    hero.set({ layer: true, shadow: { color: 'rgba(0,0,0,0.28)', blur: 30, y: 24 } });
    const sparks = Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2;
      return shape(star(0, 0, 26, 9, 4), {
        x: Math.cos(a) * 270,
        y: Math.sin(a) * 230,
        fill: '#ffffff',
        blend: 'screen',
      });
    });
    const heroPos = g({ name: 'heroPos', x: 490, y: 760, important: true }, [hero, ...sparks]);
    tl.pop(heroPos, 0.3, 0.6);

    // Coin shower. Seeded random: identical on every render.
    const rand = rng(7);
    const shower = g({ name: 'shower' });
    const drops = Array.from({ length: 14 }, (_, i) => {
      const c = makeCoin(46 + rand() * 20);
      const land = 1180 + rand() * 330;
      c.set({ x: 90 + rand() * 900, y: -150, rotation: rand() * 60 - 30 });
      tl.to(c, 'y', { from: -150, to: land, start: 3.2 + i * 0.22, dur: 1.1, ease: 'outBounce' });
      shower.add(c);
      return { c, phase: rand() * 6 };
    });

    const captions = new Captions([
      { start: 0.6, end: 3.0, text: 'Meet the coin.' },
      { start: 3.2, end: 6.6, text: 'Then it rains coins.' },
      { start: 6.8, end: 9.8, text: 'Pretty, right?' },
    ]);

    root.add(sky, sun, ...clouds, hillBack, groundShadow, hillFront, heroPos, shower, captions);

    return {
      root,
      timeline: tl,
      background: '#6fd0ff',
      update(t: number) {
        clouds.forEach((c, i) => {
          c.x = ((200 + i * 330 + t * (10 + i * 5)) % 1500) - 200;
        });
        const spin = Math.cos(t * 1.6);
        hero.scaleX = Math.sign(spin || 1) * Math.max(0.12, Math.abs(spin));
        hero.y = Math.sin(t * 2) * 16;
        sparks.forEach((s, i) => {
          s.scale = 0.4 + 0.6 * Math.abs(Math.sin(t * 3 + i));
        });
        for (const d of drops) d.c.scaleX = Math.cos(t * 5 + d.phase);
      },
    };
  },
});
