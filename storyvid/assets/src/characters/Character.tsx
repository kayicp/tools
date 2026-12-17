import * as React from "react";
import { Shaded, ell, rrect } from "../shade";
import { tone } from "../palette";
import type { CharacterProps, Pose } from "../types";
import { Face, earOffsets } from "./faces";
import { SPECIES_DEFS, BUNNY, type Ctx } from "./species";
import { HeadAccessory, FaceAccessory, ScarfBand, ScarfEnd } from "./accessories";

const rot = (a: number | undefined, p: [number, number]) => (a ? `rotate(${a} ${p[0]} ${p[1]})` : undefined);
const HIP: [number, number] = [200, 445];
const SHOULDER_L: [number, number] = [146, 385];
const SHOULDER_R: [number, number] = [254, 385];
const HIP_L: [number, number] = [163, 445];
const HIP_R: [number, number] = [237, 445];

/** Pure function of its props: no hooks, timers, randomness or CSS animation (Remotion renders frames out of order). */
export const Character = (props: CharacterProps): React.ReactElement => {
  const { species = "bunny", colors, accessories = {}, expression = "neutral", mouth = "auto", blink = false, width = "100%", height = "100%" } = props;
  const p: Pose = props.pose ?? {};
  const def = SPECIES_DEFS[species] ?? BUNNY;   // species without art yet fall back to the bunny (see IMPLEMENTED_SPECIES)
  const c: Ctx = { main: tone(colors?.main ?? "snow_white"), belly: tone(colors?.belly ?? "cream"), accent: tone(colors?.accent ?? "bubblegum_pink") };
  const [eoL, eoR] = earOffsets(expression);
  const sx = p.squashX ?? 1, sy = p.squashY ?? 1;
  const leg = (x: number) => <g>
    <Shaded shape={rrect(x - 17, 440, 34, 34, 17)} tone={c.main} sw={4} shadow={false} light={false} />
    <Shaded shape={ell(x + 9, 466, 30, 14)} tone={c.main} sw={4} /></g>;
  const arm = (x: number) => <Shaded shape={rrect(x - 16, 378, 32, 84, 16)} tone={c.main} sw={4} />;
  return (
    <svg viewBox="0 0 400 500" width={width} height={height} overflow="visible" xmlns="http://www.w3.org/2000/svg">
      <g transform={`translate(200 480) scale(${sx} ${sy}) translate(-200 -480)`}>
        <g transform={rot(p.legLRot, HIP_L)}>{leg(163)}</g>
        <g transform={rot(p.legRRot, HIP_R)}>{leg(237)}</g>
        <g transform={rot(p.bodyRot, HIP)}>
          <g transform={rot(p.tailRot, def.tail.pivot)}>{def.tail.node(c)}</g>
          <g transform={rot(p.armLRot, SHOULDER_L)}>{arm(138)}</g>
          <Shaded shape={ell(200, 412, 66, 68)} tone={c.main} />
          <Shaded shape={ell(212, 424, 36, 42)} tone={c.belly} sw={0} />
          <ScarfBand name={accessories.neck} def={def} />
          <ScarfEnd name={accessories.neck} def={def} />
          <g transform={`translate(${p.headDx ?? 0} ${p.headDy ?? 0}) ${rot(p.headRot, def.neck) ?? ""}`}>
            <g transform={`rotate(${def.earL.base + eoL + (p.earLRot ?? 0)} ${def.earL.pivot[0]} ${def.earL.pivot[1]})`}>{def.earL.node(c)}</g>
            <g transform={`rotate(${def.earR.base + eoR + (p.earRRot ?? 0)} ${def.earR.pivot[0]} ${def.earR.pivot[1]})`}>{def.earR.node(c)}</g>
            <Shaded shape={def.head} tone={c.main} />
            {def.muzzle(c)}
            <Face expression={expression} blink={blink} mouth={mouth} a={def.face} />
            <FaceAccessory name={accessories.face} def={def} />
            <HeadAccessory name={accessories.head} def={def} />
          </g>
          <g transform={rot(p.armRRot, SHOULDER_R)}>{arm(262)}</g>
        </g>
      </g>
    </svg>
  );
};
