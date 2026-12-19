import * as React from "react";
import type { TimeOfDay } from "./VillageStrip";

// bakery_inside side-scrolling strip, 2160x1920 (SPEC/03 E: an interior is two screens wide). Floor line (feet) y = 1250, wall meets floor at y ~1190.
// Same method as VillageStrip: the drawing is plain SVG strings built once per time of day (seeded random, rebuilt identically in every render worker),
// only the oven fire, the window-sill steam and the lamp light are React and move with `frame`. Pure: no hooks, no Math.random.
// Spots (named places) live in spots.ts: street_door, flour_sacks, display_case, counter, oven, kitchen_door.
export const BAKERY_W = 2160;
type Built = { defs: string; rest: string };

// What the window and door glass show, per time of day.
const SKY: Record<TimeOfDay, [number, string][]> = {
  day: [[0, "#58b7f0"], [1, "#d9f3ff"]],
  sunset: [[0, "#4a4fa8"], [0.45, "#e0719a"], [0.8, "#ffb277"], [1, "#ffe2a8"]],
  night: [[0, "#080f38"], [0.7, "#27347c"], [1, "#3a4a94"]],
  rainy: [[0, "#6a7a88"], [1, "#b9c4cd"]],
};
// Colour grade of the room: milder than outdoors because the lamps are on at dusk and night. r,g,b multipliers.
const GRADE: Record<TimeOfDay, [number, number, number] | null> = { day: null, sunset: [1, 0.88, 0.76], night: [0.62, 0.66, 0.86], rainy: [0.88, 0.92, 0.96] };
const LIGHT: Record<TimeOfDay, number> = { day: 0, sunset: 0.55, night: 1, rainy: 0.35 }; // how bright the pendant lamps are
const OUT: Record<TimeOfDay, { hill: string; house: string; roof: string; cloud: string | null }> = {
  day: { hill: "#7fbf8e", house: "#f1dcc8", roof: "#c96f62", cloud: "#ffffff" },
  sunset: { hill: "#9a5a78", house: "#e8b8a0", roof: "#8a4a6a", cloud: "#ffe6d4" },
  night: { hill: "#16224f", house: "#2a356a", roof: "#1d2650", cloud: null },
  rainy: { hill: "#7f9a98", house: "#c9c0b8", roof: "#8a8f98", cloud: "#d3dae0" },
};
const LAMPS = [400, 1130, 1900]; // pendant lamp x
const LAMP_Y = 548;              // bulb centre
const PAL = ["#ff9db0", "#9fe0c0", "#ffe08a", "#9fd4f5"];
const WD = { d: "#8a5a3c", m: "#b87a4b", l: "#d9a066", h: "#efc58c" }; // wood: shadow, base, light, highlight
const WIN = { x: 470, y: 520, w: 300, h: 440 };            // arched window glass
const MOUTH = { x: 1650, base: 1105 };                      // oven mouth: centre x, floor of the fire

const cache: Partial<Record<TimeOfDay, Built>> = {};
function build(time: TimeOfDay): Built {
  const hit = cache[time];
  if (hit) return hit;
  let seed = 23;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const o: string[] = [];
  const p = (s: string) => { o.push(s); };
  const rect = (x: number, y: number, w: number, h: number, f: string, r: number | string = 0, e = "") => p(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`);
  const circ = (x: number, y: number, r: number, f: string, e = "") => p(`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`);
  const ell = (x: number, y: number, a: number, b: number, f: string, e = "") => p(`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`);
  const path = (d: string, f: string, e = "") => p(`<path d="${d}" fill="${f}" ${e}/>`);
  const rr = (x: number, y: number, w: number, h: number, r: number) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
  const arch = (x: number, y: number, w: number, h: number, g: number) => `M${x - g} ${y + h + g}V${y + w / 2}A${w / 2 + g} ${w / 2 + g} 0 0 1 ${x + w + g} ${y + w / 2}V${y + h + g}Z`;
  const wood = (x: number, y: number, w: number, h: number, r = 10) => { rect(x + 6, y + 8, w, h, WD.d, r); rect(x, y, w, h, WD.m, r); rect(x + 4, y + 3, w - 8, Math.max(4, h * 0.26), WD.l, r * 0.7); };
  const flower = (x: number, y: number, s: number, c: string) => {
    for (let k = 0; k < 5; k++) { const t = k * 1.2566; circ(x + Math.cos(t) * 17 * s, y + Math.sin(t) * 17 * s, 16 * s, c); }
    circ(x, y, 13 * s, "#ffd54a");
  };

  const defs = `<linearGradient id="bk-sky" x1="0" y1="0" x2="0" y2="1">${SKY[time].map(([off, c]) => `<stop offset="${off}" stop-color="${c}"/>`).join("")}</linearGradient>`;

  // What is outside a piece of glass: sky, sun or moon and stars, clouds, hills, little houses, rain. Everything scales with the glass width.
  const scenery = (x: number, y: number, w: number, h: number, id: string, shape: string) => {
    const u = w / 300, c = OUT[time];
    p(`<clipPath id="${id}"><path d="${shape}"/></clipPath><g clip-path="url(#${id})">`);
    rect(x, y, w, h, "url(#bk-sky)");
    if (time === "day") { circ(x + w * 0.72, y + h * 0.2, 62 * u, "#fff7c2", 'opacity=".35"'); circ(x + w * 0.72, y + h * 0.2, 30 * u, "#fffbd0"); }
    if (time === "sunset") { circ(x + w * 0.3, y + h * 0.62, 95 * u, "#ffd29a", 'opacity=".4"'); circ(x + w * 0.3, y + h * 0.62, 44 * u, "#ffd98a"); }
    if (time === "night") {
      for (let i = 0; i < 16; i++) circ(x + R() * w, y + R() * h * 0.55, (1.6 + R() * 1.6) * Math.max(u, 0.7), "#fff6d8", 'opacity=".85"');
      circ(x + w * 0.7, y + h * 0.22, 56 * u, "#cfd8ff", 'opacity=".18"'); circ(x + w * 0.7, y + h * 0.22, 28 * u, "#fff6d8");
    }
    if (c.cloud) for (const [cx, cy, s] of [[0.28, 0.3, 1], [0.62, 0.46, 0.8]] as [number, number, number][]) {
      circ(x + w * cx, y + h * cy, 26 * u * s, c.cloud); circ(x + w * cx + 24 * u * s, y + h * cy + 6 * u, 20 * u * s, c.cloud); circ(x + w * cx - 24 * u * s, y + h * cy + 8 * u, 18 * u * s, c.cloud);
    }
    rect(x, y + h - 80 * u, w, 80 * u, c.hill); ell(x + w * 0.2, y + h - 80 * u, 150 * u, 55 * u, c.hill); ell(x + w * 0.8, y + h - 85 * u, 170 * u, 60 * u, c.hill);
    for (let i = 0; i < 3; i++) {
      const hx = x + w * (0.1 + i * 0.3), hw = 70 * u, hh = 60 * u, top = y + h - 80 * u - hh + 12 * u;
      rect(hx, top, hw, hh, c.house, 6 * u);
      path(`M${hx - 8 * u} ${top + 2}L${hx + hw / 2} ${top - 34 * u}L${hx + hw + 8 * u} ${top + 2}Z`, c.roof);
      rect(hx + hw * 0.4, top + hh * 0.45, hw * 0.2, hh * 0.55, c.roof, 3 * u);
      if (time === "night") { rect(hx + hw * 0.1, top + hh * 0.2, hw * 0.2, hh * 0.22, "#ffd27a", 2 * u); rect(hx + hw * 0.7, top + hh * 0.2, hw * 0.2, hh * 0.22, "#ffd27a", 2 * u); }
    }
    if (time === "rainy") for (let i = 0; i < 24; i++) { const rx = x + R() * w, ry = y + R() * h; path(`M${rx} ${ry}l${-8 * u} ${30 * u}`, "none", `stroke="#e8f1f6" stroke-width="${Math.max(1.5, 2 * u)}" opacity=".6" stroke-linecap="round"`); }
    p("</g>");
  };

  // arched door: frame, dark slab, lighter body
  const archDoor = (x: number, y: number, w: number, h: number, body: string, dk: string) => {
    const a = (g: number, f: string) => path(`M${x - g} ${y + h}V${y + w / 2}A${w / 2 + g} ${w / 2 + g} 0 0 1 ${x + w + g} ${y + w / 2}V${y + h}Z`, f);
    a(30, "#d9b98a"); a(22, "#fff3d6"); a(0, dk);
    path(`M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w - 20} ${y + w * 0.3}V${y + h}Z`, body);
  };
  const sack = (x: number, y: number, w: number, h: number) => {
    rect(x + 6, y + 6, w, h, "#d9c8a4", w * 0.3); rect(x, y, w, h, "#f6ead2", w * 0.3); rect(x + w * 0.3, y - 18, w * 0.4, 28, "#f6ead2", 10);
    rect(x + w * 0.22, y + 6, w * 0.56, 9, "#c96f62", 4); circ(x + w / 2, y + h * 0.58, w * 0.2, "#ffd9a0"); path(`M${x + w / 2} ${y + h * 0.7}V${y + h * 0.48}M${x + w * 0.42} ${y + h * 0.54}L${x + w / 2} ${y + h * 0.48}L${x + w * 0.58} ${y + h * 0.54}`, "none", 'stroke="#c98b55" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"');
  };
  const jar = (x: number, y: number, c: string) => { rect(x, y, 48, 58, "#e8f6fb", 10, 'opacity=".9"'); rect(x + 4, y + 18, 40, 36, c, 8); rect(x - 2, y - 8, 52, 14, "#ffd54a", 6); };

  // ================= wall, ceiling, floor =================
  rect(0, 0, 2160, 1200, "#f7e6c8");
  for (let x = 0; x < 2160; x += 90) rect(x, 0, 44, 1200, "#f1d9b0", 0, 'opacity=".5"');
  rect(0, 1000, 2160, 200, "#f2b5a6"); rect(0, 990, 2160, 26, "#fff3d6", 8); rect(0, 1012, 2160, 8, "#d99a8c");
  for (let x = 20; x < 2160; x += 170) { rect(x + 6, 1048, 150, 120, "#e89f90", 18); rect(x, 1040, 150, 120, "#f8cfc3", 18); }
  // ceiling beam and joists
  rect(0, 0, 2160, 118, WD.m); rect(0, 0, 2160, 40, WD.l); rect(0, 104, 2160, 16, WD.d);
  for (const bx of [330, 1080, 1830]) { rect(bx - 40, 0, 80, 150, WD.m, 6); rect(bx - 40, 0, 26, 150, WD.l, 6); rect(bx + 24, 0, 16, 150, WD.d, 6); }
  // bunting: a rope that sags, flags hanging from it
  path("M60 205Q1080 330 2100 205", "none", `stroke="${WD.d}" stroke-width="5" stroke-linecap="round"`);
  for (let i = 0; i < 22; i++) {
    const t = 0.02 + i * 0.0467, x = 60 + 2040 * t, y = 205 + 250 * t * (1 - t), c = PAL[i % PAL.length]!;
    path(`M${x - 32 + 5} ${y + 5}L${x + 32 + 5} ${y + 5}L${x + 5} ${y + 80 + 5}Z`, "#000", 'opacity=".1"');
    path(`M${x - 32} ${y}L${x + 32} ${y}L${x} ${y + 80}Z`, c); path(`M${x - 24} ${y + 4}L${x - 4} ${y + 4}L${x - 16} ${y + 34}Z`, "#fff", 'opacity=".35"');
  }
  // floor: tiles in rows that grow toward the viewer
  rect(0, 1190, 2160, 730, "#ecc9a0");
  for (let fy = 1190, fh = 62, row = 0; fy < 1920; fy += fh, fh += 9, row++) {
    for (let x = -170 + (row % 2) * 85, i = 0; x < 2160; x += 170, i++) rect(x, fy, 170, fh, (i + row) % 2 ? "#f3d9b1" : "#e2bc8c", 0, 'stroke="#d3a878" stroke-width="2"');
  }
  rect(0, 1190, 2160, 46, "#000", 0, 'opacity=".07"');
  rect(0, 1166, 2160, 32, WD.m); rect(0, 1166, 2160, 10, WD.l); rect(0, 1192, 2160, 6, WD.d);
  // rug under the counter
  ell(1290, 1290, 330, 52, "#e8788f"); ell(1290, 1284, 310, 44, "#f4a3b2"); ell(1290, 1284, 250, 32, "none", 'stroke="#fff3d6" stroke-width="6" stroke-dasharray="22 14"');

  // ================= wall decor =================
  // round wooden sign over the street door with a loaf on it
  circ(238, 528, 92, WD.d); circ(230, 520, 92, WD.m); circ(230, 520, 78, WD.l); circ(230, 520, 70, "#fff3d6");
  ell(230, 528, 52, 34, "#e6a85a"); ell(230, 520, 52, 30, "#f4c98a"); for (const dx of [-24, 0, 24]) path(`M${230 + dx - 8} ${505}L${230 + dx + 8} ${530}`, "none", 'stroke="#c98b55" stroke-width="6" stroke-linecap="round"');
  // clock
  circ(966, 476, 78, WD.d); circ(960, 470, 78, WD.m); circ(960, 470, 62, "#fff8e6");
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; path(`M${960 + Math.sin(a) * 50} ${470 - Math.cos(a) * 50}L${960 + Math.sin(a) * 58} ${470 - Math.cos(a) * 58}`, "none", `stroke="${WD.d}" stroke-width="5" stroke-linecap="round"`); }
  path("M960 470V424M960 470L992 486", "none", `stroke="${WD.d}" stroke-width="7" stroke-linecap="round"`); circ(960, 470, 8, "#e0405a");
  // chalkboard with doodles (no words on purpose)
  rect(1198, 560, 276, 316, WD.d, 14); rect(1192, 552, 276, 316, WD.m, 14); rect(1206, 566, 248, 288, "#2f4a3c", 8);
  const chalk = 'stroke="#f5f0dc" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".88"';
  path("M1230 612q15 -14 30 0t30 0t30 0t30 0t30 0", "none", chalk);
  circ(1330, 700, 52, "none", chalk); circ(1312, 688, 5, "#f5f0dc"); circ(1348, 688, 5, "#f5f0dc"); path("M1306 716Q1330 740 1354 716", "none", chalk);
  path("M1262 800C1236 782 1240 760 1258 762C1270 764 1272 774 1272 774C1272 774 1274 764 1286 762C1304 760 1308 782 1282 800Z", "none", chalk);
  path("M1340 780h90M1340 810h60", "none", chalk);

  // ================= street door (left) =================
  archDoor(120, 700, 220, 495, "#7ccaa8", "#4f9a7c");
  rect(152, 1006, 156, 150, "#4f9a7c", 22); rect(146, 1000, 156, 150, "#8fd9b8", 22);
  scenery(160, 790, 140, 170, "bk-dclip", rr(160, 790, 140, 170, 38));
  path(rr(160, 790, 140, 170, 38), "none", 'stroke="#fff3d6" stroke-width="12"'); rect(224, 790, 12, 170, "#fff3d6"); rect(160, 868, 140, 12, "#fff3d6");
  circ(302, 1040, 12, "#ffd54a"); circ(299, 1037, 5, "#fff3b0");
  rect(122, 1196, 216, 34, "#c96f62", 14); rect(122, 1196, 216, 12, "#e08a7a", 10); // door mat
  // potted plant next to the door
  path("M382 1140H450L444 1196H388Z", "#c9784a"); rect(376, 1130, 80, 18, "#e08a5a", 8);
  for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
    const sx = Math.sin(a), cx = Math.cos(a), bx = 416, by = 1134, tx = bx + sx * 112, ty = by - cx * 112;
    path(`M${bx} ${by}Q${bx + sx * 60 - cx * 30} ${by - cx * 60 - sx * 30} ${tx} ${ty}Q${bx + sx * 60 + cx * 30} ${by - cx * 60 + sx * 30} ${bx} ${by}Z`, a === 0 ? "#5fa83b" : "#3f7d32");
  }

  // ================= big window =================
  p(`<path d="${arch(WIN.x, WIN.y, WIN.w, WIN.h, 30)}" fill="#d9b98a"/><path d="${arch(WIN.x, WIN.y, WIN.w, WIN.h, 22)}" fill="#fff3d6"/>`);
  scenery(WIN.x, WIN.y, WIN.w, WIN.h, "bk-wclip", arch(WIN.x, WIN.y, WIN.w, WIN.h, 0));
  rect(WIN.x + WIN.w / 2 - 9, WIN.y, 18, WIN.h, "#fff3d6"); rect(WIN.x, WIN.y + WIN.h * 0.55, WIN.w, 18, "#fff3d6");
  path(`M${WIN.x + 40} ${WIN.y + WIN.h}L${WIN.x + 110} ${WIN.y + WIN.h}L${WIN.x + 230} ${WIN.y + 200}L${WIN.x + 160} ${WIN.y + 200}Z`, "#fff", 'opacity=".12"');
  rect(WIN.x - 60, WIN.y + 36, WIN.w + 120, 14, WD.d, 7); circ(WIN.x - 62, WIN.y + 43, 14, WD.l); circ(WIN.x + WIN.w + 62, WIN.y + 43, 14, WD.l);
  path(`M${WIN.x - 38} ${WIN.y + 50}H${WIN.x + 58}Q${WIN.x + 90} ${WIN.y + WIN.h * 0.5} ${WIN.x + 44} ${WIN.y + WIN.h - 30}H${WIN.x - 38}Z`, "#ff9db0");
  path(`M${WIN.x + WIN.w + 38} ${WIN.y + 50}H${WIN.x + WIN.w - 58}Q${WIN.x + WIN.w - 90} ${WIN.y + WIN.h * 0.5} ${WIN.x + WIN.w - 44} ${WIN.y + WIN.h - 30}H${WIN.x + WIN.w + 38}Z`, "#ff9db0");
  path(`M${WIN.x + 10} ${WIN.y + 60}Q${WIN.x + 30} ${WIN.y + WIN.h * 0.5} ${WIN.x + 6} ${WIN.y + WIN.h - 40}M${WIN.x + WIN.w - 10} ${WIN.y + 60}Q${WIN.x + WIN.w - 30} ${WIN.y + WIN.h * 0.5} ${WIN.x + WIN.w - 6} ${WIN.y + WIN.h - 40}`, "none", 'stroke="#e07a94" stroke-width="5" stroke-linecap="round"');
  rect(WIN.x - 38, WIN.y + WIN.h * 0.56, 96, 14, "#fff3d6", 7); rect(WIN.x + WIN.w - 58, WIN.y + WIN.h * 0.56, 96, 14, "#fff3d6", 7);
  wood(WIN.x - 50, WIN.y + WIN.h, WIN.w + 100, 44, 14); // sill
  path("M508 962H552L546 934H514Z", "#c9784a"); circ(530, 928, 22, "#5fa83b"); flower(530, 920, 0.9, "#ff6f91"); // pot on the sill
  rect(656, 944, 88, 18, "#d9944a", 9); ell(700, 944, 44, 12, "#efb870"); path("M668 942L732 946M680 938L716 950M720 938L684 950", "none", 'stroke="#d9944a" stroke-width="3" stroke-linecap="round"'); // pie cooling

  // flour sacks on the floor
  sack(470, 1092, 112, 108); sack(594, 1100, 100, 100); sack(522, 1000, 112, 100);

  // ================= display case =================
  wood(790, 1070, 280, 128, 12);
  rect(810, 1092, 112, 84, WD.l, 14, 'opacity=".5"'); rect(940, 1092, 112, 84, WD.l, 14, 'opacity=".5"');
  rect(800, 920, 260, 150, "#fff8e6", 10); rect(800, 998, 260, 10, "#d9b98a", 3);
  for (let i = 0; i < 4; i++) {
    const cx = 835 + i * 62;
    path(`M${cx - 18} 976L${cx + 18} 976L${cx + 13} 998L${cx - 13} 998Z`, PAL[(i * 3) % PAL.length]!); circ(cx, 968, 20, "#fff3f8"); circ(cx - 6, 960, 9, "#fff"); circ(cx, 950, 6, "#e0405a");
  }
  rect(815, 1036, 70, 30, "#d9944a", 12); ell(850, 1036, 35, 10, "#efb870"); path("M826 1036L874 1036M850 1028V1044", "none", 'stroke="#d9944a" stroke-width="3"');
  ell(950, 1048, 48, 20, "#e6a85a"); path("M920 1042L940 1054M940 1040L960 1056M962 1040L980 1054", "none", 'stroke="#c98b55" stroke-width="4" stroke-linecap="round"');
  for (let i = 0; i < 3; i++) { circ(1010 + i * 18, 1054, 14, "#e6a85a"); circ(1006 + i * 18, 1049, 6, "#f4c98a"); }
  rect(800, 920, 260, 150, "#fff", 0, 'opacity=".14"'); path("M830 1070L880 1070L950 920L900 920Z", "#fff", 'opacity=".16"');
  path(rr(796, 914, 268, 162, 12), "none", 'stroke="#d9b98a" stroke-width="8"');
  wood(782, 892, 296, 34, 12);

  // ================= back counter =================
  rect(1136, 1028, 350, 170, WD.d, 10); rect(1130, 1020, 350, 176, WD.m, 10);
  for (let i = 0; i < 3; i++) { rect(1156 + i * 108, 1056, 96, 128, WD.d, 16, 'opacity=".4"'); rect(1150 + i * 108, 1050, 96, 128, WD.l, 16, 'opacity=".6"'); }
  rect(1118, 996, 386, 36, "#c9a070", 14); rect(1112, 990, 386, 36, "#f2d0a0", 14); rect(1112, 990, 386, 12, "#fff0d2", 10);
  rect(1182, 933, 96, 66, "#d9a066", 12); rect(1176, 925, 96, 66, "#ffd9a0", 12); rect(1188, 935, 72, 24, "#9fd4f5", 6);
  for (let i = 0; i < 3; i++) { circ(1192 + i * 22, 972, 6, "#c96f62"); circ(1192 + i * 22, 986, 6, "#c96f62"); }
  rect(1184, 996 - 8, 80, 8, "#e8b878", 4);
  rect(1396, 978, 90, 14, "#fff3d6", 7); rect(1434, 966, 14, 14, "#fff3d6"); ell(1441, 962, 46, 8, "#fff3d6");
  rect(1406, 918, 70, 44, "#ff9db0", 10); ell(1441, 918, 35, 10, "#fff3f8"); circ(1441, 906, 8, "#e0405a");
  path("M1396 962Q1396 880 1441 872Q1486 880 1486 962Z", "#fff", 'opacity=".28"'); path("M1396 962Q1396 880 1441 872Q1486 880 1486 962", "none", 'stroke="#fff3d6" stroke-width="5"'); circ(1441, 868, 7, "#fff3d6");

  // ================= oven (brick) with chimney pipe =================
  rect(1626, 100, 48, 700, "#6f6f7e"); rect(1626, 100, 14, 700, "#9a9aa8"); rect(1618, 300, 64, 22, "#5a5a68", 8); rect(1618, 560, 64, 22, "#5a5a68", 8);
  const ovenBody = "M1520 1198V900Q1520 760 1650 760Q1780 760 1780 900V1198Z";
  rect(1500, 1168, 300, 34, "#8a7f7a", 10);
  p(`<clipPath id="bk-oven"><path d="${ovenBody}"/></clipPath>`); path(ovenBody, "#e8b9a8"); p('<g clip-path="url(#bk-oven)">');
  for (let yy = 756, r = 0; yy < 1200; yy += 44, r++) for (let xx = 1490 + (r % 2) * 30; xx < 1810; xx += 60) rect(xx + 2, yy + 2, 56, 40, ["#c96f62", "#d07b6c", "#bf6458"][Math.floor(R() * 3)]!, 8);
  rect(1520, 760, 40, 440, "#fff", 0, 'opacity=".09"'); rect(1740, 760, 40, 440, "#000", 0, 'opacity=".1"');
  p("</g>");
  const mouth = `M${MOUTH.x - 65} ${MOUTH.base + 5}V1010A65 65 0 0 1 ${MOUTH.x + 65} 1010V${MOUTH.base + 5}Z`;
  path(mouth, "#2a1812"); path(mouth, "none", 'stroke="#4a3a3a" stroke-width="14" stroke-linejoin="round"'); rect(1565, MOUTH.base + 5, 170, 22, "#8a7f7a", 8);
  rect(1618, 856, 64, 30, "#fff3d6", 8); circ(1650, 871, 10, "#e6a85a");

  // ================= kitchen door (right) + shelf with jars =================
  archDoor(1855, 720, 190, 475, "#d9a066", "#a8673a");
  rect(1884, 1000, 132, 150, "#a8673a", 22); rect(1878, 994, 132, 150, "#e8b878", 22);
  circ(1950, 886, 54, "#fff3d6"); circ(1950, 886, 42, "#bfe6ee"); rect(1946, 844, 8, 84, "#fff3d6"); rect(1908, 882, 84, 8, "#fff3d6"); path("M1924 862L1944 842", "none", 'stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"');
  rect(2002, 1000, 12, 56, "#ffd54a", 6); circ(2016, 1030, 9, "#ffd54a");
  wood(1820, 640, 280, 26, 8); path("M1850 666V700L1880 666M2070 666V700L2040 666", WD.d);
  jar(1840, 582, "#e0405a"); jar(1900, 582, "#ffb03a"); rect(1994, 592, 70, 48, "#9fd4f5", 14); ell(2029, 592, 40, 9, "#c9e8fb");

  // ================= pendant lamps (shade + cord; the glow is React) =================
  LAMPS.forEach((lx, i) => {
    rect(lx - 3, 118, 6, 320, "#5a4a3a"); path(`M${lx - 85} 535Q${lx - 85} 440 ${lx} 430Q${lx + 85} 440 ${lx + 85} 535Z`, PAL[i % PAL.length]!);
    path(`M${lx - 70} 520Q${lx - 70} 455 ${lx - 20} 444Q${lx - 52} 470 ${lx - 52} 520Z`, "#fff", 'opacity=".3"'); rect(lx - 92, 528, 184, 14, "#fff3d6", 7); circ(lx, LAMP_Y, 22, "#fff3d0");
  });

  const built = { defs, rest: o.join("\n") };
  cache[time] = built;
  return built;
}

export const BakeryStrip: React.FC<{ frame: number; time: TimeOfDay }> = ({ frame, time }) => {
  const B = build(time);
  const grade = GRADE[time], L = LIGHT[time];
  // oven fire: three flames that flicker out of step; the glow breathes
  const flick = (k: number) => 1 + 0.18 * Math.sin(frame / 3.1 + k * 2.1) + 0.1 * Math.sin(frame / 1.7 + k);
  const flame = (cx: number, h: number, f: number, fill: string) => <path d={`M${cx - 22} ${MOUTH.base}Q${cx - 26} ${MOUTH.base - h * 0.55 * f} ${cx} ${MOUTH.base - h * f}Q${cx + 26} ${MOUTH.base - h * 0.55 * f} ${cx + 22} ${MOUTH.base}Z`} fill={fill} />;
  const glow = 0.3 + 0.06 * Math.sin(frame / 4.3) + 0.04 * Math.sin(frame / 2.1);
  // sunbeam on the floor under the window: colour + opacity (typed as a tuple so fill gets a string)
  const sun: [string, number] | null = time === "day" ? ["#fff6c8", 0.16] : time === "sunset" ? ["#ffc27a", 0.24] : time === "rainy" ? ["#e8f1f6", 0.07] : null;
  return (
    <g>
      <defs>
        <radialGradient id="bk-glow"><stop offset="0" stopColor="#ffe08a" stopOpacity="0.95" /><stop offset="1" stopColor="#ffe08a" stopOpacity="0" /></radialGradient>
        <radialGradient id="bk-fire"><stop offset="0" stopColor="#ff9a3a" stopOpacity="0.9" /><stop offset="1" stopColor="#ff9a3a" stopOpacity="0" /></radialGradient>
        {grade && (
          <filter id="bk-grade" filterUnits="userSpaceOnUse" x={0} y={0} width={BAKERY_W} height={1920} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values={`${grade[0]} 0 0 0 0  0 ${grade[1]} 0 0 0  0 0 ${grade[2]} 0 0  0 0 0 1 0`} />
          </filter>
        )}
      </defs>
      <defs dangerouslySetInnerHTML={{ __html: B.defs }} />
      <g filter={grade ? "url(#bk-grade)" : undefined}>
        <g dangerouslySetInnerHTML={{ __html: B.rest }} />
        {[0, 1, 2].map((k) => {
          const ph = (frame / 60 + k / 3) % 1; // steam puffs rising from the pie on the sill
          return <circle key={k} cx={700 + (k - 1) * 18 + Math.sin(ph * 6 + k) * 8} cy={930 - ph * 150} r={12 + ph * 14} fill="#fff" opacity={0.7 * (1 - ph)} />;
        })}
      </g>
      {sun && <path d="M470 1196L770 1196L960 1560L610 1560Z" fill={sun[0]} opacity={sun[1]} />}
      <g>
        <circle cx={MOUTH.x} cy={1010} r={290} fill="url(#bk-fire)" opacity={glow} />
        {flame(MOUTH.x - 26, 70, flick(0), "#ff7a2a")}{flame(MOUTH.x + 26, 62, flick(2), "#ff7a2a")}{flame(MOUTH.x, 95, flick(1), "#ffa63a")}
        {flame(MOUTH.x - 8, 52, flick(3), "#ffe27a")}{flame(MOUTH.x + 14, 44, flick(4), "#ffe27a")}
      </g>
      {L > 0 && (
        <g>
          {LAMPS.map((x) => (
            <g key={x}>
              <ellipse cx={x} cy={1215} rx={320} ry={52} fill="url(#bk-glow)" opacity={L * 0.45} />
              <circle cx={x} cy={LAMP_Y} r={360} fill="url(#bk-glow)" opacity={L * 0.55} />
              <circle cx={x} cy={LAMP_Y} r={22} fill="#fff1a8" opacity={Math.min(1, L * 1.1)} />
            </g>
          ))}
        </g>
      )}
    </g>
  );
};
