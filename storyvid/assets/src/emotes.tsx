// Emotes (SPEC/02): little symbols above a character's head. Same candy layering as everything else (rim shadow, base, highlight).
// Pure functions of props (Remotion renders frames out of order): no hooks, timers, random. `p` = 0..1 progress through the emote's life.
import * as React from "react";
import { PALETTE } from "./palette";
import { Shaded, Ink, ell, rrect } from "./shade";
import type { ShapeSpec } from "./shade";

import { EMOTE_NAMES } from "./implemented";
export { EMOTE_NAMES, IMPLEMENTED_EMOTES } from "./implemented";
export type EmoteName = (typeof EMOTE_NAMES)[number];

const path = (d: string, box: [number, number, number, number]): ShapeSpec => ({ k: "path", d, box });
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const back = (x: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }; // overshoot ease-out

const star = (cx: number, cy: number, R: number, r: number, n = 5) =>
  Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / n, k = i % 2 ? r : R; return `${i ? "L" : "M"}${(cx + Math.cos(a) * k).toFixed(1)} ${(cy + Math.sin(a) * k).toFixed(1)}`; }).join(" ") + " Z";
const at = (x: number, y: number, s: number, rot = 0) => `translate(${x} ${y}) rotate(${rot}) scale(${s}) translate(-100 -100)`;

const T = PALETTE;
const SPARKLE = path("M100 15 L118 82 L185 100 L118 118 L100 185 L82 118 L15 100 L82 82 Z", [15, 15, 170, 170]);

/** The art of one emote in a 200x200 box. `p` drives the little motion each one has. */
function art(name: EmoteName, p: number): React.ReactElement {
  const wob = Math.sin(p * Math.PI * 4);
  switch (name) {
    case "exclaim":
      return <g transform={`rotate(${wob * 4} 100 100)`}>
        <Shaded shape={path("M68 18 Q100 6 132 18 L119 118 Q100 128 81 118 Z", [68, 8, 64, 120])} tone={T.rose_red} />
        <Shaded shape={ell(100, 160, 19, 19)} tone={T.rose_red} />
      </g>;
    case "question":
      return <g transform={`rotate(${wob * 5} 100 110)`}>
        <Ink d="M62 66 C60 24 140 22 140 66 C140 98 100 98 100 130" tone={T.ocean_blue} w={28} />
        <Shaded shape={ell(100, 168, 17, 17)} tone={T.ocean_blue} />
      </g>;
    case "heart": {
      const s = 1 + 0.07 * Math.sin(p * Math.PI * 6);
      return <g transform={at(100, 100, s)}>
        <Shaded shape={path("M100 172 C14 112 24 36 68 36 C88 36 100 52 100 60 C100 52 112 36 132 36 C176 36 186 112 100 172 Z", [24, 34, 162, 138])} tone={T.bubblegum_pink} />
      </g>;
    }
    case "sweat_drop":
      return <g transform={`translate(0 ${p * 18})`}>
        <Shaded shape={path("M100 20 C100 20 52 84 52 122 C52 150 73 170 100 170 C127 170 148 150 148 122 C148 84 100 20 100 20 Z", [52, 20, 96, 150])} tone={T.sky_blue} />
      </g>;
    case "anger_mark": {
      const s = 1 + 0.08 * Math.sin(p * Math.PI * 8);
      return <g transform={at(100, 100, s, wob * 3)}>
        <Ink d="M42 78 C42 58 58 44 78 42" tone={T.rose_red} w={17} />
        <Ink d="M122 42 C142 44 158 58 158 78" tone={T.rose_red} w={17} />
        <Ink d="M42 122 C42 142 58 156 78 158" tone={T.rose_red} w={17} />
        <Ink d="M158 122 C158 142 142 156 122 158" tone={T.rose_red} w={17} />
      </g>;
    }
    case "sparkle": {
      const tw = (ph: number) => 0.75 + 0.25 * Math.sin(p * Math.PI * 6 + ph);
      return <g>
        <g transform={at(100, 108, 0.8 * tw(0), p * 40)}><Shaded shape={SPARKLE} tone={T.honey_yellow} /></g>
        <g transform={at(164, 44, 0.36 * tw(2), -p * 50)}><Shaded shape={SPARKLE} tone={T.honey_yellow} /></g>
        <g transform={at(40, 158, 0.28 * tw(4), p * 60)}><Shaded shape={SPARKLE} tone={T.honey_yellow} /></g>
      </g>;
    }
    case "zzz": {
      const z = (x: number, y: number, s: number, born: number) => {
        const k = back(clamp01((p - born) / 0.18)), fl = p * 22;
        return p < born ? null : <g transform={`translate(${x} ${y - fl}) scale(${s * k})`}><Ink d="M-22 -22 L22 -22 L-22 22 L22 22" tone={T.lavender} w={13} /></g>;
      };
      return <g>{z(44, 160, 0.8, 0)}{z(96, 108, 1.1, 0.15)}{z(152, 48, 1.45, 0.3)}</g>;
    }
    case "idea_bulb": {
      const glow = 0.55 + 0.45 * Math.sin(p * Math.PI * 6);
      return <g>
        {[-60, -30, 0, 30, 60].map(a => <g key={a} transform={`rotate(${a} 100 88)`} opacity={glow}><Ink d="M100 22 L100 8" tone={T.honey_yellow} w={9} /></g>)}
        <Shaded shape={rrect(80, 132, 40, 30, 9)} tone={T.silver} />
        <Shaded shape={path("M100 36 C140 36 158 66 150 98 C146 114 128 120 126 138 L74 138 C72 120 54 114 50 98 C42 66 60 36 100 36 Z", [46, 36, 108, 102])} tone={T.honey_yellow} />
        <Ink d="M84 158 L116 158" tone={T.silver} w={8} />
      </g>;
    }
    case "music_note": {
      const sw = Math.sin(p * Math.PI * 4) * 6;
      return <g transform={`rotate(${sw} 100 150)`}>
        <Shaded shape={rrect(116, 34, 13, 116, 5)} tone={T.ocean_blue} />
        <Shaded shape={path("M129 34 C158 52 176 66 170 104 C164 84 148 80 129 82 Z", [129, 34, 47, 70])} tone={T.ocean_blue} />
        <g transform="rotate(-22 98 152)"><Shaded shape={ell(98, 152, 33, 23)} tone={T.ocean_blue} /></g>
      </g>;
    }
    // seeing_double: two tiny identical little heads side by side ("there are two of me / of it"). They blink together once in the middle of the emote.
    case "seeing_double": {
      const blink = Math.abs(p - 0.5) < 0.05 ? 0.15 : 1;
      const head = (cx: number) => <g key={cx}>
        <Shaded shape={ell(cx - 11, 52, 9, 24)} tone={T.snow_white} />
        <Shaded shape={ell(cx + 11, 52, 9, 24)} tone={T.snow_white} />
        <Shaded shape={ell(cx, 112, 38, 34)} tone={T.snow_white} />
        <ellipse cx={cx - 13} cy={108} rx={5} ry={7 * blink} fill={T.charcoal.outline} />
        <ellipse cx={cx + 13} cy={108} rx={5} ry={7 * blink} fill={T.charcoal.outline} />
        <ellipse cx={cx} cy={122} rx={4} ry={3} fill={T.bubblegum_pink.base} />
      </g>;
      return <g>{head(56)}{head(144)}</g>;
    }
    // broken_cord: a short gold cord that breaks in the middle: two curled ends fly apart, a spark of fibres between them ("a bond, a promise, a rule just broke").
    case "broken_cord": {
      const k = clamp01(p / 0.4), gap = 8 + 16 * k;
      return <g>
        <Ink d={`M24 130 C48 120 70 150 ${100 - gap} 106 C ${100 - gap - 6} 94 ${100 - gap - 22} 90 ${100 - gap - 24} 74`} tone={T.honey_yellow} w={14} />
        <Ink d={`M176 70 C152 80 130 50 ${100 + gap} 94 C ${100 + gap + 6} 106 ${100 + gap + 22} 110 ${100 + gap + 24} 126`} tone={T.honey_yellow} w={14} />
        {[-1, 0, 1].map(i => <path key={i} d={`M100 ${100 + i * 12} l${i * 7} ${-12 - 4 * i}`} stroke={T.honey_yellow.base} strokeWidth={4} strokeLinecap="round" opacity={1 - k * 0.6} />)}
      </g>;
    }
    case "dots": {
      const dot = (x: number, i: number) => <ellipse key={i} cx={x} cy={96 - 9 * Math.max(0, Math.sin(p * Math.PI * 4 - i * 1.2))} rx={13} ry={13} fill={T.charcoal.base} />;
      return <g>
        <Shaded shape={path("M52 150 L40 178 L82 152 Z", [40, 150, 42, 28])} tone={T.snow_white} />
        <Shaded shape={rrect(14, 52, 172, 104, 52)} tone={T.snow_white} />
        {[56, 100, 144].map(dot)}
      </g>;
    }
    case "star_eyes": {
      const s = 1 + 0.12 * Math.sin(p * Math.PI * 6);
      return <g>
        <g transform={at(52, 104, 0.78 * s, -8)}><Shaded shape={path(star(100, 100, 60, 27), [40, 40, 120, 114])} tone={T.honey_yellow} /></g>
        <g transform={at(148, 104, 0.78 * s, 8)}><Shaded shape={path(star(100, 100, 60, 27), [40, 40, 120, 114])} tone={T.honey_yellow} /></g>
      </g>;
    }
    case "skull_dramatic": {
      const sh = Math.sin(p * Math.PI * 14) * 2.5;
      return <g transform={`translate(${sh} 0)`}>
        <Shaded shape={rrect(70, 122, 60, 46, 14)} tone={T.snow_white} />
        <Shaded shape={ell(100, 90, 62, 58)} tone={T.snow_white} />
        <ellipse cx={77} cy={92} rx={15} ry={19} fill={T.charcoal.outline} />
        <ellipse cx={123} cy={92} rx={15} ry={19} fill={T.charcoal.outline} />
        <path d="M100 112 L92 130 L108 130 Z" fill={T.charcoal.outline} />
        {[84, 100, 116].map(x => <path key={x} d={`M${x} 140 L${x} 164`} stroke={T.charcoal.base} strokeWidth={4} strokeLinecap="round" />)}
      </g>;
    }
  }
}

/** One emote, `size` px square. p = 0..1 through its life: pops in with overshoot (first 15%), shrinks away (last 15%). Anchor: the box centre. */
export const Emote: React.FC<{ name: string; p: number; size?: number }> = ({ name, p, size = 200 }) => {
  if (!(EMOTE_NAMES as readonly string[]).includes(name)) return null;
  const q = clamp01(p), pop = back(clamp01(q / 0.15)), out = 1 - clamp01((q - 0.85) / 0.15), s = pop * out, bob = Math.sin(q * Math.PI * 3) * 5;
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" style={{ overflow: "visible", display: "block" }}>
      <g transform={`translate(100 ${100 + bob}) scale(${s}) translate(-100 -100)`}>{art(name as EmoteName, q)}</g>
    </svg>
  );
};
