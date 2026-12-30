// React-free lists of what is actually drawn. Node scripts (build-prompts) import THIS file,
// not index.ts, because assets/ has no node_modules and index.ts pulls in react.
// Add a species/accessory here when its art exists; tsc enforces species.tsx stays in sync.
import type { Slot } from "./types";

const SPECIES = ["bunny", "rat", "chimp"] as const;
export type ImplementedSpecies = (typeof SPECIES)[number];
export const IMPLEMENTED_SPECIES: string[] = [...SPECIES];

export const IMPLEMENTED_BACKDROPS: string[] = ["burrow_village", "bakery_inside", "market", "park", "home_living"];

export const IMPLEMENTED_ACCESSORIES: Record<Slot, string[]> = {
  head: ["bow_red", "bow_blue", "top_hat", "sun_hat", "bandana", "crown", "flower_crown"], face: ["glasses_round", "glasses_sun"], neck: ["scarf_red", "scarf_blue", "necklace", "bowtie"], body: ["apron", "cape"], back: ["backpack"],
};

// Emotes (assets/src/emotes.tsx draws every one of these). React-free list so needs.ts can read it.
export const EMOTE_NAMES = ["exclaim", "question", "heart", "sweat_drop", "anger_mark", "sparkle", "zzz", "idea_bulb", "music_note", "dots", "skull_dramatic"] as const;
export const IMPLEMENTED_EMOTES: string[] = [...EMOTE_NAMES];

// Items = the PROPS menu (assets/src/items.tsx draws every one of these). React-free list so needs.ts can read it.
export const ITEM_NAMES = ["pie", "cake", "bread", "cookie", "key", "letter", "map", "gift_box", "balloon", "umbrella", "flower", "coin", "gem", "flashlight", "basket", "trophy", "clock", "calculator", "pen",
  "banana", "apple", "egg", "fish", "crown", "candle", "coin_bag", "padlock", "box", "ball", "ice_cream", "sand_castle", "ticket", "phone", "cup", "book", "carrot"] as const;
export const IMPLEMENTED_ITEMS: string[] = [...ITEM_NAMES];

// Sound effects that exist as files in assets/audio/sfx/ (made by assets/audio/tools/make_sfx.py). Add a name here when its .wav exists. `npm run audio-check` tells you if a file is missing.
export const IMPLEMENTED_SFX: string[] = ["boing", "ding", "ding_rising_pair", "pop", "sparkle", "thud",
  "shimmer_chime", "giggle_tinkle", "door_knock", "bell_double_bright",
  "sizzle", "bubble", "wind", "rain_loop", "blip_up",
  "phone_ring", "plop", "sting_rising_bright", "sting_cheerful_close", "clink", "munch", "swish", "tap_tap", "firework"];

// Music tracks that exist as loops in assets/audio/music/ (made by assets/audio/tools/make_music.py). "silence" needs no file.
export const IMPLEMENTED_MUSIC: string[] = ["silence", "cozy_slow", "bouncy_happy", "sneaky_creeping", "quirky_playful", "hopeful_march", "tender_sad", "triumphant_bright", "uneasy_drone"];

// Held-slot items (series JSON accessories.held): carrot is drawn in characters/accessories.tsx, the rest in held.tsx.
export const IMPLEMENTED_HELD: string[] = ["carrot", "watering_can", "magnifier", "scroll"];
