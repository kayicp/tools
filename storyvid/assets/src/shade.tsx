import * as React from "react";
import type { Tone } from "./types";

export type ShapeSpec =
  | { k: "ellipse"; cx: number; cy: number; rx: number; ry: number }
  | { k: "rect"; x: number; y: number; w: number; h: number; r?: number }
  | { k: "path"; d: string; box: [number, number, number, number] };

export const ell = (cx: number, cy: number, rx: number, ry: number): ShapeSpec => ({ k: "ellipse", cx, cy, rx, ry });
export const rrect = (x: number, y: number, w: number, h: number, r = 0): ShapeSpec => ({ k: "rect", x, y, w, h, r });

export function box(s: ShapeSpec): [number, number, number, number] {
  if (s.k === "ellipse") return [s.cx - s.rx, s.cy - s.ry, s.rx * 2, s.ry * 2];
  if (s.k === "rect") return [s.x, s.y, s.w, s.h];
  return s.box;
}
// deterministic id (no Math.random): same geometry -> same id. Safe because clipPath coordinates are
// resolved in the referencing element's own user space.
function hash(str: string): string {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
const El = ({ s, fill, stroke, sw }: { s: ShapeSpec; fill?: string; stroke?: string; sw?: number }) => {
  const common = { fill: fill ?? "none", stroke, strokeWidth: sw, strokeLinejoin: "round" as const };
  if (s.k === "ellipse") return <ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} {...common} />;
  if (s.k === "rect") return <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} ry={s.r} {...common} />;
  return <path d={s.d} {...common} />;
};

const toRgb = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const mixHex = (a: string, b: string, t: number): string => {
  const x = toRgb(a), y = toRgb(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const lum = (h: string): number => { const [r, g, b] = toRgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
/** light colors get a gentler shadow and a softer outline, so white/cream never look dirty */
export const softTone = (t: Tone): Tone => {
  const k = Math.max(0, Math.min(1, (lum(t.base) - 0.55) / 0.4));          // 0 = dark color, 1 = very light
  return { ...t, shadow: mixHex(t.base, t.shadow, 1 - 0.5 * k), outline: mixHex(t.base, t.outline, 1 - 0.3 * k) };
};

/** Candy layering (Pet Society-like, original art):
 *  1. shadow shape BEHIND: the same shape grown outward and nudged down-right, so it shows as a darker rim
 *  2. base shape in the middle (no dark outline)
 *  3. smaller highlight shape IN FRONT (upper-left, clipped inside the base)
 *  `sw` is kept only so old calls compile; it is ignored. */
export const Shaded = ({ shape, tone: tone0, shadow = true, light = true }:
  { shape: ShapeSpec; tone: Tone; sw?: number; shadow?: boolean; light?: boolean }): React.ReactElement => {
  const tone = softTone(tone0);
  const [x, y, w, h] = box(shape);
  const m = Math.min(w, h);
  // pale colors (white, cream, ...) get a thicker, darker rim so they stay readable on any background
  const k = Math.max(0, Math.min(1, (lum(tone0.base) - 0.55) / 0.4));   // 0 = dark color, 1 = very pale
  const d = Math.max(2.5, Math.min(8, m * 0.07)) * (1 + 0.45 * k);      // rim thickness
  const rim = mixHex(tone0.shadow, tone0.outline, 0.6 * k);
  const id = "c" + hash(JSON.stringify(shape));
  const hl = { cx: x + 0.3 * w, cy: y + 0.24 * h };
  return (
    <g>
      {shadow && <g transform={`translate(${d * 0.3} ${d * 0.9})`}><El s={shape} fill={rim} stroke={rim} sw={2 * d} /></g>}
      <El s={shape} fill={tone.base} />
      {light && <>
        <clipPath id={id}><El s={shape} /></clipPath>
        <g clipPath={`url(#${id})`}>
          <ellipse cx={hl.cx} cy={hl.cy} rx={0.2 * w} ry={0.105 * h} fill={tone.highlight} transform={`rotate(-30 ${hl.cx} ${hl.cy})`} />
        </g></>}
    </g>
  );
};

/** A stroked line in candy layers (glyphs, stems, handles do not suit filled shapes): rim behind, base, thin highlight along the upper-left. */
export const Ink = ({ d, tone, w }: { d: string; tone: Tone; w: number }): React.ReactElement => {
  const t = softTone(tone), rim = Math.max(3, w * 0.14);
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={t.shadow} strokeWidth={w + 2 * rim} transform={`translate(${rim * 0.3} ${rim * 0.9})`} />
      <path d={d} stroke={t.base} strokeWidth={w} />
      <path d={d} stroke={t.highlight} strokeWidth={w * 0.26} transform={`translate(${-w * 0.14} ${-w * 0.14})`} opacity={0.9} />
    </g>
  );
};
