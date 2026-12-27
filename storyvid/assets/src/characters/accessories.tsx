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
  if (!name || !IMPLEMENTED_ACCESSORIES.head.includes(name)) return null;
  const [hx, hy] = def.headTop;
  // season 1 hats (drawn blind 2026-12-20; head ellipse is 200,238 / 134x112, so the head top is about y=128): the brim sits a little INTO the head
  if (name === "top_hat") { const cx = hx - 22, by = hy + 6; return <g>
    <Shaded shape={ell(cx, by, 86, 20)} tone={tone("charcoal")} sw={4} />
    <Shaded shape={rrect(cx - 54, by - 100, 108, 100, 12)} tone={tone("charcoal")} sw={4} />
    <Shaded shape={rrect(cx - 54, by - 30, 108, 26, 4)} tone={tone("honey_yellow")} sw={4} light={false} />
  </g>; }
  if (name === "sun_hat") { const cx = hx - 26, by = hy + 8; return <g>
    <Shaded shape={ell(cx, by, 128, 28)} tone={tone("honey_yellow")} sw={4} />
    <path d={`M${cx - 96} ${by + 4} Q${cx} ${by + 22} ${cx + 96} ${by + 4}`} fill="none" stroke={tone("caramel").base} strokeWidth={3} strokeLinecap="round" opacity={0.6} />
    <Shaded shape={{ k: "path", d: `M${cx - 62} ${by - 4} C${cx - 62} ${by - 74} ${cx + 62} ${by - 74} ${cx + 62} ${by - 4} Z`, box: [cx - 62, by - 56, 124, 52] }} tone={tone("honey_yellow")} sw={4} />
    <path d={`M${cx - 60} ${by - 14} Q${cx} ${by + 2} ${cx + 60} ${by - 14}`} fill="none" stroke={tone("rose_red").base} strokeWidth={13} strokeLinecap="round" />
  </g>; }
  // bandana = a kerchief: cloth that hugs the top of the head (ears stay behind it), a curved hem, dots, and a knot with two soft tails at the side
  if (name === "bandana") { const cx = hx - 36, red = tone("rose_red"), y = hy - 138; return <g transform={`translate(0 ${y})`}>
    <g transform={`rotate(-28 ${cx + 122} 182)`}><Shaded shape={{ k: "path", d: `M${cx + 120} 180 C${cx + 138} 164 ${cx + 166} 168 ${cx + 168} 182 C${cx + 156} 194 ${cx + 134} 194 ${cx + 120} 180 Z`, box: [cx + 120, 167, 48, 26] }} tone={red} /></g>
    <g transform={`rotate(48 ${cx + 122} 182)`}><Shaded shape={{ k: "path", d: `M${cx + 120} 180 C${cx + 136} 168 ${cx + 162} 170 ${cx + 164} 184 C${cx + 152} 196 ${cx + 134} 194 ${cx + 120} 180 Z`, box: [cx + 120, 169, 44, 25] }} tone={red} /></g>
    <Shaded shape={{ k: "path", d: `M${cx - 118} 184 C${cx - 108} 142 ${cx - 62} 119 ${cx} 119 C${cx + 62} 119 ${cx + 108} 142 ${cx + 122} 184 Q${cx} 146 ${cx - 118} 184 Z`, box: [cx - 118, 119, 240, 62] }} tone={red} />
    <path d={`M${cx - 104} 171 Q${cx} 139 ${cx + 106} 171`} fill="none" stroke="#fff3d6" strokeWidth={4} strokeLinecap="round" strokeDasharray="9 10" />
    {[[-52, 141], [-12, 148], [2, 129], [44, 142], [78, 154], [-82, 157]].map(([dx, dy]) => <circle key={dx} cx={cx + dx} cy={dy} r={5.5} fill="#fff3d6" />)}
    <Shaded shape={ell(cx + 122, 181, 13, 13)} tone={red} />
  </g>; }
  if (name === "crown") { const cx = hx - 22, by = hy + 14; return <g>
    <Shaded shape={{ k: "path", d: `M${cx - 58} ${by} L${cx - 66} ${by - 74} L${cx - 30} ${by - 40} L${cx} ${by - 86} L${cx + 30} ${by - 40} L${cx + 66} ${by - 74} L${cx + 58} ${by} Z`, box: [cx - 66, by - 86, 132, 86] }} tone={tone("honey_yellow")} sw={4} />
    <circle cx={cx} cy={by - 22} r={11} fill={tone("rose_red").base} stroke={INK} strokeWidth={3} />
  </g>; }
  if (name === "flower_crown") { const cx = hx - 30, by = hy + 26; return <g>
    <path d={`M${cx - 96} ${by + 20} Q${cx} ${by - 34} ${cx + 96} ${by + 20}`} fill="none" stroke={tone("leaf_green").shadow} strokeWidth={10} strokeLinecap="round" />
    {[[-86, 14, "rose_red"], [-44, -6, "snow_white"], [0, -14, "bubblegum_pink"], [44, -6, "honey_yellow"], [86, 14, "lavender"]].map(([dx, dy, c]) => <g key={dx}>
      {[0, 72, 144, 216, 288].map(a => <circle key={a} cx={cx + Number(dx) + 12 * Math.cos(a * Math.PI / 180)} cy={by + Number(dy) + 12 * Math.sin(a * Math.PI / 180)} r={10} fill={tone(c as ColorName).base} stroke={INK} strokeWidth={2} />)}
      <circle cx={cx + Number(dx)} cy={by + Number(dy)} r={8} fill={tone("caramel").base} />
    </g>)}
  </g>; }
  if (!name.startsWith("bow_")) return null;
  const t = tone(colorFrom(name));
  return <g>
    <g transform={`rotate(-20 ${hx} ${hy})`}><Shaded shape={ell(hx - 21, hy, 22, 14)} tone={t} sw={4} /></g>
    <g transform={`rotate(20 ${hx} ${hy})`}><Shaded shape={ell(hx + 21, hy, 22, 14)} tone={t} sw={4} /></g>
    <Shaded shape={ell(hx, hy, 10, 10)} tone={t} sw={4} />
  </g>;
};

// Season 1 body-slot art (drawn blind 2026-12-20). Body ellipse is 200,388 / 64x58 and narrows to about +-28 at y=440, so art stays inside it.
export const Necklace = ({ name, def }: { name?: string; def: SpeciesDef }): React.ReactElement | null => {
  if (name !== "necklace" || !IMPLEMENTED_ACCESSORIES.neck.includes(name)) return null;
  const [nx, ny] = def.neck; // drawn before the head, so the head hides the chain ends and only the hanging part shows
  return <g>
    <path d={`M${nx - 52} ${ny - 6} C${nx - 46} ${ny + 36} ${nx + 46} ${ny + 36} ${nx + 52} ${ny - 6}`} fill="none" stroke={tone("caramel").shadow} strokeWidth={8} strokeLinecap="round" transform="translate(1 2)" />
    <path d={`M${nx - 52} ${ny - 6} C${nx - 46} ${ny + 36} ${nx + 46} ${ny + 36} ${nx + 52} ${ny - 6}`} fill="none" stroke={tone("honey_yellow").base} strokeWidth={6} strokeLinecap="round" />
    <Shaded shape={ell(nx, ny + 30, 10, 12)} tone={tone("honey_yellow")} sw={3} />
    <Shaded shape={ell(nx, ny + 30, 5, 6.5)} tone={tone("caramel")} sw={2} light={false} shadow={false} />
  </g>;
};
export const Apron = ({ name }: { name?: string }): React.ReactElement | null => {
  if (name !== "apron" || !IMPLEMENTED_ACCESSORIES.body.includes(name)) return null;
  return <g>
    <Shaded shape={{ k: "path", d: "M178 346 L226 346 Q250 372 256 392 Q252 420 230 438 Q204 446 178 438 Q156 420 150 392 Q156 372 178 346 Z", box: [150, 346, 106, 100] }} tone={tone("sky_blue")} sw={4} />
    <Shaded shape={rrect(178, 402, 48, 24, 7)} tone={tone("snow_white")} sw={3} light={false} />
  </g>;
};
// Season 2 (2026-12-20, drawn blind): the cape hangs BEHIND the body (CapeBack, drawn before the body) and is held by a clasp at the neck (CapeClasp, drawn in front). A bowtie sits at the neck in front of the clasp.
export const CapeBack = ({ name }: { name?: string }): React.ReactElement | null => {
  if (name !== "cape" || !IMPLEMENTED_ACCESSORIES.body.includes(name)) return null;
  return <g>
    <Shaded shape={{ k: "path", d: "M146 346 Q200 330 254 346 L292 452 Q272 462 250 450 Q226 466 200 454 Q174 466 150 450 Q128 462 108 452 Z", box: [108, 330, 184, 136] }} tone={tone("grape_purple")} sw={4} />
    <path d="M200 360 L200 448" stroke={tone("grape_purple").shadow} strokeWidth={4} opacity={0.5} strokeLinecap="round" />
  </g>;
};
export const CapeClasp = ({ name, def }: { name?: string; def: SpeciesDef }): React.ReactElement | null => {
  if (name !== "cape" || !IMPLEMENTED_ACCESSORIES.body.includes(name)) return null;
  const [nx, ny] = def.neck;
  return <g>
    <path d={`M${nx - 56} ${ny + 8} Q${nx} ${ny + 26} ${nx + 56} ${ny + 8}`} fill="none" stroke={tone("grape_purple").outline} strokeWidth={12} strokeLinecap="round" />
    <path d={`M${nx - 56} ${ny + 8} Q${nx} ${ny + 26} ${nx + 56} ${ny + 8}`} fill="none" stroke={tone("grape_purple").base} strokeWidth={8} strokeLinecap="round" />
    <Shaded shape={ell(nx, ny + 22, 9, 9)} tone={tone("honey_yellow")} sw={3} />
  </g>;
};
export const Bowtie = ({ name, def }: { name?: string; def: SpeciesDef }): React.ReactElement | null => {
  if (name !== "bowtie" || !IMPLEMENTED_ACCESSORIES.neck.includes(name)) return null;
  const [nx, ny] = def.neck, y = ny + 32, t = tone("rose_red"); // +32: below the chin (the head covered it at +20)
  return <g>
    <Shaded shape={{ k: "path", d: `M${nx - 3} ${y} L${nx - 40} ${y - 15} L${nx - 40} ${y + 17} Z`, box: [nx - 40, y - 15, 37, 32] }} tone={t} sw={3} />
    <Shaded shape={{ k: "path", d: `M${nx + 3} ${y} L${nx + 40} ${y - 15} L${nx + 40} ${y + 17} Z`, box: [nx + 3, y - 15, 37, 32] }} tone={t} sw={3} />
    <Shaded shape={ell(nx, y, 9, 11)} tone={t} sw={3} />
  </g>;
};
export const PackBack = ({ name }: { name?: string }): React.ReactElement | null => {
  if (name !== "backpack" || !IMPLEMENTED_ACCESSORIES.back.includes(name)) return null;
  return <g>
    <Shaded shape={rrect(122, 336, 156, 102, 28)} tone={tone("honey_yellow")} sw={4} />
    <Shaded shape={rrect(122, 336, 156, 30, 20)} tone={tone("caramel")} sw={4} light={false} />
  </g>;
};
export const PackStraps = ({ name }: { name?: string }): React.ReactElement | null => {
  if (name !== "backpack" || !IMPLEMENTED_ACCESSORIES.back.includes(name)) return null;
  return <g fill="none" strokeLinecap="round">
    {["M172 346 C156 376 158 404 170 428", "M232 346 C248 376 246 404 234 428"].map(d => <g key={d}>
      <path d={d} stroke={tone("caramel").outline} strokeWidth={15} />
      <path d={d} stroke={tone("caramel").base} strokeWidth={10} />
    </g>)}
  </g>;
};

export const FaceAccessory = ({ name, def }: { name?: string; def: SpeciesDef }): React.ReactElement | null => {
  if (name === "glasses_sun") { const [a, b] = [def.face.eyeL, def.face.eyeR]; return <g>
    {[a, b].map((p, i) => <g key={i}><circle cx={p[0]} cy={p[1]} r={36} fill="#2b2233" stroke={INK} strokeWidth={6} /><path d={`M ${p[0] - 20} ${p[1] - 8} L ${p[0] - 2} ${p[1] - 24}`} stroke="#fff" strokeWidth={6} strokeLinecap="round" opacity={0.7} /></g>)}
    <line x1={a[0] + 36} y1={a[1] - 2} x2={b[0] - 36} y2={b[1] - 2} stroke={INK} strokeWidth={6} strokeLinecap="round" />
  </g>; }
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
