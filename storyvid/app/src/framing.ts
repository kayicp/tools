// Framing check (SPEC/03 E, decision 0q): is the person who is talking actually in view? Pure.
// Runs on the same world + camera the renderer uses (on estimated timing), so what it reports is what the viewer sees.
import { sample, speakerAt } from "./world";
import type { SceneWorld, WorldInput, Timing } from "./world";
import { camX, VIEW } from "./camera";
import type { CamPath } from "./camera";

const STEP = 0.1;
const FACE_L = 120, FACE_R = 960; // faces stay inside this band of the 1080-wide frame (app UI covers the rest)
const LIMIT = 0.8;                // seconds out of view during one line before it is worth a warning

export function framingWarnings(worlds: SceneWorld[], cams: CamPath[], ep: WorldInput, tm: Timing): string[] {
  const out: string[] = [];
  worlds.forEach((sw, i) => {
    const cp = cams[i];
    if (sw.legacy || !cp || cp.legacy) return;
    const lost = new Map<string, { sec: number; speaker: string; worst: number; seeing: string[] }>();
    for (let t = sw.t0; t < sw.t1; t += STEP) {
      const speaker = speakerAt(ep, tm, t);
      if (!speaker) continue;
      const line = ep.voiceover.filter(l => (tm.lines[l.id]?.start ?? Infinity) <= t).pop();
      if (!line || t > (tm.lines[line.id]?.end ?? 0)) continue; // the gap between lines does not count
      const ps = sample(sw, t, speaker), me = ps.find(p => p.character === speaker);
      if (!me || !me.visible) continue; // not on screen yet: validate.ts / continuity.ts own that case
      const cx = camX(cp, t), sx = me.x - cx;
      if (sx >= FACE_L && sx <= FACE_R) continue;
      const key = `${line.id}`, e = lost.get(key) ?? { sec: 0, speaker, worst: 0, seeing: [] };
      e.sec += STEP;
      if (Math.abs(sx - VIEW / 2) > e.worst) {
        e.worst = Math.abs(sx - VIEW / 2);
        e.seeing = ps.filter(p => p.visible && p.character !== speaker && p.x - cx >= 0 && p.x - cx <= VIEW).map(p => p.character);
      }
      lost.set(key, e);
    }
    for (const [line, e] of lost) if (e.sec >= LIMIT)
      out.push(`${sw.id}: ${e.speaker} talks in ${line} but is out of view for about ${e.sec.toFixed(1)} s (the camera is on ${e.seeing.join(" and ") || "empty ground"}). Put ${e.speaker} next to the action (a move event to a nearby spot), or anchor the entrance or exit on a line ${e.speaker} is not speaking.`);
  });
  return out;
}
