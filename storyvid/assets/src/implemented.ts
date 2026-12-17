// React-free lists of what is actually drawn. Node scripts (build-prompts) import THIS file,
// not index.ts, because assets/ has no node_modules and index.ts pulls in react.
// Add a species/accessory here when its art exists; tsc enforces species.tsx stays in sync.
import type { Slot } from "./types";

const SPECIES = ["bunny", "rat"] as const;
export type ImplementedSpecies = (typeof SPECIES)[number];
export const IMPLEMENTED_SPECIES: string[] = [...SPECIES];

export const IMPLEMENTED_ACCESSORIES: Record<Slot, string[]> = {
  head: ["bow_red", "bow_blue"], face: ["glasses_round"], neck: ["scarf_red", "scarf_blue"], body: [], back: [],
};
