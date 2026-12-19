import * as React from "react";
import { INK, tone } from "../palette";
import type { ColorName } from "../types";
import { Shaded, ell, rrect } from "../shade";
import type { SpeciesDef } from "./species";
import { IMPLEMENTED_ACCESSORIES } from "../implemented";
import { HeldArt } from "../held";
export { IMPLEMENTED_ACCESSORIES };

// v0 accessories (all other menu names render nothing). Add more here; list them in IMPLEMENTED_ACCESSORIES.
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
    {[l, r].map((p, i) => <circle key={i} cx={p[0] + 1.5} cy={p[1] + 3.5} r={36} fill="none" stroke="#1F1418" strokeWidth={7} />)}
    <circle cx={l[0]} cy={l[1]} r={36} fill="#fff" fillOpacity={0.22} stroke={INK} strokeWidth={6} />
    <circle cx={r[0]} cy={r[1]} r={36} fill="#fff" fillOpacity={0.22} stroke={INK} strokeWidth={6} />
    <line x1={l[0] + 36} y1={l[1] - 2} x2={r[0] - 36} y2={r[1] - 2} stroke={INK} strokeWidth={6} strokeLinecap="round" />
    {[l, r].map((p, i) => <path key={i} d={`M ${p[0] - 33} ${p[1] - 12} A 35 35 0 0 1 ${p[0] - 10} ${p[1] - 34}`} stroke="#8E7480" strokeWidth={2.5} strokeLinecap="round" fill="none" />)}
    <path d={`M ${l[0] - 14} ${l[1] - 20} Q ${l[0] - 4} ${l[1] - 26} ${l[0] + 6} ${l[1] - 22}`} stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.8} />
  </g>;
};

// Something the character holds. Drawn behind the right hand, inside the hand's group, so it moves with the hand.
const CARROT = "M 0 -52 C 22 -52 26 -30 20 -10 C 14 20 6 48 0 58 C -6 48 -14 20 -20 -10 C -26 -30 -22 -52 0 -52 Z";
export const HeldItem = ({ name }: { name?: string }): React.ReactElement | null => {
  if (!name) return null;
  if (name === "carrot") return <g transform="translate(270 366) rotate(28)">
    {[[-14, -35], [14, 35], [0, 0]].map(([x, a]) => <g key={x} transform={`rotate(${a} ${x} -68)`}><Shaded shape={ell(x, -70, 10, 24)} tone={tone("leaf_green")} /></g>)}
    <Shaded shape={{ k: "path", d: CARROT, box: [-24, -52, 48, 110] }} tone={tone("sunset_orange")} />
  </g>;
  const art = HeldArt({ name });
  if (art) return art;
  // no art yet: placeholder block (the BUILD LIST names what it should be)
  return <g transform="translate(276 352) rotate(20)"><Shaded shape={rrect(-28, -34, 56, 68, 16)} tone={tone("lavender")} /></g>;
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
