import * as React from "react";
import { Shaded, ell, rrect, type ShapeSpec } from "../shade";
import type { Tone } from "../types";
import { INK, PALETTE, isDark, luminance } from "../palette";
import type { FaceAnchors } from "./faces";
import { IMPLEMENTED_SPECIES, type ImplementedSpecies } from "../implemented";

export type Ctx = { main: Tone; belly: Tone; accent: Tone };
export type Part = { pivot: [number, number]; base: number; node: (c: Ctx) => React.ReactNode };
export type SpeciesDef = {
  head: ShapeSpec; neck: [number, number]; face: FaceAnchors;
  headTop: [number, number];           // where head-top accessories (bows, hats) sit
  earL: Part; earR: Part; tail: Part;
  muzzle: (c: Ctx) => React.ReactNode; // muzzle + nose, drawn on the head
  buckTeeth?: boolean;                 // true = two front teeth on every mouth shape
  ownMuzzlePatch?: boolean;            // true = muzzle() draws its own light patch, so Character skips the dark-fur face patch
  faceMask?: boolean;                  // true = the eyes sit on a light mask: no cream eye halos, and hands/feet take the skin colour
};

export const BUNNY: SpeciesDef = {
  head: ell(200, 238, 134, 112), neck: [200, 345], headTop: [236, 138],
  face: { eyeL: [158, 252], eyeR: [262, 252], mouth: [214, 292], blushL: [116, 286], blushR: [304, 284] },
  earL: { pivot: [138, 140], base: -8, node: (c) => <g>
    <Shaded shape={ell(136, 88, 33, 56)} tone={c.main} />
    <Shaded shape={ell(137, 94, 16, 36)} tone={c.accent} /></g> },
  earR: { pivot: [268, 142], base: 8, node: (c) => <g>
    <Shaded shape={ell(268, 90, 33, 56)} tone={c.main} />
    <Shaded shape={ell(268, 96, 16, 36)} tone={c.accent} /></g> },
  tail: { pivot: [142, 430], base: 0, node: (c) => <Shaded shape={ell(132, 420, 25, 23)} tone={c.main} /> },
  // nose: a darker tone of the accent color so it never melts into the head
  muzzle: (c) => <Shaded shape={ell(214, 274, 10, 7.5)} tone={{ ...c.accent, base: c.accent.shadow, shadow: c.accent.outline, highlight: c.accent.base }} />,
};

// ---- RAT: the bunny's head, face and nose + wide side ears, short whiskers, long thin pink (accent) tail ----
const RAT_TAIL = "M 158 426 C 104 466 30 474 14 424 C 0 378 30 344 64 356 C 88 365 88 394 66 398";
const ratTail = (c: Ctx) => {   // long thin tail built from strokes with the same candy layers: shadow behind, base, highlight in front
  const t = c.accent, r = 5;
  const rim = isDark(t) ? t.outline : t.shadow;
  return <g fill="none" strokeLinecap="round">
    <path d={RAT_TAIL} stroke={rim} strokeWidth={2 * r + 5} transform="translate(1.5 3)" />
    <path d={RAT_TAIL} stroke={t.base} strokeWidth={2 * r + 1} />
    <path d={RAT_TAIL} stroke={t.highlight} strokeWidth={3} transform="translate(-1.5 -2)" opacity={0.9} />
  </g>;
};
const ratEar = (cx: number, cy: number, c: Ctx) => <g>
  <Shaded shape={ell(cx, cy, 55, 51)} tone={c.main} />
  <Shaded shape={ell(cx, cy + 3, 38, 35)} tone={c.accent} /></g>;
export const RAT: SpeciesDef = {
  head: BUNNY.head, neck: BUNNY.neck, headTop: BUNNY.headTop, face: BUNNY.face,
  earL: { pivot: [130, 175], base: -12, node: (c) => ratEar(92, 146, c) },
  earR: { pivot: [270, 175], base: 12, node: (c) => ratEar(308, 146, c) },
  tail: { pivot: [142, 430], base: 0, node: ratTail },
  buckTeeth: true,
  muzzle: (c) => <g>
    <g stroke={isDark(c.main) ? "#FFF1D0" : INK} strokeWidth={3} strokeLinecap="round" opacity={0.55} fill="none">
      <path d="M 122 290 L 94 285" /><path d="M 123 304 L 97 309" />
      <path d="M 306 288 L 334 282" /><path d="M 305 302 L 331 307" /></g>
    {BUNNY.muzzle(c)}
  </g>,
};

// ---- CHIMP: big round side ears, a light face mask around eyes and mouth, a hair tuft, skin-coloured hands and feet, no tail ----
const skin = (c: Ctx): Tone => (luminance(c.belly.base) > 0.5 ? c.belly : PALETTE.cream);
const chimpEar = (cx: number, inner: number, c: Ctx) => <g>
  <Shaded shape={ell(cx, 240, 46, 48)} tone={c.main} />
  <Shaded shape={ell(inner, 241, 25, 30)} tone={skin(c)} /></g>;
const CHIMP_MASK: ShapeSpec = { k: "path", box: [106, 188, 212, 154], d: "M 212 214 C 192 184 132 182 116 230 C 106 260 118 280 126 294 C 120 332 162 342 212 342 C 262 342 308 332 302 294 C 312 278 320 258 310 230 C 294 182 232 184 212 214 Z" };
export const CHIMP: SpeciesDef = {
  head: BUNNY.head, neck: BUNNY.neck, headTop: BUNNY.headTop, face: BUNNY.face,
  // each ear turns around its own middle, so the expression tilts of the bunny/rat ears do not show here
  earL: { pivot: [68, 240], base: 0, node: (c) => chimpEar(68, 60, c) },
  earR: { pivot: [332, 240], base: 0, node: (c) => chimpEar(332, 340, c) },
  tail: { pivot: [142, 430], base: 0, node: () => null },
  ownMuzzlePatch: true, faceMask: true,
  muzzle: (c) => <g>
    <Shaded shape={CHIMP_MASK} tone={skin(c)} shadow={false} light={false} />
    <Shaded shape={{ k: "path", box: [176, 94, 52, 40], d: "M 180 132 C 172 108 192 96 201 116 C 206 90 232 100 222 132 Z" }} tone={c.main} light={false} />
    <ellipse cx={204} cy={272} rx={4.5} ry={3.5} fill={INK} opacity={0.75} />
    <ellipse cx={224} cy={272} rx={4.5} ry={3.5} fill={INK} opacity={0.75} />
  </g>,
};

export const SPECIES_DEFS: Partial<Record<string, SpeciesDef>> = { bunny: BUNNY, rat: RAT, chimp: CHIMP };
// tsc fails here if implemented.ts lists a species that has no def (keeps the two in sync)
export const _SYNC: Record<ImplementedSpecies, SpeciesDef> = { bunny: BUNNY, rat: RAT, chimp: CHIMP };
export { IMPLEMENTED_SPECIES };
export { rrect };
