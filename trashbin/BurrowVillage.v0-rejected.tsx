import * as React from "react";
import { Shaded, ell, rrect } from "../shade";
import type { ShapeSpec } from "../shade";
import { tone } from "../palette";
import type { ColorName } from "../types";

// burrow_village: grassy hills with round-door mound houses. Candy layering through Shaded, no outlines.
// Layers are 1400x1920 (visible x 160..1240). Pure functions, no hooks/random. Ground line = 1250.
export type TimeOfDay = "day" | "sunset" | "night" | "rainy";
export const GROUND_Y = 1250;

const SKY: Record<TimeOfDay, string> = { day: "#87cdee", sunset: "#f5a873", night: "#2f3a66", rainy: "#8c9bab" };
const CLOUD: Record<TimeOfDay, ColorName> = { day: "snow_white", sunset: "cream", night: "lavender", rainy: "silver" };
const S = (key: string | number, shape: ShapeSpec, c: ColorName, light = true) =>
  <Shaded key={key} shape={shape} tone={tone(c)} light={light} />;

const cloud = (k: string, x: number, y: number, s: number, c: ColorName) => (
  <g key={k}>
    {S(k + "a", ell(x - 62 * s, y + 14 * s, 62 * s, 36 * s), c)}
    {S(k + "b", ell(x + 66 * s, y + 14 * s, 66 * s, 36 * s), c)}
    {S(k + "c", ell(x, y, 90 * s, 46 * s), c)}
  </g>
);

export const Sky: React.FC<{ time: TimeOfDay }> = ({ time }) => (
  <g>
    <rect x={0} y={0} width={1400} height={1920} fill={SKY[time]} />
    {time === "day" && S("sun", ell(1060, 330, 90, 90), "honey_yellow")}
    {time === "sunset" && S("sun", ell(1060, 1010, 110, 110), "sunset_orange")}
    {time === "night" && S("moon", ell(1060, 330, 70, 70), "cream")}
    {cloud("c1", 330, 360, 1, CLOUD[time])}
    {cloud("c2", 820, 520, 0.8, CLOUD[time])}
    {cloud("c3", 1180, 700, 0.9, CLOUD[time])}
  </g>
);

export const Far: React.FC = () => (
  <g>
    {S("h1", ell(300, 1190, 430, 210), "mint")}
    {S("h2", ell(850, 1215, 520, 240), "leaf_green")}
    {S("h3", ell(1260, 1195, 390, 200), "mint")}
  </g>
);

// a mound house: chimney behind, mound, round window, round door with knob, smoke puffs. s = scale.
const house = (k: string, cx: number, s: number) => {
  const g = 1245, top = g - 190 * s;
  return (
    <g key={k}>
      {S(k + "ch", rrect(cx + 100 * s, top - 45 * s, 44 * s, 80 * s, 8 * s), "caramel")}
      {S(k + "m", ell(cx, g, 230 * s, 190 * s), "leaf_green")}
      {S(k + "wf", ell(cx - 128 * s, g - 100 * s, 44 * s, 44 * s), "cream", false)}
      {S(k + "w", ell(cx - 128 * s, g - 100 * s, 30 * s, 30 * s), "sky_blue")}
      {S(k + "d", rrect(cx - 44 * s, g - 135 * s, 88 * s, 135 * s, 44 * s), "caramel")}
      {S(k + "k", ell(cx + 22 * s, g - 62 * s, 8 * s, 8 * s), "honey_yellow", false)}
      {S(k + "s1", ell(cx + 124 * s, top - 82 * s, 24 * s, 17 * s), "snow_white")}
      {S(k + "s2", ell(cx + 146 * s, top - 120 * s, 19 * s, 14 * s), "snow_white")}
    </g>
  );
};

const carrot = (k: string, x: number, y: number) => (
  <g key={k}>
    {S(k + "l", ell(x, y - 6, 11, 17), "leaf_green", false)}
    {S(k + "c", { k: "path", d: `M ${x - 13} ${y} L ${x + 13} ${y} L ${x} ${y + 44} Z`, box: [x - 13, y, 26, 44] }, "sunset_orange")}
  </g>
);

export const Mid: React.FC = () => (
  <g>
    {house("a", 300, 1)}
    {house("b", 745, 0.62)}
    {house("c", 1130, 1)}
    {carrot("r1", 590, 1236)}{carrot("r2", 635, 1240)}
  </g>
);

const FLOWERS: [number, number, ColorName][] = [
  [230, 1370, "bubblegum_pink"], [430, 1500, "honey_yellow"], [330, 1640, "snow_white"], [190, 1790, "bubblegum_pink"],
  [980, 1360, "snow_white"], [1110, 1490, "bubblegum_pink"], [1010, 1630, "honey_yellow"], [1190, 1770, "snow_white"],
  [480, 1330, "snow_white"], [900, 1550, "honey_yellow"], [470, 1850, "honey_yellow"], [920, 1860, "bubblegum_pink"],
];

export const Near: React.FC = () => (
  <g>
    {S("ground", rrect(0, 1235, 1400, 700), "leaf_green", false)}
    {S("path", { k: "path", d: "M 640 1250 L 760 1250 L 880 1920 L 520 1920 Z", box: [520, 1250, 360, 670] }, "cream", false)}
    {FLOWERS.map(([x, y, c], i) => S("f" + i, ell(x, y, 14, 14), c))}
  </g>
);
