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
const BELL = "M58 148 C58 106 74 78 100 78 C126 78 142 106 142 148 C142 162 156 166 162 178 L38 178 C44 166 58 162 58 148 Z";
const LEDGER_SPINE = "M50 80 L56 92 L49 104 L55 118 L50 132";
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

  // --- season 1 props (2026-12-20, drawn blind: the creator looks in the art gallery) ---
  // Fat dark ledger (ART BRIEF): cracked spine, thick ruled page block, brass corner caps on all four corners, label with ruled columns and spidery signatures, ribbon marker stub.
  ledger: () => <g>
    <Shaded shape={rrect(52, 64, 114, 118, 6)} tone={T.cream} light={false} />
    {[158, 161.5, 165].map(x => <path key={x} d={`M${x} 74 V176`} stroke={T.cream.outline} strokeWidth={1.8} opacity={0.85} />)}
    {[173, 176.5, 180].map(y => <path key={y} d={`M60 ${y} H160`} stroke={T.cream.outline} strokeWidth={1.8} opacity={0.85} />)}
    <Ink d="M122 172 C120 184 128 188 124 196" tone={T.rose_red} w={7} />
    <Shaded shape={rrect(40, 56, 114, 122, 10)} tone={T.cocoa_brown} />
    <Shaded shape={rrect(40, 56, 22, 122, 8)} tone={T.cocoa_brown} light={false} />
    {line(LEDGER_SPINE, T.cocoa_brown.outline, 2.6, 0.9)}
    {line("M62 62 V172", T.cocoa_brown.outline, 2, 0.45)}
    <Shaded shape={rrect(78, 84, 60, 40, 5)} tone={T.cream} />
    {line("M98 88 V120 M118 88 V120 M82 98 H134 M82 110 H134", T.cocoa_brown.outline, 2, 0.6)}
    {line("M84 92 L90 91 L94 93 M102 91 L108 92 L113 90 M122 92 L127 91 L131 93", T.cocoa_brown.outline, 1.6, 0.9)}
    <Shaded shape={rrect(138, 54, 18, 18, 6)} tone={T.honey_yellow} />
    <Shaded shape={rrect(138, 162, 18, 18, 6)} tone={T.honey_yellow} />
    <Shaded shape={rrect(38, 54, 18, 18, 6)} tone={T.honey_yellow} />
    <Shaded shape={rrect(38, 162, 18, 18, 6)} tone={T.honey_yellow} />
  </g>,

  // Small brass hand bell (ART BRIEF, redrawn 2026-12-20; the story's name is chime): curved wooden handle, dome with a flared lip, loose screw plate, dull gold with dark tarnish.
  chime: () => <g>
    <Ink d="M100 86 C98 58 106 40 132 35" tone={T.cocoa_brown} w={14} />
    <Shaded shape={ell(135, 34, 11, 9)} tone={T.cocoa_brown} />
    <Shaded shape={path(BELL, [38, 78, 124, 100])} tone={T.honey_yellow} />
    <clipPath id="chimeclip"><path d={BELL} /></clipPath>
    <g clipPath="url(#chimeclip)">
      <ellipse cx={122} cy={146} rx={20} ry={30} fill={T.cocoa_brown.base} opacity={0.3} />
      <ellipse cx={78} cy={170} rx={22} ry={9} fill={T.cocoa_brown.base} opacity={0.28} />
      <ellipse cx={112} cy={96} rx={9} ry={7} fill={T.cocoa_brown.base} opacity={0.25} />
    </g>
    {line("M68 148 C68 114 80 94 94 88", "#ffffff", 5, 0.5)}
    <Shaded shape={rrect(34, 168, 132, 14, 7)} tone={T.honey_yellow} light={false} />
    <g transform="rotate(-11 100 82)">
      <Shaded shape={rrect(80, 75, 40, 14, 4)} tone={T.silver} />
      <Shaded shape={ell(90, 82, 3.4, 3.4)} tone={T.charcoal} light={false} shadow={false} />
      <Shaded shape={ell(112, 82, 3.4, 3.4)} tone={T.charcoal} light={false} shadow={false} />
    </g>
    <Shaded shape={ell(124, 99, 3.6, 3.6)} tone={T.charcoal} light={false} shadow={false} />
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

  // Thick braided tan rope (ART BRIEF, redrawn 2026-12-20): coiled loops, braid ticks, loose fibres, one end sliced clean and flat (cream face), the other knotted to a bent iron hook.
  rope: () => <g>
    <Ink d="M38 160 A62 18 0 1 1 162 160 A62 18 0 1 1 38 160" tone={T.caramel} w={15} />
    <Ink d="M46 144 A54 16 0 1 1 154 144 A54 16 0 1 1 46 144" tone={T.caramel} w={15} />
    <Ink d="M56 128 A44 14 0 1 1 144 128 A44 14 0 1 1 56 128" tone={T.caramel} w={15} />
    {line("M38 160 A62 18 0 1 1 162 160 A62 18 0 1 1 38 160", T.cocoa_brown.base, 3, 0.55, "2.5 9")}
    {line("M46 144 A54 16 0 1 1 154 144 A54 16 0 1 1 46 144", T.cocoa_brown.base, 3, 0.55, "2.5 9")}
    {line("M56 128 A44 14 0 1 1 144 128 A44 14 0 1 1 56 128", T.cocoa_brown.base, 3, 0.55, "2.5 9")}
    {line("M70 112 L66 105 M121 111 L125 104 M30 148 L24 144 M160 150 L166 146", T.caramel.shadow, 2.6, 0.95)}
    <Ink d="M38 160 C24 164 20 176 32 181" tone={T.caramel} w={14} />
    <Shaded shape={ell(32, 181, 6, 8)} tone={T.cream} light={false} shadow={false} />
    <Ink d="M144 128 C158 126 168 134 166 152" tone={T.caramel} w={13} />
    <Shaded shape={ell(166, 154, 10, 8)} tone={T.cocoa_brown} />
    {line("M156 154 H176 M157 150 L175 158", T.caramel.base, 2.4, 0.9)}
    <Ink d="M166 160 L166 170 C166 184 148 184 150 170" tone={T.charcoal} w={8} />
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

  // --- season 2 props (2026-12-20, drawn blind from the ART BRIEF; the creator looks in the art gallery) ---
  // Squat glass jar of amber honey, one hand tall: dark cork lid, a cream price label, a glass glint.
  jar: () => <g>
    <Shaded shape={rrect(40, 82, 120, 102, 30)} tone={T.honey_yellow} />
    <Shaded shape={rrect(52, 66, 96, 22, 8)} tone={T.cocoa_brown} />
    <Shaded shape={rrect(66, 54, 68, 18, 8)} tone={T.cocoa_brown} light={false} />
    <Shaded shape={rrect(66, 112, 68, 42, 6)} tone={T.cream} light={false} />
    {line("M76 124 H108 M76 134 H124 M76 144 H96", T.cocoa_brown.base, 3, 0.7)}
    <Shaded shape={ell(118, 144, 6, 6)} tone={T.rose_red} light={false} shadow={false} />
    {line("M54 112 C52 130 52 148 58 164", "#ffffff", 6, 0.6)}
    {line("M146 98 C150 106 150 114 148 122", "#ffffff", 4, 0.45)}
  </g>,

  // One thin shiny gold cord as long as a leg, lying in loose curves: a frayed loose end (left) and a neat tied loop (right).
  thread: () => <g>
    <Ink d="M30 172 C60 128 92 188 126 142 C146 114 164 126 172 96" tone={T.honey_yellow} w={7} />
    {line("M30 172 C60 128 92 188 126 142 C146 114 164 126 172 96", "#ffffff", 2, 0.55)}
    {line("M30 172 L20 170 M30 172 L22 180 M30 172 L26 184 M30 172 L16 176", T.honey_yellow.base, 2.4, 0.95)}
    <Ink d={circle(172, 88, 9)} tone={T.honey_yellow} w={5} />
  </g>,

  // Round cream clay bowl, two hands wide, warm steam curling off it.
  bowl: () => <g>
    {line("M84 98 C74 84 94 76 84 60 C80 52 86 46 90 42", "#ffffff", 6, 0.75)}
    {line("M112 94 C102 80 122 72 112 56 C108 48 114 42 118 38", "#ffffff", 6, 0.6)}
    <Shaded shape={path("M30 120 Q30 184 100 184 Q170 184 170 120 Z", [30, 120, 140, 64])} tone={T.cream} />
    <Shaded shape={ell(100, 120, 70, 15)} tone={T.cream} />
    <Shaded shape={ell(100, 121, 58, 10)} tone={T.honey_yellow} light={false} shadow={false} />
    <path d="M36 140 Q100 158 164 140" fill="none" stroke={T.caramel.base} strokeWidth={6} strokeLinecap="round" opacity={0.8} />
    <Shaded shape={rrect(70, 178, 60, 8, 4)} tone={T.cream} light={false} shadow={false} />
  </g>,

  // Low honey-colored wooden chair, worn seat, one front leg a little shorter than the other.
  chair: () => <g>
    <Shaded shape={rrect(50, 134, 14, 50, 4)} tone={T.caramel} />
    <Shaded shape={rrect(136, 134, 14, 44, 4)} tone={T.caramel} />
    <Shaded shape={rrect(50, 46, 13, 92, 4)} tone={T.caramel} />
    <Shaded shape={rrect(137, 46, 13, 92, 4)} tone={T.caramel} />
    <Shaded shape={rrect(50, 56, 100, 14, 4)} tone={T.caramel} light={false} />
    <Shaded shape={rrect(50, 80, 100, 10, 4)} tone={T.caramel} light={false} />
    <Shaded shape={rrect(40, 116, 120, 22, 8)} tone={T.honey_yellow} />
    {line("M62 126 H96 M112 128 H140", T.caramel.base, 3, 0.55)}
  </g>,

  // Big brass lever on a plate with a black knob, as tall as a bunny's arm; the lever is up (not pulled yet).
  switch: () => <g>
    <Shaded shape={rrect(46, 112, 108, 72, 12)} tone={T.honey_yellow} />
    <Shaded shape={rrect(90, 122, 20, 52, 9)} tone={T.charcoal} light={false} />
    <g transform="rotate(-12 100 150)">
      <Ink d="M100 150 L100 54" tone={T.honey_yellow} w={12} />
      <Shaded shape={ell(100, 42, 17, 17)} tone={T.charcoal} />
    </g>
    <Shaded shape={ell(56, 122, 4.5, 4.5)} tone={T.silver} light={false} shadow={false} />
    <Shaded shape={ell(144, 122, 4.5, 4.5)} tone={T.silver} light={false} shadow={false} />
    <Shaded shape={ell(56, 174, 4.5, 4.5)} tone={T.silver} light={false} shadow={false} />
    <Shaded shape={ell(144, 174, 4.5, 4.5)} tone={T.silver} light={false} shadow={false} />
  </g>,

  // Stubby twig broom, half a bunny tall: bound straw head, handle wrapped in cloth.
  broom: () => <g>
    <Ink d="M96 120 L116 18" tone={T.caramel} w={9} />
    <Ink d="M110 46 L113 64" tone={T.bubblegum_pink} w={11} />
    <Ink d="M105 82 L108 98" tone={T.bubblegum_pink} w={11} />
    <Shaded shape={path("M62 116 L134 116 L156 184 L44 184 Z", [44, 116, 112, 68])} tone={T.honey_yellow} />
    {line("M76 126 L66 182 M92 126 L88 182 M108 126 L110 182 M124 126 L132 182", T.caramel.base, 3, 0.7)}
    <Shaded shape={rrect(62, 108, 74, 16, 6)} tone={T.cocoa_brown} />
  </g>,

  // Chunky ink stamp, small as a fist: wooden handle and knob, wide base, a wet black pad.
  stamp: () => <g>
    <Shaded shape={rrect(82, 30, 36, 56, 12)} tone={T.cocoa_brown} />
    <Shaded shape={ell(100, 30, 26, 14)} tone={T.cocoa_brown} />
    <Shaded shape={rrect(52, 84, 96, 44, 10)} tone={T.caramel} />
    <Shaded shape={rrect(46, 128, 108, 56, 12)} tone={T.charcoal} />
    {line("M58 142 H108", "#ffffff", 4, 0.35)}
    <Shaded shape={ell(166, 150, 6, 6)} tone={T.charcoal} light={false} shadow={false} />
    <Shaded shape={ell(174, 134, 4, 4)} tone={T.charcoal} light={false} shadow={false} />
  </g>,
};

/** One item drawn in a size x size box (art is 200x200, floor at 184/200 of the height). Unknown names draw nothing (the renderer then falls back to a chip). */
export const Item: React.FC<{ name: string; size?: number }> = ({ name, size = 200 }) => {
  const draw = (ART as Record<string, (() => React.ReactElement) | undefined>)[name];
  if (!draw) return null;
  return <svg viewBox="0 0 200 200" width={size} height={size} style={{ overflow: "visible" }}>{draw()}</svg>;
};
export const ITEM_FLOOR = 184 / 200; // fraction of the box height where the floor line is
