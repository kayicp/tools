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
  ledger: "translate(268 364) rotate(14)",
};

const ART: Record<string, () => React.ReactElement> = {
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
  // Fat accounting book, held by its spine: brown cover, caramel spine, cream label with ruled lines, red ribbon hanging below.
  ledger: () => <g>
    <Shaded shape={rrect(-6, -74, 68, 90, 8)} tone={T.cocoa_brown} />
    <Shaded shape={rrect(-6, -74, 14, 90, 6)} tone={T.caramel} />
    <Shaded shape={rrect(14, -60, 38, 26, 4)} tone={T.cream} />
    <path d="M20 -52 H46 M20 -43 H38" fill="none" stroke={T.cocoa_brown.outline} strokeWidth={3} strokeLinecap="round" />
    <Shaded shape={rrect(40, 10, 9, 24, 3)} tone={T.rose_red} />
  </g>,
};

/** Drawn behind the hand. Unknown names draw nothing (HeldItem then keeps its placeholder). */
export const HeldArt = ({ name }: { name: string }): React.ReactElement | null => {
  const draw = ART[name];
  return draw ? <g transform={PLACE[name]}>{draw()}</g> : null;
};
