// Items (SPEC/03 F "things"): the 24 PROPS-menu names, drawn in a 200x200 box whose floor line is y=184, so they stand on the ground.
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

// shapes of the season-1 props redrawn to the ART BRIEF (2026-12-20)
const CALC_BODY = "M64 40 L128 40 L134 47 L141 44 L148 54 L148 172 Q148 184 136 184 L64 184 Q52 184 52 172 L52 52 Q52 40 64 40 Z";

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

  // Small brass wrist clock on a worn leather strap (ART BRIEF, redrawn 2026-12-20): white face, thin hands, chipped glass dome. (The wall clocks and the oven dial in the brief are backdrop details, not this item.)
  clock: () => <g>
    <Shaded shape={rrect(78, 8, 44, 62, 8)} tone={T.cocoa_brown} />
    {line("M85 14 V60 M115 14 V60", T.caramel.base, 2.4, 0.8, "4 4")}
    <Shaded shape={rrect(78, 134, 44, 48, 8)} tone={T.cocoa_brown} />
    {line("M85 140 V176 M115 140 V176", T.caramel.base, 2.4, 0.8, "4 4")}
    <Shaded shape={ell(100, 158, 3.2, 3.2)} tone={T.charcoal} light={false} shadow={false} />
    <Shaded shape={ell(100, 170, 3.2, 3.2)} tone={T.charcoal} light={false} shadow={false} />
    <Shaded shape={rrect(95, 40, 10, 10, 3)} tone={T.honey_yellow} light={false} />
    <Shaded shape={ell(100, 100, 52, 52)} tone={T.honey_yellow} />
    <Ink d={circle(100, 100, 45)} tone={T.caramel} w={4} />
    <Shaded shape={ell(100, 100, 39, 39)} tone={T.snow_white} light={false} shadow={false} />
    {line("M100 68 V76 M100 124 V132 M68 100 H76 M124 100 H132", T.charcoal.base, 3)}
    {line("M100 100 L100 78", T.charcoal.outline, 3.4)}
    {line("M100 100 L118 110", T.charcoal.outline, 3.4)}
    <Shaded shape={ell(100, 100, 4.5, 4.5)} tone={T.charcoal} light={false} shadow={false} />
    {line("M72 82 A32 32 0 0 1 90 68", "#ffffff", 4, 0.8)}
    {line("M128 78 L121 88 L127 96", T.charcoal.base, 1.8, 0.8)}
  </g>,

  // Palm-size grey calculator (ART BRIEF, redrawn 2026-12-20): chipped top-right corner, cracked dark screen with blocky digits, 4x4 small square buttons, one red.
  calculator: () => <g>
    <Shaded shape={path(CALC_BODY, [52, 40, 96, 144])} tone={T.silver} />
    <Shaded shape={rrect(62, 52, 76, 30, 5)} tone={T.charcoal} light={false} />
    {line("M70 69 H124", T.mint.base, 9, 0.9, "6 3.5")}
    {line("M98 53 L103 63 L98 70 L108 81", "#ffffff", 2.4, 0.85)}
    {[94, 114, 134, 154].map(y => [0, 1, 2, 3].map(i => {
      const red = y === 154 && i === 3;
      return <Shaded key={`${y}-${i}`} shape={rrect(62 + i * 20.5, y, 15, 15, 3)} tone={red ? T.rose_red : T.snow_white} light={false} />;
    }))}
  </g>,

  // Short wooden pen (ART BRIEF, redrawn 2026-12-20), leaning on its dark steel nib: chewed jagged end, wood grain, steel collar, a chain link off the side (the chain goes to the ledger).
  pen: () => <g transform="rotate(16 100 180)">
    <Shaded shape={path("M90 150 L90 44 L93 32 L98 42 L103 28 L107 40 L110 34 L110 150 Z", [90, 28, 20, 122])} tone={T.caramel} />
    {line("M96 52 V138 M104 60 V140", T.caramel.shadow, 2.2, 0.6)}
    <Shaded shape={rrect(87, 140, 26, 11, 3)} tone={T.silver} light={false} />
    <Shaded shape={path("M91 152 L109 152 L102 180 L98 180 Z", [91, 152, 18, 28])} tone={T.charcoal} />
    {line("M100 158 V176", T.silver.base, 2, 0.9)}
    {line("M111 100 C130 98 142 112 146 140", T.silver.shadow, 5, 1, "6 4")}
    <Ink d={circle(147, 148, 6)} tone={T.silver} w={4} />
  </g>,

  // --- everyday things (2026-12-23, drawn blind: the creator looks in the art gallery) ---
  banana: () => <g>
    <Shaded shape={path("M34 126 C50 168 112 188 164 140 C170 134 178 140 172 150 C136 198 56 192 28 138 C22 126 30 118 34 126 Z", [24, 120, 154, 66])} tone={T.honey_yellow} />
    <Ink d="M34 126 L28 106" tone={T.cocoa_brown} w={10} />
    <Shaded shape={ell(169, 143, 7, 7)} tone={T.cocoa_brown} light={false} />
    {line("M48 148 C76 172 116 174 150 154", T.caramel.base, 3, 0.55)}
  </g>,

  apple: () => <g>
    <Shaded shape={path("M100 100 C118 82 166 86 164 132 C162 172 132 186 114 182 C106 180 94 180 86 182 C68 186 38 172 36 132 C34 86 82 82 100 100 Z", [35, 86, 130, 98])} tone={T.rose_red} />
    <Ink d="M100 100 Q98 78 112 64" tone={T.cocoa_brown} w={8} />
    <Shaded shape={path("M106 78 C120 56 148 58 154 68 C142 90 118 92 106 78 Z", [106, 58, 48, 30])} tone={T.leaf_green} />
  </g>,

  egg: () => <g>
    <Shaded shape={path("M100 84 C130 84 150 132 150 148 C150 172 128 184 100 184 C72 184 50 172 50 148 C50 132 70 84 100 84 Z", [50, 84, 100, 100])} tone={T.cream} />
  </g>,

  fish: () => <g>
    <Shaded shape={path("M140 150 L184 118 Q174 150 184 182 Z", [140, 118, 44, 64])} tone={T.ocean_blue} />
    <Shaded shape={ell(90, 150, 66, 34)} tone={T.sky_blue} />
    <Shaded shape={ell(56, 142, 9, 9)} tone={T.charcoal} light={false} shadow={false} />
    <ellipse cx={59} cy={139} rx={3} ry={3} fill="#fff" />
    {line("M80 124 Q96 150 80 176", T.ocean_blue.base, 5, 0.7)}
    {line("M28 156 Q38 162 46 158", T.ocean_blue.outline, 3)}
  </g>,

  crown: () => <g>
    <Shaded shape={path("M40 178 L32 94 L68 132 L100 74 L132 132 L168 94 L160 178 Z", [32, 74, 136, 104])} tone={T.honey_yellow} />
    <Shaded shape={rrect(38, 164, 124, 20, 7)} tone={T.honey_yellow} light={false} />
    <Shaded shape={ell(100, 150, 11, 11)} tone={T.rose_red} />
    <Shaded shape={ell(66, 156, 7, 7)} tone={T.sky_blue} />
    <Shaded shape={ell(134, 156, 7, 7)} tone={T.sky_blue} />
    {[[32, 90], [100, 70], [168, 90]].map(([x, y]) => <Shaded key={x} shape={ell(x, y, 9, 9)} tone={T.honey_yellow} />)}
  </g>,

  candle: () => <g>
    <Shaded shape={ell(100, 176, 54, 9)} tone={T.silver} />
    <Shaded shape={rrect(80, 90, 40, 86, 8)} tone={T.cream} />
    {line("M100 90 L100 76", T.charcoal.outline, 4)}
    <Shaded shape={path("M100 24 C122 48 122 76 100 78 C78 76 78 48 100 24 Z", [83, 24, 34, 54])} tone={T.sunset_orange} />
    <Shaded shape={ell(100, 62, 8, 12)} tone={T.honey_yellow} light={false} shadow={false} />
  </g>,

  coin_bag: () => <g>
    <Shaded shape={path("M76 96 C40 120 30 148 36 166 C42 182 58 184 100 184 C142 184 158 182 164 166 C170 148 160 120 124 96 Z", [32, 96, 136, 88])} tone={T.caramel} />
    <Shaded shape={path("M76 96 L62 66 Q80 76 100 68 Q120 76 138 66 L124 96 Z", [62, 66, 76, 30])} tone={T.caramel} />
    <Shaded shape={rrect(72, 90, 56, 12, 6)} tone={T.rose_red} light={false} />
    <Shaded shape={ell(100, 142, 26, 26)} tone={T.honey_yellow} />
    <Shaded shape={path(star(100, 143, 13, 6), [87, 130, 26, 26])} tone={T.caramel} light={false} />
  </g>,

  padlock: () => <g>
    <Ink d="M70 118 L70 86 C70 46 130 46 130 86 L130 118" tone={T.silver} w={14} />
    <Shaded shape={rrect(52, 108, 96, 76, 14)} tone={T.honey_yellow} />
    <Shaded shape={ell(100, 138, 10, 10)} tone={T.charcoal} light={false} shadow={false} />
    <Shaded shape={rrect(95, 140, 10, 24, 4)} tone={T.charcoal} light={false} shadow={false} />
  </g>,

  box: () => <g>
    <Shaded shape={rrect(40, 104, 120, 80, 6)} tone={T.caramel} />
    <Shaded shape={rrect(34, 92, 132, 24, 6)} tone={T.caramel} />
    <Shaded shape={rrect(88, 92, 24, 46, 2)} tone={T.cream} light={false} shadow={false} />
    {line("M52 160 H74 M52 170 H66", T.cocoa_brown.base, 4, 0.6)}
  </g>,

  ball: () => <g>
    <Shaded shape={ell(100, 134, 50, 50)} tone={T.rose_red} />
    {line("M52 124 Q100 150 148 124", "#ffffff", 11)}
    <Shaded shape={ell(100, 98, 9, 6)} tone={T.cream} light={false} shadow={false} />
  </g>,

  ice_cream: () => <g>
    <Shaded shape={path("M70 112 L130 112 L100 184 Z", [70, 112, 60, 72])} tone={T.caramel} />
    {line("M80 124 L112 156 M94 116 L120 140 M120 124 L88 156 M106 116 L80 140", T.cocoa_brown.base, 2.5, 0.45)}
    <Shaded shape={ell(100, 92, 40, 36)} tone={T.bubblegum_pink} />
    <Shaded shape={ell(100, 112, 44, 11)} tone={T.bubblegum_pink} light={false} />
    <Shaded shape={ell(100, 54, 11, 11)} tone={T.rose_red} />
  </g>,

  ticket: () => <g>
    <g transform="rotate(-7 100 150)">
      <Shaded shape={path("M32 118 L168 118 L168 138 C154 138 154 162 168 162 L168 180 L32 180 L32 162 C46 162 46 138 32 138 Z", [32, 118, 136, 62])} tone={T.honey_yellow} />
      {line("M128 124 V174", T.caramel.shadow, 3, 0.8, "5 6")}
      <Shaded shape={path(star(88, 150, 17, 8), [71, 133, 34, 34])} tone={T.rose_red} light={false} />
    </g>
  </g>,

  phone: () => <g>
    <Shaded shape={rrect(66, 62, 68, 122, 14)} tone={T.ocean_blue} />
    <Shaded shape={rrect(73, 76, 54, 88, 6)} tone={T.sky_blue} />
    {line("M82 98 L112 98 M82 116 L118 116 M82 134 L104 134", "#ffffff", 7, 0.85)}
    <Shaded shape={ell(100, 174, 7, 6)} tone={T.snow_white} light={false} />
  </g>,

  cup: () => <g>
    {line("M82 78 C70 62 94 50 82 32 M114 80 C102 62 128 52 116 36", T.silver.base, 7, 0.9)}
    <Ink d="M138 116 Q174 114 170 140 Q166 162 132 160" tone={T.mint} w={13} />
    <Shaded shape={path("M50 98 L142 98 L136 166 Q134 184 114 184 L78 184 Q58 184 56 166 Z", [50, 98, 92, 86])} tone={T.mint} />
    <Shaded shape={ell(96, 99, 46, 11)} tone={T.snow_white} light={false} />
    <Shaded shape={ell(96, 100, 37, 7)} tone={T.caramel} light={false} />
    <Shaded shape={path("M96 154 C72 138 80 120 96 132 C112 120 120 138 96 154 Z", [78, 124, 36, 30])} tone={T.bubblegum_pink} light={false} />
  </g>,

  book: () => <g>
    <Shaded shape={rrect(48, 74, 112, 110, 10)} tone={T.cream} />
    {line("M60 172 L154 172 M60 164 L154 164", T.cream.outline, 2.5, 0.45)}
    <Shaded shape={rrect(40, 66, 112, 104, 10)} tone={T.rose_red} />
    {line("M58 70 L58 166", T.rose_red.shadow, 5, 0.9)}
    <Shaded shape={path(star(107, 116, 27, 12), [80, 89, 54, 54])} tone={T.honey_yellow} light={false} />
  </g>,
};

const glint = (x: number, y: number, r: number) => <Shaded shape={path(star(x, y, r, r * 0.35, 4), [x - r, y - r, 2 * r, 2 * r])} tone={T.honey_yellow} light={false} shadow={false} />;
// The same thing OPENED (the story verb "opens"; looks.ts OPENABLE). Only things listed here can be opened.
const OPEN_ART: Record<string, () => React.ReactElement> = {
  gift_box: () => <g>
    <Shaded shape={ell(100, 114, 56, 14)} tone={T.charcoal} light={false} />
    <Shaded shape={ell(100, 116, 40, 8)} tone={T.honey_yellow} light={false} shadow={false} />
    <Shaded shape={path("M44 114 Q100 142 156 114 L156 176 Q156 184 148 184 L52 184 Q44 184 44 176 Z", [44, 114, 112, 70])} tone={T.sky_blue} />
    <Shaded shape={rrect(90, 128, 20, 56, 3)} tone={T.honey_yellow} />
    <g transform="rotate(34 160 62)">
      <Shaded shape={rrect(112, 54, 96, 24, 8)} tone={T.ocean_blue} />
      <Shaded shape={rrect(150, 54, 20, 24, 3)} tone={T.honey_yellow} />
      <Shaded shape={ell(146, 46, 17, 10)} tone={T.honey_yellow} />
      <Shaded shape={ell(174, 46, 17, 10)} tone={T.honey_yellow} />
    </g>
    {glint(62, 76, 16)}{glint(100, 48, 12)}{glint(84, 98, 8)}
  </g>,

  box: () => <g>
    <Shaded shape={path("M40 112 L60 92 L140 92 L160 112 Z", [40, 92, 120, 20])} tone={T.cocoa_brown} light={false} />
    <Shaded shape={path("M40 112 L60 92 L32 64 L10 86 Z", [10, 64, 50, 48])} tone={T.caramel} />
    <Shaded shape={path("M160 112 L140 92 L168 64 L190 86 Z", [140, 64, 50, 48])} tone={T.caramel} />
    <Shaded shape={rrect(40, 112, 120, 72, 6)} tone={T.caramel} />
    <Shaded shape={path("M40 112 L160 112 L152 134 L48 134 Z", [40, 112, 120, 22])} tone={T.caramel} />
    <Shaded shape={rrect(88, 112, 24, 22, 2)} tone={T.cream} light={false} shadow={false} />
  </g>,
};

// The candle with its flame blown out: black wick and a little curl of smoke.
const UNLIT_ART: Record<string, () => React.ReactElement> = {
  candle: () => <g>
    <Shaded shape={ell(100, 176, 54, 9)} tone={T.silver} />
    <Shaded shape={rrect(80, 90, 40, 86, 8)} tone={T.cream} />
    {line("M100 90 L102 76", T.charcoal.outline, 5)}
    {line("M102 66 C88 52 116 44 102 28 C92 18 106 12 104 4", T.silver.shadow, 6, 0.8)}
  </g>,
};

/** One item drawn in a size x size box (art is 200x200, floor at 184/200 of the height). Unknown names draw nothing (the renderer then falls back to a chip). */
export const Item: React.FC<{ name: string; size?: number; open?: boolean; unlit?: boolean }> = ({ name, size = 200, open, unlit }) => {
  const draw = (open ? OPEN_ART[name] : undefined) ?? (unlit ? UNLIT_ART[name] : undefined) ?? (ART as Record<string, (() => React.ReactElement) | undefined>)[name];
  if (!draw) return null;
  return <svg viewBox="0 0 200 200" width={size} height={size} style={{ overflow: "visible" }}>{draw()}</svg>;
};
export const ITEM_FLOOR = 184 / 200; // fraction of the box height where the floor line is
