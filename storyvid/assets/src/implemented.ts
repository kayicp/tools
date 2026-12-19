// React-free lists of what is actually drawn. Node scripts (build-prompts) import THIS file,
// not index.ts, because assets/ has no node_modules and index.ts pulls in react.
// Add a species/accessory here when its art exists; tsc enforces species.tsx stays in sync.
import type { Slot } from "./types";

const SPECIES = ["bunny", "rat"] as const;
export type ImplementedSpecies = (typeof SPECIES)[number];
export const IMPLEMENTED_SPECIES: string[] = [...SPECIES];

export const IMPLEMENTED_BACKDROPS: string[] = ["burrow_village", "bakery_inside"];

export const IMPLEMENTED_ACCESSORIES: Record<Slot, string[]> = {
  head: ["bow_red", "bow_blue"], face: ["glasses_round"], neck: ["scarf_red", "scarf_blue"], body: [], back: [],
};

// Emotes (assets/src/emotes.tsx draws every one of these). React-free list so needs.ts can read it.
export const EMOTE_NAMES = ["exclaim", "question", "heart", "sweat_drop", "anger_mark", "sparkle", "zzz", "idea_bulb", "music_note", "dots", "star_eyes", "skull_dramatic"] as const;
export const IMPLEMENTED_EMOTES: string[] = [...EMOTE_NAMES];

// Items = the PROPS menu (assets/src/items.tsx draws every one of these). React-free list so needs.ts can read it.
export const ITEM_NAMES = ["pie", "cake", "bread", "cookie", "key", "letter", "map", "gift_box", "balloon", "umbrella", "flower", "coin", "gem", "phone", "flashlight", "basket", "trophy", "sign_question"] as const;
export const IMPLEMENTED_ITEMS: string[] = [...ITEM_NAMES];

// Sound effects that exist as files in assets/audio/sfx/ (made by assets/audio/tools/make_sfx.py). Add a name here when its .wav exists.
export const IMPLEMENTED_SFX: string[] = ["boing", "buzz_wrong", "ding", "ding_right", "pop", "sparkle", "squeak", "tada", "thud", "whoosh_short"];

// Held-slot items (series JSON accessories.held): carrot is drawn in characters/accessories.tsx, the rest in held.tsx.
export const IMPLEMENTED_HELD: string[] = ["carrot", "watering_can", "magnifier", "scroll"];
