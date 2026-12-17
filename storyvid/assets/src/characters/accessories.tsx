import * as React from "react";
import { INK, tone } from "../palette";
import type { ColorName, Slot } from "../types";
import { Shaded, ell, rrect } from "../shade";
import type { SpeciesDef } from "./species";

// v0 accessories (all other menu names render nothing). Add more here; list them in IMPLEMENTED_ACCESSORIES.
export const IMPLEMENTED_ACCESSORIES: Record<Slot, string[]> = {
  head: ["bow_red", "bow_blue"], face: ["glasses_round"], neck: ["scarf_red", "scarf_blue"], body: [], back: [],
};
const COLOR_OF: Record<string, ColorName> = { red: "rose_red", blue: "ocean_blue" };
const colorFrom = (name: string): ColorName => COLOR_OF[name.split("_")[1]] ?? "rose_red";

export const HeadAccessory = ({ name, def }: { name?: string; def: SpeciesDef }): React.ReactElement | null => {
  if (!name || !name.startsWith("bow_") || !IMPLEMENTED_ACCESSORIES.head.includes(name)) return null;
  const t = tone(colorFrom(name)); const [hx, hy] = def.headTop;
  return <g>
    <g transform={`rotate(-20 ${hx} ${hy})`}><Shaded shape={ell(hx - 21, hy, 22, 14)} tone={t} sw={4} /></g>
    <g transform={`rotate(20 ${hx} ${hy})`}><Shaded shape={ell(hx + 21, hy, 22, 14)} tone={t} sw={4} /></g>
    <Shaded shape={ell(hx, hy, 10, 10)} tone={t} sw={4} />
  </g>;
};

export const FaceAccessory = ({ name, def }: { name?: string; def: SpeciesDef }): React.ReactElement | null => {
  if (name !== "glasses_round") return null;
  const [l, r] = [def.face.eyeL, def.face.eyeR];
  return <g>
    <circle cx={l[0]} cy={l[1]} r={36} fill="#fff" fillOpacity={0.22} stroke={INK} strokeWidth={6} />
    <circle cx={r[0]} cy={r[1]} r={36} fill="#fff" fillOpacity={0.22} stroke={INK} strokeWidth={6} />
    <line x1={l[0] + 36} y1={l[1] - 2} x2={r[0] - 36} y2={r[1] - 2} stroke={INK} strokeWidth={6} strokeLinecap="round" />
    <path d={`M ${l[0] - 14} ${l[1] - 20} Q ${l[0] - 4} ${l[1] - 26} ${l[0] + 6} ${l[1] - 22}`} stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.8} />
  </g>;
};

// scarf is drawn in two parts: the band sits under the head, the hanging end in front of the body
export const ScarfBand = ({ name, def }: { name?: string; def: SpeciesDef }): React.ReactElement | null => {
  if (!name || !name.startsWith("scarf_") || !IMPLEMENTED_ACCESSORIES.neck.includes(name)) return null;
  return <Shaded shape={ell(def.neck[0], def.neck[1] + 8, 64, 20)} tone={tone(colorFrom(name))} sw={4} />;
};
export const ScarfEnd = ({ name, def }: { name?: string; def: SpeciesDef }): React.ReactElement | null => {
  if (!name || !name.startsWith("scarf_") || !IMPLEMENTED_ACCESSORIES.neck.includes(name)) return null;
  const [nx, ny] = def.neck;
  return <g transform={`rotate(-8 ${nx + 35} ${ny + 8})`}><Shaded shape={rrect(nx + 20, ny + 8, 30, 64, 13)} tone={tone(colorFrom(name))} sw={4} /></g>;
};
