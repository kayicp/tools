// Names mirror app/src/menus.ts (authoritative). If menus.ts changes, update this file.
export type ColorName =
  | "cream" | "snow_white" | "sunset_orange" | "honey_yellow" | "leaf_green" | "mint" | "sky_blue" | "ocean_blue"
  | "lavender" | "grape_purple" | "bubblegum_pink" | "rose_red" | "cocoa_brown" | "caramel" | "charcoal" | "silver";
export type Species = "cat" | "dog" | "bunny" | "bear" | "fox" | "pig" | "rat" | "chimp";
export type Expression =
  | "neutral" | "happy" | "laugh" | "excited" | "sad" | "cry" | "angry" | "scared" | "surprised" | "shy"
  | "smug" | "sleepy" | "confused" | "love" | "mischievous" | "determined";
export type Slot = "head" | "face" | "neck" | "body" | "back";
export type MouthMode = "auto" | "closed" | "open_small" | "open_wide";
export type Tone = { base: string; shadow: string; highlight: string; outline: string };
export type Pose = {
  bodyRot?: number; headRot?: number; headDx?: number; headDy?: number;
  gaze?: number; // open dot eyes look this far forward (the way the body faces), in rig units
  armLRot?: number; armRRot?: number; legLRot?: number; legRRot?: number;
  tailRot?: number; earLRot?: number; earRRot?: number;
  squashX?: number; squashY?: number;
  /** hand offsets in the rig's 400x500 units (+x = toward the way the character faces, +y = down); the held item moves with the right hand */
  handLDx?: number; handLDy?: number; handRDx?: number; handRDy?: number;
  /** both hands drawn BEHIND the body (holding something behind the back) */
  handsBack?: boolean;
};
export type CharacterProps = {
  species: Species;
  colors: { main: ColorName; belly: ColorName; accent: ColorName };
  accessories: Partial<Record<Slot, string>> & { held?: string };
  expression: Expression;
  mouth?: MouthMode;
  blink?: boolean;
  pose?: Pose;
  /** optional extras (not in SPEC/05): size of the outer <svg>; default "100%" */
  width?: number | string;
  height?: number | string;
};
