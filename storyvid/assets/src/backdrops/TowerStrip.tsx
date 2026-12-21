import * as React from "react";
import type { TimeOfDay } from "./VillageStrip";
import { kit, archPath } from "./style";
import type { C } from "./style";

// debt_tower side-scrolling strip, 2160x1920 (two screens wide). Ground line (feet) y = 1250, wall meets floor at y 1190. A tall round room of paper: ledgers for stairs, shelves of ledgers and coin jars,
// one desk with a green lamp, a wide arched window at the top and a squat brass bell on a wall bracket beside it. Lamp-lit and dusty inside.
// Built with the HOUSE RECIPE kit (style.ts), same method as BakeryStrip: offset shadow copy + base + light top strip, no outlines, thick cream frames, striped wallpaper, wainscot, perspective floor, many small props.
// The WINDOW is the clock: day = bright day, sunset = orange sunset, night = RED DUSK, rainy = grey rain. The room itself only warms or cools a little.
// Plain SVG strings built once per time of day; lamp flicker, light shaft, dust and the swinging rope are React. Pure: no hooks, no Math.random.
// Spots (spots.ts): tower_door 230, ledger_stairs 700, bunny_shelf 1275, desk 1635, bell_window 1680, bell_bracket 2010.
export const TOWER_W = 2160;
const GY = 1250;
type Built = { defs: string; rest: string };

const VIEW: Record<TimeOfDay, [number, string][]> = {
  day: [[0, "#58b7f0"], [1, "#d9f3ff"]],
  sunset: [[0, "#6a4aa8"], [0.4, "#e0719a"], [0.75, "#ff9a4e"], [1, "#ffd080"]],
  night: [[0, "#4a1038"], [0.4, "#a8203a"], [0.8, "#e8502e"], [1, "#ff8a4a"]],
  rainy: [[0, "#6a7a88"], [1, "#b9c4cd"]],
};
// Room grade = the SAME numbers as BakeryStrip (interiors must agree: night is dark blue, the lamp is the light). LAMPON scales the desk lamp glow like bakery's LIGHT.
const GRADE: Record<TimeOfDay, [number, number, number] | null> = { day: null, sunset: [1, 0.88, 0.76], night: [0.62, 0.66, 0.86], rainy: [0.88, 0.92, 0.96] };
const LAMPON: Record<TimeOfDay, number> = { day: 0.5, sunset: 0.9, night: 1.5, rainy: 0.9 };
const SHAFT: Record<TimeOfDay, [string, number]> = { day: ["#fff3c0", 0.26], sunset: ["#ffa04a", 0.3], night: ["#ff4a2a", 0.1], rainy: ["#dfe8ee", 0.14] };
const DOORGLASS: Record<TimeOfDay, string> = { day: "#bfeaff", sunset: "#ffb277", night: "#e8502e", rainy: "#b9c4cd" };
const HILL: Record<TimeOfDay, string> = { day: "#7fbf8e", sunset: "#9a5a78", night: "#3a1030", rainy: "#7f9a98" };
const COVERS: C[] = ["red", "teal", "orange", "pink", "mint", "sky", "yellow"];
const LAMP = { x: 1520, y: 950 };
const BELL = { x: 2010 };

const cache: Partial<Record<TimeOfDay, Built>> = {};
function build(time: TimeOfDay): Built {
  const hit = cache[time];
  if (hit) return hit;
  const k = kit(23, "tw");
  const { R, T, raw, box, circ, ell, poly, path, frect, fcirc, fell, fpath, line, flower, archFrame, bunting } = k;
  const WD = T("wood");
  const defs =
    `<linearGradient id="tw-view" x1="0" y1="0" x2="0" y2="1">${VIEW[time].map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>` +
    `<clipPath id="tw-win"><path d="M1510 770V410A170 170 0 0 1 1850 410V770Z"/></clipPath>`;

  // ================= wall: striped wallpaper, ceiling beam, wainscot, floor =================
  frect(0, 0, TOWER_W, 1200, "#f1e0ff");
  for (let x = 0; x < TOWER_W; x += 90) frect(x, 0, 44, 1200, "#e6cff9", 0, 'opacity=".7"');
  frect(0, 1000, TOWER_W, 200, "#c9a6f0"); frect(0, 990, TOWER_W, 26, "#fff3d6", 8); frect(0, 1012, TOWER_W, 8, "#9272c4");
  for (let x = 20; x < TOWER_W; x += 170) { frect(x + 6, 1048, 150, 120, "#9272c4", 18); frect(x, 1040, 150, 120, "#dcc4f8", 18); frect(x + 10, 1048, 130, 22, "#f1e0ff", 10, 'opacity=".6"'); }
  // floor (wood planks, rows grow toward the viewer) and baseboard
  frect(0, 1190, TOWER_W, 730, "#d9a066");
  for (let fy = 1190, fh = 62, row = 0; fy < 1920; fy += fh, fh += 9, row++) {
    for (let x = -240 + (row % 3) * 80, i = 0; x < TOWER_W; x += 240, i++) frect(x, fy, 240, fh, (i + row) % 2 ? "#e2b07a" : "#cf9a60", 0, 'stroke="#b07a48" stroke-width="2"');
  }
  frect(0, 1190, TOWER_W, 46, "#000", 0, 'opacity=".08"');
  frect(0, 1166, TOWER_W, 32, WD.m); frect(0, 1166, TOWER_W, 10, WD.l); frect(0, 1192, TOWER_W, 6, WD.d);
  // ceiling beam
  frect(0, 0, TOWER_W, 130, WD.m); frect(0, 0, TOWER_W, 44, WD.l); frect(0, 112, TOWER_W, 18, WD.d);
  for (const bx of [330, 1080, 1830]) { frect(bx - 40, 0, 80, 160, WD.m, 6); frect(bx - 40, 0, 26, 160, WD.l, 6); frect(bx + 24, 0, 16, 160, WD.d, 6); }
  // rug under the desk
  ell(1635, 1345, 340, 54, "red"); ell(1635, 1338, 318, 44, "pink"); fell(1635, 1338, 258, 32, "none", 'stroke="#fff3d6" stroke-width="6" stroke-dasharray="22 14"');
  // paper-lantern bunting over the stairs side
  bunting([40, 150], [740, 215], [1100, 160], 14, ["pink", "mint", "yellow", "sky"]);

  // ================= books, jars, shelves in recessed alcoves =================
  let bi = 0;
  const book = (x: number, y: number, w: number, h: number) => {
    const c = COVERS[bi++ % COVERS.length]!;
    box(x, y, w, h, c, 6, { sh: 3 });
    frect(x + 2, y + h * 0.14, w - 4, 6, "#ffe194"); frect(x + 2, y + h * 0.8, w - 4, 6, "#ffe194");
    if (w > 34) box(x + 7, y + h * 0.34, w - 14, h * 0.24, "cream", 3, { sh: 0, light: 0 });
  };
  const jar = (x: number, y: number) => {
    box(x, y - 74, 52, 74, "white", 14, { sh: 3 });
    for (const [cx, cy] of [[14, 12], [28, 12], [40, 14], [20, 28], [34, 30]] as [number, number][]) { fcirc(x + cx + 2, y - cy + 2, 9, "#d99a1f"); fcirc(x + cx, y - cy, 9, "#ffd54a"); fcirc(x + cx - 2, y - cy - 2, 4, "#fff6c2"); }
    box(x - 4, y - 88, 60, 16, "wood", 6, { sh: 3 });
  };
  const shelf = (x0: number, x1: number, y: number) => {
    frect(x0 - 8, y - 178, x1 - x0 + 16, 206, "#b79be0", 12); frect(x0 - 8, y - 178, x1 - x0 + 16, 24, "#9272c4", 12, 'opacity=".55"');
    let x = x0 + 14;
    while (x < x1 - 60) {
      if (R() < 0.12) { jar(x, y); x += 66; continue; }
      const w = 30 + R() * 16, h = 92 + R() * 56;
      book(x, y - h, w, h); x += w + 5;
    }
    box(x0 - 14, y, x1 - x0 + 28, 26, "wood", 8);
    frect(x0 - 6, y + 28, x1 - x0 + 12, 14, "#000", 0, 'opacity=".08"');
    for (let bx = x0 + 40; bx < x1 - 40; bx += 240) poly([[bx, y + 26], [bx + 44, y + 26], [bx, y + 70]], "wood", { sh: 3 });
  };
  for (const [a, b, y] of [[30, 1090, 400], [30, 1090, 620], [380, 1090, 840], [1130, 1450, 400], [1130, 1450, 620], [1890, 2140, 400], [1890, 2140, 930]] as [number, number, number][]) shelf(a, b, y);

  // ================= the arched window =================
  archFrame(1510, 240, 340, 530, 30);
  raw('<g clip-path="url(#tw-win)">');
  frect(1500, 220, 360, 560, "url(#tw-view)");
  if (time === "day") { fcirc(1740, 340, 110, "#fff7c2", 'opacity=".3"'); fcirc(1740, 340, 50, "#fffbd8"); }
  if (time === "sunset") { fcirc(1640, 730, 150, "#ffd29a", 'opacity=".35"'); fcirc(1640, 730, 64, "#ffe6a8"); }
  if (time === "night") { fcirc(1610, 750, 140, "#ff5a3a", 'opacity=".35"'); fcirc(1610, 750, 56, "#ff6a3a"); }
  const cc = time === "day" ? "#fff" : time === "sunset" ? "#ffb8a0" : time === "night" ? "#8a2040" : "#8c99a2";
  for (const [x, y, s] of [[1600, 350, 1], [1790, 480, 0.8]] as [number, number, number][]) { fcirc(x, y, 30 * s, cc); fcirc(x + 32 * s, y + 8 * s, 24 * s, cc); fcirc(x - 32 * s, y + 9 * s, 22 * s, cc); frect(x - 54 * s, y + 9 * s, 108 * s, 24 * s, cc, 12 * s); }
  for (const [x, y, r] of [[1560, 800, 120], [1700, 820, 150], [1820, 790, 110]] as [number, number, number][]) fcirc(x, y, r, HILL[time]);
  for (let i = 0; i < 6; i++) { const rx = 1520 + i * 54; frect(rx, 700 - (i % 3) * 14, 30, 60, HILL[time], 4, 'opacity=".9"'); }
  fpath("M1540 770L1620 770L1760 360L1690 360Z", "#fff", 'opacity=".12"');
  raw("</g>");
  frect(1671, 240, 18, 530, "#fff3d6"); frect(1510, 520, 340, 18, "#fff3d6");
  // rod, curtains with ties, sill, pots (bakery recipe)
  box(1430, 282, 500, 14, "wood", 7); fcirc(1428, 289, 14, WD.l); fcirc(1932, 289, 14, WD.l);
  path("M1470 300H1566Q1602 500 1552 748H1470Z", [1470, 300, 132, 448], "pink"); path("M1890 300H1794Q1758 500 1808 748H1890Z", [1758, 300, 132, 448], "pink");
  line("M1488 312Q1514 520 1480 736M1872 312Q1846 520 1880 736", "#e07a94", 5);
  frect(1462, 520, 104, 16, "#fff3d6", 8); frect(1794, 520, 104, 16, "#fff3d6", 8);
  box(1420, 780, 520, 38, "wood", 14);
  poly([[1460, 784], [1496, 784], [1460, 760]], "wood", { sh: 0, light: 0 });
  poly([[1530, 780], [1590, 780], [1584, 748], [1536, 748]], "brick", { sh: 3 }); fcirc(1560, 742, 24, "#5fa83b"); flower(1560, 734, 0.9, "#ff6f91");
  poly([[1770, 780], [1830, 780], [1824, 748], [1776, 748]], "brick", { sh: 3 }); fcirc(1800, 742, 22, "#5fa83b"); flower(1792, 732, 0.8, "#ffd54a"); flower(1812, 740, 0.7, "#fff");
  box(1640, 750, 56, 32, "cream", 6, { sh: 3 }); box(1700, 748, 28, 34, "teal", 8, { sh: 3 });

  // ================= stairs of stacked ledgers (6 steps, left to right) =================
  fell(765, 1254, 360, 22, "#000", 'opacity=".14"');
  for (let i = 0; i < 6; i++) {
    const x0 = 440 + i * 96;
    for (let j = 0; j <= i; j++) {
      const c = COVERS[(i * 2 + j) % COVERS.length]!, y = GY - (j + 1) * 74;
      box(x0, y, 130, 70, c, 12, { sh: 5 });
      frect(x0 + 24, y + 6, 8, 58, "#ffe194"); frect(x0 + 98, y + 6, 8, 58, "#ffe194"); box(x0 + 44, y + 20, 42, 30, "cream", 6, { sh: 0, light: 0 });
      frect(x0 + 50, y + 28, 30, 4, "#c98b55", 2); frect(x0 + 50, y + 38, 22, 4, "#c98b55", 2);
    }
  }
  box(900, 770, 220, 30, "wood", 10);
  line("M430 1190L910 740", WD.d, 9); line("M430 1186L910 736", WD.l, 5);
  for (const [px, py] of [[470, 1154], [600, 1030], [740, 900], [880, 770]] as [number, number][]) box(px - 8, py - 56, 16, 62, "wood", 6, { sh: 3 });

  // ================= bunny shelf: framed portraits and smiling figures =================
  box(1120, 890, 330, 28, "wood", 10);
  poly([[1150, 918], [1190, 918], [1150, 962]], "wood", { sh: 3 }); poly([[1380, 918], [1420, 918], [1420, 962]], "wood", { sh: 3 });
  const fur = ["#fffaf0", "#e8b878", "#ffc4d0", "#f7e6c8"];
  for (let i = 0; i < 4; i++) {
    const fx = 1140 + i * 78, fy = 790, f = fur[i]!;
    box(fx, fy, 66, 98, "yellow", 10, { sh: 5 }); box(fx + 8, fy + 8, 50, 82, "purple", 6, { sh: 0 });
    fell(fx + 22, fy + 30, 6, 17, f); fell(fx + 44, fy + 30, 6, 17, f); fell(fx + 22, fy + 34, 3, 10, "#ffc4d0"); fell(fx + 44, fy + 34, 3, 10, "#ffc4d0");
    fcirc(fx + 35, fy + 59, 19, "#b98a5c", 'opacity=".25"'); fcirc(fx + 33, fy + 56, 19, f); fcirc(fx + 26, fy + 52, 3, "#272730"); fcirc(fx + 40, fy + 52, 3, "#272730");
    line(`M${fx + 25} ${fy + 62}Q${fx + 33} ${fy + 70} ${fx + 41} ${fy + 62}`, "#272730", 3); fcirc(fx + 20, fy + 62, 4, "#FF8FB8", 'opacity=".7"'); fcirc(fx + 46, fy + 62, 4, "#FF8FB8", 'opacity=".7"');
  }

  // ================= tower door (bottom left): arched wood door with iron straps and a round window =================
  archFrame(120, 700, 220, 495, 32);
  path(archPath(120, 700, 220, 495), [120, 700, 220, 495], "wood", { sh: 0 });
  for (let i = 1; i < 4; i++) frect(120 + i * 55, 800, 5, 395, WD.d, 2, 'opacity=".55"');
  box(120, 1010, 220, 24, "iron", 8, { sh: 3 }); box(120, 1110, 220, 24, "iron", 8, { sh: 3 });
  for (const sx of [140, 320]) { fcirc(sx, 1022, 4, "#b9b9c8"); fcirc(sx, 1122, 4, "#b9b9c8"); }
  fcirc(230, 830, 50, "#fff3d6"); fcirc(230, 830, 40, DOORGLASS[time]); frect(226, 790, 8, 80, "#fff3d6"); frect(190, 826, 80, 8, "#fff3d6"); fpath("M203 806L222 788", "none", 'stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"');
  fcirc(314, 1070, 13, "#d99a1f"); fcirc(312, 1068, 11, "#ffd54a"); fcirc(309, 1065, 4, "#fff6c2");
  box(114, 1196, 232, 36, "red", 14, { sh: 4 });

  // ================= desk with the green lamp =================
  fell(1635, 1254, 230, 22, "#000", 'opacity=".14"');
  box(1490, 1120, 28, 130, "wood", 8, { sh: 4 }); box(1752, 1120, 28, 130, "wood", 8, { sh: 4 });
  box(1516, 1124, 238, 100, "wood", 12); box(1530, 1136, 100, 74, "tan", 10, { sh: 3 }); box(1646, 1136, 100, 74, "tan", 10, { sh: 3 });
  fcirc(1580, 1172, 8, "#d99a1f"); fcirc(1579, 1171, 6, "#ffd54a"); fcirc(1696, 1172, 8, "#d99a1f"); fcirc(1695, 1171, 6, "#ffd54a");
  box(1470, 1082, 330, 44, "tan", 14);
  box(1740, 1034, 84, 50, "red", 8, { sh: 4 }); box(1748, 1000, 68, 36, "teal", 8, { sh: 4 }); box(1756, 970, 52, 32, "orange", 8, { sh: 3 });
  box(1620, 1056, 64, 30, "cream", 5, { sh: 3 }); line("M1630 1066h40M1630 1076h28", "#c98b55", 3);
  box(1690, 1054, 28, 30, "navy", 6, { sh: 3 }); line("M1704 1054L1726 1008", "#fff6e0", 5);
  ell(1534, 1080, 40, 13, "leaf"); frect(1529, 960, 10, 120, T("leaf").d, 4);
  poly([[1478, 956], [1566, 956], [1604, 866], [1440, 866]], "leaf", { sh: 5 }); fell(1522, 956, 44, 9, "#ffe58a");
  // wastebasket with crumpled pages
  poly([[1846, 1252], [1930, 1252], [1944, 1140], [1832, 1140]], "tan", { sh: 4 });
  for (const [cx, cy, r] of [[1860, 1136, 20], [1892, 1126, 22], [1920, 1138, 18]] as [number, number, number][]) { fcirc(cx + 3, cy + 3, r, "#d9c8a4"); fcirc(cx, cy, r, "#fffaf0"); fcirc(cx - 5, cy - 5, r * 0.4, "#fff"); }

  // ================= bell bracket with the squat brass bell =================
  box(2118, 520, 30, 90, "iron", 8);
  box(1996, 534, 140, 26, "iron", 10); poly([[2060, 560], [2118, 560], [2118, 612]], "iron", { sh: 3 });
  frect(2004, 560, 12, 36, "#3a3a48"); box(1990, 590, 40, 22, "wood", 8, { sh: 3 });
  path("M1956 696C1956 640 1974 606 2010 606C2046 606 2064 640 2064 696Q2064 708 2078 712H1942Q1956 708 1956 696Z", [1942, 606, 136, 106], "yellow", { sh: 7 });
  ell(2010, 714, 66, 11, "yellow", { sh: 3 }); circ(2010, 726, 11, "orange", { sh: 2 });
  line("M1984 650h52M1976 674h68", "#d99a1f", 5, 'opacity=".6"');

  // ================= props on the floor: coin pile, loose pages, big potted plant at the left edge =================
  for (let i = 0; i < 9; i++) { const cx = 1330 + (i % 5) * 20 + (i > 4 ? 10 : 0), cy = 1232 - (i > 4 ? 16 : 0); fell(cx + 2, cy + 3, 16, 7, "#d99a1f"); fell(cx, cy, 16, 7, "#ffd54a"); fell(cx - 3, cy - 2, 7, 3, "#fff6c2"); }
  for (let i = 0; i < 5; i++) { const px = 380 + i * 330 + R() * 80, py = 1320 + R() * 180; raw(`<g transform="rotate(${R() * 50 - 25} ${px} ${py})">`); box(px, py, 52, 38, "white", 4, { sh: 3 }); line(`M${px + 8} ${py + 13}h34M${px + 8} ${py + 24}h26`, "#c98b55", 2); raw("</g>"); }
  poly([[18, 1250], [110, 1250], [118, 1110], [10, 1110]], "brick", { sh: 5 });
  for (const a of [-1.0, -0.5, 0, 0.5, 1.0]) {
    const sx = Math.sin(a), cx = Math.cos(a), bx = 64, by = 1112, tx = bx + sx * 150, ty = by - cx * 150;
    fpath(`M${bx + 5} ${by + 5}Q${bx + sx * 80 - cx * 40 + 5} ${by - cx * 80 - sx * 40 + 5} ${tx + 5} ${ty + 5}Q${bx + sx * 80 + cx * 40 + 5} ${by - cx * 80 + sx * 40 + 5} ${bx + 5} ${by + 5}Z`, "#3f7d32");
    fpath(`M${bx} ${by}Q${bx + sx * 80 - cx * 40} ${by - cx * 80 - sx * 40} ${tx} ${ty}Q${bx + sx * 80 + cx * 40} ${by - cx * 80 + sx * 40} ${bx} ${by}Z`, a === 0 ? "#8fd04f" : "#5fa83b");
  }

  const built = { defs, rest: k.html() };
  cache[time] = built;
  return built;
}

const hash = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

export const TowerStrip: React.FC<{ frame: number; time: TimeOfDay }> = ({ frame, time }) => {
  const B = build(time);
  const grade = GRADE[time], [sc, so] = SHAFT[time], on = LAMPON[time];
  const flick = 1 + 0.04 * Math.sin(frame / 2.7) + 0.03 * Math.sin(frame / 6.3 + 1);
  const ang = 3 * Math.sin(frame / 28) + 1.2 * Math.sin(frame / 11);
  return (
    <g>
      <defs>
        <radialGradient id="tw-glow"><stop offset="0" stopColor="#d8ffc0" stopOpacity="0.9" /><stop offset="0.5" stopColor="#ffe9a8" stopOpacity="0.4" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
        <linearGradient id="tw-shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sc} stopOpacity={so} /><stop offset="1" stopColor={sc} stopOpacity="0" /></linearGradient>
        {grade && (
          <filter id="tw-grade" filterUnits="userSpaceOnUse" x={0} y={0} width={TOWER_W} height={1920} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values={`${grade[0]} 0 0 0 0  0 ${grade[1]} 0 0 0  0 0 ${grade[2]} 0 0  0 0 0 1 0`} />
          </filter>
        )}
      </defs>
      <defs dangerouslySetInnerHTML={{ __html: B.defs }} />
      <g filter={grade ? "url(#tw-grade)" : undefined}>
        <g dangerouslySetInnerHTML={{ __html: B.rest }} />
      </g>
      <polygon points="1520,800 1840,800 1280,1330 760,1330" fill="url(#tw-shaft)" />
      <circle cx={LAMP.x} cy={LAMP.y} r={300} fill="url(#tw-glow)" opacity={Math.min(1, 0.55 * on * flick)} />
      <ellipse cx={1620} cy={1096} rx={230} ry={36} fill="url(#tw-glow)" opacity={Math.min(1, 0.5 * on * flick)} />
      <g fill="#fff6d8">
        {Array.from({ length: 30 }, (_, i) => {
          const x = 900 + hash(i, 1) * 1100 + 24 * Math.sin(frame / (38 + hash(i, 4) * 30) + i);
          const y = 300 + ((hash(i, 2) * 950 + frame * (0.25 + hash(i, 3) * 0.45)) % 950);
          return <circle key={i} cx={x} cy={y} r={1.8 + hash(i, 5) * 2.2} opacity={0.18 + 0.3 * hash(i, 6)} />;
        })}
      </g>
      <g transform={`rotate(${ang} ${BELL.x} 730)`}>
        <path d={`M${BELL.x - 14} 724a14 14 0 1 1 14 14`} fill="none" stroke="#272730" strokeWidth={6} strokeLinecap="round" />
        <line x1={BELL.x} y1={738} x2={BELL.x} y2={1040} stroke="#6F371E" strokeWidth={17} strokeLinecap="round" />
        <line x1={BELL.x} y1={738} x2={BELL.x} y2={1040} stroke="#E7C197" strokeWidth={11} strokeLinecap="round" />
        {Array.from({ length: 14 }, (_, i) => <line key={i} x1={BELL.x - 6} y1={750 + i * 21} x2={BELL.x + 6} y2={760 + i * 21} stroke="#A55634" strokeWidth={3} />)}
        <rect x={BELL.x - 8} y={1036} width={16} height={6} fill="#FFF1D0" />
        {[-6, -2, 2, 6].map((dx, i) => <line key={i} x1={BELL.x + dx} y1={1042} x2={BELL.x + dx * 1.8} y2={1056 + i * 2} stroke="#E7C197" strokeWidth={2} strokeLinecap="round" />)}
      </g>
      {time === "rainy" && (
        <g stroke="#e8f1f6" strokeWidth={3} strokeLinecap="round" opacity={0.6}>
          {Array.from({ length: 22 }, (_, i) => {
            const x = 1520 + hash(i, 1) * 320, sp = 18 + hash(i, 2) * 10, y = 240 + ((hash(i, 3) * 520 + frame * sp) % 520);
            return <line key={i} x1={x} y1={y} x2={x - 8} y2={Math.min(y + 40, 764)} />;
          })}
        </g>
      )}
    </g>
  );
};
