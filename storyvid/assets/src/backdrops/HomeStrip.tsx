import * as React from "react";
import type { TimeOfDay } from "./VillageStrip";
import { kit, archPath } from "./style";
import type { C } from "./style";

// home_living side-scrolling strip, 2160x1920 (an interior is two screens wide): living room on the left, bed corner on the right.
// Floor line (feet) y = 1250, wall meets floor at y ~1190. HOUSE RECIPE kit (style.ts); room grade and lamp levels = the bakery's (one shared room grade).
// Plain SVG strings built once per time of day; only the lamp light moves with `frame`. Pure: no hooks, no Math.random.
// Spots (spots.ts): front_door 230, sofa 580, window 930, table 1300, bookshelf 1640, bed 1950.
export const HOME_W = 2160;
type Built = { defs: string; rest: string };

const SKY: Record<TimeOfDay, [number, string][]> = {
  day: [[0, "#58b7f0"], [1, "#d9f3ff"]],
  sunset: [[0, "#4a4fa8"], [0.45, "#e0719a"], [0.8, "#ffb277"], [1, "#ffe2a8"]],
  night: [[0, "#080f38"], [0.7, "#27347c"], [1, "#3a4a94"]],
  rainy: [[0, "#6a7a88"], [1, "#b9c4cd"]],
};
const GRADE: Record<TimeOfDay, [number, number, number] | null> = { day: null, sunset: [1, 0.88, 0.76], night: [0.62, 0.66, 0.86], rainy: [0.88, 0.92, 0.96] };
const LIGHT: Record<TimeOfDay, number> = { day: 0, sunset: 0.55, night: 1, rainy: 0.35 };
const LAMPS: [number, number][] = [[392, 760], [1508, 720]]; // floor lamp bulbs
const WIN = { x: 800, y: 540, w: 260, h: 400 };

const cache: Partial<Record<TimeOfDay, Built>> = {};
function build(time: TimeOfDay): Built {
  const hit = cache[time];
  if (hit) return hit;
  const k = kit(31, "hm");
  const { R, box, circ, ell, frect, fcirc, fell, fpath, line, flower, bunting } = k;
  const defs = `<linearGradient id="hm-sky" x1="0" y1="0" x2="0" y2="1">${SKY[time].map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;

  // ================= wall, beam, floor =================
  frect(0, 0, HOME_W, 1190, "#f6dcb4");
  for (let x = 40; x < HOME_W; x += 120) frect(x, 120, 46, 1050, "#f9e4c2");
  for (let i = 0; i < 90; i++) fcirc((i * 263) % 2160 + 20, 240 + ((i * 157) % 820), 6, "#eec99c");
  frect(0, 0, HOME_W, 118, "#b87a4b"); frect(0, 0, HOME_W, 40, "#d9a066"); frect(0, 104, HOME_W, 16, "#8a5a3c");
  bunting([60, 140], [1080, 230], [2100, 140], 20, ["pink", "mint", "yellow", "sky"] as C[]);
  frect(0, 1190, HOME_W, 730, "#d9a06a");
  for (let y = 1190, h = 58, row = 0; y < 1920; y += h, h += 10, row++) {
    frect(0, y, HOME_W, h, row % 2 ? "#d9a06a" : "#cf955f");
    frect(0, y, HOME_W, 3, "#b87a4b");
    for (let x = (row * 170) % 420; x < HOME_W; x += 420) frect(x, y, 4, h, "#b87a4b");
  }
  frect(0, 1190, HOME_W, 46, "#000", 0, 'opacity=".08"');
  box(-20, 1164, HOME_W + 40, 32, "cream", 6, { sh: 3 });

  // ================= front door =================
  fpath(archPath(130, 720, 200, 476, 28), "#d9b98a"); fpath(archPath(130, 720, 200, 476, 20), "#fff3d6");
  fpath(archPath(130, 720, 200, 476), "#2f8f9d");
  box(156, 1000, 148, 156, "teal", 22);
  fcirc(230, 830, 46, "#fff3d6"); fcirc(230, 830, 34, "url(#hm-sky)");
  fcirc(300, 1000, 13, "#ffd54a"); fcirc(297, 997, 5, "#fff6c2");
  box(130, 1198, 200, 30, "brick", 14, { sh: 3 });

  // ================= picture frames =================
  for (const [x, y, w, h] of [[470, 560, 150, 190], [650, 620, 110, 130], [1190, 560, 220, 170]] as const) {
    box(x, y, w, h, "wood", 14); frect(x + 16, y + 16, w - 32, h - 32, "#bfeaff", 6);
    fell(x + w / 2, y + h - 24, w / 2 - 20, 26, "#8fd04f"); fcirc(x + w * 0.66, y + h * 0.36, 16, "#ffd54a");
  }

  /** Scales a piece of furniture about its foot on the floor: the characters are big, so it has to be tall to be seen behind them. */
  const big = (cx: number, sx: number, sy: number) => k.raw(`<g transform="translate(${cx} 1210) scale(${sx} ${sy}) translate(${-cx} -1210)">`);
  const end = () => k.raw("</g>");

  // ================= sofa =================
  big(580, 1.15, 1.45);
  fell(580, 1204, 210, 18, "#000", 'opacity=".14"');
  box(420, 930, 320, 170, "red", 50);
  box(430, 1060, 300, 110, "red", 24);
  box(440, 1050, 140, 60, "pink", 22, { sh: 3 }); box(580, 1050, 140, 60, "pink", 22, { sh: 3 });
  box(400, 1010, 74, 180, "red", 34); box(686, 1010, 74, 180, "red", 34);
  box(490, 975, 90, 80, "yellow", 22, { sh: 4 });
  for (const x of [436, 700]) box(x, 1184, 24, 30, "wood", 6, { sh: 2 });
  end();

  // ================= window with curtains =================
  fpath(archPath(WIN.x, WIN.y, WIN.w, WIN.h, 30), "#d9b98a"); fpath(archPath(WIN.x, WIN.y, WIN.w, WIN.h, 22), "#fff3d6");
  k.raw(`<clipPath id="hm-win"><path d="${archPath(WIN.x, WIN.y, WIN.w, WIN.h)}"/></clipPath><g clip-path="url(#hm-win)">`);
  frect(WIN.x, WIN.y, WIN.w, WIN.h, "url(#hm-sky)");
  if (time === "day") fcirc(WIN.x + 190, WIN.y + 90, 30, "#fffbd0");
  if (time === "sunset") fcirc(WIN.x + 80, WIN.y + 250, 44, "#ffd98a");
  if (time === "night") { for (let i = 0; i < 14; i++) fcirc(WIN.x + R() * WIN.w, WIN.y + R() * 220, 2 + R() * 2, "#fff6d8"); fcirc(WIN.x + 180, WIN.y + 100, 28, "#fff6d8"); }
  const hill = time === "night" ? "#16224f" : time === "sunset" ? "#9a5a78" : time === "rainy" ? "#7f9a98" : "#7fbf8e";
  fell(WIN.x + 60, WIN.y + WIN.h, 170, 110, hill); fell(WIN.x + 230, WIN.y + WIN.h, 150, 80, hill);
  if (time === "rainy") for (let i = 0; i < 26; i++) line(`M${WIN.x + R() * WIN.w} ${WIN.y + R() * WIN.h}l-7 30`, "#e8f1f6", 3, 'opacity=".7"');
  k.raw("</g>");
  frect(WIN.x + WIN.w / 2 - 8, WIN.y, 16, WIN.h, "#fff3d6"); frect(WIN.x, WIN.y + 220, WIN.w, 16, "#fff3d6");
  box(WIN.x - 60, WIN.y + 20, WIN.w + 120, 18, "wood", 9, { sh: 3 });
  for (const s of [-1, 1]) {
    const e = s < 0 ? WIN.x - 40 : WIN.x + WIN.w + 40;
    fpath(`M${e} ${WIN.y + 38}H${e - s * 96}Q${e - s * 108} ${WIN.y + 200} ${e - s * 40} ${WIN.y + 290}Q${e - s * 74} ${WIN.y + 370} ${e - s * 66} ${WIN.y + 440}H${e}Z`, "#c9a6f0");
    line(`M${e - s * 56} ${WIN.y + 50}Q${e - s * 64} ${WIN.y + 190} ${e - s * 30} ${WIN.y + 284}`, "#9272c4", 6);
    box(Math.min(e, e - s * 50), WIN.y + 280, 50, 22, "yellow", 11, { sh: 2 });
  }
  box(WIN.x - 30, WIN.y + WIN.h + 6, WIN.w + 60, 34, "wood", 12);
  box(WIN.x + 40, WIN.y + WIN.h - 40, 56, 46, "brick", 10, { sh: 3 }); fcirc(WIN.x + 68, WIN.y + WIN.h - 56, 24, "#5fa83b"); flower(WIN.x + 68, WIN.y + WIN.h - 62, 0.8, "#ff6f91");

  // ================= table =================
  big(1300, 1.15, 1.4);
  fell(1300, 1204, 170, 16, "#000", 'opacity=".14"');
  for (const x of [1176, 1394]) box(x, 1090, 30, 118, "wood", 10, { sh: 3 });
  box(1140, 1060, 320, 42, "tan", 16);
  fpath("M1190 1062H1410L1396 1140Q1350 1122 1300 1144Q1250 1122 1204 1140Z", "#fff3d6");
  line("M1206 1118Q1250 1102 1300 1122Q1350 1102 1394 1118", "#e06b72", 7);
  box(1262, 994, 76, 66, "sky", 22, { sh: 4 }); flower(1280, 958, 0.9, "#ffd54a"); flower(1326, 970, 0.75, "#ff9db0"); line("M1288 996L1282 964M1310 996L1324 976", "#3f7d32", 7);
  end();

  // ================= bookshelf =================
  big(1640, 1.05, 1.25);
  fell(1640, 1204, 130, 14, "#000", 'opacity=".14"');
  box(1530, 740, 220, 460, "wood", 18);
  frect(1548, 760, 184, 420, "#6e442c", 8);
  const spine = ["#e06b72", "#67c3c9", "#ffd54a", "#8fd9b8", "#c9a6f0", "#ffb25c"];
  for (let row = 0; row < 3; row++) {
    const base = 892 + row * 136;
    for (let x = 1556, i = 0; x < 1700; i++) {
      const w = 22 + R() * 14, h = 76 + R() * 36;
      frect(x, base - h, w, h, spine[(i + row * 2) % spine.length]!, 4); frect(x + 4, base - h + 12, w - 8, 8, "#fff3d6", 3);
      x += w + 4;
    }
    box(1540, base, 200, 18, "tan", 6, { sh: 2 });
  }
  end();

  // ================= bed (side view: headboard right, footboard left) =================
  fell(1950, 1208, 190, 18, "#000", 'opacity=".14"');
  big(1950, 1, 1.35);
  box(2072, 860, 52, 348, "wood", 24);                        // headboard
  box(1780, 1010, 40, 198, "wood", 18);                       // footboard
  box(1806, 1100, 284, 74, "white", 18, { sh: 3 });           // mattress
  ell(2022, 1076, 56, 30, "white", { sh: 4 });                // pillow
  box(1808, 1056, 170, 124, "sky", 28);                       // blanket
  box(1956, 1056, 30, 124, "white", 12, { sh: 3 });           // turned-down edge
  for (const [x, y] of [[1852, 1098], [1918, 1138], [1928, 1086], [1864, 1148]] as const) flower(x, y, 0.45, "#fff3d6");
  box(1806, 1174, 284, 24, "tan", 8, { sh: 3 });              // frame
  end();
  // teddy moon and stars on the wall above the bed
  fcirc(1930, 500, 62, "#ffd54a"); fcirc(1956, 482, 54, "#f9e4c2");
  for (const [x, y, s] of [[1850, 590, 1], [2040, 580, 0.8], [2070, 440, 0.6]] as const) fpath(`M${x} ${y - 22 * s}L${x + 7 * s} ${y - 7 * s}L${x + 22 * s} ${y}L${x + 7 * s} ${y + 7 * s}L${x} ${y + 22 * s}L${x - 7 * s} ${y + 7 * s}L${x - 22 * s} ${y}L${x - 7 * s} ${y - 7 * s}Z`, "#ffc93c");

  // ================= floor lamps, rug =================
  for (const [x, y] of LAMPS) {
    fell(x, 1204, 46, 10, "#000", 'opacity=".14"');
    box(x - 7, y, 14, 1196 - y, "iron", 6, { sh: 3 }); box(x - 36, 1182, 72, 20, "iron", 9, { sh: 2 });
    k.poly([[x - 62, y + 34], [x - 34, y - 44], [x + 34, y - 44], [x + 62, y + 34]], "orange", { sh: 4 });
  }
  ell(930, 1300, 330, 56, "teal", { sh: 4, light: 0 }); fell(930, 1296, 286, 44, "#67c3c9"); fell(930, 1296, 230, 32, "none", 'stroke="#fff3d6" stroke-width="6" stroke-dasharray="22 14"');

  const built = { defs, rest: k.html() };
  cache[time] = built;
  return built;
}

export const HomeStrip: React.FC<{ frame: number; time: TimeOfDay }> = ({ frame, time }) => {
  const B = build(time);
  const grade = GRADE[time];
  const lit = LIGHT[time] * (1 + 0.04 * Math.sin(frame / 4.3));
  return (
    <g>
      <defs>
        <radialGradient id="hm-glow"><stop offset="0" stopColor="#ffe08a" stopOpacity="0.95" /><stop offset="1" stopColor="#ffe08a" stopOpacity="0" /></radialGradient>
        {grade && (
          <filter id="hm-grade" filterUnits="userSpaceOnUse" x={0} y={0} width={HOME_W} height={1920} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values={`${grade[0]} 0 0 0 0  0 ${grade[1]} 0 0 0  0 0 ${grade[2]} 0 0  0 0 0 1 0`} />
          </filter>
        )}
      </defs>
      <defs dangerouslySetInnerHTML={{ __html: B.defs }} />
      <g filter={grade ? "url(#hm-grade)" : undefined}>
        <g dangerouslySetInnerHTML={{ __html: B.rest }} />
      </g>
      {lit > 0 && LAMPS.map(([x, y]) => (
        <g key={x}>
          <ellipse cx={x} cy={1225} rx={300} ry={56} fill="url(#hm-glow)" opacity={lit * 0.45} />
          <circle cx={x} cy={y} r={330} fill="url(#hm-glow)" opacity={lit * 0.55} />
        </g>
      ))}
    </g>
  );
};
