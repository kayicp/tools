import * as React from "react";

// burrow_village side-scrolling strip, 3240x1920. Look APPROVED by creator 2026-12-17: the drawing code in build()
// is the approved draft, unchanged except that clouds and chimney smoke are pulled out so they can move.
// Pure: no hooks, no Math.random (own seeded generator, rebuilt identically in every render worker).
// Spots (named places) live in spots.ts. Ground line y = 1250.
export type TimeOfDay = "day" | "sunset" | "night" | "rainy";
export const STRIP_W = 3240;

type Built = { defs: string; sky: string; rest: string; cloud: string[] };
const CLOUDS: { x: number; y: number; s: number }[] = [
  { x: 300, y: 150, s: 1 }, { x: 1450, y: 100, s: 1.2 }, { x: 2500, y: 190, s: 0.9 }, { x: 1000, y: 330, s: 0.55 }, { x: 2050, y: 360, s: 0.6 },
];
const SMOKE = [{ x: 1245, y: 120 }, { x: 2640, y: 145 }];
const PUFFS: [number, number, number, number][] = [[0, 0, 45, 0.9], [55, -85, 62, 0.75], [140, -190, 80, 0.55]];
// Time of day (2026-12-18, replaces the flat tint): own sky colors, sun/moon/stars, recolored clouds, a colour grade on the BUILDINGS only (not the sky), and lamp + window light on top of the grade.
const SKY: Record<TimeOfDay, [number, string][]> = {
  day: [[0, "#58b7f0"], [1, "#d9f3ff"]],
  sunset: [[0, "#4a4fa8"], [0.45, "#e0719a"], [0.8, "#ffb277"], [1, "#ffe2a8"]],
  night: [[0, "#080f38"], [0.7, "#27347c"], [1, "#3a4a94"]],
  rainy: [[0, "#6a7a88"], [1, "#b9c4cd"]],
};
const CLOUD_COL: Record<TimeOfDay, [string, string] | null> = { day: null, sunset: ["#ffe6d4", "#ffb996"], night: ["#6c78b6", "#454f8e"], rainy: ["#d3dae0", "#9aa6b2"] };
const GRADE: Record<TimeOfDay, [number, number, number] | null> = { day: null, sunset: [1, 0.82, 0.68], night: [0.45, 0.52, 0.85], rainy: [0.8, 0.86, 0.92] }; // r,g,b multipliers
const LIGHT: Record<TimeOfDay, number> = { day: 0, sunset: 0.6, night: 1, rainy: 0.3 }; // how bright lamps + windows are
const LAMPS = [590, 2085]; // lamp x; the globe centre is at y 492, the ground at 1190
const WINDOWS: [number, number, number, number][] = [[770, 760, 250, 270], [2580, 765, 190, 250]]; // x, y, w, h of the arched glass
const ROUNDS: [number, number, number][] = [[1230, 717, 41], [2350, 732, 41], [2485, 495, 68]]; // round windows: cx, cy, r
const STARS = (() => {
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 80 }, () => ({ x: r() * 3240, y: 30 + r() * 620, r: 1.5 + r() * 2.5, ph: r() * 6.28 }));
})();

let cache: Built | null = null;
function build(): Built {
  if (cache) return cache;
  let seed = 7;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let o: string[] = [];
  const p = (s: string) => { o.push(s); };
  const rect = (x: number, y: number, w: number, h: number, f: string, r: number | string = 0, e = "") => p(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`);
  const circ = (x: number, y: number, r: number, f: string, e = "") => p(`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`);
  const ell = (x: number, y: number, a: number, b: number, f: string, e = "") => p(`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`);
  const path = (d: string, f: string, e = "") => p(`<path d="${d}" fill="${f}" ${e}/>`);
  const G = { d: "#3f7d32", m: "#5fa83b", l: "#8fd04f", h: "#c4ec7a" };

  const defs = `<linearGradient id="vsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#58b7f0"/><stop offset="1" stop-color="#d9f3ff"/></linearGradient>
<linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd04f"/><stop offset="1" stop-color="#4f9a33"/></linearGradient>
<linearGradient id="path" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9c99a"/><stop offset="1" stop-color="#cf9f6d"/></linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfeaff"/><stop offset="1" stop-color="#6fb9e0"/></linearGradient>`;

  // ---- sky (own string) ----
  rect(0, 0, 3240, 1200, "url(#vsky)");
  const sky = o.join("\n"); o = [];

  // ---- clouds, drawn around (0,0) so they can be moved ----
  const cloudParts: [number, number, number][] = [[0, 20, 70], [90, -10, 100], [200, 15, 78], [280, 40, 52], [-70, 45, 48]];
  const cloud = CLOUDS.map((c) => {
    o = [];
    cloudParts.forEach(([a, b, r]) => circ(a * c.s, b * c.s + 14, r * c.s, "#c9e7f8"));
    cloudParts.forEach(([a, b, r]) => circ(a * c.s, b * c.s, r * c.s, "#fff"));
    const s = o.join(""); o = [];
    return s;
  });

  // ---- everything else ----
  for (let x = -50; x < 3300; x += 130) { circ(x, 800 + R() * 120, 150 + R() * 70, "#6fae8e"); }
  const far = (x: number, w: number, h: number, roofc: string) => {
    rect(x, 900 - h, w, h + 300, "#f1dcc8", 16);
    path(`M${x - 30} ${910 - h}L${x + w / 2} ${770 - h}L${x + w + 30} ${910 - h}Z`, roofc, `stroke="${roofc}" stroke-width="28" stroke-linejoin="round"`);
    rect(x + w * 0.35, 960 - h, w * 0.3, w * 0.34, "#88bcd4", 40);
  };
  far(470, 190, 230, "#c96f62"); far(1420, 210, 300, "#8b7fc0"); far(1780, 180, 210, "#d98b4e"); far(2900, 210, 260, "#c96f62");
  for (let x = -50; x < 3300; x += 150) { circ(x, 1030 + R() * 70, 140 + R() * 50, G.m); circ(x - 40, 970 + R() * 50, 45, G.l); }
  rect(0, 1080, 3240, 840, "url(#grass)");

  const flower = (x: number, y: number, s: number, c: string) => {
    for (let k = 0; k < 5; k++) { const t = k * 1.2566; circ(x + Math.cos(t) * 17 * s, y + Math.sin(t) * 17 * s, 16 * s, c); }
    circ(x, y, 13 * s, "#ffd54a");
  };
  const tree = (x: number, y: number, s: number) => {
    rect(x - 38 * s, y - 420 * s, 76 * s, 430 * s, "#7a4b2c", 30 * s); rect(x - 38 * s, y - 420 * s, 30 * s, 430 * s, "#9b6a3f", 15 * s);
    const C: [number, number, number][] = [[-230, -520, 190], [230, -540, 200], [0, -470, 240], [-150, -760, 210], [160, -780, 220], [0, -950, 210]];
    C.forEach(([a, b, r]) => circ(x + a * s + 22 * s, y + b * s + 30 * s, r * s, G.d));
    C.forEach(([a, b, r]) => circ(x + a * s, y + b * s, r * s, G.m));
    C.forEach(([a, b, r]) => circ(x + (a - r * 0.28) * s, y + (b - r * 0.3) * s, r * 0.6 * s, G.l));
    for (let i = 0; i < 38; i++) {
      const [a, b, r] = C[i % 6]!; const t = R() * 6.28, d = R() * r * 0.8;
      ell(x + (a + Math.cos(t) * d) * s, y + (b + Math.sin(t) * d) * s, (12 + R() * 14) * s, (9 + R() * 9) * s, G.h);
    }
  };
  const bush = (x: number, y: number, s: number, fl?: string) => {
    const B: [number, number, number][] = [[0, 0, 90], [110, 20, 75], [-105, 25, 70], [30, -55, 75]];
    B.forEach(([a, b, r]) => { circ(x + a * s + 12 * s, y + b * s + 16 * s, r * s, G.d); });
    B.forEach(([a, b, r]) => { circ(x + a * s, y + b * s, r * s, G.m); circ(x + (a - 25) * s, y + (b - 28) * s, r * 0.5 * s, G.l); });
    if (fl) for (let i = 0; i < 7; i++) flower(x - 140 * s + R() * 280 * s, y - 70 * s + R() * 110 * s, s * 0.8, fl);
  };
  const roof = (x: number, w: number, y: number, h: number, c: string, dk: string, hi: string) => {
    const id = "r" + x;
    const d = `M${x - 70} ${y + h}Q${x - 85} ${y + h - 30} ${x - 40} ${y + h - 60}L${x + w * 0.2} ${y + 25}Q${x + w * 0.23} ${y} ${x + w * 0.28} ${y}L${x + w * 0.72} ${y}Q${x + w * 0.77} ${y} ${x + w * 0.8} ${y + 25}L${x + w + 40} ${y + h - 60}Q${x + w + 85} ${y + h - 30} ${x + w + 70} ${y + h}Z`;
    p(`<clipPath id="${id}"><path d="${d}"/></clipPath>`);
    rect(x - 55, y + h - 10, w + 110, 48, dk, 24); path(d, c); p(`<g clip-path="url(#${id})">`);
    for (let j = 0, yy = y + 55; yy < y + h + 60; yy += 62, j++)
      for (let xx = x - 110 + (j % 2) * 42; xx < x + w + 120; xx += 84) { circ(xx, yy + 9, 47, dk); circ(xx, yy, 45, c); ell(xx - 13, yy + 12, 17, 11, hi); }
    p("</g>"); rect(x + w * 0.2, y - 18, w * 0.6, 44, dk, 22); rect(x + w * 0.21, y - 18, w * 0.58, 28, hi, 14);
  };
  const win = (x: number, y: number, w: number, h: number, sh?: string) => {
    if (sh) { rect(x - w * 0.42, y + w * 0.35, w * 0.38, h - w * 0.35, sh, 20); rect(x + w * 1.04, y + w * 0.35, w * 0.38, h - w * 0.35, sh, 20); }
    const a = (g: number, f: string) => path(`M${x - g} ${y + h + g}V${y + w / 2}A${w / 2 + g} ${w / 2 + g} 0 0 1 ${x + w + g} ${y + w / 2}V${y + h + g}Z`, f);
    a(30, "#d9b98a"); a(22, "#fff3d6"); a(0, "url(#glass)");
    path(`M${x} ${y + w * 0.5}Q${x + w * 0.12} ${y + h * 0.75} ${x} ${y + h}L${x} ${y + h}Z`, "#ff9db0");
    path(`M${x} ${y + w * 0.4}Q${x + w * 0.38} ${y + h * 0.5} ${x} ${y + h * 0.85}Z`, "#ff9db0"); path(`M${x + w} ${y + w * 0.4}Q${x + w * 0.62} ${y + h * 0.5} ${x + w} ${y + h * 0.85}Z`, "#ff9db0");
    rect(x + w / 2 - 10, y, 20, h, "#fff3d6"); rect(x, y + h * 0.6, w, 20, "#fff3d6");
    rect(x - 45, y + h + 15, w + 90, 85, "#a8673a", 30); rect(x - 45, y + h + 15, w + 90, 35, "#c98b55", 18);
    for (let i = 0; i < 5; i++) { circ(x + i * w / 4, y + h, 38, G.m); flower(x + i * w / 4, y + h - 15, 0.95, ["#ff6f91", "#fff", "#ff9f43"][i % 3]!); }
  };
  const door = (x: number, y: number, w: number, h: number, c: string, dk: string) => {
    const a = (g: number, f: string) => path(`M${x - g} ${y + h}V${y + w / 2}A${w / 2 + g} ${w / 2 + g} 0 0 1 ${x + w + g} ${y + w / 2}V${y + h}Z`, f);
    a(34, "#d9b98a"); a(25, "#fff3d6"); a(0, dk); path(`M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w - 22} ${y + w * 0.3}V${y + h}Z`, c);
    circ(x + w / 2, y + w * 0.55, w * 0.22, "#fff3d6"); circ(x + w / 2, y + w * 0.55, w * 0.17, "url(#glass)"); circ(x + w * 0.8, y + h * 0.62, 20, "#ffcf3f");
    rect(x - 60, y + h - 15, w + 120, 55, "#b9a58e", 26); rect(x - 60, y + h - 15, w + 120, 28, "#e3d5bf", 14);
  };
  const awning = (x: number, y: number, w: number, c: string) => {
    const n = 8, s = w / n;
    for (let i = 0; i < n; i++) { const f = i % 2 ? "#fff3d6" : c; path(`M${x + i * s} ${y}H${x + (i + 1) * s}V${y + 115}A${s / 2} ${s / 2} 0 0 1 ${x + i * s} ${y + 115}Z`, f); }
    rect(x - 15, y - 25, w + 30, 52, "#7b2e3b", 26); rect(x, y + 27, w, 22, "#000", "0", 'opacity=".12"');
  };
  const lamp = (x: number, y: number) => {
    rect(x - 17, y - 640, 34, 650, "#3d4670", 17); rect(x - 55, y - 30, 110, 55, "#3d4670", 26); rect(x - 62, y - 775, 124, 155, "#e6edf7", 48); rect(x - 44, y - 757, 40, 110, "#ffffff", 20, 'opacity=".55"'); path(`M${x - 100} ${y - 745}Q${x} ${y - 890} ${x + 100} ${y - 745}Z`, "#3d4670"); // globe is unlit glass here; the light is drawn by VillageStrip
  };
  const crate = (x: number, y: number, s: number) => {
    rect(x, y, 190 * s, 150 * s, "#8a5328", 22 * s); rect(x, y, 175 * s, 135 * s, "#d89a55", 20 * s); rect(x + 18 * s, y + 58 * s, 140 * s, 18 * s, "#a8673a", 9 * s);
    for (let i = 0; i < 4; i++) { path(`M${x + (20 + i * 40) * s} ${y + 10 * s}l${20 * s} ${-75 * s}l${20 * s} ${75 * s}Z`, G.m); ell(x + (40 + i * 40) * s, y + 5 * s, 27 * s, 38 * s, "#ff8a2a"); }
  };
  const house = (x: number, w: number, top: number, wall: string, sh: string, hi: string) => {
    rect(x, top, w, 1185 - top, sh, 30); rect(x, top, w - 45, 1185 - top, wall, 30); rect(x + 25, top + 30, 60, 1090 - top, hi, 30); rect(x - 15, 1130, w + 30, 75, "#b9a58e", 30);
  };
  const fence = (x0: number, x1: number, y: number) => {
    rect(x0, y + 65, x1 - x0, 38, "#d9c39c", 19);
    for (let x = x0; x < x1; x += 115) { rect(x + 10, y + 10, 72, 260, "#d9c39c", 36); rect(x, y, 72, 260, "#fff3d6", 36); }
  };

  // bakery
  rect(1180, 200, 120, 260, "#9a4a3f", 24); rect(1158, 175, 164, 70, "#7b2e3b", 30);
  house(640, 780, 610, "#ffb25c", "#e07f3a", "#ffcf94"); roof(640, 780, 270, 390, "#b83b4b", "#7b2e3b", "#e06b72");
  win(770, 760, 250, 270); door(1110, 585, 240, 600, "#4f9e9b", "#2f6b70"); awning(690, 690, 400, "#e2495b");
  rect(870, 455, 320, 150, "#7b2e3b", 70); rect(885, 465, 290, 120, "#fff3d6", 58);
  ell(1030, 525, 105, 42, "#c97b2d"); ell(1020, 515, 100, 37, "#f0aa4f"); [-45, 0, 45].forEach((d) => ell(1020 + d, 510, 11, 27, "#ffe0a0"));
  // house
  rect(2580, 230, 110, 260, "#6b5b9e", 24); rect(2558, 205, 154, 70, "#4a3d78", 30);
  house(2140, 690, 600, "#c9a6f0", "#9272c4", "#e6d2ff"); roof(2140, 690, 280, 370, "#2f8f9d", "#1d5f70", "#67c3c9");
  door(2230, 600, 240, 585, "#f0725c", "#b34436"); win(2580, 765, 190, 250, "#2f8f9d");
  circ(2485, 495, 92, "#fff3d6"); circ(2485, 495, 68, "url(#glass)"); rect(2476, 425, 18, 140, "#fff3d6"); rect(2415, 486, 140, 18, "#fff3d6");
  // path
  path("M0 1190Q800 1160 1600 1195T3240 1185V1580Q2400 1625 1600 1580T0 1595Z", "url(#path)");
  for (let j = 0, y = 1225; y < 1570; y += 72, j++)
    for (let x = -40 + (j % 2) * 65; x < 3300; x += 132) {
      const a = 48 + R() * 13, b = 25 + R() * 6, xx = x + R() * 22, yy = y + R() * 12;
      ell(xx + 5, yy + 8, a, b, "#b98a5c"); ell(xx, yy, a, b, "#e0bb8d"); ell(xx - 14, yy - 8, a * 0.45, b * 0.35, "#f3dcb8");
    }
  // well
  ell(1640, 1205, 250, 50, "#000", 'opacity=".14"');
  rect(1470, 640, 42, 450, "#7a4b2c", 18); rect(1768, 640, 42, 450, "#7a4b2c", 18); rect(1490, 780, 300, 32, "#9b6a3f", 16);
  rect(1634, 800, 12, 130, "#e8d9b5"); rect(1585, 905, 110, 105, "#a8673a", 30);
  roof(1470, 340, 450, 215, "#e8833a", "#a8501f", "#ffb271");
  rect(1435, 990, 410, 220, "#8d93a8", 70);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { rect(1452 + i * 96 + (j % 2) * 12, 1012 + j * 64, 86, 52, "#c3c9da", 25); rect(1462 + i * 96 + (j % 2) * 12, 1018 + j * 64, 42, 18, "#e6eaf4", 9); }
  // flower cart
  ell(1975, 1215, 200, 42, "#000", 'opacity=".14"'); rect(1815, 990, 310, 140, "#a8673a", 38); rect(1815, 990, 310, 55, "#c98b55", 26);
  for (let i = 0; i < 6; i++) { circ(1855 + i * 46, 960 - (i % 2) * 55, 58, G.m); flower(1855 + i * 46, 935 - (i % 2) * 65, 1.6, ["#ff6f91", "#ffffff", "#ff9f43", "#b77cf0"][i % 4]!); }
  [1885, 2060].forEach((x) => { circ(x, 1150, 82, "#7a4b2c"); circ(x, 1150, 57, "#e0bb8d"); circ(x, 1150, 25, "#7a4b2c"); });
  // left tree + bench
  tree(300, 1190, 1);
  ell(330, 1220, 270, 42, "#000", 'opacity=".14"'); rect(130, 900, 400, 62, "#e2495b", 30); rect(130, 980, 400, 62, "#e2495b", 30); rect(160, 940, 35, 260, "#7b2e3b", 17); rect(465, 940, 35, 260, "#7b2e3b", 17); rect(100, 1070, 460, 70, "#f06a78", 34);
  lamp(590, 1190); lamp(2085, 1190); crate(670, 1070, 1); crate(2820, 1100, 0.75); bush(2105, 1150, 0.65, "#ff6f91"); bush(1395, 1155, 0.55, "#fff");
  // signpost
  tree(3230, 1185, 0.85);
  rect(3040, 700, 42, 510, "#7a4b2c", 20);
  path("M2935 735H3140L3205 800L3140 865H2935Z", "#ffd166", 'stroke="#a8673a" stroke-width="18" stroke-linejoin="round"');
  path("M3170 910H2980L2915 970L2980 1030H3170Z", "#8fe0c8", 'stroke="#a8673a" stroke-width="18" stroke-linejoin="round"');
  // foreground
  fence(250, 950, 1660); fence(2050, 2800, 1670);
  for (let i = 0; i < 55; i++) flower(R() * 3240, 1630 + R() * 270, 0.8 + R() * 0.7, ["#ff6f91", "#fff", "#ff9f43", "#b77cf0"][i % 4]!);
  bush(120, 1800, 1.6, "#ff6f91"); bush(1150, 1850, 1.3, "#b77cf0"); bush(1900, 1860, 1.2, "#ff9f43"); bush(3100, 1810, 1.6, "#fff");

  cache = { defs, sky, rest: o.join("\n"), cloud };
  return cache;
}

/** One group, in strip coordinates (0..3240 x 0..1920). `frame` drives the ambient motion (clouds drift, chimney smoke bobs). */
export const VillageStrip: React.FC<{ frame: number; time: TimeOfDay }> = ({ frame, time }) => {
  const B = build();
  const period = STRIP_W + 800;
  const grade = GRADE[time], cc = CLOUD_COL[time], L = LIGHT[time];
  const clouds = B.cloud.map((c) => (cc ? c.split('fill="#fff"').join(`fill="${cc[0]}"`).split('fill="#c9e7f8"').join(`fill="${cc[1]}"`) : c));
  const celestial =
    time === "day" ? (
      <g><circle cx={1950} cy={220} r={210} fill="#fff7c2" opacity={0.3} /><circle cx={1950} cy={220} r={95} fill="#fffbd0" /></g>
    ) : time === "sunset" ? (
      <g><circle cx={1950} cy={330} r={330} fill="#ffd29a" opacity={0.4} /><circle cx={1950} cy={330} r={125} fill="#ffd98a" /><circle cx={1950} cy={330} r={95} fill="#ffeab5" /></g>
    ) : time === "night" ? (
      <g>
        {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff6d8" opacity={0.55 + 0.4 * Math.sin(frame / 20 + s.ph)} />)}
        <circle cx={1950} cy={200} r={200} fill="#cfd8ff" opacity={0.16} />
        <circle cx={1950} cy={200} r={82} fill="#e4dcc0" /><circle cx={1944} cy={194} r={76} fill="#fff6d8" />
        <circle cx={1925} cy={180} r={14} fill="#e4dcc0" opacity={0.8} /><circle cx={1972} cy={215} r={10} fill="#e4dcc0" opacity={0.8} /><circle cx={1950} cy={160} r={8} fill="#e4dcc0" opacity={0.8} />
      </g>
    ) : null;
  const lights = L > 0 && (
    <g>
      {LAMPS.map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={1215} rx={300} ry={55} fill="url(#vglow)" opacity={L * 0.7} />
          <circle cx={x} cy={492} r={340} fill="url(#vglow)" opacity={L * 0.6} />
          <rect x={x - 62} y={415} width={124} height={155} rx={48} fill="#fff1a8" opacity={Math.min(1, L * 1.1)} />
        </g>
      ))}
      {WINDOWS.map(([x, y, w, h]) => (
        <g key={x}>
          <circle cx={x + w / 2} cy={y + h / 2} r={Math.max(w, h) * 1.1} fill="url(#vglow)" opacity={L * 0.45} />
          <path d={`M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z`} fill="#ffd27a" opacity={L * 0.8} />
          <rect x={x + w / 2 - 10} y={y} width={20} height={h} fill="#fff3d6" opacity={L * 0.9} />
          <rect x={x} y={y + h * 0.6} width={w} height={20} fill="#fff3d6" opacity={L * 0.9} />
        </g>
      ))}
      {ROUNDS.map(([cx, cy, r]) => (
        <g key={cx}>
          <circle cx={cx} cy={cy} r={r * 4} fill="url(#vglow)" opacity={L * 0.4} />
          <circle cx={cx} cy={cy} r={r} fill="#ffd27a" opacity={L * 0.95} />
        </g>
      ))}
    </g>
  );
  return (
    <g>
      <defs>
        <linearGradient id="vsky-t" x1="0" y1="0" x2="0" y2="1">{SKY[time].map(([o, c], i) => <stop key={i} offset={o} stopColor={c} />)}</linearGradient>
        <radialGradient id="vglow"><stop offset="0" stopColor="#ffe08a" stopOpacity="0.95" /><stop offset="1" stopColor="#ffe08a" stopOpacity="0" /></radialGradient>
        {grade && (
          <filter id="vgrade" filterUnits="userSpaceOnUse" x={0} y={0} width={STRIP_W} height={1920} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values={`${grade[0]} 0 0 0 0  0 ${grade[1]} 0 0 0  0 0 ${grade[2]} 0 0  0 0 0 1 0`} />
          </filter>
        )}
      </defs>
      <defs dangerouslySetInnerHTML={{ __html: B.defs }} />
      <rect x={0} y={0} width={3240} height={1200} fill="url(#vsky-t)" />
      {celestial}
      {CLOUDS.map((c, i) => {
        const x = ((((c.x + 400 + frame * (0.22 + i * 0.05)) % period) + period) % period) - 400;
        return <g key={i} transform={`translate(${x} ${c.y})`} dangerouslySetInnerHTML={{ __html: clouds[i] ?? "" }} />;
      })}
      <g filter={grade ? "url(#vgrade)" : undefined}>
      <g dangerouslySetInnerHTML={{ __html: B.rest }} />
      {SMOKE.map((s, k) => (
        <g key={k}>
          {PUFFS.map(([dx, dy, r, op], i) => {
            const ph = frame / 34 + k * 2 + i * 1.3;
            return <circle key={i} cx={s.x + dx + Math.sin(ph) * 9} cy={s.y + dy + Math.cos(ph * 0.8) * 7} r={r * (1 + Math.sin(ph * 1.2) * 0.04)} fill="#fff" opacity={op} />;
          })}
        </g>
      ))}
      </g>
      {lights}
    </g>
  );
};
