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

/** Three-tone rule: base fill, shadow (lower-right, clipped), highlight (upper-left, clipped), outline in a dark tone of the same color. */
export const Shaded = ({ shape, tone: tone0, sw = 5, shadow = true, light = true }:
  { shape: ShapeSpec; tone: Tone; sw?: number; shadow?: boolean; light?: boolean }): React.ReactElement => {
  const tone = softTone(tone0);
  const [x, y, w, h] = box(shape);
  const id = "c" + hash(JSON.stringify(shape));
  return (
    <g>
      <clipPath id={id}><El s={shape} /></clipPath>
      <El s={shape} fill={tone.base} />
      <g clipPath={`url(#${id})`}>
        {shadow && <ellipse cx={x + 0.88 * w} cy={y + 0.97 * h} rx={0.62 * w} ry={0.47 * h} fill={tone.shadow} />}
        {light && <ellipse cx={x + 0.3 * w} cy={y + 0.22 * h} rx={0.19 * w} ry={0.11 * h} fill={tone.highlight}
                           transform={`rotate(-30 ${x + 0.3 * w} ${y + 0.22 * h})`} />}
      </g>
      <El s={shape} stroke={tone.outline} sw={sw} />
    </g>
  );
};
