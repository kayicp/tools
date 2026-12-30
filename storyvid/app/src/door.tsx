// A door a character opens: the warm room behind it, and the leaf swung back on its left hinge. Drawn over the backdrop's shut door.
import React from "react";

/** "backdrop:spot" -> [x, y, w, h] of the arch as the strip draws it, then the leaf's colour and its shade. */
export const DOORS: Record<string, [number, number, number, number, string, string]> = {
  "burrow_village:house_door": [2230, 600, 240, 585, "#f0725c", "#b34436"],
  "burrow_village:bakery_door": [1110, 585, 240, 600, "#4f9e9b", "#2f6b70"],
  "market:bakery_door": [1575, 720, 190, 475, "#f0725c", "#b34436"],
  "home_living:front_door": [130, 720, 200, 476, "#2f8f9d", "#1d5f70"],
  "bakery_inside:street_door": [120, 700, 220, 495, "#7ccaa8", "#4f9a7c"],
  "bakery_inside:kitchen_door": [1855, 720, 190, 475, "#d9a066", "#a8673a"],
};

/** `k` 0..1 = how far it has swung; `camX` = left edge of the view in the strip. */
export const OpenDoor: React.FC<{ door: string; k: number; camX: number }> = ({ door, k, camX }) => {
  const d = DOORS[door];
  if (!d || k <= 0) return null;
  const [x, y, w, h, c, dk] = d, arch = `M0 ${h}V${w / 2}A${w / 2} ${w / 2} 0 0 1 ${w} ${w / 2}V${h}Z`;
  return (
    <svg width={w} height={h} style={{ position: "absolute", left: x - camX, top: y, overflow: "visible" }}>
      <path d={arch} fill="#ffd98a" />
      <path d={`M${w * 0.16} ${h}V${w * 0.56}A${w * 0.34} ${w * 0.34} 0 0 1 ${w * 0.84} ${w * 0.56}V${h}Z`} fill="#ffeab5" />
      <path d={`M0 ${h}L${w * 0.14} ${h * 0.88}H${w * 0.86}L${w} ${h}Z`} fill="#c98b55" />
      <g transform={`scale(${1 - 0.76 * k} 1)`}>
        <path d={arch} fill={c} stroke={dk} strokeWidth={14} strokeLinejoin="round" />
        <circle cx={w * 0.5} cy={w * 0.55} r={w * 0.2} fill="#fff3d6" />
        <circle cx={w * 0.8} cy={h * 0.62} r={20} fill="#ffcf3f" />
      </g>
    </svg>
  );
};
