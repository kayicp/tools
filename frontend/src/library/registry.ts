/**
 * THE REGISTRY: the one place that lists every prop, background, effect, character, camera move and transition.
 * The director (director.ts) reads these lists, so a thing listed here works in script direction words
 * AND shows up in the Studio's "Direction words" help by itself.
 *
 * Add a thing: build it in its own file (steps: docs/HOW_TO_ADD.md), then add ONE line below
 * (look for "ADD HERE"). Never edit director.ts to add a thing.
 * Everything here is generic, with plain ids.
 */
import { H, W, type Component, type Item } from '../engine';
import { BURROW_DOOR_MOODS, makeBurrowDoor } from './backgrounds/burrow-door';
import { STEPPING_STONES_MOODS, makeSteppingStones } from './backgrounds/stepping-stones';
import { THE_BOARD_MOODS, makeTheBoard } from './backgrounds/the-board';
import { MILL_FLOOR_MOODS, makeMillFloor } from './backgrounds/mill-floor';
import { THE_COUNTER_MOODS, makeTheCounter } from './backgrounds/the-counter';
import { MILL_WALL_OF_DOORS_MOODS, makeMillWallOfDoors } from './backgrounds/mill-wall-of-doors';
import { FLOODED_TUNNEL_MOODS, makeFloodedTunnel } from './backgrounds/flooded-tunnel';
import { THE_SHOP_MOODS, makeTheShop } from './backgrounds/the-shop';
import { MILL_GATE_MOODS, makeMillGate } from './backgrounds/mill-gate';
import { BURROW_ROW_MOODS, makeBurrowRow } from './backgrounds/burrow-row';
import { makeCave } from './backgrounds/cave';
import { makeHilltop } from './backgrounds/hilltop';
import { makeMarket } from './backgrounds/market';
import { makeMeadow } from './backgrounds/meadow';
import { makePlainColor } from './backgrounds/plain-color';
import { makeRoom } from './backgrounds/room';
import { makeShopInterior } from './backgrounds/shop-interior';
import { makeTownStreet } from './backgrounds/town-street';
import { makeBun } from './characters/bun';
import { makeBear } from './characters/bear';
import { makeCat } from './characters/cat';
import { makeChick } from './characters/chick';
import { makeDog } from './characters/dog';
import { makeFox } from './characters/fox';
import { makeFrog } from './characters/frog';
import { makeMouse } from './characters/mouse';
import { makePig } from './characters/pig';
import { makeSheep } from './characters/sheep';
import type { CharOpts, Character } from './characters/critter';
import { makeRat } from './characters/rat';
import { CAM_MOVES } from './cameras';
import { FX_KIT } from './effects';
import { TRANS_KIT } from './transitions';
import { ACCESSORY_KIT, type AccessoryDef } from './accessories';
import { PROP_KIT, type PropDef } from './props';

export type { PropDef } from './props';

/* ---------- Contract types (same shapes as docs/TASK_NOTES.md "HOW TO ADD YOUR THING") ---------- */

export type Mood = 'day' | 'sunset' | 'night';

export interface BackgroundDef {
  id: string;
  /** Moods this background really has. Missing = day only. The director warns about other moods. */
  moods?: string[];
  make(o?: { mood?: Mood; seed?: number }): Component;
}

export interface FxDef {
  id: string;
  /** Seconds it plays. */
  dur: number;
  /**
   * 'local' (default): drawn around (0,0). The director moves it to the `@slot` (default: center), at face height.
   * 'screen': covers the whole 1080x1920 stage and is drawn where it is (confetti, flash, vignette, rain...).
   */
  area?: 'local' | 'screen';
  /** update(s): s = seconds since the effect started, 0 up to dur. Must be a pure function of s. */
  make(o: { seed: number; scale?: number }): { root: Item; update(s: number): void };
}

export interface CharacterDef {
  id: string;
  /** Names of the color variants make({ palette }) accepts, besides 'default'. */
  palettes?: string[];
  /** Size on top of CHAR_SCALE (1 = normal). Made characters (library/create/) can set it; the stage scene applies it. */
  scale?: number;
  make(o?: CharOpts): Character;
}

/** Camera pose. x,y = the world point at the screen center. offX/offY = screen-space shake. Same fields as engine/camera.ts. */
export interface CamPose {
  x: number;
  y: number;
  zoom: number;
  rotation: number;
  offX: number;
  offY: number;
}

export interface CamDef {
  id: string;
  /** Seconds the move takes. */
  dur: number;
  /**
   * Pose `s` seconds after the move started, given the pose it started from.
   * For s >= dur return the pose the camera STAYS in (a push-in stays zoomed; a shake or punch returns `from`).
   * Pure function. `arg` = text after the colon, like "bun" in cam:follow:bun. `target` = where that character stands (design px), if arg names one.
   */
  pose(s: number, from: CamPose, o: { arg?: string; target?: { x: number; y: number } }): CamPose;
}

export interface TransDef {
  id: string;
  /** Seconds. A `set:` on the same line swaps the background at the midpoint (dur / 2). */
  dur: number;
  /** Covers the whole stage, drawn above everything except captions. update(s): s = seconds since the start, 0 up to dur. */
  make(o: { seed: number }): { root: Item; update(s: number): void };
}

/* ---------- Registries ---------- */

const byId = <T extends { id: string }>(list: T[]): Record<string, T> => Object.fromEntries(list.map((d) => [d.id, d]));

/** Props (T4). New props go into PROP_KIT in props/index.ts. */
export const PROPS: Record<string, PropDef> = byId(PROP_KIT);

/** Backgrounds (T5). */
export const BACKGROUNDS: Record<string, BackgroundDef> = byId<BackgroundDef>([
  { id: 'meadow', moods: ['day', 'sunset', 'night'], make: (o) => makeMeadow({ seed: o?.seed, mood: o?.mood }) },
  { id: 'hilltop', moods: ['day', 'sunset', 'night'], make: (o) => makeHilltop(o) },
  { id: 'plain-color', moods: ['day', 'sunset', 'night'], make: (o) => makePlainColor(o) },
  { id: 'town-street', moods: ['day', 'sunset', 'night'], make: (o) => makeTownStreet(o) },
  { id: 'shop-interior', moods: ['day', 'sunset', 'night'], make: (o) => makeShopInterior(o) },
  { id: 'room', moods: ['day', 'sunset', 'night'], make: (o) => makeRoom(o) },
  { id: 'market', moods: ['day', 'sunset', 'night'], make: (o) => makeMarket(o) },
  { id: 'cave', moods: ['day', 'sunset', 'night'], make: (o) => makeCave(o) },
  { id: 'burrow-door', moods: BURROW_DOOR_MOODS, make: (o) => makeBurrowDoor(o) },
  { id: 'stepping-stones', moods: STEPPING_STONES_MOODS, make: (o) => makeSteppingStones(o) },
  { id: 'the-board', moods: THE_BOARD_MOODS, make: (o) => makeTheBoard(o) },
  { id: 'mill-floor', moods: MILL_FLOOR_MOODS, make: (o) => makeMillFloor(o) },
  { id: 'the-counter', moods: THE_COUNTER_MOODS, make: (o) => makeTheCounter(o) },
  { id: 'mill-wall-of-doors', moods: MILL_WALL_OF_DOORS_MOODS, make: (o) => makeMillWallOfDoors(o) },
  { id: 'flooded-tunnel', moods: FLOODED_TUNNEL_MOODS, make: (o) => makeFloodedTunnel(o) },
  { id: 'the-shop', moods: THE_SHOP_MOODS, make: (o) => makeTheShop(o) },
  { id: 'mill-gate', moods: MILL_GATE_MOODS, make: (o) => makeMillGate(o) },
  { id: 'burrow-row', moods: BURROW_ROW_MOODS, make: (o) => makeBurrowRow(o) },
  // ADD HERE: backgrounds
]);

/** Effects (T7). */
export const FX: Record<string, FxDef> = byId<FxDef>([
  ...FX_KIT, // library/effects.ts
  // ADD HERE: effects
]);

/** Characters (T6). */
export const CHARACTERS: Record<string, CharacterDef> = byId<CharacterDef>([
  { id: 'bun', make: (o) => makeBun(o) },
  { id: 'rat', make: (o) => makeRat(o) },
  { id: 'cat', palettes: ['orange', 'black'], make: (o) => makeCat(o) },
  { id: 'pig', palettes: ['brown', 'grey'], make: (o) => makePig(o) },
  { id: 'fox', palettes: ['grey', 'white'], make: (o) => makeFox(o) },
  { id: 'dog', palettes: ['black', 'white'], make: (o) => makeDog(o) },
  { id: 'bear', palettes: ['polar', 'black'], make: (o) => makeBear(o) },
  { id: 'chick', palettes: ['pink', 'blue'], make: (o) => makeChick(o) },
  { id: 'sheep', palettes: ['grey', 'pink'], make: (o) => makeSheep(o) },
  { id: 'frog', palettes: ['teal', 'yellow'], make: (o) => makeFrog(o) },
  { id: 'mouse', palettes: ['brown', 'white'], make: (o) => makeMouse(o) },
  // ADD HERE: characters
]);

/** Accessories (T6 rest): things a character wears. New ones go into ACCESSORY_KIT in library/accessories.ts. */
export const ACCESSORIES: Record<string, AccessoryDef> = byId(ACCESSORY_KIT);

/** Camera moves (T8). */
export const CAMS: Record<string, CamDef> = byId<CamDef>([
  ...CAM_MOVES, // library/cameras.ts
  // ADD HERE: camera moves (or add them inside cameras.ts)
]);

/** Transitions (T9). */
export const TRANSITIONS: Record<string, TransDef> = byId<TransDef>([
  ...TRANS_KIT, // library/transitions.ts
  // ADD HERE: transitions (or add them inside transitions.ts)
]);

export const CAM_REST: CamPose = { x: W / 2, y: H / 2, zoom: 1, rotation: 0, offX: 0, offY: 0 };
