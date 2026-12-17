import * as React from "react";
import { Shaded, ell, rrect, type ShapeSpec } from "../shade";
import type { Tone } from "../types";
import type { FaceAnchors } from "./faces";

export type Ctx = { main: Tone; belly: Tone; accent: Tone };
export type Part = { pivot: [number, number]; base: number; node: (c: Ctx) => React.ReactNode };
export type SpeciesDef = {
  head: ShapeSpec; neck: [number, number]; face: FaceAnchors;
  headTop: [number, number];           // where head-top accessories (bows, hats) sit
  earL: Part; earR: Part; tail: Part;
  muzzle: (c: Ctx) => React.ReactNode; // muzzle + nose, drawn on the head
};

export const BUNNY: SpeciesDef = {
  head: ell(200, 238, 134, 112), neck: [200, 345], headTop: [236, 138],
  face: { eyeL: [158, 252], eyeR: [262, 252], mouth: [214, 292], blushL: [116, 286], blushR: [304, 284] },
  earL: { pivot: [138, 140], base: -8, node: (c) => <g>
    <Shaded shape={ell(136, 88, 33, 56)} tone={c.main} />
    <Shaded shape={ell(137, 94, 16, 36)} tone={c.accent} sw={0} shadow={false} /></g> },
  earR: { pivot: [268, 142], base: 8, node: (c) => <g>
    <Shaded shape={ell(268, 90, 33, 56)} tone={c.main} />
    <Shaded shape={ell(268, 96, 16, 36)} tone={c.accent} sw={0} shadow={false} /></g> },
  tail: { pivot: [142, 430], base: 0, node: (c) => <Shaded shape={ell(128, 436, 25, 23)} tone={c.belly} /> },
  muzzle: (c) => <Shaded shape={ell(214, 274, 9, 6.5)} tone={c.accent} sw={2.5} light={false} shadow={false} />,
};

export const SPECIES_DEFS: Partial<Record<string, SpeciesDef>> = { bunny: BUNNY };
export const IMPLEMENTED_SPECIES = Object.keys(SPECIES_DEFS);
export { rrect };
