import * as React from "react";
import { IMPLEMENTED_BACKDROPS } from "../implemented";
import { VillageStrip } from "./VillageStrip";
import type { TimeOfDay } from "./VillageStrip";
import { BakeryStrip } from "./BakeryStrip";
import { MarketStrip } from "./MarketStrip";
import { ParkStrip } from "./ParkStrip";
import { HomeStrip } from "./HomeStrip";
import { AREAS } from "./spots";

// name -> its side-scrolling strip (SPEC/03 section E). Add a backdrop here, in spots.ts AND in IMPLEMENTED_BACKDROPS (implemented.ts).
const STRIPS: Record<string, React.FC<{ frame: number; time: TimeOfDay }>> = { burrow_village: VillageStrip, bakery_inside: BakeryStrip, market: MarketStrip, park: ParkStrip, home_living: HomeStrip };
export const BACKDROP_GROUND_Y = 1250;

/** Whole frame (1080x1920) looking at one strip. `camX` = left edge of the view in strip pixels (clamped to the strip).
 *  `frame` drives the ambient motion. Interim default camX 1080 = the well area, until the camera engine exists. Unknown name -> null. */
export const Backdrop: React.FC<{ name: string; timeOfDay?: TimeOfDay; frame?: number; camX?: number }> = ({ name, timeOfDay = "day", frame = 0, camX = 1080 }) => {
  const Strip = IMPLEMENTED_BACKDROPS.includes(name) ? STRIPS[name] : undefined;
  const area = AREAS[name];
  if (!Strip || !area) return null;
  const x = Math.max(0, Math.min(area.width - 1080, camX));
  return (
    <svg viewBox={`${x} 0 1080 1920`} width="100%" height="100%" style={{ position: "absolute", left: 0, top: 0 }}>
      <Strip frame={frame} time={timeOfDay} />
    </svg>
  );
};
