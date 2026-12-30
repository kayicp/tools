// Shot rhythm: the picture is never one framing for a whole story. Pure functions of time (Remotion renders out of order).
// The opening is close (the hook, and the first frame people see), a talking character gets a medium shot, the narrator a wide one.
// This is only the WISH: Episode.tsx caps it so no friend is ever cut at the sides.
import { lerp, smooth } from "./zoom";

export type ShotLine = { start: number; end: number; speaker: string; text: string };
export const SHOT = { hook: 1.32, loud: 1.24, talk: 1.17, wide: 1, creep: 0.035, ease: 0.6 };

/** One zoom level per spoken line. Never three in a row on the same framing. */
export function shotLevels(lines: ShotLine[]): number[] {
  const out: number[] = [];
  lines.forEach((l, i) => {
    const narrator = l.speaker === "narrator";
    let z = i === 0 ? SHOT.hook : narrator ? SHOT.wide : /!/.test(l.text) ? SHOT.loud : SHOT.talk;
    if (i >= 2 && out[i - 1] === z && out[i - 2] === z) z = narrator ? 1.12 : 1.05;
    out.push(z);
  });
  return out;
}

/** The wished zoom at time t: glides to each line's level just before it starts, then creeps in a little while it is said. */
export function shotZoom(lines: ShotLine[], levels: number[], t: number): number {
  let i = 0;
  while (i + 1 < lines.length && t >= lines[i + 1]!.start - SHOT.ease / 2) i++;
  const at = (j: number) => {
    const l = lines[j]!, u = smooth((t - l.start) / (l.end - l.start + 1));
    return levels[j]! + (j === 0 ? -0.08 : SHOT.creep) * u; // the opening eases out, every other shot leans in
  };
  if (!lines.length) return 1;
  return i === 0 ? at(0) : lerp(at(i - 1), at(i), smooth((t - (lines[i]!.start - SHOT.ease / 2)) / SHOT.ease));
}
