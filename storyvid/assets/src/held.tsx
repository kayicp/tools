// Held-slot items (series JSON accessories.held): drawn in the character's own coordinates, so they move with the hand.
// Local origin = where the hand grips; PLACE translates + rotates the group to the hand. Pure: no hooks, timers or random.
// The carrot keeps its own drawing in characters/accessories.tsx (HeldItem). Add a name here AND to IMPLEMENTED_HELD in implemented.ts.
import * as React from "react";
import { PALETTE } from "./palette";
import { Shaded, Ink, ell, rrect } from "./shade";

const T = PALETTE;
const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} A${r} ${r} 0 1 1 ${cx + r} ${cy} A${r} ${r} 0 1 1 ${cx - r} ${cy}`;

const PLACE: Record<string, string> = {
  watering_can: "translate(272 362) rotate(8)",
  magnifier: "translate(270 366) rotate(26)",
  scroll: "translate(272 360) rotate(20)",
  // tools that show only while their motion runs (app/src/Episode.tsx TOOLS)
  tool_spoon: "translate(262 398) rotate(12)", tool_broom: "translate(262 398) rotate(-24)", tool_sponge: "translate(268 404)",
  tool_brush: "translate(262 398) rotate(32)", tool_hammer: "translate(262 398) rotate(24)",
};

const ART: Record<string, () => React.ReactElement> = {
  tool_spoon: () => <g>
    <Ink d="M0 -44 L0 52" tone={T.caramel} w={13} />
    <Shaded shape={ell(0, 62, 20, 26)} tone={T.caramel} />
  </g>,
  tool_broom: () => <g>
    <Ink d="M0 -70 L0 60" tone={T.cocoa_brown} w={12} />
    <Shaded shape={{ k: "path", d: "M-22 52 L22 52 L42 108 L-42 108 Z", box: [-42, 52, 84, 56] }} tone={T.honey_yellow} />
    <Shaded shape={rrect(-24, 46, 48, 14, 6)} tone={T.rose_red} light={false} />
  </g>,
  tool_sponge: () => <g>
    <Shaded shape={rrect(-10, -18, 56, 36, 12)} tone={T.honey_yellow} />
    {[[54, -24, 9], [62, 0, 6], [42, -36, 6]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" stroke={T.sky_blue.outline} strokeWidth={3} />)}
  </g>,
  tool_brush: () => <g>
    <Ink d="M0 -46 L0 30" tone={T.sky_blue} w={11} />
    <Shaded shape={{ k: "path", d: "M-12 30 L12 30 Q14 54 0 66 Q-14 54 -12 30 Z", box: [-14, 30, 28, 36] }} tone={T.rose_red} />
  </g>,
  tool_hammer: () => <g>
    <Ink d="M0 30 L0 -46" tone={T.cocoa_brown} w={12} />
    <Shaded shape={rrect(-30, -70, 60, 32, 8)} tone={T.silver} />
  </g>,
  watering_can: () => <g>
    <Ink d="M14 -30 C-34 -42 -36 28 14 22" tone={T.ocean_blue} w={10} />
    <Ink d="M64 6 L104 -26" tone={T.sky_blue} w={13} />
    <g transform="rotate(-40 108 -30)"><Shaded shape={ell(108, -30, 10, 17)} tone={T.silver} /></g>
    <Shaded shape={rrect(6, -34, 64, 60, 16)} tone={T.sky_blue} />
    <Shaded shape={rrect(4, -14, 68, 12, 6)} tone={T.ocean_blue} light={false} />
  </g>,
  magnifier: () => <g>
    <Ink d="M-8 36 L18 -8" tone={T.cocoa_brown} w={15} />
    <Shaded shape={ell(36, -42, 26, 26)} tone={T.sky_blue} />
    <Ink d={circle(36, -42, 26)} tone={T.silver} w={9} />
    <path d="M22 -50 Q26 -60 36 -62" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.85} />
  </g>,
  scroll: () => <g>
    <Shaded shape={rrect(-20, -52, 40, 104, 14)} tone={T.cream} />
    <Shaded shape={ell(0, -52, 20, 8)} tone={T.caramel} light={false} />
    <path d="M-9 -52 Q0 -45 9 -52" fill="none" stroke={T.caramel.outline} strokeWidth={3} strokeLinecap="round" />
    <Shaded shape={ell(0, 52, 20, 8)} tone={T.caramel} light={false} />
    <Shaded shape={rrect(-22, -8, 44, 14, 6)} tone={T.rose_red} />
  </g>,
};

/** Drawn behind the hand. Unknown names draw nothing (HeldItem then keeps its placeholder). */
export const HeldArt = ({ name }: { name: string }): React.ReactElement | null => {
  const draw = ART[name];
  // the chore tools are drawn 1.45x: at hand size they could not be made out on a phone
  return draw ? <g transform={name.startsWith("tool_") ? `${PLACE[name]} scale(1.45)` : PLACE[name]}>{draw()}</g> : null;
};
