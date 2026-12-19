// React-free: named places in each side-scrolling area (SPEC/03 section E). Node scripts may import this file.
// x = position along the strip in px (strip is `width` wide, ground line y = `groundY`).
// kind: ground = stand/walk there, door = enter/leave through it, window = appear in it.
export type SpotKind = "ground" | "door" | "window";
export type Spot = { name: string; x: number; kind: SpotKind };
export type AreaInfo = { width: number; height: number; groundY: number; spots: Spot[] };

export const AREAS: Record<string, AreaInfo> = {
  burrow_village: {
    width: 3240, height: 1920, groundY: 1250,
    spots: [
      { name: "tree_bench", x: 330, kind: "ground" },
      { name: "bakery_window", x: 895, kind: "window" },
      { name: "bakery_door", x: 1230, kind: "door" },
      { name: "well", x: 1640, kind: "ground" },
      { name: "flower_cart", x: 1975, kind: "ground" },
      { name: "house_door", x: 2350, kind: "door" },
      { name: "house_window", x: 2675, kind: "window" },
      { name: "signpost", x: 3061, kind: "ground" },
    ],
  },
  // Interior = two screens wide (SPEC/03 E). x values are the centres of the things drawn in BakeryStrip.tsx (door 120..340, sacks 470..694, case 790..1070, counter 1112..1498, oven mouth 1650, door 1855..2045).
  bakery_inside: {
    width: 2160, height: 1920, groundY: 1250,
    spots: [
      { name: "street_door", x: 230, kind: "door" },
      { name: "flour_sacks", x: 580, kind: "ground" },
      { name: "display_case", x: 930, kind: "ground" },
      { name: "counter", x: 1300, kind: "ground" },
      { name: "oven", x: 1650, kind: "ground" },
      { name: "kitchen_door", x: 1950, kind: "door" },
    ],
  },
};

export const spotNames = (backdrop: string): string[] => (AREAS[backdrop]?.spots ?? []).map((s) => s.name);
