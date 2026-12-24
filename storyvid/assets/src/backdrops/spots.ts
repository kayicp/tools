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
      { name: "path", x: 2310, kind: "ground" },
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
  // Place free_cart. x = centres of what MarketStrip.tsx draws (barrel+drain ~220, wheel 560, cart counter 606..1196, ledger table 1236..1426, bakery door 1575..1765 and window 1810..1990, crates 1866..2116).
  market: {
    width: 2160, height: 1920, groundY: 1250,
    spots: [
      { name: "cobbles", x: 220, kind: "ground" },
      { name: "wheel", x: 560, kind: "ground" },
      { name: "cart", x: 900, kind: "ground" },
      { name: "ledger_table", x: 1331, kind: "ground" },
      { name: "bakery_door", x: 1670, kind: "door" },
      { name: "crate_stack", x: 1930, kind: "ground" },
    ],
  },
  // Place home_living: living room + bed corner. x = centres of what HomeStrip.tsx draws (door 120..340, sofa 410..750, window 780..1080, table 1150..1450, bookshelf 1530..1750, bed 1800..2140).
  home_living: {
    width: 2160, height: 1920, groundY: 1250,
    spots: [
      { name: "front_door", x: 230, kind: "door" },
      { name: "sofa", x: 580, kind: "ground" },
      { name: "window", x: 930, kind: "ground" },
      { name: "table", x: 1300, kind: "ground" },
      { name: "bookshelf", x: 1640, kind: "ground" },
      { name: "bed", x: 1950, kind: "ground" },
    ],
  },
  // Place park. x = centres of what ParkStrip.tsx draws (gate 70..390, oak 560, bench 762..1098, blanket 1096..1476, lamp post 1640, pond 1716..2144).
  park: {
    width: 2160, height: 1920, groundY: 1250,
    spots: [
      { name: "park_gate", x: 230, kind: "door" },
      { name: "oak_tree", x: 580, kind: "ground" },
      { name: "park_bench", x: 930, kind: "ground" },
      { name: "picnic_blanket", x: 1290, kind: "ground" },
      { name: "lamp_post", x: 1640, kind: "ground" },
      { name: "pond", x: 1930, kind: "ground" },
    ],
  },
};

export const spotNames = (backdrop: string): string[] => (AREAS[backdrop]?.spots ?? []).map((s) => s.name);
