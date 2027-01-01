import * as React from "react";
import { Shaded, ell } from "../shade";
import { tone, isDark, luminance, PALETTE } from "../palette";
import type { CharacterProps, Pose } from "../types";
import { Face, earOffsets } from "./faces";
import { SPECIES_DEFS, BUNNY, type Ctx } from "./species";
import { HeadAccessory, FaceAccessory, HeldItem, ScarfBand, ScarfEnd, Necklace, Apron, PackBack, PackStraps, CapeBack, CapeClasp, Bowtie } from "./accessories";

const rot = (a: number | undefined, p: [number, number]) => (a ? `rotate(${a} ${p[0]} ${p[1]})` : undefined);
const HIP: [number, number] = [200, 445];
const SHOULDER_L: [number, number] = [146, 385];
const SHOULDER_R: [number, number] = [254, 385];
const HIP_L: [number, number] = [163, 445];
const HIP_R: [number, number] = [237, 445];

// The holding paw again, for drawing ON TOP of a thing in the hand (things are a separate layer that hid the rig's paw, so they floated).
export const GripPaw = ({ species = "bunny", colors, k }: Pick<CharacterProps, "species" | "colors"> & { k: number }): React.ReactElement => {
  const def = SPECIES_DEFS[species] ?? BUNNY, main = tone(colors?.main ?? "snow_white"), belly = tone(colors?.belly ?? "cream");
  return (
    <svg viewBox="-24 -26 48 52" width={48 * k} height={52 * k} overflow="visible" xmlns="http://www.w3.org/2000/svg">
      <Shaded shape={ell(0, 0, 19, 21)} tone={def.faceMask ? (luminance(belly.base) > 0.5 ? belly : PALETTE.cream) : main} />
    </svg>
  );
};

/** Pure function of its props: no hooks, timers, randomness or CSS animation (Remotion renders frames out of order). */
export const Character = (props: CharacterProps): React.ReactElement => {
  const { species = "bunny", colors, accessories = {}, expression = "neutral", mouth = "auto", blink = false, width = "100%", height = "100%" } = props;
  const p: Pose = props.pose ?? {};
  const def = SPECIES_DEFS[species] ?? BUNNY;   // species without art yet fall back to the bunny (see IMPLEMENTED_SPECIES)
  const c: Ctx = { main: tone(colors?.main ?? "snow_white"), belly: tone(colors?.belly ?? "cream"), accent: tone(colors?.accent ?? "bubblegum_pink") };
  const furDark = isDark(c.main);
  // dark fur: a light muzzle patch so the mouth stays readable (belly color if it is light, else cream)
  const patch = luminance(c.belly.base) > 0.5 ? c.belly : PALETTE.cream;
  const [eoL, eoR] = earOffsets(expression);
  const sx = p.squashX ?? 1, sy = p.squashY ?? 1;
  // Rayman-style: no arms or legs, only floating feet and hands
  const paws = def.faceMask ? patch : c.main;
  const foot = (x: number) => <Shaded shape={ell(x + 9, 466, 30, 14)} tone={paws} />;
  const hand = (x: number) => <Shaded shape={ell(x, 402, 19, 21)} tone={paws} />;
  const hands = (
    <>
      <g transform={`translate(${p.handLDx ?? 0} ${p.handLDy ?? 0})`}><g transform={rot(p.armLRot, SHOULDER_L)}>{hand(145)}</g></g>
      <g transform={`translate(${p.handRDx ?? 0} ${p.handRDy ?? 0})`}><g transform={rot(p.armRRot, SHOULDER_R)}><HeldItem name={accessories.held} />{hand(255)}</g></g>
    </>
  );
  return (
    <svg viewBox="0 0 400 500" width={width} height={height} overflow="visible" xmlns="http://www.w3.org/2000/svg">
      <g transform={`translate(200 480) scale(${sx} ${sy}) translate(-200 -480)`}>
        <g transform={rot(p.legLRot, HIP_L)}>{foot(163)}</g>
        <g transform={rot(p.legRRot, HIP_R)}>{foot(237)}</g>
        <g transform={rot(p.bodyRot, HIP)}>
          {p.handsBack && hands}
          <g transform={rot(p.tailRot, def.tail.pivot)}>{def.tail.node(c)}</g>
          <PackBack name={accessories.back} />
          <CapeBack name={accessories.body} />
          <Shaded shape={ell(200, 388, 64, 58)} tone={c.main} />
          <Shaded shape={ell(212, 397, 35, 36)} tone={c.belly} />
          <PackStraps name={accessories.back} />
          <Apron name={accessories.body} />
          <CapeClasp name={accessories.body} def={def} />
          <ScarfBand name={accessories.neck} def={def} />
          <ScarfEnd name={accessories.neck} def={def} />
          <Necklace name={accessories.neck} def={def} />
          <Bowtie name={accessories.neck} def={def} />
          <g transform={`translate(${p.headDx ?? 0} ${p.headDy ?? 0}) ${rot(p.headRot, def.neck) ?? ""}`}>
            <g transform={`rotate(${def.earL.base + eoL + (p.earLRot ?? 0)} ${def.earL.pivot[0]} ${def.earL.pivot[1]})`}>{def.earL.node(c)}</g>
            <g transform={`rotate(${def.earR.base + eoR + (p.earRRot ?? 0)} ${def.earR.pivot[0]} ${def.earR.pivot[1]})`}>{def.earR.node(c)}</g>
            <Shaded shape={def.head} tone={c.main} />
            {furDark && !def.ownMuzzlePatch && <Shaded shape={ell(def.face.mouth[0], def.face.mouth[1] - 8, 50, 38)} tone={patch} shadow={false} />}
            {def.muzzle(c)}
            <g data-face=""><Face gaze={p.gaze} expression={expression} blink={blink} mouth={mouth} a={def.face} furDark={furDark && !def.faceMask} buck={def.buckTeeth} /></g>
            <FaceAccessory name={accessories.face} def={def} />
            <HeadAccessory name={accessories.head} def={def} />
          </g>
          {!p.handsBack && hands}
        </g>
      </g>
    </svg>
  );
};
