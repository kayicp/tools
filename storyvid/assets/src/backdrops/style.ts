// STYLE KIT for backdrops: the HOUSE RECIPE, extracted from the creator-approved strips (VillageStrip, BakeryStrip). Read SPEC/02 "Environment art rules".
// What the approved art really does (checked in the code, 2026-12-20; the first kit invented dark outlines and that was the style bug):
//   - NO outlines. Depth = an OFFSET darker copy of the shape (down-right), the base shape, then a LIGHT top strip / light blob (up-left).
//   - Warm four-tone RAMPS (dark, mid, light, highlight), hand picked. Walls are warm and contrast with the greens/blues.
//   - Thick CREAM frames (#fff3d6 over #d9b98a) around windows and doors, arched tops; scalloped roof tiles; striped scalloped awnings; flowers; bunting; cobble ellipses.
//   - Dense, lived-in: many small props. Foliage = circles: dark copy, mid, lighter offset circle, light dabs.
// Every chunky shape made with kit() gets this automatically. Colours are RAMP names. Raw hex only for glass views, tiny details and light effects.
// Pure and seeded: no Math.random, no hooks (every render worker draws the identical picture).
export const RAMP = {
  wood: ["#8a5a3c", "#b87a4b", "#d9a066", "#efc58c"],
  leaf: ["#3f7d32", "#5fa83b", "#8fd04f", "#c4ec7a"],
  cream: ["#e6cfa4", "#f7e6c8", "#fff3d6", "#ffffff"],
  sand: ["#b98a5c", "#e0bb8d", "#f3dcb8", "#fff0d2"],
  orange: ["#e07f3a", "#ffb25c", "#ffcf94", "#ffe3bd"],
  purple: ["#9272c4", "#c9a6f0", "#e6d2ff", "#f4eaff"],
  red: ["#7b2e3b", "#b83b4b", "#e06b72", "#f59aa0"],
  teal: ["#1d5f70", "#2f8f9d", "#67c3c9", "#a5e3e3"],
  pink: ["#e07a94", "#ff9db0", "#ffc4d0", "#ffe6ec"],
  yellow: ["#d99a1f", "#ffd54a", "#ffe58a", "#fff6c2"],
  mint: ["#4f9a7c", "#7ccaa8", "#8fd9b8", "#c9f2de"],
  sky: ["#6fb9e0", "#9fd4f5", "#bfeaff", "#e6f6ff"],
  stone: ["#6c7390", "#8d93a8", "#c3c9da", "#e6eaf4"],
  brick: ["#a8503f", "#c96f62", "#e08a7a", "#f2aa9c"],
  navy: ["#2c3358", "#3d4670", "#5a6594", "#8b96c4"],
  iron: ["#3a3a48", "#5a5a68", "#8a8a9a", "#b9b9c8"],
  white: ["#d9c8a4", "#f6ead2", "#fffaf0", "#ffffff"],
  tan: ["#c98b55", "#e8b878", "#f4cf9a", "#fde6bf"],
} as const;
export type C = keyof typeof RAMP;
export type Opt = { sh?: number; light?: 0 | 1; lk?: "round" | "flat" };

export const rng = (seed: number) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const rrPath = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
export const archPath = (x: number, y: number, w: number, h: number, g = 0) => `M${x - g} ${y + h + g}V${y + w / 2}A${w / 2 + g} ${w / 2 + g} 0 0 1 ${x + w + g} ${y + w / 2}V${y + h + g}Z`;

export function kit(seed: number, pre: string) {
  const R = rng(seed);
  const o: string[] = [];
  let n = 0;
  const raw = (s: string) => { o.push(s); };
  const T = (c: C) => ({ d: RAMP[c][0], m: RAMP[c][1], l: RAMP[c][2], h: RAMP[c][3] });
  // el(attrs) returns ONE svg element string painted with `attrs`; bb = [x, y, w, h]
  const shape = (el: (a: string) => string, bb: [number, number, number, number], c: C, op: Opt = {}, round = false) => {
    const t = T(c), [x, y, w, h] = bb, mn = Math.min(w, h), s = op.sh ?? Math.max(3, Math.min(10, mn * 0.06));
    if (s > 0) raw(`<g transform="translate(${s * 0.8} ${s})">${el(`fill="${t.d}"`)}</g>`);
    raw(el(`fill="${t.m}"`));
    if (op.light !== 0 && mn >= 14) {
      const id = `${pre}${n++}`, kind = op.lk ?? (round ? "round" : "flat");
      raw(`<clipPath id="${id}">${el("")}</clipPath><g clip-path="url(#${id})">`);
      if (kind === "round") {
        raw(`<ellipse cx="${x + w * 0.36}" cy="${y + h * 0.33}" rx="${w * 0.33}" ry="${h * 0.3}" fill="${t.l}"/>`);
        if (mn >= 40) raw(`<ellipse cx="${x + w * 0.3}" cy="${y + h * 0.24}" rx="${w * 0.12}" ry="${h * 0.07}" fill="${t.h}" opacity=".85"/>`);
      } else {
        raw(`<rect x="${x}" y="${y}" width="${w}" height="${Math.max(4, h * 0.26)}" fill="${t.l}"/>`);
        raw(`<rect x="${x}" y="${y}" width="${Math.max(4, w * 0.12)}" height="${h}" fill="${t.l}" opacity=".5"/>`);
      }
      raw("</g>");
    }
  };
  const box = (x: number, y: number, w: number, h: number, c: C, r = 12, op?: Opt) => shape(a => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${a}/>`, [x, y, w, h], c, op);
  const circ = (cx: number, cy: number, r: number, c: C, op?: Opt) => shape(a => `<circle cx="${cx}" cy="${cy}" r="${r}" ${a}/>`, [cx - r, cy - r, 2 * r, 2 * r], c, op, true);
  const ell = (cx: number, cy: number, rx: number, ry: number, c: C, op?: Opt) => shape(a => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${a}/>`, [cx - rx, cy - ry, 2 * rx, 2 * ry], c, op, true);
  const poly = (pts: [number, number][], c: C, op?: Opt) => {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys);
    shape(a => `<polygon points="${pts.map(p => p.join(",")).join(" ")}" ${a}/>`, [x, y, Math.max(...xs) - x, Math.max(...ys) - y], c, op);
  };
  const path = (d: string, bb: [number, number, number, number], c: C, op?: Opt) => shape(a => `<path d="${d}" ${a}/>`, bb, c, op);
  // flat helpers: glass views, tiny details, light effects
  const frect = (x: number, y: number, w: number, h: number, f: string, r = 0, e = "") => raw(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`);
  const fcirc = (x: number, y: number, r: number, f: string, e = "") => raw(`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`);
  const fell = (x: number, y: number, a: number, b: number, f: string, e = "") => raw(`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`);
  const fpath = (d: string, f: string, e = "") => raw(`<path d="${d}" fill="${f}" ${e}/>`);
  const line = (d: string, color: string, w: number, e = "") => raw(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`);

  // ---------- approved building blocks (ported from VillageStrip / BakeryStrip) ----------
  const flower = (x: number, y: number, s: number, col: string) => {
    for (let k = 0; k < 5; k++) { const t = k * 1.2566; fcirc(x + Math.cos(t) * 17 * s, y + Math.sin(t) * 17 * s, 16 * s, col); }
    fcirc(x, y, 13 * s, "#ffd54a");
  };
  // foliage bush: dark copy, mid, lighter offset circle, optional flowers
  const bush = (x: number, y: number, s: number, fl?: string) => {
    const B: [number, number, number][] = [[0, 0, 90], [110, 20, 75], [-105, 25, 70], [30, -55, 75]], L = RAMP.leaf;
    B.forEach(([a, b, r]) => fcirc(x + a * s + 12 * s, y + b * s + 16 * s, r * s, L[0]));
    B.forEach(([a, b, r]) => { fcirc(x + a * s, y + b * s, r * s, L[1]); fcirc(x + (a - 25) * s, y + (b - 28) * s, r * 0.5 * s, L[2]); });
    if (fl) for (let i = 0; i < 7; i++) flower(x - 140 * s + R() * 280 * s, y - 70 * s + R() * 110 * s, s * 0.8, fl);
  };
  const tree = (x: number, y: number, s: number) => {
    const L = RAMP.leaf;
    box(x - 38 * s, y - 420 * s, 76 * s, 430 * s, "wood", 30 * s);
    const Cc: [number, number, number][] = [[-230, -520, 190], [230, -540, 200], [0, -470, 240], [-150, -760, 210], [160, -780, 220], [0, -950, 210]];
    Cc.forEach(([a, b, r]) => fcirc(x + a * s + 22 * s, y + b * s + 30 * s, r * s, L[0]));
    Cc.forEach(([a, b, r]) => fcirc(x + a * s, y + b * s, r * s, L[1]));
    Cc.forEach(([a, b, r]) => fcirc(x + (a - r * 0.28) * s, y + (b - r * 0.3) * s, r * 0.6 * s, L[2]));
    for (let i = 0; i < 38; i++) { const [a, b, r] = Cc[i % 6]!, t = R() * 6.28, d = R() * r * 0.8; fell(x + (a + Math.cos(t) * d) * s, y + (b + Math.sin(t) * d) * s, (12 + R() * 14) * s, (9 + R() * 9) * s, L[3]); }
  };
  // scalloped tile roof with thick overhang (Village `roof`): c = ramp for tiles, base mid, dark under, light dab
  const roof = (x: number, w: number, y: number, h: number, c: C) => {
    const t = T(c), id = `${pre}r${n++}`;
    const d = `M${x - 70} ${y + h}Q${x - 85} ${y + h - 30} ${x - 40} ${y + h - 60}L${x + w * 0.2} ${y + 25}Q${x + w * 0.23} ${y} ${x + w * 0.28} ${y}L${x + w * 0.72} ${y}Q${x + w * 0.77} ${y} ${x + w * 0.8} ${y + 25}L${x + w + 40} ${y + h - 60}Q${x + w + 85} ${y + h - 30} ${x + w + 70} ${y + h}Z`;
    raw(`<clipPath id="${id}"><path d="${d}"/></clipPath>`);
    frect(x - 55, y + h - 10, w + 110, 48, t.d, 24); fpath(d, t.m); raw(`<g clip-path="url(#${id})">`);
    for (let j = 0, yy = y + 55; yy < y + h + 60; yy += 62, j++)
      for (let xx = x - 110 + (j % 2) * 42; xx < x + w + 120; xx += 84) { fcirc(xx, yy + 9, 47, t.d); fcirc(xx, yy, 45, t.m); fell(xx - 13, yy + 12, 17, 11, t.l); }
    raw("</g>"); frect(x + w * 0.2, y - 18, w * 0.6, 44, t.d, 22); frect(x + w * 0.21, y - 18, w * 0.58, 28, t.l, 14);
  };
  // striped scalloped awning (Village `awning`)
  const awning = (x: number, y: number, w: number, c: C, n2 = 8) => {
    const t = T(c), s = w / n2;
    for (let i = 0; i < n2; i++) { const f = i % 2 ? "#fff3d6" : t.m; fpath(`M${x + i * s} ${y}H${x + (i + 1) * s}V${y + 115}A${s / 2} ${s / 2} 0 0 1 ${x + i * s} ${y + 115}Z`, f); fpath(`M${x + i * s} ${y}H${x + i * s + s * 0.28}V${y + 112}H${x + i * s}Z`, "#fff", 'opacity=".16"'); }
    frect(x - 15, y - 25, w + 30, 52, RAMP.red[0], 26); frect(x, y + 27, w, 22, "#000", 0, 'opacity=".12"');
  };
  // thick cream arched frame around a glass view (window or door glass); the glass is whatever `view` draws
  const archFrame = (x: number, y: number, w: number, h: number, g = 28) => { fpath(archPath(x, y, w, h, g), "#d9b98a"); fpath(archPath(x, y, w, h, g - 8), "#fff3d6"); };
  const bunting = (a: [number, number], b: [number, number], c: [number, number], cnt: number, cols: C[]) => {
    line(`M${a[0]} ${a[1]}Q${b[0]} ${b[1]} ${c[0]} ${c[1]}`, RAMP.wood[0], 5);
    for (let i = 1; i < cnt; i++) {
      const t = i / cnt, u = 1 - t, x = u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], y = u * u * a[1] + 2 * u * t * b[1] + t * t * c[1], tt = T(cols[i % cols.length]!);
      fpath(`M${x - 32 + 5} ${y + 5}L${x + 32 + 5} ${y + 5}L${x + 5} ${y + 85}Z`, "#000", 'opacity=".1"'); fpath(`M${x - 32} ${y}L${x + 32} ${y}L${x} ${y + 80}Z`, tt.m); fpath(`M${x - 24} ${y + 4}L${x - 4} ${y + 4}L${x - 16} ${y + 34}Z`, "#fff", 'opacity=".35"');
    }
  };
  return { R, raw, T, shape, box, circ, ell, poly, path, frect, fcirc, fell, fpath, line, flower, bush, tree, roof, awning, archFrame, bunting, html: () => o.join("\n") };
}
export type Kit = ReturnType<typeof kit>;
