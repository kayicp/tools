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
  // Place free_cart. x = centres of what MarketStrip.tsx draws (barrel+drain ~220, wheel 560, cart counter 606..1196, ledger table 1236..1426, hat shelf 1508..1786, crates 1866..2116).
  market: {
    width: 2160, height: 1920, groundY: 1250,
    spots: [
      { name: "cobbles", x: 220, kind: "ground" },
      { name: "wheel", x: 560, kind: "ground" },
      { name: "cart", x: 900, kind: "ground" },
      { name: "ledger_table", x: 1331, kind: "ground" },
      { name: "hat_shelf", x: 1647, kind: "ground" },
      { name: "crate_stack", x: 1930, kind: "ground" },
    ],
  },
  // Place debt_tower. x = centres of what TowerStrip.tsx draws (door 126..334, ledger stairs 440..1090, portrait shelf 1120..1432, desk 1480..1800, window 1500..1860, bell bracket 2010).
  debt_tower: {
    width: 2160, height: 1920, groundY: 1250,
    spots: [
      { name: "tower_door", x: 230, kind: "door" },
      { name: "ledger_stairs", x: 700, kind: "ground" },
      { name: "bunny_shelf", x: 1275, kind: "ground" },
      { name: "desk", x: 1635, kind: "ground" },
      { name: "bell_window", x: 1680, kind: "window" },
      { name: "bell_bracket", x: 2010, kind: "ground" },
    ],
  },
};

export const spotNames = (backdrop: string): string[] => (AREAS[backdrop]?.spots ?? []).map((s) => s.name);
