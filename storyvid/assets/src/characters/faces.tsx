import * as React from "react";
import { INK, tone } from "../palette";
import { Shaded, ell } from "../shade";
import type { Expression, MouthMode } from "../types";

type EyeKind = "dot" | "arc_up" | "wide" | "big_wide" | "half" | "heart" | "squint" | "lids" | "sparkle";
type ClosedMouth = "tiny" | "smile" | "smile_wide" | "grin" | "frown" | "flat" | "wobbly" | "smirk";
type OpenMouth = "open_small" | "open_wide";
type Mood = "pos" | "neg" | "neu";
type Spec = {
  eye: EyeKind; look?: [number, number];
  brows?: { l: number; r: number; dyl: number; dyr: number }; // degrees (+ = clockwise), dy (negative = higher)
  closed: ClosedMouth; rest: ClosedMouth | OpenMouth; mood: Mood; // mood = shape family of open mouths
  blush?: number; tears?: "cry" | "joy"; ears: [number, number]; // ear tilt offsets (left, right)
};
const SPECS: Record<Expression, Spec> = {
  neutral:     { eye: "dot", closed: "tiny", rest: "tiny", mood: "pos", ears: [0, 0] },
  happy:       { eye: "arc_up", closed: "smile", rest: "smile", mood: "pos", blush: 0.7, ears: [4, -2] },
  laugh:       { eye: "arc_up", closed: "smile_wide", rest: "open_wide", mood: "pos", blush: 0.8, tears: "joy", ears: [8, -6] },
  excited:     { eye: "sparkle", closed: "smile_wide", rest: "open_small", mood: "pos", blush: 0.8, brows: { l: -6, r: 6, dyl: -10, dyr: -10 }, ears: [10, -8] },
  sad:         { eye: "dot", look: [0, 3], brows: { l: -20, r: 20, dyl: 0, dyr: 0 }, closed: "frown", rest: "frown", mood: "neg", ears: [-30, 30] },
  cry:         { eye: "squint", brows: { l: -22, r: 22, dyl: 2, dyr: 2 }, closed: "frown", rest: "open_wide", mood: "neg", tears: "cry", blush: 0, ears: [-34, 34] },
  angry:       { eye: "dot", brows: { l: 24, r: -24, dyl: 4, dyr: 4 }, closed: "flat", rest: "flat", mood: "neg", blush: 0.8, ears: [-14, -12] }, // rosy = pouty, not fierce
  scared:      { eye: "wide", brows: { l: -14, r: 14, dyl: -10, dyr: -10 }, closed: "wobbly", rest: "wobbly", mood: "neu", ears: [-20, -14] },
  surprised:   { eye: "big_wide", brows: { l: 0, r: 0, dyl: -16, dyr: -16 }, closed: "tiny", rest: "open_small", mood: "neu", ears: [8, -8] },
  shy:         { eye: "dot", look: [-6, 6], closed: "wobbly", rest: "wobbly", mood: "pos", blush: 1, ears: [-22, 22] },
  smug:        { eye: "half", brows: { l: 4, r: -8, dyl: 2, dyr: -8 }, closed: "smirk", rest: "smirk", mood: "pos", ears: [0, 6] },
  sleepy:      { eye: "half", closed: "flat", rest: "flat", mood: "neu", ears: [-20, 20] },
  confused:    { eye: "dot", look: [5, -3], brows: { l: 12, r: 0, dyl: 2, dyr: -12 }, closed: "wobbly", rest: "wobbly", mood: "neu", ears: [-10, 14] },
  love:        { eye: "heart", closed: "smile_wide", rest: "smile_wide", mood: "pos", blush: 0.9, ears: [6, -4] },
  mischievous: { eye: "half", brows: { l: 18, r: -10, dyl: 2, dyr: -8 }, closed: "grin", rest: "grin", mood: "pos", ears: [-4, 10] },
  determined:  { eye: "dot", look: [3, 0], brows: { l: 16, r: -16, dyl: 4, dyr: 4 }, closed: "flat", rest: "flat", mood: "neu", ears: [4, -4] },
};
export const earOffsets = (e: Expression): [number, number] => (SPECS[e] ?? SPECS.neutral).ears;

const line = { stroke: INK, strokeWidth: 7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
const MOUTH_DARK = tone("rose_red").outline;

const Eye = ({ k, x, y, look = [0, 0], side }: { k: EyeKind; x: number; y: number; look?: [number, number]; side: "L" | "R" }) => {
  const [lx, ly] = look;
  switch (k) {
    case "dot":
      return <g><ellipse cx={x + lx} cy={y + ly} rx={19} ry={24} fill={INK} />
        <ellipse cx={x + lx} cy={y + ly + 10} rx={12} ry={8} fill="#6B5A7A" opacity={0.75} />
        <ellipse cx={x + lx + 6} cy={y + ly - 9} rx={7.5} ry={8.5} fill="#fff" />
        <circle cx={x + lx - 7} cy={y + ly + 10} r={3.5} fill="#fff" opacity={0.9} /></g>;
    case "sparkle":
      return <g><ellipse cx={x} cy={y} rx={21} ry={27} fill={INK} />
        <ellipse cx={x} cy={y + 11} rx={13} ry={9} fill="#6B5A7A" opacity={0.75} />
        <ellipse cx={x + 6} cy={y - 10} rx={9} ry={10} fill="#fff" />
        <circle cx={x - 8} cy={y + 10} r={4.5} fill="#fff" /><circle cx={x + 9} cy={y + 14} r={2.5} fill="#fff" /></g>;
    case "wide":
      return <g><circle cx={x} cy={y} r={25} fill="#fff" stroke={INK} strokeWidth={5} /><circle cx={x} cy={y} r={10} fill={INK} /><circle cx={x + 3} cy={y - 3} r={3} fill="#fff" /></g>;
    case "big_wide":
      return <g><circle cx={x} cy={y} r={29} fill="#fff" stroke={INK} strokeWidth={5} /><circle cx={x + 2} cy={y} r={12} fill={INK} /><circle cx={x + 5} cy={y - 4} r={4} fill="#fff" /></g>;
    case "half":
      return <g><path d={`M ${x - 19} ${y - 2} A 19 22 0 0 0 ${x + 19} ${y - 2} Z`} fill={INK} /><ellipse cx={x + 5} cy={y + 8} rx={5} ry={4} fill="#fff" />
        <line x1={x - 22} y1={y - 2} x2={x + 22} y2={y - 2} {...line} strokeWidth={6} /></g>;
    case "heart": {
      const h = `M ${x} ${y + 19} C ${x - 36} ${y - 5} ${x - 17} ${y - 31} ${x} ${y - 11} C ${x + 17} ${y - 31} ${x + 36} ${y - 5} ${x} ${y + 19} Z`;
      const t = tone("rose_red");
      return <Shaded shape={{ k: "path", d: h, box: [x - 27, y - 22, 54, 41] }} tone={t} />;
    }
    case "arc_up": return <path d={`M ${x - 21} ${y + 8} Q ${x} ${y - 22} ${x + 21} ${y + 8}`} {...line} />;
    case "lids": return <path d={`M ${x - 19} ${y} Q ${x} ${y + 13} ${x + 19} ${y}`} {...line} />;
    case "squint":
      return side === "L" ? <path d={`M ${x - 15} ${y - 13} L ${x + 11} ${y} L ${x - 15} ${y + 13}`} {...line} />
                          : <path d={`M ${x + 15} ${y - 13} L ${x - 11} ${y} L ${x + 15} ${y + 13}`} {...line} />;
  }
};

const Brow = ({ x, y, a, c = INK }: { x: number; y: number; a: number; c?: string }) =>
  <line x1={x - 17} y1={y} x2={x + 17} y2={y} {...line} stroke={c} strokeWidth={6} transform={`rotate(${a} ${x} ${y})`} />;

const Teeth = ({ x, y }: { x: number; y: number }) =>
  <g>{[-10.5, 0.5].map((dx) => <g key={dx}>
    <rect x={x + dx} y={y + 1.8} width={10} height={11} rx={3} fill="#CFC3D6" />
    <rect x={x + dx} y={y} width={10} height={11} rx={3} fill="#FFFFFF" /></g>)}</g>;

// where buck teeth start for each mouth shape, relative to the mouth anchor
const buckY = (kind: ClosedMouth | OpenMouth, mood: Mood): number => {
  if (kind === "open_small") return mood === "neu" ? -2 : 1;
  if (kind === "open_wide") return mood === "neg" ? -1 : mood === "neu" ? -5 : 2;
  return kind === "grin" ? 9 : kind === "tiny" ? 3 : 4;
};

const Mouth = ({ kind, mood, x, y, buck }: { kind: ClosedMouth | OpenMouth; mood: Mood; x: number; y: number; buck?: boolean }) => {
  const shape = <MouthShape kind={kind} mood={mood} x={x} y={y} noTeeth={buck} />;
  if (!buck) return shape;
  const teeth = <Teeth x={x} y={y + buckY(kind, mood)} />;
  return kind === "open_small" || kind === "open_wide" ? <g>{shape}{teeth}</g> : <g>{teeth}{shape}</g>;
};

const MouthShape = ({ kind, mood, x, y, noTeeth }: { kind: ClosedMouth | OpenMouth; mood: Mood; x: number; y: number; noTeeth?: boolean }) => {
  const w = (a: number, d: number) => <path d={`M ${x - a} ${y - 1} Q ${x - a / 2} ${y + d} ${x} ${y + 1} Q ${x + a / 2} ${y + d} ${x + a} ${y - 1}`} {...line} strokeWidth={5} />;
  switch (kind) {
    case "tiny": return <g>{w(10, 9)}</g>;
    case "smile": return <g>{!noTeeth && <Teeth x={x} y={y + 2} />}{w(14, 13)}</g>;
    case "smile_wide": return <g>{w(21, 19)}</g>;
    case "grin": return <g>{!noTeeth && <Teeth x={x} y={y + 4} />}<path d={`M ${x - 24} ${y - 5} Q ${x} ${y + 25} ${x + 24} ${y - 5}`} {...line} strokeWidth={5} /></g>;
    case "frown": return <g><path d={`M ${x - 13} ${y + 8} Q ${x - 6} ${y - 4} ${x} ${y + 3} Q ${x + 6} ${y - 4} ${x + 13} ${y + 8}`} {...line} strokeWidth={5} /></g>;
    case "flat": return <g><line x1={x - 10} y1={y + 3} x2={x + 10} y2={y + 3} {...line} strokeWidth={5} /></g>;
    case "wobbly": return <g><path d={`M ${x - 15} ${y + 4} L ${x - 7} ${y - 2} L ${x} ${y + 5} L ${x + 7} ${y - 2} L ${x + 15} ${y + 4}`} {...line} strokeWidth={4.5} /></g>;
    case "smirk": return <g><path d={`M ${x - 10} ${y + 3} Q ${x + 3} ${y + 11} ${x + 16} ${y - 4}`} {...line} strokeWidth={5} /></g>;
    case "open_small": {
      const t = tone("bubblegum_pink");
      return <g><ellipse cx={x} cy={y + 10} rx={11} ry={mood === "neu" ? 13 : 10} fill={MOUTH_DARK} stroke={INK} strokeWidth={3.5} /><Shaded shape={ell(x, y + 16, 6.5, 4)} tone={t} shadow={false} /></g>;
    }
    case "open_wide": {
      const t = tone("bubblegum_pink");
      const d = mood === "neg"
        ? `M ${x - 20} ${y + 26} Q ${x - 19} ${y - 3} ${x} ${y - 3} Q ${x + 19} ${y - 3} ${x + 20} ${y + 26} Q ${x} ${y + 18} ${x - 20} ${y + 26} Z`
        : mood === "neu"
        ? `M ${x - 15} ${y + 12} A 15 18 0 1 0 ${x + 15} ${y + 12} A 15 18 0 1 0 ${x - 15} ${y + 12} Z`
        : `M ${x - 23} ${y - 2} Q ${x} ${y + 6} ${x + 23} ${y - 2} Q ${x + 22} ${y + 28} ${x} ${y + 30} Q ${x - 22} ${y + 28} ${x - 23} ${y - 2} Z`;
      return <g><path d={d} fill={MOUTH_DARK} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <Shaded shape={ell(x, mood === "neg" ? y + 20 : y + 22, 11, 6)} tone={t} shadow={false} /></g>;
    }
  }
};

export type FaceAnchors = { eyeL: [number, number]; eyeR: [number, number]; mouth: [number, number]; blushL: [number, number]; blushR: [number, number] };

export const Face = ({ expression, blink, mouth, a, furDark = false, buck = false, gaze = 0 }: { gaze?: number; expression: Expression; blink: boolean; mouth: MouthMode; a: FaceAnchors; furDark?: boolean; buck?: boolean }): React.ReactElement => {
  const s = SPECS[expression] ?? SPECS.neutral;
  const openable: EyeKind[] = ["dot", "wide", "big_wide", "half", "heart", "sparkle"];
  const eye: EyeKind = blink && openable.includes(s.eye) ? "lids" : s.eye;
  const kind: ClosedMouth | OpenMouth = mouth === "auto" ? s.rest : mouth === "closed" ? s.closed : mouth;
  const blush = tone("bubblegum_pink").base;
  return (
    <g>
      {(s.blush ?? 0.35) > 0 && <g opacity={0.5 * (s.blush ?? 0.35) + 0.3}>
        <ellipse cx={a.blushL[0]} cy={a.blushL[1]} rx={23} ry={14} fill={blush} />
        <ellipse cx={a.blushR[0]} cy={a.blushR[1]} rx={19} ry={13} fill={blush} />
        <ellipse cx={a.blushL[0] - 8} cy={a.blushL[1] - 5} rx={7} ry={3} fill="#fff" opacity={0.8} />
        <ellipse cx={a.blushR[0] - 7} cy={a.blushR[1] - 5} rx={6} ry={3} fill="#fff" opacity={0.8} /></g>}
      {s.tears === "cry" && [a.eyeL, a.eyeR].map((p, i) => {
        const t = tone("sky_blue");
        return <Shaded key={i} shape={ell(p[0] + (i ? 6 : -6), p[1] + 40, 8, 22)} tone={t} />;
      })}
      {s.tears === "joy" && [a.eyeL, a.eyeR].map((p, i) =>
        <Shaded key={i} shape={ell(p[0] + (i ? 26 : -26), p[1] + 12, 6, 6)} tone={tone("sky_blue")} />)}
      {furDark && [a.eyeL, a.eyeR].map((p, i) =>
        <ellipse key={`halo${i}`} cx={p[0]} cy={p[1]} rx={31} ry={35} fill={tone("cream").base} opacity={0.92} />)}
      <Eye k={eye} x={a.eyeL[0]} y={a.eyeL[1]} look={[(s.look?.[0] ?? 0) + gaze, s.look?.[1] ?? 0]} side="L" />
      <Eye k={eye} x={a.eyeR[0]} y={a.eyeR[1]} look={[(s.look?.[0] ?? 0) + gaze, s.look?.[1] ?? 0]} side="R" />
      {s.brows && <g><Brow c={furDark ? tone("cream").base : INK} x={a.eyeL[0]} y={a.eyeL[1] - 44 + s.brows.dyl} a={s.brows.l} /><Brow c={furDark ? tone("cream").base : INK} x={a.eyeR[0]} y={a.eyeR[1] - 44 + s.brows.dyr} a={s.brows.r} /></g>}
      <Mouth kind={kind} mood={s.mood} x={a.mouth[0]} y={a.mouth[1]} buck={buck} />
    </g>
  );
};
