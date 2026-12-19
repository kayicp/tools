// Items (SPEC/03 F "things"): the 18 PROPS-menu names, drawn in a 200x200 box whose floor line is y=184, so they stand on the ground.
// Same candy layering as everything else (rim shadow, base, highlight). Pure functions: no hooks, timers or random (Remotion renders frames out of order).
import * as React from "react";
import { PALETTE } from "./palette";
import { Shaded, Ink, ell, rrect } from "./shade";
import type { ShapeSpec } from "./shade";
import { ITEM_NAMES } from "./implemented";
export { ITEM_NAMES, IMPLEMENTED_ITEMS } from "./implemented";
export type ItemName = (typeof ITEM_NAMES)[number];

const T = PALETTE;
const path = (d: string, box: [number, number, number, number]): ShapeSpec => ({ k: "path", d, box });
const star = (cx: number, cy: number, R: number, r: number, n = 5) =>
  Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / n, k = i % 2 ? r : R; return `${i ? "L" : "M"}${(cx + Math.cos(a) * k).toFixed(1)} ${(cy + Math.sin(a) * k).toFixed(1)}`; }).join(" ") + " Z";
const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} A${r} ${r} 0 1 1 ${cx + r} ${cy} A${r} ${r} 0 1 1 ${cx - r} ${cy}`;
const line = (d: string, color: string, w: number, op = 1, dash?: string) =>
  <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={op} strokeDasharray={dash} />;

const BASKET = "M32 108 L168 108 Q168 112 164 126 L150 176 Q148 184 138 184 L62 184 Q52 184 50 176 L36 126 Q32 112 32 108 Z";

const ART: Record<ItemName, () => React.ReactElement> = {
  pie: () => <g>
    <Shaded shape={path("M32 148 L168 148 L152 178 Q150 184 142 184 L58 184 Q50 184 48 178 Z", [32, 148, 136, 36])} tone={T.silver} />
    <Shaded shape={ell(100, 140, 70, 30)} tone={T.caramel} />
    <Shaded shape={ell(100, 136, 50, 19)} tone={T.rose_red} light={false} />
    <Ink d="M66 126 L134 146" tone={T.caramel} w={8} />
    <Ink d="M134 126 L66 146" tone={T.caramel} w={8} />
    <Ink d="M100 118 L100 154" tone={T.caramel} w={8} />
  </g>,

  cake: () => <g>
    <Shaded shape={rrect(40, 126, 120, 58, 12)} tone={T.bubblegum_pink} />
    <Shaded shape={rrect(34, 118, 132, 22, 11)} tone={T.snow_white} />
    <Shaded shape={rrect(62, 82, 76, 40, 10)} tone={T.bubblegum_pink} />
    <Shaded shape={rrect(56, 74, 88, 20, 10)} tone={T.snow_white} />
    <Ink d="M100 60 Q104 48 114 44" tone={T.leaf_green} w={5} />
    <Shaded shape={ell(100, 62, 12, 12)} tone={T.rose_red} />
  </g>,

  bread: () => <g>
    <Shaded shape={path("M30 150 Q30 114 72 112 L128 112 Q170 114 170 150 Q170 184 128 184 L72 184 Q30 184 30 150 Z", [30, 112, 140, 72])} tone={T.caramel} />
    <Ink d="M66 126 L80 152" tone={T.honey_yellow} w={10} />
    <Ink d="M96 122 L110 150" tone={T.honey_yellow} w={10} />
    <Ink d="M126 126 L140 152" tone={T.honey_yellow} w={10} />
  </g>,

  cookie: () => <g>
    <Shaded shape={ell(100, 144, 42, 40)} tone={T.caramel} />
    <Shaded shape={ell(82, 130, 9, 7)} tone={T.cocoa_brown} light={false} />
    <Shaded shape={ell(118, 126, 9, 7)} tone={T.cocoa_brown} light={false} />
    <Shaded shape={ell(104, 158, 10, 7)} tone={T.cocoa_brown} light={false} />
    <Shaded shape={ell(78, 156, 8, 6)} tone={T.cocoa_brown} light={false} />
    <Shaded shape={ell(128, 152, 8, 6)} tone={T.cocoa_brown} light={false} />
  </g>,

  key: () => <g>
    <Shaded shape={rrect(107, 132, 28, 14, 5)} tone={T.honey_yellow} />
    <Shaded shape={rrect(107, 154, 22, 14, 5)} tone={T.honey_yellow} />
    <Shaded shape={rrect(93, 70, 14, 114, 6)} tone={T.honey_yellow} />
    <Shaded shape={rrect(86, 78, 28, 13, 6)} tone={T.honey_yellow} />
    <Ink d={circle(100, 44, 27)} tone={T.honey_yellow} w={15} />
  </g>,

  letter: () => <g>
    <Shaded shape={rrect(30, 100, 140, 84, 10)} tone={T.cream} />
    <Shaded shape={path("M30 110 Q30 100 42 100 L158 100 Q170 100 170 110 L100 158 Z", [30, 100, 140, 58])} tone={T.cream} light={false} />
    <Shaded shape={ell(100, 150, 13, 13)} tone={T.rose_red} />
  </g>,

  map: () => <g>
    <Shaded shape={rrect(30, 90, 140, 94, 8)} tone={T.cream} />
    {line("M77 92 L77 182", T.cream.outline, 3, 0.45)}
    {line("M123 92 L123 182", T.cream.outline, 3, 0.45)}
    {line("M50 162 Q68 122 94 138 T142 116", T.rose_red.base, 6, 1, "1 13")}
    {line("M136 104 L156 124 M156 104 L136 124", T.rose_red.shadow, 9)}
  </g>,

  gift_box: () => <g>
    <Shaded shape={rrect(44, 112, 112, 72, 8)} tone={T.sky_blue} />
    <Shaded shape={rrect(36, 92, 128, 28, 8)} tone={T.ocean_blue} />
    <Shaded shape={rrect(90, 92, 20, 92, 3)} tone={T.honey_yellow} />
    <g transform="rotate(-28 82 80)"><Shaded shape={ell(82, 80, 21, 13)} tone={T.honey_yellow} /></g>
    <g transform="rotate(28 118 80)"><Shaded shape={ell(118, 80, 21, 13)} tone={T.honey_yellow} /></g>
    <Shaded shape={ell(100, 84, 11, 10)} tone={T.honey_yellow} />
  </g>,

  balloon: () => <g>
    {line("M100 134 C88 150 114 166 100 184", T.silver.shadow, 4)}
    <Shaded shape={path("M100 122 L90 136 L110 136 Z", [90, 122, 20, 14])} tone={T.rose_red} />
    <Shaded shape={path("M100 12 C148 12 152 66 126 100 C118 112 108 118 100 126 C92 118 82 112 74 100 C48 66 52 12 100 12 Z", [50, 12, 102, 114])} tone={T.rose_red} />
  </g>,

  umbrella: () => <g>
    <Ink d="M100 100 L100 162 Q100 184 80 178" tone={T.cocoa_brown} w={9} />
    <Shaded shape={rrect(97, 8, 6, 16, 3)} tone={T.silver} />
    <Shaded shape={path("M16 104 C16 50 56 20 100 20 C144 20 184 50 184 104 C166 92 148 92 132 104 C120 92 108 92 100 104 C92 92 80 92 68 104 C52 92 34 92 16 104 Z", [16, 20, 168, 84])} tone={T.grape_purple} />
    {line("M100 24 L68 100", T.grape_purple.shadow, 3, 0.7)}
    {line("M100 24 L132 100", T.grape_purple.shadow, 3, 0.7)}
    {line("M100 24 L34 96", T.grape_purple.shadow, 3, 0.7)}
    {line("M100 24 L166 96", T.grape_purple.shadow, 3, 0.7)}
  </g>,

  flower: () => <g>
    <Ink d="M100 184 C98 150 102 120 100 84" tone={T.leaf_green} w={9} />
    <Shaded shape={path("M98 158 C70 162 54 144 52 128 C76 126 94 138 98 158 Z", [52, 126, 46, 34])} tone={T.leaf_green} />
    <Shaded shape={path("M102 142 C130 146 146 130 148 114 C124 112 106 124 102 142 Z", [102, 112, 46, 34])} tone={T.leaf_green} />
    {[0, 60, 120, 180, 240, 300].map(a => <g key={a} transform={`rotate(${a} 100 66)`}><Shaded shape={ell(100, 38, 15, 22)} tone={T.bubblegum_pink} /></g>)}
    <Shaded shape={ell(100, 66, 15, 15)} tone={T.honey_yellow} />
  </g>,

  coin: () => <g>
    <Shaded shape={ell(100, 134, 52, 50)} tone={T.honey_yellow} />
    <Ink d={circle(100, 134, 36)} tone={T.caramel} w={7} />
    <Shaded shape={path(star(100, 136, 20, 9), [80, 116, 40, 40])} tone={T.caramel} light={false} />
  </g>,

  gem: () => <g>
    <Shaded shape={path("M58 96 L142 96 L174 128 L100 184 L26 128 Z", [26, 96, 148, 88])} tone={T.sky_blue} />
    {line("M26 128 L174 128", "#ffffff", 4, 0.6)}
    {line("M58 96 L78 128 L100 184", "#ffffff", 4, 0.5)}
    {line("M142 96 L122 128 L100 184", "#ffffff", 4, 0.5)}
    {line("M78 128 L100 96 L122 128", "#ffffff", 4, 0.5)}
    <g transform="translate(156 70) scale(0.2) translate(-100 -100)"><Shaded shape={path("M100 15 L118 82 L185 100 L118 118 L100 185 L82 118 L15 100 L82 82 Z", [15, 15, 170, 170])} tone={T.snow_white} /></g>
  </g>,

  phone: () => <g>
    <Shaded shape={rrect(66, 48, 68, 136, 14)} tone={T.charcoal} />
    <Shaded shape={rrect(73, 62, 54, 100, 6)} tone={T.sky_blue} />
    <Shaded shape={ell(100, 108, 16, 16)} tone={T.honey_yellow} light={false} />
    <Shaded shape={rrect(80, 136, 40, 8, 4)} tone={T.snow_white} light={false} />
    <Shaded shape={ell(100, 55, 3.5, 3.5)} tone={T.silver} light={false} shadow={false} />
    <Shaded shape={rrect(88, 169, 24, 5, 2.5)} tone={T.silver} light={false} shadow={false} />
  </g>,

  flashlight: () => <g>
    <Shaded shape={rrect(82, 92, 36, 92, 10)} tone={T.charcoal} />
    <Shaded shape={path("M68 52 L132 52 L120 98 L80 98 Z", [68, 52, 64, 46])} tone={T.silver} />
    <Shaded shape={ell(100, 52, 32, 9)} tone={T.honey_yellow} />
    <Shaded shape={rrect(94, 114, 12, 22, 5)} tone={T.rose_red} />
    <Shaded shape={rrect(80, 174, 40, 11, 5)} tone={T.silver} />
  </g>,

  basket: () => <g>
    <Ink d="M46 112 C50 26 150 26 154 112" tone={T.caramel} w={12} />
    <Shaded shape={path(BASKET, [32, 108, 136, 76])} tone={T.caramel} />
    <clipPath id="basketclip"><path d={BASKET} /></clipPath>
    <g clipPath="url(#basketclip)">
      {[128, 148, 168].map(y => <path key={y} d={`M30 ${y} L170 ${y}`} stroke={T.caramel.shadow} strokeWidth={5} opacity={0.75} />)}
      {[48, 68, 88, 108, 128, 148].map(x => <path key={x} d={`M${x} 112 L${x} 184`} stroke={T.caramel.shadow} strokeWidth={4} opacity={0.5} />)}
    </g>
    <Shaded shape={rrect(28, 100, 144, 16, 8)} tone={T.caramel} />
  </g>,

  trophy: () => <g>
    <Ink d="M58 52 Q20 52 34 92 Q42 106 66 100" tone={T.honey_yellow} w={10} />
    <Ink d="M142 52 Q180 52 166 92 Q158 106 134 100" tone={T.honey_yellow} w={10} />
    <Shaded shape={rrect(86, 126, 28, 34, 4)} tone={T.honey_yellow} />
    <Shaded shape={path("M54 36 L146 36 L138 100 Q130 130 100 134 Q70 130 62 100 Z", [54, 36, 92, 98])} tone={T.honey_yellow} />
    <Shaded shape={path(star(100, 80, 20, 9), [80, 60, 40, 40])} tone={T.cream} light={false} />
    <Shaded shape={rrect(60, 154, 80, 30, 8)} tone={T.cocoa_brown} />
    <Shaded shape={rrect(80, 164, 40, 10, 3)} tone={T.honey_yellow} light={false} shadow={false} />
  </g>,

  sign_question: () => <g>
    <Shaded shape={rrect(92, 96, 16, 88, 4)} tone={T.cocoa_brown} />
    <Shaded shape={rrect(36, 16, 128, 90, 16)} tone={T.honey_yellow} />
    <Ink d="M80 46 C76 22 124 22 122 46 C121 60 100 58 100 72" tone={T.cocoa_brown} w={11} />
    <Shaded shape={ell(100, 90, 7.5, 7.5)} tone={T.cocoa_brown} light={false} />
  </g>,
};

/** One item drawn in a size x size box (art is 200x200, floor at 184/200 of the height). Unknown names draw nothing (the renderer then falls back to a chip). */
export const Item: React.FC<{ name: string; size?: number }> = ({ name, size = 200 }) => {
  const draw = (ART as Record<string, (() => React.ReactElement) | undefined>)[name];
  if (!draw) return null;
  return <svg viewBox="0 0 200 200" width={size} height={size} style={{ overflow: "visible" }}>{draw()}</svg>;
};
export const ITEM_FLOOR = 184 / 200; // fraction of the box height where the floor line is
