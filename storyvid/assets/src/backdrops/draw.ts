// Tiny SVG-string drawing kit shared by the newer strips (MarketStrip, TowerStrip). BakeryStrip and VillageStrip keep their approved private copies.
// Pure: no hooks, no Math.random. `drawer(seed)` and `rng(seed)` are seeded, so every render worker draws the identical picture.
export const rng = (seed: number) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

export type Draw = {
  R: () => number;
  raw: (s: string) => void;
  rect: (x: number, y: number, w: number, h: number, f: string, r?: number, e?: string) => void;
  circ: (x: number, y: number, r: number, f: string, e?: string) => void;
  ell: (x: number, y: number, a: number, b: number, f: string, e?: string) => void;
  path: (d: string, f: string, e?: string) => void;
  /** stroked path with round caps and joins */
  line: (d: string, c: string, w: number, e?: string) => void;
  poly: (pts: [number, number][], f: string, e?: string) => void;
  html: () => string;
};

export function drawer(seed: number): Draw {
  const R = rng(seed);
  const o: string[] = [];
  const raw = (t: string) => { o.push(t); };
  return {
    R, raw,
    rect: (x, y, w, h, f, r = 0, e = "") => raw(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`),
    circ: (x, y, r, f, e = "") => raw(`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`),
    ell: (x, y, a, b, f, e = "") => raw(`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`),
    path: (d, f, e = "") => raw(`<path d="${d}" fill="${f}" ${e}/>`),
    line: (d, c, w, e = "") => raw(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`),
    poly: (pts, f, e = "") => raw(`<polygon points="${pts.map((q) => q.join(",")).join(" ")}" fill="${f}" ${e}/>`),
    html: () => o.join("\n"),
  };
}

/** path of a rounded rectangle */
export const rrPath = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;

/** a point on a quadratic curve, t in 0..1 (for hanging bunting along a sagging rope) */
export const quadAt = (p0: [number, number], p1: [number, number], p2: [number, number], t: number): [number, number] => {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
};
