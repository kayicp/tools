import * as React from "react";
import type { TimeOfDay } from "./VillageStrip";
import { kit, archPath } from "./style";
import type { C } from "./style";

// park side-scrolling strip, 2160x1920 (two screens wide). Ground line (feet) y = 1250. A sunny green park (2026-12-23, drawn blind: the creator looks in the app).
// Built with the HOUSE RECIPE kit (style.ts). Plain SVG strings built once per time of day; only the pond ripples, the lamp glow and the rain are React. Pure: no hooks, no Math.random.
// Spots (spots.ts): park_gate 230, oak_tree 580, park_bench 930, picnic_blanket 1290, lamp_post 1640, pond 1930.
export const PARK_W = 2160;
const GY = 1250;
type Built = { defs: string; rest: string };

const SKY: Record<TimeOfDay, [number, string][]> = {
  day: [[0, "#58b7f0"], [1, "#d9f3ff"]],
  sunset: [[0, "#4a4fa8"], [0.45, "#e0719a"], [0.8, "#ffb277"], [1, "#ffe2a8"]],
  night: [[0, "#080f38"], [0.7, "#27347c"], [1, "#3a4a94"]],
  rainy: [[0, "#6a7a88"], [1, "#b9c4cd"]],
};
const GRADE: Record<TimeOfDay, [number, number, number] | null> = { day: null, sunset: [1, 0.86, 0.72], night: [0.55, 0.62, 0.92], rainy: [0.88, 0.92, 0.96] };
const LAMP = { x: 1640, y: 640 };

const cache: Partial<Record<TimeOfDay, Built>> = {};
function build(time: TimeOfDay): Built {
  const hit = cache[time];
  if (hit) return hit;
  const k = kit(23, "pk");
  const { R, box, circ, ell, frect, fcirc, fell, fpath, line, flower, bush, tree, archFrame, bunting } = k;
  const defs =
    `<linearGradient id="pk-sky" x1="0" y1="0" x2="0" y2="1">${SKY[time].map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>` +
    `<linearGradient id="pk-grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9bd85a"/><stop offset="1" stop-color="#4f9a33"/></linearGradient>` +
    `<linearGradient id="pk-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfeaff"/><stop offset="1" stop-color="#5aa9d6"/></linearGradient>`;

  // ================= sky, sun, clouds =================
  frect(0, 0, PARK_W, 1200, "url(#pk-sky)");
  if (time === "day") { fcirc(360, 230, 150, "#fff7c2", 'opacity=".3"'); fcirc(360, 230, 60, "#fffbd8"); }
  if (time === "sunset") { fcirc(1750, 900, 260, "#ffd29a", 'opacity=".3"'); fcirc(1750, 900, 100, "#ffe6a8"); }
  if (time === "night") {
    for (let i = 0; i < 40; i++) fcirc((i * 197) % 2160, 40 + ((i * 89) % 640), 2 + (i % 3), "#fff6d8", 'opacity=".85"');
    fcirc(360, 230, 56, "#fff6d8");
  }
  const cf: [string, string] | null = time === "day" ? ["#fff", "#c9e7f8"] : time === "sunset" ? ["#ffe6d4", "#ffb996"] : time === "rainy" ? ["#d3dae0", "#9aa6b2"] : null;
  if (cf) for (const [x, y, s] of [[760, 170, 1], [1300, 100, 1.1], [1930, 230, 0.85], [140, 420, 0.7]] as [number, number, number][])
    for (const [col, dy] of [[cf[1], 14], [cf[0], 0]] as [string, number][]) for (const [a, b, r] of [[0, 20, 70], [90, -10, 100], [200, 15, 78], [-70, 45, 48]] as [number, number, number][]) fcirc(x + a * s * 0.6, y + b * s * 0.6 + dy, r * s * 0.6, col);

  // ================= far hills, treeline, meadow =================
  for (let x = -50; x < 2300; x += 170) fcirc(x, 900 + R() * 90, 180 + R() * 70, "#8cc7a0");
  for (let x = -50; x < 2300; x += 150) { fcirc(x, 1030 + R() * 60, 130 + R() * 50, "#5fa83b"); fcirc(x - 40, 985 + R() * 40, 45, "#8fd04f"); }
  frect(0, 1080, PARK_W, 840, "url(#pk-grass)");
  // white picket fence along the back
  frect(0, 1096, PARK_W, 16, "#e6cfa4"); frect(0, 1146, PARK_W, 16, "#e6cfa4");
  for (let x = 20; x < PARK_W; x += 74) box(x, 1070, 30, 112, "white", 14, { sh: 3 });

  // ================= the sandy path =================
  fpath("M0 1204Q540 1188 1080 1206T2160 1198V1330Q1620 1352 1080 1334T0 1340Z", "#e0bb8d");
  fpath("M0 1204Q540 1188 1080 1206T2160 1198V1228Q1620 1232 1080 1234T0 1232Z", "#f3dcb8");
  for (let i = 0; i < 60; i++) fell(R() * 2160, 1225 + R() * 95, 7 + R() * 8, 4 + R() * 3, "#b98a5c", 'opacity=".6"');

  // ================= park gate (arched wooden gate, left) =================
  archFrame(150, 860, 160, 340, 34); fpath(archPath(150, 860, 160, 340), "#8a5a3c");
  for (let i = 0; i < 4; i++) box(156 + i * 38, 930 - (i === 1 || i === 2 ? 34 : 0), 34, 268 + (i === 1 || i === 2 ? 34 : 0), "wood", 14, { sh: 3 });
  fcirc(280, 1060, 13, "#ffcf3f");
  box(70, 880, 56, 320, "stone", 16); box(334, 880, 56, 320, "stone", 16); circ(98, 862, 36, "stone"); circ(362, 862, 36, "stone");
  bush(40, 1180, 0.7, "#ff6f91"); bush(420, 1178, 0.55, "#fff");

  // ================= the old oak =================
  tree(560, 1190, 0.82);
  fell(580, 1196, 34, 46, "#5c3a26");
  bush(700, 1180, 0.5, "#ffd54a");

  // ================= bunting from the oak to the lamp post =================
  const bun: C[] = ["pink", "yellow", "sky", "mint"];
  bunting([720, 620], [1180, 800], [1632, 610], 14, bun);

  // ================= bench =================
  fell(930, 1216, 190, 16, "#000", 'opacity=".14"');
  for (const x of [792, 1046]) box(x, 1110, 24, 104, "iron", 8, { sh: 3 });
  for (const x of [800, 1038]) box(x, 970, 18, 150, "iron", 6, { sh: 2 });
  box(774, 980, 312, 34, "wood", 12); box(774, 1028, 312, 34, "wood", 12); box(762, 1104, 336, 38, "tan", 14);

  // ================= picnic blanket (flat checks on the grass and path) =================
  fpath("M1130 1214L1430 1214L1476 1292L1096 1292Z", "#b83b4b"); fpath("M1134 1206L1426 1206L1470 1282L1102 1282Z", "#e06b72");
  for (let i = 0; i < 5; i += 2) fpath(`M${1134 + i * 58.4} 1206L${1134 + (i + 1) * 58.4} 1206L${1102 + (i + 1) * 73.6} 1282L${1102 + i * 73.6} 1282Z`, "#fff3d6", 'opacity=".75"');
  fpath("M1124 1230L1440 1230L1452 1252L1114 1252Z", "#fff3d6", 'opacity=".6"');
  // picnic things at the back of the blanket
  box(1180, 1140, 92, 62, "tan", 16, { sh: 4 }); line("M1190 1146C1194 1096 1258 1096 1262 1146", "#8a5a3c", 9);
  circ(1350, 1186, 20, "red", { sh: 3 }); circ(1386, 1192, 17, "yellow", { sh: 3 });

  // ================= lamp post =================
  fell(1640, 1216, 70, 12, "#000", 'opacity=".14"');
  box(1628, 640, 24, 570, "iron", 8); box(1604, 1180, 72, 38, "iron", 12);
  box(1602, 596, 76, 78, "yellow", 14, { sh: 4 }); box(1592, 574, 96, 30, "iron", 10); circ(1640, 564, 14, "iron", { sh: 2 });

  // ================= the pond =================
  ell(1930, 1190, 214, 58, "stone", { sh: 5, light: 0 });
  fell(1930, 1188, 188, 44, "url(#pk-water)");
  for (const [x, y, s] of [[1836, 1180, 1], [2004, 1200, 0.8], [1970, 1166, 0.6]] as [number, number, number][]) { fell(x, y, 34 * s, 12 * s, "#3f7d32"); fell(x, y - 3, 32 * s, 10 * s, "#8fd04f"); flower(x + 6, y - 9, 0.35 * s, "#ff9db0"); }
  for (const [x, h] of [[2096, 150], [2124, 118], [2066, 108]] as [number, number][]) { line(`M${x} 1180q${8} ${-h * 0.5} 0 ${-h}`, "#3f7d32", 9); box(x - 9, 1180 - h - 30, 18, 48, "wood", 9, { sh: 2 }); }

  // ================= foreground: flowers and framing bushes =================
  fpath("M0 1640Q540 1600 1080 1645T2160 1625V1920H0Z", "#4f9a33", 'opacity=".45"');
  for (let i = 0; i < 40; i++) flower(30 + i * 54 + R() * 40, 1390 + R() * 440, 0.4 + R() * 0.35, ["#ff6f91", "#fff", "#ffd54a", "#ff9f43"][i % 4]!);
  bush(70, 1850, 1.0, "#ff6f91"); bush(2090, 1860, 1.05, "#ffd54a");

  const built = { defs, rest: k.html() };
  cache[time] = built;
  return built;
}

const hash = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

export const ParkStrip: React.FC<{ frame: number; time: TimeOfDay }> = ({ frame, time }) => {
  const B = build(time);
  const grade = GRADE[time];
  const lit = time === "night" ? 1 : time === "rainy" ? 0.4 : time === "sunset" ? 0.3 : 0;
  return (
    <g>
      <defs>
        <radialGradient id="pk-glow"><stop offset="0" stopColor="#ffd88a" stopOpacity="0.95" /><stop offset="1" stopColor="#ffd88a" stopOpacity="0" /></radialGradient>
        {grade && (
          <filter id="pk-grade" filterUnits="userSpaceOnUse" x={0} y={0} width={PARK_W} height={1920} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values={`${grade[0]} 0 0 0 0  0 ${grade[1]} 0 0 0  0 0 ${grade[2]} 0 0  0 0 0 1 0`} />
          </filter>
        )}
      </defs>
      <defs dangerouslySetInnerHTML={{ __html: B.defs }} />
      <g filter={grade ? "url(#pk-grade)" : undefined}>
        <g dangerouslySetInnerHTML={{ __html: B.rest }} />
        {[0, 1, 2].map(i => {
          const p = ((frame + i * 30) % 90) / 90;
          return <ellipse key={i} cx={1880 + i * 55} cy={1190 + (i % 2) * 12} rx={10 + p * 34} ry={3 + p * 9} fill="none" stroke="#ffffff" strokeWidth={3} opacity={0.7 * (1 - p)} />;
        })}
      </g>
      {lit > 0 && (
        <g>
          <circle cx={LAMP.x} cy={LAMP.y} r={360} fill="url(#pk-glow)" opacity={lit * 0.6} />
          <ellipse cx={LAMP.x} cy={GY + 40} rx={360} ry={100} fill="url(#pk-glow)" opacity={lit * 0.45} />
        </g>
      )}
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
