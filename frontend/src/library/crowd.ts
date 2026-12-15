/**
 * The crowd (R-003): up to twelve small, dim extra bunnies in two loose rows behind the characters.
 * Not full characters (that would be 12 x 100 shapes): each one is about 20 flat shapes.
 * The director owns the cues (crowd words in director.ts); this file only draws. A frame is a pure function of t and the cues.
 */
import { GROUND_Y, SLOT_X, circle, clamp, g, shape, type Item } from '../engine';
import { tones, vol, type Tones } from './style';

export interface CrowdCue {
  t: number;
  kind: 'idle' | 'cheer' | 'point' | 'clear';
  /** How many bunnies (1..12). Only on cues that say it. */
  n?: number;
  /** Where `point` aims (stage x). */
  x?: number;
}

export const CROWD_MAX = 12;
/** Seconds the crowd takes to appear and to vanish, and how long a cheer lasts. */
const FADE = 0.5;
const CHEER = 0.8;
const BODY_COLORS = ['#9A9A8E', '#C9B79C', '#7A5B3A'];
/** Aim target height for `point` (a character's chest). */
const POINT_Y = GROUND_Y - 250;

/** Standing places in the order they fill up when fewer than 12 are asked for: both rows, left and right mixed. */
const SPOTS: { x: number; y: number; s: number }[] = [
  { x: 150, y: GROUND_Y - 36, s: 0.56 }, { x: 905, y: GROUND_Y - 80, s: 0.48 }, { x: 515, y: GROUND_Y - 80, s: 0.48 },
  { x: 700, y: GROUND_Y - 34, s: 0.57 }, { x: 330, y: GROUND_Y - 78, s: 0.49 }, { x: 960, y: GROUND_Y - 38, s: 0.55 },
  { x: 40, y: GROUND_Y - 82, s: 0.47 }, { x: 405, y: GROUND_Y - 32, s: 0.58 }, { x: 745, y: GROUND_Y - 84, s: 0.47 },
  { x: 255, y: GROUND_Y - 40, s: 0.56 }, { x: 600, y: GROUND_Y - 36, s: 0.57 }, { x: 840, y: GROUND_Y - 34, s: 0.55 },
];

/** Mix a hex color toward a cold dark grey, so the crowd is dimmer than the main characters. */
function dim(hex: string, k: number): string {
  const v = parseInt(hex.slice(1), 16);
  const mix = (c: number, to: number): string => Math.round(c + (to - c) * k).toString(16).padStart(2, '0');
  return '#' + mix((v >> 16) & 255, 70) + mix((v >> 8) & 255, 72) + mix(v & 255, 84);
}

interface Bunny {
  root: Item;
  armL: Item;
  armR: Item;
  earL: Item;
  earR: Item;
  body: Item;
  spot: { x: number; y: number; s: number };
  seed: number;
}

function makeBunny(i: number): Bunny {
  const seed = i * 7 + 3;
  const T: Tones = tones(dim(BODY_COLORS[i % 3], 0.18));
  const inner = tones(dim('#E7C9C9', 0.35));
  const ear = (side: -1 | 1): Item => g({ x: side * 38, y: -318, rotation: side * 12 }, [vol(26, 70, T, { y: -52, seed: seed + side, light: false }), vol(12, 46, inner, { y: -50, seed: seed + 5 + side, light: false })]);
  const earL = ear(-1);
  const earR = ear(1);
  const arm = (side: -1 | 1): Item => g({ x: side * 78, y: -150 }, [vol(21, 60, T, { y: 52, seed: seed + 9 + side, light: false })]);
  const armL = arm(-1);
  const armR = arm(1);
  const foot = (side: -1 | 1): Item => vol(32, 17, T, { x: side * 40, y: -12, seed: seed + 11 + side, light: false });
  const eye = (side: -1 | 1): Item => shape(circle(side * 34, -246, 11), { fill: '#2a1a14' });
  const body = g({}, [
    foot(-1), foot(1),
    vol(82, 80, T, { y: -92, seed: seed + 1, light: false }),
    earL, earR,
    vol(92, 82, T, { y: -246, seed: seed + 2 }),
    eye(-1), eye(1),
    shape(circle(0, -222, 8), { fill: '#d98fa0' }),
    armL, armR,
  ]);
  const root = g({ visible: false }, [vol(60, 14, tones(dim('#3f7d2c', 0.3)), { y: 6, seed: seed + 4, light: false }), body]);
  return { root, armL, armR, earL, earR, body, spot: SPOTS[i], seed };
}

const smooth = (k: number): number => k * k * (3 - 2 * k);

export interface Crowd {
  root: Item;
  /** Pose every bunny for time t from the director's cues (time order). */
  update(t: number, cues: CrowdCue[]): void;
}

export function makeCrowd(): Crowd {
  const bunnies = Array.from({ length: CROWD_MAX }, (_, i) => makeBunny(i));
  const root = g({ name: 'crowd' }, [...bunnies].sort((a, b) => a.spot.y - b.spot.y).map((b) => b.root)); // far row first
  return {
    root,
    update(t, cues) {
      // The span that is showing now: from the first non-clear cue after the last clear cue that has happened.
      let lastClear = -1;
      let upto = -1;
      for (let i = 0; i < cues.length && cues[i].t <= t; i++) {
        upto = i;
        if (cues[i].kind === 'clear') lastClear = i;
      }
      let vis = 0;
      let n = CROWD_MAX;
      let mode: CrowdCue | null = null;
      if (upto > lastClear) {
        const first = cues[lastClear + 1];
        vis = clamp((t - first.t) / FADE);
        for (let i = lastClear + 1; i <= upto; i++) {
          if (cues[i].n !== undefined) n = cues[i].n as number;
          mode = cues[i];
        }
      } else if (lastClear >= 0) {
        // fading out after a clear, if anything was showing before it
        let shownBefore = -1;
        for (let i = lastClear - 1; i >= 0; i--) {
          if (cues[i].kind === 'clear') break;
          shownBefore = i;
        }
        if (shownBefore >= 0) {
          vis = 1 - clamp((t - cues[lastClear].t) / FADE);
          for (let i = shownBefore; i < lastClear; i++) {
            if (cues[i].n !== undefined) n = cues[i].n as number;
            mode = cues[i];
          }
        }
      }
      root.visible = vis > 0 && mode !== null;
      if (!root.visible || !mode) return;
      const p = t - mode.t;
      const cheer = mode.kind === 'cheer' && p < CHEER ? p / CHEER : -1;
      const aim = mode.kind === 'point' ? smooth(clamp(p / 0.3)) : 0;
      bunnies.forEach((b, i) => {
        const on = i < n;
        // appear / vanish: each pops in a little after the one before it
        const local = clamp(vis * 1.4 - (i / CROWD_MAX) * 0.4);
        b.root.visible = on && local > 0.001;
        if (!b.root.visible) return;
        const sc = b.spot.s * smooth(local);
        const ph = t * 1.7 + b.seed;
        const lag = (i % 4) * 0.05;
        const hop = cheer >= 0 ? Math.sin(Math.PI * clamp((p - lag) / (CHEER * 0.7))) * 90 : 0;
        b.root.x = b.spot.x;
        b.root.y = b.spot.y - hop * b.spot.s;
        b.root.scaleX = sc;
        b.root.scaleY = sc;
        b.root.rotation = Math.sin(ph) * 1.6;
        b.body.scaleY = 1 + Math.sin(ph + 1) * 0.015;
        // ears: a small twitch now and then
        const tw = (t * 0.33 + b.seed * 0.37) % 1;
        const twitch = tw < 0.07 ? Math.sin((tw / 0.07) * Math.PI) * 16 : 0;
        b.earL.rotation = -12 - twitch;
        b.earR.rotation = 12 + (i % 2 === 0 ? 0 : twitch);
        // arms: swing a little, go up on a cheer, aim at the place on a point
        let aL = 14 + Math.sin(ph + 1) * 3;
        let aR = 14 + Math.sin(ph + 2) * 3;
        if (cheer >= 0) {
          const up = smooth(clamp((p - lag) / 0.15)) * (1 - smooth(clamp((p - 0.6) / 0.2)));
          aL += (160 - aL) * up;
          aR += (160 - aR) * up;
        }
        b.armL.rotation = aL;
        b.armR.rotation = -aR;
        if (aim > 0) {
          const aimAt = (shoulderX: number): number => {
            const dx = (mode.x ?? SLOT_X.center) - (b.spot.x + shoulderX * b.spot.s);
            const dy = POINT_Y - (b.spot.y - 150 * b.spot.s);
            return (Math.atan2(-dx, dy) * 180) / Math.PI;
          };
          b.armL.rotation += (aimAt(-78) - b.armL.rotation) * aim;
          b.armR.rotation += (aimAt(78) - b.armR.rotation) * aim;
        }
      });
    },
  };
}
