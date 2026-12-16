/**
 * Generic cute-critter rig in the flat 3-tone style (docs/STYLE_GUIDE.md).
 * A species is a small spec (look, ears, tail, muzzle, outfit); this file supplies the rest:
 * head, eyes with lids, brows, 8 mouths, 9 expressions, idle life (breathing, blinking,
 * ears, tail), squash, hop, arms, talk.
 *
 * Rig (names): root > shadow, body > tail feet torso outfit armL armR head
 *              head > earL earR face... muzzle eyeL eyeR browL browR mouth extras
 * Local space: origin = ground contact between the feet, y UP is NEGATIVE, ~570 tall.
 * Use: const bun = makeBun(); scene.add(bun.root); in update(t): bun.apply({ expr: 'happy' }, t)
 * apply() is a pure function of (state, t). Never keep animation state anywhere else.
 */
import { Item, clamp, circle, ellipse, g, lerp, organic, rect, shape, type Shape } from '../../engine';
import { tones, vol, type Tones } from '../style';
import { poly3 } from './kit';
import { EARS, EYE_STYLES, TAILS, hideNamed, lashPath, makePatches, patchBlob, makeTeeth, makeWhiskers, pupilParts, type Parts } from './parts';

export type Expr = 'neutral' | 'happy' | 'sad' | 'shocked' | 'angry' | 'smug' | 'scared' | 'thinking' | 'laughing';
export const EXPRESSIONS: Expr[] = ['neutral', 'happy', 'laughing', 'sad', 'shocked', 'angry', 'smug', 'scared', 'thinking'];

export interface Look {
  body: Tones;
  inner: Tones;
  belly: string;
  nose: Tones;
}

/** What every species' make() accepts. look = colors that replace the species' own (Creator, docs/CREATOR.md). outfit = color of the main piece of clothing. */
export interface CharOpts {
  seed?: number;
  palette?: string;
  look?: Partial<Look>;
  outfit?: Tones;
  /** Shape kits and number tweaks from the Creator (characters/parts.ts). */
  parts?: Parts;
}

type MouthKey = 'smile' | 'open' | 'o' | 'frown' | 'grit' | 'smirk' | 'flat' | 'wobble';
interface Face {
  happyEyes: boolean;
  mouth: MouthKey;
  sweat: boolean;
  tears: boolean;
  red: boolean;
  lid: number;
  tilt: number;
  pupil: number;
  lookX: number;
  lookY: number;
  browLy: number;
  browLr: number;
  browRy: number;
  browRr: number;
  blush: number;
  earRot: number;
  mouthOpen: number;
}
const NUM = ['lid', 'tilt', 'pupil', 'lookX', 'lookY', 'browLy', 'browLr', 'browRy', 'browRr', 'blush', 'earRot', 'mouthOpen'] as const;
const F = (o: Partial<Face>): Face => ({
  happyEyes: false, mouth: 'smile', sweat: false, tears: false, red: false, lid: 0, tilt: 0, pupil: 1, lookX: 0, lookY: 0,
  browLy: 0, browLr: 0, browRy: 0, browRr: 0, blush: 0.8, earRot: 0, mouthOpen: 0, ...o,
});
// browXr: degrees, positive = inner end DOWN (angry), negative = inner end UP (sad / worried)
const FACES: Record<Expr, Face> = {
  neutral: F({}),
  happy: F({ mouth: 'open', mouthOpen: 0.55, browLy: -6, browRy: -6, blush: 1, earRot: -4 }),
  laughing: F({ happyEyes: true, mouth: 'open', mouthOpen: 1, browLy: -10, browRy: -10, blush: 1, earRot: -6 }),
  sad: F({ lid: 0.26, tilt: -14, pupil: 1.12, mouth: 'frown', browLy: 3, browRy: 3, browLr: -18, browRr: -18, blush: 0.45, tears: true, earRot: 26 }),
  shocked: F({ pupil: 0.55, mouth: 'o', browLy: -22, browRy: -22, blush: 0.25, earRot: -10 }),
  angry: F({ lid: 0.36, tilt: 20, pupil: 0.9, mouth: 'grit', browLy: 10, browRy: 10, browLr: 22, browRr: 22, blush: 1, red: true, earRot: 6 }),
  smug: F({ lid: 0.5, lookX: -0.3, mouth: 'smirk', browLy: -10, browLr: -6, browRy: 6, browRr: 8, blush: 0.5 }),
  scared: F({ pupil: 0.5, mouth: 'wobble', browLy: -14, browRy: -14, browLr: -18, browRr: -18, blush: 0.15, sweat: true, earRot: 14 }),
  thinking: F({ lid: 0.12, lookX: 0.55, lookY: -0.6, mouth: 'flat', browLy: -14, browRy: 4, browRr: 6, blush: 0.6 }),
};
function mixFace(a: Face, b: Face, k: number): Face {
  const out: Face = { ...(k < 0.5 ? a : b) };
  for (const key of NUM) out[key] = lerp(a[key], b[key], k);
  return out;
}

export interface CritterSpec {
  id: string;
  look: Look;
  head: { rx: number; ry: number };
  eyeY: number;
  mouthY: number;
  earX: number;
  earY: number;
  earBase: number;
  /** Extra eyelid closure always applied. A sly character has some. */
  baseLid: number;
  tailPos: [number, number];
  tailWiggle: number;
  /** 1 (default) = ear points UP from its pivot. -1 = ear hangs DOWN from its pivot (floppy ears). */
  earDir?: 1 | -1;
  makeEar(l: Look, side: -1 | 1): Item;
  makeTail(l: Look): Item;
  makeMuzzle(l: Look): Item;
  /** Return a group in TORSO-CENTER coordinates, clipped to clipD (the torso silhouette). */
  makeOutfit(l: Look, clipD: string): Item;
}

export interface CharState {
  expr: Expr;
  blendTo: Expr | null;
  blend: number;
  lookX: number;
  lookY: number;
  /** 0..1 how much the mouth is talking (flaps open and closed). */
  talk: number;
  /** 0..1 how open the mouth is while talking, from the voice loudness. -1 (default) = no voice: flap on a fixed pattern. */
  talkLevel: number;
  lean: number;
  squash: number;
  hop: number;
  /** Degrees to RAISE each arm outward/upward. 0 = hanging. 90 = out sideways. 170 = straight up. */
  armL: number;
  armR: number;
  /** -1 = automatic blinking, 0..1 = forced closure. */
  blink: number;
  /** Walking (T2, see library/walking.ts): step phase in steps. 0 = standing. 0.5 = left foot highest, 1.5 = right foot highest. */
  walk: number;
  /** How big the steps are: 0 = none, 1 = a walk (foot lift 18 px, bob 8 px, sway 3.5 deg), about 1.7 = a run. */
  walkAmt: number;
  /** Sitting (R-004): 0 = standing, 1 = sitting on a block of bedding. The director eases it over 0.5 s. */
  sit: number;
  /** Back view (R-005): 0 = front, 1 = back. The body squeezes flat at 0.5 and the faces swap there, so 0 to 1 over 0.5 s is a half spin. */
  back: number;
  /** Holding a prop against the chest (R-001): 0 = arms down, 1 = both arms hug it. The director eases it over 0.4 s. */
  hold: number;
  /** Carrying a prop overhead (lift:): 0 = arms down, 1 = both arms stretched up, the prop above the head. Eased by the director over 0.4 s. */
  lift: number;
}
/** Overhead carry: arm angle (180 = straight up, more = leaning inward), how much the short arms stretch (a normal cartoon move), and where the prop's slot sits (character pixels, 0 = feet). */
export const LIFT_ARM = 196;
export const LIFT_STRETCH = 2.1;
export const LIFT_SLOT_Y = -430;
const DEFAULT_STATE: CharState = { expr: 'neutral', blendTo: null, blend: 0, lookX: 0, lookY: 0, talk: 0, talkLevel: -1, lean: 0, squash: 0, hop: 0, armL: 0, armR: 0, blink: -1, walk: 0, walkAmt: 0, sit: 0, back: 0, hold: 0, lift: 0 };

/** Where an accessory part goes. head/face = inside the head group (turns and bobs with it), chest = on the torso under the arms, neck = over the chin (in front of the head), back = behind the whole body. */
export type DressAt = 'head' | 'face' | 'chest' | 'neck' | 'back';

/** Sizes of one character, so an accessory can fit any species. Head-group coordinates: (0,0) = head center, y up is NEGATIVE. */
export interface Dims {
  /** Head half-width and half-height. */
  rx: number;
  ry: number;
  eyeY: number;
  earX: number;
  earY: number;
  /** Where the bottom of the head sits in BODY coordinates (feet at 0,0). Use it for things at the chin or neck. (The head group is pivoted at the neck, 110 below its center: critter.ts `head` y -175, originY 110.) */
  chin: number;
  seed: number;
}

export interface Character {
  id: string;
  root: Item;
  apply(state: Partial<CharState>, t: number): void;
  /** Put a worn thing on (accessories.ts). build gets this character's sizes; update (optional) runs after every apply with the time. Optional so a Character built by hand without it still compiles. */
  /** A group on the chest, under the arms, that travels with the body (hop, walk, sit, squash). The director puts a held prop in it (hold:<prop>). */
  holdSlot?: Item;
  dress?(at: DressAt, part: Item, update?: (t: number) => void): void;
  /** Sizes for accessories. */
  dims?: Dims;
}

const INK = '#42200f';
/** Local y of the feet when the character stands. */
const FOOT_Y = -12;
/** Sitting: how far the head drops (px), how short the trunk gets (fraction of its height), and the bedding color. */
const SIT_DROP = 108;
const SIT_TRUNK = 0.5;
const BEDDING = '#D9C9A8';
const MOUTH_DARK = '#4a1a22';
const TONGUE = '#ff8fa8';

/** Every fill color in an item tree, in drawing order. */
function fillsOf(it: Item, out: string[] = []): string[] {
  const f = (it as { fill?: unknown }).fill;
  if (typeof f === 'string') out.push(f);
  for (const c of it.children) fillsOf(c, out);
  return out;
}

interface EyeParts { root: Item; open: Item; arc: Item; irisG: Item; pupil: Item; lidRot: Item; lid: Item; lashes?: Item; ey: number }
interface EyeOpts { ex?: number; ey?: number; dot?: boolean; sparkle?: boolean; pupil?: string; iris?: Tones; lashes?: boolean }
function makeEye(side: 1 | -1, lidColor: string, seed: number, o: EyeOpts = {}): EyeParts {
  const EX = o.ex ?? 38, EY = o.ey ?? 47;
  const sclera = shape(organic(EX, EY, seed, 0.02), { fill: o.dot ? '#2a1208' : '#ffffff' });
  const pupil = g({}, o.dot ? [] : pupilParts(o.pupil, o.iris, seed));
  const shine = o.dot
    ? [shape(organic(5, 6, seed + 3, 0.03), { x: -5, y: -8, fill: '#ffffff' })]
    : [shape(organic(9.5, 10.5, seed + 3, 0.03), { x: -10, y: -15, fill: '#ffffff' })];
  if (o.sparkle) shine.push(shape(organic(5, 5, seed + 4, 0.03), { x: 12, y: 12, fill: '#ffffff' }), shape(organic(3, 3, seed + 5, 0.03), { x: -16, y: 6, fill: '#ffffff' }));
  const irisG = g(o.dot || (EX === 38 && EY === 47) ? {} : { scaleX: EX / 38, scaleY: EY / 47 }, [pupil, ...shine]);
  const lid = g({}, [shape(rect(-80, -160, 160, 160), { fill: lidColor }), shape(rect(-80, -3, 160, 6), { fill: INK })]);
  const lidRot = g({}, [lid]);
  const clipG = g({ clip: ellipse(0, 0, EX, EY) }, [irisG, lidRot]);
  const open = g({}, [sclera, clipG]);
  const arc = shape('M-31 12Q0 -34 31 12', { fill: null, stroke: { color: INK, width: 13 }, visible: false });
  const lashes = o.lashes ? shape(lashPath(side, EX, EY), { fill: null, stroke: { color: INK, width: 7 } }) : undefined;
  return { root: g({ x: side * 62 }, lashes ? [open, arc, lashes] : [open, arc]), open, arc, irisG, pupil, lidRot, lid, lashes, ey: EY };
}

function makeMouths(): Record<MouthKey, Item> {
  const stroke = { color: INK, width: 8 };
  const openShape = 'M-30 -2Q0 8 30 -2Q28 44 0 50Q-28 44 -30 -2z';
  return {
    smile: shape('M-26 0Q0 30 26 0', { fill: null, stroke }),
    open: g({ originY: -2 }, [
      g({ clip: openShape }, [shape(openShape, { fill: MOUTH_DARK }), shape(organic(19, 13, 5, 0.06), { y: 40, fill: TONGUE })]),
    ]),
    o: g({}, [shape(organic(15, 20, 6, 0.05), { y: 12, fill: MOUTH_DARK }), shape(organic(8, 6, 7, 0.05), { y: 22, fill: TONGUE })]),
    frown: shape('M-24 18Q0 -10 24 18', { fill: null, stroke }),
    grit: g({}, [
      shape('M-30 0Q0 -12 30 0L26 22Q0 30 -26 22z', { fill: MOUTH_DARK }),
      shape('M-25 2Q0 -7 25 2L22 13Q0 19 -22 13z', { fill: '#ffffff' }),
    ]),
    smirk: shape('M-26 8Q6 28 30 -8', { fill: null, stroke }),
    flat: shape('M-20 8L20 4', { fill: null, stroke }),
    wobble: shape('M-28 10Q-14 -6 0 10Q14 26 28 10', { fill: null, stroke }),
  };
}

export function makeCritter(spec: CritterSpec, seed = 0, over?: Partial<Look>, parts?: Parts): Character {
  const L: Look = over ? { ...spec.look, ...over } : spec.look;
  const P: Parts = parts ?? {};
  const hw = P.head?.[0] ?? 1, hh = P.head?.[1] ?? 1;
  const rx = spec.head.rx * hw, ry = spec.head.ry * hh;
  const eyeGap = P.eyeGap ?? 1, eyeSize = P.eyeSize ?? 1;
  const eyeY = spec.eyeY + ((P.eyeY ?? 1) - 1) * 60;
  const mouthY = spec.mouthY + ((P.mouthY ?? 1) - 1) * 60;
  const eyeX = 62 * eyeGap;
  const cheekX = 106 + (eyeGap - 1) * 62;
  const style = P.eyeStyle ? EYE_STYLES[P.eyeStyle] : undefined;
  const baseLid = clamp(spec.baseLid + (P.sleepy ?? 0) * 0.5 + (style?.lid ?? 0), 0, 0.9);
  const s0 = Math.round(seed * 10) + 100;
  const torsoD = organic(96, 92, s0 + 1, 0.04);

  // ---- head ----
  const eg = P.earGap ?? 1;
  const makeEarOf = (side: -1 | 1): { item: Item; side: -1 | 1; dir: 1 | -1; base: number } => {
    const name = P.ear === 'one-up-one-down' ? (side === -1 ? 'long' : 'floppy') : P.ear;
    const kit = name ? EARS[name] : undefined;
    if (!kit) return { item: spec.makeEar(L, side).set({ x: side * spec.earX * hw * eg, y: spec.earY * hh, scale: P.earSize ?? 1 }), side, dir: spec.earDir ?? 1, base: spec.earBase };
    return { item: kit.make(L, side).set({ x: side * rx * kit.ax * eg, y: ry * kit.ay, scale: P.earSize ?? 1 }), side, dir: kit.dir, base: kit.base };
  };
  const ears = [makeEarOf(-1), makeEarOf(1)];
  const earL = ears[0].item, earR = ears[1].item;
  const eo: EyeOpts = { ex: style?.ex, ey: style?.ey, dot: style?.dot, sparkle: style?.sparkle, pupil: P.pupil, iris: P.eyes, lashes: P.lashes };
  const eyeL = makeEye(-1, L.body.base, s0 + 10, eo);
  const eyeR = makeEye(1, L.body.base, s0 + 20, eo);
  for (const [e, side] of [[eyeL, -1], [eyeR, 1]] as const) {
    e.root.x = side * eyeX;
    e.root.y = eyeY;
  }
  const eyeWrap = (e: EyeParts, side: -1 | 1): Item => {
    if (eyeSize === 1 && !style?.tilt) return e.root;
    // blinking sets scaleY on e.root, so size and tilt go on a group around it
    const w = g({ x: e.root.x, y: e.root.y, scale: eyeSize, rotation: -side * (style?.tilt ?? 0) }, [e.root]);
    e.root.x = 0;
    e.root.y = 0;
    return w;
  };
  const eyeWL = eyeWrap(eyeL, -1);
  const eyeWR = eyeWrap(eyeR, 1);
  const browUp = 76 * (0.5 + 0.5 * eyeSize);
  const brow = (side: -1 | 1): Shape =>
    shape('M-26 6Q0 -12 26 6', { x: side * eyeX, y: eyeY - browUp, fill: null, stroke: { color: INK, width: 12 } });
  const browL = brow(-1);
  const browR = brow(1);
  const mouths = makeMouths();
  const mouth = g({ y: mouthY }, Object.values(mouths));
  const blushL = shape(organic(31, 20, s0 + 30, 0.07), { x: -cheekX, y: eyeY + 38, fill: P.cheeks ?? '#ff8fb0' });
  const blushR = shape(organic(31, 20, s0 + 31, 0.07), { x: cheekX, y: eyeY + 38, fill: P.cheeks ?? '#ff8fb0' });
  const sweat = g({ x: rx * 0.74, y: -ry * 0.5 }, [
    shape('M0 -32Q24 4 0 26Q-24 4 0 -32z', { fill: '#5bbcf0' }),
    shape('M-2 -24Q16 2 -1 19Q-16 2 -2 -24z', { fill: '#9be0ff' }),
    shape(circle(-6, 5, 4.5), { fill: '#ffffff' }),
  ]);
  const tear = (side: -1 | 1): Shape =>
    shape('M0 -13Q11 4 0 13Q-11 4 0 -13z', { x: side * (72 + (eyeGap - 1) * 62), y: eyeY + 46, fill: '#8fdcff' });
  const tearL = tear(-1);
  const tearR = tear(1);
  const muzzle = spec.makeMuzzle(L);
  if (P.whiskers) hideNamed(muzzle, 'whiskers'); // a whiskers word replaces the species' own
  const whiskers = P.whiskers && P.whiskers !== 'none' ? [makeWhiskers(P.whiskers, L.body.dark)] : [];
  const teethG = P.teeth && P.teeth !== 'none' ? g({ y: mouthY }, [makeTeeth(P.teeth)]) : undefined;
  const head = g({ name: 'head', x: 0, y: -175, originY: 110 }, [
    earL, earR,
    vol(rx, ry, L.body, { seed: s0 + 2, wobble: 0.03 }),
    blushL, blushR,
    muzzle, ...whiskers,
    eyeWL, eyeWR, browL, browR,
    mouth, ...(teethG ? [teethG] : []), sweat, tearL, tearR,
  ]);

  // ---- body ----
  const arm = (side: -1 | 1): Item => {
    const armD = P.patches ? organic(25, 56, s0 + 40 + side, 0.04) : undefined;
    const a = g({ x: side * 88, y: -160 }, [vol(25, 56, L.body, { y: 48, seed: s0 + 40 + side, light: false, ...(armD ? { d: armD } : {}) })]);
    if (armD && P.patches) a.add(g({ y: 48, clip: armD }, [side === -1 ? patchBlob(P.patches, -2, -20, 17, 20, s0 + 122) : patchBlob(P.patches, 3, -26, 11, 9, s0 + 124)]));
    return a;
  };
  const armL = arm(-1);
  const armR = arm(1);
  const foot = (side: -1 | 1): Item => {
    const mark = P.patches && side === -1; // patches: one medium blob on the left foot (thigh)
    const footD = mark ? organic(52, 27, s0 + 50 + side, 0.04) : undefined;
    const f = vol(52, 27, L.body, { x: side * 54, y: FOOT_Y, seed: s0 + 50 + side, light: false, ...(footD ? { d: footD } : {}) });
    if (footD && P.patches) f.add(g({ clip: footD }, [patchBlob(P.patches, -8, -3, 26, 13, s0 + 123)]));
    return f;
  };
  const footL = foot(-1);
  const footR = foot(1);
  const tailKit = P.tail ? TAILS[P.tail] : undefined;
  const tail = (tailKit ? tailKit.make(L) : spec.makeTail(L)).set({ x: spec.tailPos[0], y: spec.tailPos[1], scale: P.tailSize ?? 1 });
  const tailWiggle = tailKit ? tailKit.wiggle : spec.tailWiggle;
  const torso = vol(96, 92, L.body, { y: -105, d: torsoD, seed: s0 + 3, light: false });
  const belly = shape(organic(56, 62, s0 + 4, 0.05), { x: 2, y: -92, fill: L.belly });
  const patches = P.patches ? makePatches(P.patches, torsoD, s0) : undefined;
  const outfit = spec.makeOutfit(L, torsoD).set({ y: -105 });
  // Back view (R-005): the clothes seen from behind = a plain panel in the outfit's main color with a seam; the pink inside of the ears is hidden.
  const outfitFills = fillsOf(outfit);
  const backColor = outfitFills[1] ?? outfitFills[0];
  const backClothes = backColor
    ? g({ clip: torsoD, visible: false }, [
        vol(112, 80, tones(backColor), { y: 68, seed: s0 + 60, light: false }),
        vol(100, 66, tones(backColor), { y: -6, seed: s0 + 61, light: { x: -24, y: -22, rx: 24, ry: 9, rot: -15 } }),
        shape('M0 -62V66', { fill: null, stroke: { color: tones(backColor).dark, width: 5 } }),
      ]).set({ y: -105 })
    : undefined;
  const bodyFills = new Set([L.body.base, L.body.dark, L.body.light]);
  const innerFills = new Set([L.inner.base, L.inner.dark, L.inner.light].filter((c) => !bodyFills.has(c)));
  const earInner: Item[] = [];
  const findInner = (it: Item): void => {
    const f = (it as { fill?: unknown }).fill;
    if (typeof f === 'string' && innerFills.has(f)) earInner.push(it);
    for (const c of it.children) findInner(c);
  };
  for (const e of ears) findInner(e.item);
  const holdSlot = g({ name: 'hold', y: -105 });
  const faceDress: Item[] = [];
  const chestDress: Item[] = [];
  const body = g({ name: 'body' }, [tail, footL, footR, torso, ...(patches ? [patches] : []), belly, outfit, ...(backClothes ? [backClothes] : []), holdSlot, armL, armR, head]);
  const shadow = shape(organic(135, 27, s0 + 5, 0.05), { y: 8, fill: '#2f7d1c', opacity: 0.4 });
  const baseOrder = [...body.children];
  // Sitting: the parts that squash down with the trunk, and the parts that drop with the head (neck pieces).
  const keep = (it: Item): { it: Item; y0: number; sy0: number } => ({ it, y0: it.y, sy0: it.scaleY });
  const trunk = [tail, torso, ...(patches ? [patches] : []), belly, outfit, ...(backClothes ? [backClothes] : [])].map(keep);
  const neckParts: { it: Item; y0: number; sy0: number }[] = [];
  const bedding = g({ name: 'bedding', y: 8, visible: false }, [
    poly3([[-196, -30], [196, -30], [214, 34], [-214, 34]], tones(BEDDING), { r: 20, inset: 0.88, light: true }),
  ]);
  const root = g({ name: spec.id }, [shadow, bedding, body]);

  const poseEye = (e: EyeParts, side: -1 | 1, f: Face, blink: number): void => {
    e.open.visible = !f.happyEyes;
    e.arc.visible = f.happyEyes;
    e.root.scaleY = 1 - blink * 0.92;
    e.irisG.x = f.lookX * 7;
    e.irisG.y = f.lookY * 8;
    e.pupil.scale = f.pupil;
    e.lidRot.rotation = -side * f.tilt;
    e.lid.y = -e.ey + clamp(f.lid + baseLid) * 2 * e.ey;
    if (e.lashes) e.lashes.visible = !f.happyEyes;
  };

  const dims: Dims = { rx, ry, eyeY, earX: Math.abs(earR.x), earY: earR.y, chin: -175 - 110 + ry * 0.92, seed: s0 };
  const worn: ((t: number) => void)[] = [];

  return {
    id: spec.id,
    root,
    dims,
    holdSlot,
    dress(at, part, update) {
      if (at === 'head' || at === 'face') {
        head.add(part);
        if (at === 'face') faceDress.push(part);
      } else {
        part.parent = body;
        if (at === 'neck') {
          baseOrder.push(part); // after the head = in front of the chin
          neckParts.push(keep(part));
        } else if (at === 'back') {
          baseOrder.unshift(part); // before the tail and feet = behind everything
          trunk.push(keep(part));
        } else {
          baseOrder.splice(baseOrder.indexOf(armL), 0, part); // chest: over the torso, under the arms
          chestDress.push(part);
          trunk.push(keep(part));
        }
        body.children.length = 0;
        body.children.push(...baseOrder);
      }
      if (update) worn.push(update);
    },
    apply(state, t) {
      const s: CharState = { ...DEFAULT_STATE, ...state };
      const fa = FACES[s.expr];
      const f = mixFace(fa, s.blendTo ? FACES[s.blendTo] : fa, clamp(s.blend));
      // state.lookX/lookY (-1..1) add to the face's own gaze, so a character can look at someone.
      f.lookX = clamp(f.lookX + s.lookX, -1, 1);
      f.lookY = clamp(f.lookY + s.lookY, -1, 1);
      const ph = t * 2.6 + seed;

      // Walking: a waddle. sn = +1 when the left foot is highest, -1 when the right foot is. The body bobs up between steps,
      // so a planted foot is moved down by the same amount and stays ON the ground.
      const am = s.walkAmt;
      const sn = am > 0 ? Math.sin(Math.PI * s.walk) : 0;
      const bob = am * 8 * Math.abs(sn);
      // Sitting: the head drops, the trunk gets short, the feet stick out in front a little lower and wider.
      const sit = clamp(s.sit);
      const drop = SIT_DROP * sit;
      const kt = 1 - (1 - SIT_TRUNK) * sit;
      const footY = FOOT_Y + 8 * sit;
      footL.y = footY - am * 18 * Math.max(0, sn) + bob;
      footR.y = footY - am * 18 * Math.max(0, -sn) + bob;
      footL.x = -(54 + 16 * sit);
      footR.x = 54 + 16 * sit;
      footL.scaleX = footR.scaleX = 1 + 0.12 * sit;
      footL.scaleY = footR.scaleY = 1 + 0.12 * sit;
      for (const p of trunk) {
        p.it.y = p.y0 * kt;
        p.it.scaleY = p.sy0 * kt;
      }
      for (const p of neckParts) p.it.y = p.y0 + drop;
      bedding.visible = sit > 0.001;
      bedding.opacity = clamp(sit * 3);
      bedding.scaleX = 0.85 + 0.15 * sit;
      const up = s.hop + bob;
      // Back view: the body squeezes to a sliver at the middle of the turn; from the middle on it shows its back.
      const back = clamp(s.back);
      const isBack = back >= 0.5;
      const flip = Math.max(0.04, Math.abs(Math.cos(Math.PI * back)));

      body.scaleX = (1 + 0.012 * Math.sin(ph + 1) + 0.14 * s.squash) * flip;
      body.scaleY = 1 + 0.018 * Math.sin(ph) - 0.2 * s.squash;
      body.y = -up;
      body.rotation = s.lean + Math.sin(t * 1.3 + seed) * 0.6 + am * 3.5 * sn;
      shadow.scale = 1 - clamp(up / 400) * 0.4;
      shadow.opacity = 0.4 * (1 - clamp(up / 400) * 0.5);

      head.rotation = Math.sin(t * 1.7 + seed) * 1.2 + s.lookX * 3 - s.lean * 0.4;
      head.y = -175 + drop + Math.sin(ph - 0.5) * 2;

      // Walking swings the arms against the feet: the arm on the far side of the lifted foot goes out.
      const swing = am * 11 * sn;
      armL.rotation = 12 + s.armL + Math.sin(ph + 1) * 2 - swing;
      armR.rotation = -(12 + s.armR) - Math.sin(ph + 1) * 2 - swing;
      // A raised arm starts further out and higher, so it rises BESIDE the head, not over the face.
      const reach = Math.max(0, rx - 88) + 8;
      const liftL = clamp((s.armL - 40) / 110);
      const liftR = clamp((s.armR - 40) / 110);
      armL.x = -(88 + reach * liftL);
      armL.y = -160 - 30 * liftL + drop;
      armR.x = 88 + reach * liftR;
      armR.y = -160 - 30 * liftR + drop;
      // sitting: arms hanging at the sides get short and rest on the lap; raised arms keep their length
      armL.scaleY = 1 - 0.6 * sit * (1 - liftL);
      armR.scaleY = 1 - 0.6 * sit * (1 - liftR);
      // Holding a prop: both arms swing in over the chest to hug it (hands at the prop's sides, arms a bit shorter).
      const hold = clamp(s.hold);
      if (hold > 0) {
        armL.rotation = lerp(armL.rotation, -36, hold);
        armR.rotation = lerp(armR.rotation, 36, hold);
        armL.x = lerp(armL.x, -88, hold);
        armR.x = lerp(armR.x, 88, hold);
        armL.y = lerp(armL.y, -160 + drop, hold);
        armR.y = lerp(armR.y, -160 + drop, hold);
        armL.scaleY = lerp(armL.scaleY, 0.74, hold);
        armR.scaleY = lerp(armR.scaleY, 0.74, hold);
      }
      // Carrying a prop overhead: both arms go up and a little inward and stretch, the prop rides above the head.
      const lift = clamp(s.lift);
      if (lift > 0) {
        armL.rotation = lerp(armL.rotation, LIFT_ARM, lift);
        armR.rotation = lerp(armR.rotation, -LIFT_ARM, lift);
        armL.x = lerp(armL.x, -(88 + reach), lift);
        armR.x = lerp(armR.x, 88 + reach, lift);
        armL.y = lerp(armL.y, -175 + drop, lift);
        armR.y = lerp(armR.y, -175 + drop, lift);
        armL.scaleY = lerp(armL.scaleY, LIFT_STRETCH, lift);
        armR.scaleY = lerp(armR.scaleY, LIFT_STRETCH, lift);
      }
      holdSlot.y = lerp(-105 * kt, LIFT_SLOT_Y + drop, lift);
      holdSlot.visible = !isBack;
      // a raised arm must draw in FRONT of the head
      for (const it of [eyeWL, eyeWR, browL, browR, blushL, blushR, muzzle, mouth, ...whiskers, ...faceDress, belly, outfit, ...chestDress]) it.visible = !isBack;
      if (backClothes) backClothes.visible = isBack;
      for (const it of earInner) it.visible = !isBack;
      trunk[0].y0 = isBack ? spec.tailPos[1] + 14 : spec.tailPos[1]; // the tail sits low in the middle of the back
      tail.x = isBack ? 0 : spec.tailPos[0];
      let order = baseOrder;
      if (isBack) {
        order = baseOrder.filter((it) => it !== tail);
        order.splice(order.indexOf(armL), 0, tail); // the tail shows in front of the back of the body
      }
      const front = order.filter((it) => (it === armL && (s.armL > 50 || lift > 0.3)) || (it === armR && (s.armR > 50 || lift > 0.3)) || ((it === armL || it === armR) && sit > 0.3) || ((it === footL || it === footR) && sit > 0.3));
      body.children.length = 0;
      body.children.push(...order.filter((it) => !front.includes(it)), ...front);

      // Floppy ears (dir -1) do the opposite of pointy ones: sad = hang in, happy = swing out a little.
      for (const e of ears) {
        const out = e.base + f.earRot * (e.dir === -1 ? -0.6 : 1) + Math.sin(ph - 1) * 1.6 + am * 5 * Math.sin(2 * Math.PI * s.walk - 1);
        e.item.rotation = e.side * out * e.dir;
      }
      tail.rotation = Math.sin(t * 3 + seed) * tailWiggle;

      const bp = (t + seed * 1.9) % 3.6;
      const autoBlink = bp < 0.16 ? Math.sin((bp / 0.16) * Math.PI) : 0;
      const blink = s.blink >= 0 ? s.blink : autoBlink;
      poseEye(eyeL, -1, f, blink);
      poseEye(eyeR, 1, f, blink);

      browL.y = eyeY - browUp + f.browLy;
      browR.y = eyeY - browUp + f.browRy;
      browL.rotation = f.browLr;
      browR.rotation = -f.browRr;

      let key: MouthKey = f.mouth;
      let openAmt = f.mouthOpen;
      if (s.talk > 0) {
        key = 'open';
        openAmt = s.talkLevel >= 0 ? s.talk * clamp(0.06 + 0.94 * s.talkLevel) : s.talk * clamp(0.35 + 0.5 * Math.sin(t * 14 + seed) + 0.25 * Math.sin(t * 23), 0, 1);
      }
      for (const k of Object.keys(mouths) as MouthKey[]) mouths[k].visible = k === key;
      if (teethG) teethG.visible = !isBack && (key === 'smile' || key === 'open' || key === 'smirk' || key === 'flat' || key === 'wobble');
      mouths.open.scaleY = 0.2 + 0.8 * openAmt;

      const blushColor = f.red ? '#ff5a4a' : (P.cheeks ?? '#ff8fb0');
      blushL.fill = blushColor;
      blushR.fill = blushColor;
      blushL.opacity = clamp(f.blush * (P.blush ?? 1));
      blushR.opacity = clamp(f.blush * (P.blush ?? 1));
      sweat.visible = f.sweat && !isBack;
      sweat.y = -ry * 0.5 + Math.sin(t * 5) * 3;
      for (const [tr, side] of [[tearL, 0], [tearR, 1]] as const) {
        tr.visible = f.tears && !isBack;
        const p = (t * 0.9 + side * 0.4) % 1;
        tr.y = eyeY + 42 + p * 46;
        tr.opacity = 1 - p;
      }
      for (const u of worn) u(t);
    },
  };
}
