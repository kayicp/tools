import * as React from "react";
import type { TimeOfDay } from "./VillageStrip";
import { kit, archPath } from "./style";
import type { C } from "./style";

// market side-scrolling strip, 2160x1920 (two screens wide). Ground line (feet) y = 1250. Place `free_cart`: a rickety cart stall on cobbles with a patched striped awning, in front of a row of town houses.
// Built with the HOUSE RECIPE kit (style.ts), same method as VillageStrip: offset shadow copy + base + light strip, no outlines, scalloped tile roofs, arched windows in thick cream frames with curtains and flower boxes, foliage circles, cobble ellipses.
// Plain SVG strings built once per time of day; only the swinging lantern, its glow, the night darkness and the rain are React. Pure: no hooks, no Math.random.
// Spots (spots.ts): cobbles 220, wheel 560, cart 900, ledger_table 1331, hat_shelf 1647, crate_stack 1930. Day = warm and busy, sunset = long orange light, night = blue-dark under ONE lantern.
export const MARKET_W = 2160;
const GY = 1250;
type Built = { defs: string; rest: string };

const SKY: Record<TimeOfDay, [number, string][]> = {
  day: [[0, "#58b7f0"], [1, "#d9f3ff"]],
  sunset: [[0, "#4a4fa8"], [0.45, "#e0719a"], [0.8, "#ffb277"], [1, "#ffe2a8"]],
  night: [[0, "#080f38"], [0.7, "#27347c"], [1, "#3a4a94"]],
  rainy: [[0, "#6a7a88"], [1, "#b9c4cd"]],
};
const GRADE: Record<TimeOfDay, [number, number, number] | null> = { day: null, sunset: [1, 0.86, 0.72], night: [0.55, 0.62, 0.92], rainy: [0.88, 0.92, 0.96] };
const LIGHT: Record<TimeOfDay, number> = { day: 0, sunset: 0.3, night: 1, rainy: 0.45 };
const LANT = { x: 1262, hook: 548, y: 636 };

const cache: Partial<Record<TimeOfDay, Built>> = {};
function build(time: TimeOfDay): Built {
  const hit = cache[time];
  if (hit) return hit;
  const k = kit(11, "mk");
  const { R, T, raw, box, circ, ell, poly, frect, fcirc, fell, fpath, line, flower, bush, tree, roof, archFrame, bunting } = k;
  const WD = T("wood");
  const defs =
    `<linearGradient id="mk-sky" x1="0" y1="0" x2="0" y2="1">${SKY[time].map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>` +
    `<linearGradient id="mk-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfeaff"/><stop offset="1" stop-color="#6fb9e0"/></linearGradient>` +
    `<linearGradient id="mk-grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd04f"/><stop offset="1" stop-color="#4f9a33"/></linearGradient>` +
    `<linearGradient id="mk-path" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9c99a"/><stop offset="1" stop-color="#cf9f6d"/></linearGradient>`;
  const glass = time === "night" ? "#ffd27a" : time === "rainy" ? "#9fb3be" : "url(#mk-glass)";

  // ================= sky, sun, clouds (cloud = pale shadow copy + white) =================
  frect(0, 0, MARKET_W, 1200, "url(#mk-sky)");
  if (time === "day") { fcirc(1760, 200, 150, "#fff7c2", 'opacity=".3"'); fcirc(1760, 200, 56, "#fffbd8"); }
  if (time === "sunset") { fcirc(380, 900, 260, "#ffd29a", 'opacity=".3"'); fcirc(380, 900, 100, "#ffe6a8"); }
  if (time === "night") {
    for (let i = 0; i < 40; i++) fcirc(((i * 197) % 2160), 40 + ((i * 89) % 640), 2 + (i % 3), "#fff6d8", 'opacity=".85"');
    fcirc(1760, 200, 56, "#fff6d8");
  }
  const cf: [string, string] | null = time === "day" ? ["#fff", "#c9e7f8"] : time === "sunset" ? ["#ffe6d4", "#ffb996"] : time === "rainy" ? ["#d3dae0", "#9aa6b2"] : null;
  if (cf) for (const [x, y, s] of [[300, 150, 1], [980, 90, 1.1], [1560, 190, 0.8], [2040, 110, 0.9]] as [number, number, number][])
    for (const [col, dy] of [[cf[1], 14], [cf[0], 0]] as [string, number][]) for (const [a, b, r] of [[0, 20, 70], [90, -10, 100], [200, 15, 78], [-70, 45, 48]] as [number, number, number][]) fcirc(x + a * s * 0.6, y + (b * s * 0.6) + dy, r * s * 0.6, col);

  // ================= far hills and treeline =================
  for (let x = -50; x < 2300; x += 130) fcirc(x, 840 + R() * 100, 150 + R() * 60, "#6fae8e");
  for (let x = -50; x < 2300; x += 150) { fcirc(x, 1010 + R() * 60, 140 + R() * 40, "#5fa83b"); fcirc(x - 40, 960 + R() * 40, 45, "#8fd04f"); }
  frect(0, 1080, MARKET_W, 130, "url(#mk-grass)");

  // ================= town houses behind the stalls (village recipe) =================
  const house = (x: number, w: number, top: number, c: C) => { const t = T(c); frect(x, top, w, 1185 - top, t.d, 30); frect(x, top, w - 45, 1185 - top, t.m, 30); frect(x + 25, top + 30, 60, 1090 - top, t.l, 30); frect(x - 15, 1130, w + 30, 75, "#b9a58e", 30); frect(x - 15, 1130, w + 30, 34, "#e3d5bf", 20); };
  const win = (x: number, y: number, w: number, h: number, curt: C) => {
    archFrame(x, y, w, h, 28); fpath(archPath(x, y, w, h), glass);
    const ct = T(curt);
    fpath(`M${x} ${y + w * 0.4}Q${x + w * 0.38} ${y + h * 0.5} ${x} ${y + h * 0.85}Z`, ct.m); fpath(`M${x + w} ${y + w * 0.4}Q${x + w * 0.62} ${y + h * 0.5} ${x + w} ${y + h * 0.85}Z`, ct.m);
    frect(x + w / 2 - 9, y, 18, h, "#fff3d6"); frect(x, y + h * 0.6, w, 18, "#fff3d6");
    box(x - 36, y + h + 14, w + 72, 62, "wood", 24);
    for (let i = 0; i < 4; i++) { fcirc(x - 6 + i * (w + 12) / 3, y + h + 14, 30, "#5fa83b"); flower(x - 6 + i * (w + 12) / 3, y + h + 2, 0.85, ["#ff6f91", "#fff", "#ff9f43", "#ffd54a"][i % 4]!); }
  };
  const door = (x: number, y: number, w: number, h: number, c: C) => {
    archFrame(x, y, w, h - 0, 34); fpath(archPath(x, y, w, h), T(c).d); fpath(`M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w - 22} ${y + w * 0.3}V${y + h}Z`, T(c).m);
    fcirc(x + w / 2, y + w * 0.55, w * 0.22, "#fff3d6"); fcirc(x + w / 2, y + w * 0.55, w * 0.17, glass); fcirc(x + w * 0.8, y + h * 0.62, 18, "#ffcf3f");
    frect(x - 50, y + h - 15, w + 100, 50, "#b9a58e", 24); frect(x - 50, y + h - 15, w + 100, 24, "#e3d5bf", 14);
  };
  // chimneys first (behind roofs)
  box(300, 150, 110, 230, "brick", 22); box(280, 130, 150, 56, "red", 24); box(1160, 160, 100, 220, "brick", 22); box(1140, 140, 140, 52, "purple", 24);
  // B1 orange / red
  house(-70, 540, 620, "orange"); roof(-70, 540, 300, 370, "red");
  win(40, 700, 150, 240, "pink"); door(290, 660, 150, 535, "teal");
  // B2 purple / teal
  house(470, 520, 570, "purple"); roof(470, 520, 250, 370, "teal");
  win(540, 680, 150, 240, "yellow"); win(790, 680, 150, 240, "pink");
  // B3 cream / purple (round window)
  house(1000, 500, 600, "cream"); roof(1000, 500, 290, 360, "purple");
  fcirc(1250, 760, 84, "#fff3d6"); fcirc(1250, 760, 62, glass); frect(1241, 698, 18, 124, "#fff3d6"); frect(1188, 751, 124, 18, "#fff3d6");
  box(1160, 842, 180, 54, "wood", 22); for (let i = 0; i < 4; i++) { fcirc(1180 + i * 46, 842, 26, "#5fa83b"); flower(1180 + i * 46, 832, 0.8, ["#ff6f91", "#fff", "#ffd54a", "#ff9f43"][i]!); }
  // B4 pink / orange
  house(1510, 520, 580, "pink"); roof(1510, 520, 260, 370, "orange");
  win(1580, 690, 150, 240, "teal"); win(1810, 690, 150, 240, "yellow");
  // B5 partly visible at the right edge
  house(2040, 300, 640, "mint"); roof(2040, 300, 320, 370, "red");

  // foliage at the foot of the houses and a framing tree on the right
  bush(470, 1160, 0.75, "#ff6f91"); bush(1000, 1166, 0.7, "#ffd54a"); bush(1500, 1166, 0.7, "#fff"); bush(1990, 1170, 0.7, "#ff9f43");
  tree(2090, 1190, 0.62);

  // ================= bunting between the posts =================
  const bun: C[] = ["pink", "mint", "yellow", "sky"];
  box(30, 330, 26, GY - 330, "wood", 8); box(2116, 300, 26, GY - 300, "wood", 8);
  bunting([42, 340], [330, 560], [636, 560], 11, bun); bunting([1164, 560], [1660, 430], [2130, 312], 13, bun);

  // ================= cobbles (village path recipe: shadow, base, highlight ellipses; rows grow toward the viewer) =================
  frect(0, 1190, MARKET_W, 730, "url(#mk-path)");
  for (let j = 0, y = 1225; y < 1700; y += 66 + j * 6, j++) {
    const sc = 1 + j * 0.07;
    for (let x = -40 + (j % 2) * 65 * sc; x < 2300; x += 132 * sc) {
      const a = (48 + R() * 13) * sc, b = (25 + R() * 6) * sc, xx = x + R() * 22, yy = y + R() * 12;
      fell(xx + 5, yy + 8, a, b, "#b98a5c"); fell(xx, yy, a, b, "#e0bb8d"); fell(xx - 14, yy - 8, a * 0.45, b * 0.35, "#f3dcb8");
    }
  }
  frect(0, 1186, MARKET_W, 14, "#000", 0, 'opacity=".08"');
  // foreground grass with framing bushes (village: grass below the path)
  fpath("M0 1640Q540 1600 1080 1645T2160 1625V1920H0Z", "url(#mk-grass)");
  fpath("M0 1640Q540 1600 1080 1645T2160 1625V1660Q1620 1690 1080 1680T0 1665Z", "#fff", 'opacity=".12"');
  for (let i = 0; i < 26; i++) flower(60 + i * 84 + R() * 40, 1720 + R() * 170, 0.5 + R() * 0.3, ["#ff6f91", "#fff", "#ffd54a", "#ff9f43"][i % 4]!);
  bush(70, 1850, 1.0, "#ff6f91"); bush(2090, 1860, 1.05, "#ffd54a");

  // ================= the crooked wheel (leaning against the cart) =================
  fell(560, 1254, 120, 16, "#000", 'opacity=".16"');
  raw(`<g transform="translate(560 1150) rotate(9) scale(0.8 1) translate(-560 -1150)">`);
  circ(560, 1150, 104, "wood", { sh: 6 }); fcirc(560, 1150, 76, "#6b4a30"); fcirc(560, 1150, 76, "none", 'stroke="#d9a066" stroke-width="5"');
  for (let s = 0; s < 8; s++) { const a = s * Math.PI / 4 + 0.2, len = s === 5 ? 40 : 76; line(`M560 1150L${560 + Math.cos(a) * len} ${1150 + Math.sin(a) * len}`, WD.d, 18); line(`M560 1150L${560 + Math.cos(a) * len} ${1150 + Math.sin(a) * len}`, WD.l, 10); }
  circ(560, 1150, 26, "wood", { sh: 4 }); fcirc(560, 1150, 10, "#b9b9c8");
  raw("</g>");

  // ================= the cart: legs, body, counter, awning =================
  fell(900, 1256, 330, 20, "#000", 'opacity=".16"');
  poly([[632, 1196], [670, 1196], [668, 1236], [660, 1252], [652, 1240], [644, 1254], [636, 1242]], "tan", { sh: 3 });
  box(1126, 1196, 42, 38, "tan", 6, { sh: 3 }); box(1110, 1230, 74, 12, "red", 3, { sh: 2 }); box(1110, 1242, 74, 12, "orange", 3, { sh: 2 });
  box(622, 1070, 560, 130, "wood", 14);
  for (let i = 0; i < 12; i++) box(630 + i * 46, 1080, 42, 112, i % 3 === 1 ? "tan" : "wood", 6, { sh: 2 });
  box(1000, 1116, 44, 54, "sky", 6, { sh: 3 }); line("M1006 1124h32M1006 1162h32", "#fff", 3, 'stroke-dasharray="6 5"');
  box(604, 1046, 594, 32, "yellow", 12);
  box(626, 540, 24, 510, "wood", 8); box(1154, 540, 24, 510, "wood", 8);
  // counter things: coin jar, scale, plates
  box(676, 1000, 52, 50, "white", 12, { sh: 3 }); box(668, 988, 68, 16, "wood", 6, { sh: 3 });
  for (const [cx, cy] of [[690, 1038], [708, 1040], [698, 1026], [716, 1028]] as [number, number][]) { fcirc(cx + 2, cy + 2, 9, "#d99a1f"); fcirc(cx, cy, 9, "#ffd54a"); }
  box(1098, 1000, 14, 48, "iron", 4, { sh: 3 }); line("M1062 1016L1150 1010", "#3a3a48", 6); ell(1064, 1040, 26, 8, "stone", { sh: 3 }); ell(1148, 1038, 26, 8, "stone", { sh: 3 });
  for (let p = 0; p < 4; p++) ell(790, 1042 - p * 10, 42, 9, p % 2 ? "stone" : "white", { sh: 3 });
  // striped awning: cream + honey, scalloped front edge, patches
  const nA = 12, f0 = 580, f1 = 1220, b0 = 654, b1 = 1146;
  for (let i = 0; i < nA; i++) {
    const t0 = i / nA, t1 = (i + 1) / nA, cl = i % 2 ? "yellow" : "cream";
    poly([[b0 + (b1 - b0) * t0, 508], [b0 + (b1 - b0) * t1, 508], [f0 + (f1 - f0) * t1, 650], [f0 + (f1 - f0) * t0, 650]], cl, { sh: 0 });
    ell(f0 + (f1 - f0) * (t0 + t1) / 2, 650, (f1 - f0) / nA / 2 + 2, 18, cl, { sh: 0, light: 0 });
  }
  fpath(`M${f0} 668H${f1}V690H${f0}Z`, "#000", 'opacity=".1"');
  box(650, 494, 500, 18, "red", 8);
  for (const [x, y, w, h, c] of [[712, 560, 78, 62, "sky"], [1010, 590, 66, 50, "pink"], [884, 528, 44, 34, "mint"], [1120, 566, 40, 46, "purple"]] as [number, number, number, number, C][]) { box(x, y, w, h, c, 5, { sh: 3 }); raw(`<rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 10}" rx="3" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="7 5" opacity=".8"/>`); }
  line("M866 662V692M934 662V692", WD.d, 4); box(822, 690, 156, 72, "tan", 10);
  box(872, 722, 56, 32, "mint", 5, { sh: 3 }); box(866, 710, 68, 16, "mint", 5, { sh: 3 }); box(896, 710, 8, 44, "pink", 2, { sh: 0 }); circ(889, 704, 10, "pink", { sh: 2 }); circ(911, 704, 10, "pink", { sh: 2 });

  // ================= ledger table =================
  fell(1331, 1254, 120, 14, "#000", 'opacity=".14"');
  line("M1252 1106L1410 1248M1410 1106L1252 1248", WD.d, 22); line("M1252 1106L1410 1248M1410 1106L1252 1248", WD.m, 13);
  box(1228, 1090, 206, 26, "yellow", 10);
  box(1372, 1046, 36, 44, "navy", 10, { sh: 3 }); line("M1394 1046C1404 1004 1420 976 1444 960", "#fff", 7); line("M1394 1046C1404 1004 1420 976 1444 960", "#A98F8A", 2);
  for (let p = 0; p < 3; p++) box(1244 + (p % 2) * 4, 1080 - p * 7, 66, 8, "cream", 2, { sh: 2 });

  // ================= hat shelf =================
  fell(1649, 1254, 150, 14, "#000", 'opacity=".14"');
  box(1520, 1044, 18, 206, "wood", 6, { sh: 3 }); box(1756, 1044, 18, 206, "wood", 6, { sh: 3 }); box(1538, 1056, 218, 188, "wood", 4, { sh: 0, light: 0 });
  frect(1538, 1056, 218, 188, "#6b4a30", 4); frect(1538, 1056, 218, 18, "#000", 0, 'opacity=".15"');
  for (const y of [1048, 1138, 1228]) box(1504, y, 290, 22, "tan", 8, { sh: 4 });
  const hat = (x: number, y: number, s: number, c: C, tilt = 0) => {
    raw(`<g transform="rotate(${tilt} ${x} ${y})">`);
    ell(x, y - 8 * s, 56 * s, 12 * s, c, { sh: 3 }); box(x - 34 * s, y - 100 * s, 68 * s, 94 * s, c, 8 * s, { sh: 4 }); ell(x, y - 100 * s, 34 * s, 9 * s, c, { sh: 0 });
    frect(x - 34 * s, y - 40 * s, 68 * s, 16 * s, "#fff3d6");
    line(`M${x + 34 * s} ${y - 20 * s}Q${x + 50 * s} ${y - 4 * s} ${x + 44 * s} ${y + 10 * s}`, "#63676E", 2); box(x + 36 * s, y + 10 * s, 20 * s, 26 * s, "cream", 3, { sh: 2 });
    raw("</g>");
  };
  hat(1580, 1048, 0.8, "iron"); hat(1650, 1048, 0.8, "wood", -3); hat(1722, 1048, 0.8, "leaf");
  hat(1584, 1138, 0.8, "purple", 2); hat(1704, 1138, 0.8, "navy", -6); hat(1570, 1228, 0.8, "stone");
  box(1644, 1186, 100, 40, "yellow", 6, { sh: 3 });

  // ================= crates, one broken open, at the right edge =================
  const crate = (x: number, y: number, s: number, tilt = 0) => {
    raw(`<g transform="rotate(${tilt} ${x + s / 2} ${y + s})">`);
    box(x, y, s, s, "tan", 10, { sh: 6 }); for (let i = 1; i < 4; i++) frect(x + 8, y + i * (s / 4), s - 16, 5, WD.d, 2, 'opacity=".5"');
    box(x, y, 16, s, "wood", 6, { sh: 0 }); box(x + s - 16, y, 16, s, "wood", 6, { sh: 0 }); line(`M${x + 12} ${y + 10}L${x + s - 12} ${y + s - 10}`, WD.d, 9);
    raw("</g>");
  };
  fell(1990, 1256, 190, 16, "#000", 'opacity=".16"');
  crate(1866, 1128, 122); crate(1930, 1006, 122, -4);
  box(1994, 1128, 124, 122, "wood", 10);
  box(2004, 1146, 100, 22, "tan", 5, { sh: 3 }); poly([[2010, 1226], [2064, 1226], [2054, 1248], [2010, 1248]], "tan", { sh: 3 });
  poly([[2050, 1206], [2112, 1236], [2106, 1252], [2042, 1226]], "tan", { sh: 3 });
  for (let s = 0; s < 18; s++) { const sx = 2010 + R() * 100, sy = 1176 + R() * 66; line(`M${sx} ${sy}l${10 + R() * 18} ${R() * 10 - 6}`, "#FFC93C", 4); }
  for (let s = 0; s < 7; s++) line(`M${1960 + R() * 100} ${GY + 10 + R() * 22}l${10 + R() * 16} ${R() * 6 - 2}`, "#FFC93C", 4);

  // ================= left edge: barrel and broom, a drain =================
  fell(134, 1256, 90, 14, "#000", 'opacity=".16"');
  box(84, 1130, 100, 122, "wood", 18); box(84, 1150, 100, 12, "iron", 4, { sh: 2 }); box(84, 1224, 100, 12, "iron", 4, { sh: 2 }); ell(134, 1130, 50, 13, "tan", { sh: 3 });
  line("M204 1246L228 1126", WD.d, 8); poly([[190, 1248], [216, 1250], [226, 1212], [206, 1214]], "yellow", { sh: 3 });
  ell(220, 1330, 74, 16, "iron", { sh: 3 }); for (let g = 0; g < 6; g++) line(`M${188 + g * 24} 1322v16`, "#A5A4B4", 4);

  const built = { defs, rest: k.html() };
  cache[time] = built;
  return built;
}

const hash = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

export const MarketStrip: React.FC<{ frame: number; time: TimeOfDay }> = ({ frame, time }) => {
  const B = build(time);
  const grade = GRADE[time], L = LIGHT[time];
  const ang = 2.4 * Math.sin(frame / 34) + 0.8 * Math.sin(frame / 13);
  const flick = 1 + 0.06 * Math.sin(frame / 2.3) + 0.05 * Math.sin(frame / 5.1 + 1);
  const LX = LANT.x, LY = LANT.y;
  return (
    <g>
      <defs>
        <radialGradient id="mk-glow"><stop offset="0" stopColor="#ffd88a" stopOpacity="0.95" /><stop offset="1" stopColor="#ffd88a" stopOpacity="0" /></radialGradient>
        <radialGradient id="mk-hole"><stop offset="0" stopColor="#000" /><stop offset="0.4" stopColor="#4a4a4a" /><stop offset="1" stopColor="#fff" /></radialGradient>
        <mask id="mk-dark" maskUnits="userSpaceOnUse" x={0} y={0} width={MARKET_W} height={1920}>
          <rect x={0} y={0} width={MARKET_W} height={1920} fill="#fff" />
          <circle cx={LANT.x} cy={LANT.y} r={640} fill="url(#mk-hole)" />
          <ellipse cx={LANT.x} cy={GY + 90} rx={560} ry={190} fill="url(#mk-hole)" />
        </mask>
        {grade && (
          <filter id="mk-grade" filterUnits="userSpaceOnUse" x={0} y={0} width={MARKET_W} height={1920} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values={`${grade[0]} 0 0 0 0  0 ${grade[1]} 0 0 0  0 0 ${grade[2]} 0 0  0 0 0 1 0`} />
          </filter>
        )}
      </defs>
      <defs dangerouslySetInnerHTML={{ __html: B.defs }} />
      <g filter={grade ? "url(#mk-grade)" : undefined}>
        <g dangerouslySetInnerHTML={{ __html: B.rest }} />
      </g>
      {time === "night" && <rect x={0} y={0} width={MARKET_W} height={1920} fill="#030720" opacity={0.55} mask="url(#mk-dark)" />}
      <path d={`M1164 560Q1210 530 ${LX} ${LANT.hook}`} fill="none" stroke="#272730" strokeWidth={8} strokeLinecap="round" />
      <g transform={`rotate(${ang} ${LX} ${LANT.hook})`}>
        {L > 0 && (
          <g>
            <circle cx={LX} cy={LY} r={470} fill="url(#mk-glow)" opacity={L * 0.5 * flick} />
            <circle cx={LX} cy={LY} r={190} fill="url(#mk-glow)" opacity={L * 0.55 * flick} />
          </g>
        )}
        <line x1={LX} y1={LANT.hook} x2={LX} y2={LY - 56} stroke="#272730" strokeWidth={4} />
        <path d={`M${LX - 22} ${LY - 40}L${LX} ${LY - 60}L${LX + 22} ${LY - 40}Z`} fill="#4A4A58" stroke="#272730" strokeWidth={5} strokeLinejoin="round" />
        <rect x={LX - 26} y={LY - 40} width={52} height={76} rx={8} fill={L > 0 ? "#ffe9a8" : "#A3EFF8"} opacity={L > 0 ? 0.97 : 0.7} />
        {L > 0 && <ellipse cx={LX} cy={LY - 2} rx={10 * flick} ry={22 * flick} fill="#fff6c8" />}
        <rect x={LX - 26} y={LY - 40} width={52} height={76} rx={8} fill="none" stroke="#272730" strokeWidth={6} />
        <line x1={LX} y1={LY - 40} x2={LX} y2={LY + 36} stroke="#272730" strokeWidth={3} />
        <rect x={LX - 30} y={LY + 34} width={60} height={12} rx={5} fill="#4A4A58" stroke="#272730" strokeWidth={4} />
      </g>
      {L > 0 && <ellipse cx={LX} cy={GY + 70} rx={430} ry={100} fill="url(#mk-glow)" opacity={L * 0.45} />}
      {time === "rainy" && (
        <g stroke="#e8f1f6" strokeWidth={3} strokeLinecap="round" opacity={0.55}>
          {Array.from({ length: 80 }, (_, i) => {
            const x = hash(i, 1) * 2300 - 100, sp = 26 + hash(i, 2) * 14, y = ((hash(i, 3) * 2100 + frame * sp) % 2100) - 100;
            return <line key={i} x1={x} y1={y} x2={x - 12} y2={y + 54} />;
          })}
        </g>
      )}
    </g>
  );
};
