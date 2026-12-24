// Camera (SPEC/03 E): where the left edge of the 1080-wide view sits in the strip, at any time t.
// Pure and deterministic (Remotion renders frames out of order): a fixed-step simulation per scene, built once, then looked up.
import { sample } from "./world";
import type { SceneWorld, Pose } from "./world";

export const VIEW = 1080;   // visible strip width (frame is 1080 wide)
const STEP = 1 / 30;        // simulation step, seconds
const DEAD = 150;           // dead zone half-width: no pan while the focus stays this close to the view centre
const EASE = 4;             // follow speed (1/s); higher = snappier
const MAXV = 1500;          // camera never moves faster than this (px/s); long pans are quick but not instant
const LOOK = 1.6;           // the camera starts moving this early (s) toward an entrance or exit that is about to happen, so the viewer sees it
const PAN = 1.6;            // establishing pan length on the first visit to an area (s)
const HALF = 125;           // half a character's body width
const FACE_L = 150, FACE_R = 930; // an opening pan keeps the talker's face inside this band of the frame
const ZOOM = 1.08;          // the slow zoom at its strongest
const IN = VIEW / 2 / ZOOM - HALF; // a character this close to the view centre (375 px) is whole, even while zoomed
const OUT = VIEW / 2 + HALF;       // a character this far away is completely out of the picture
const FIT = 2 * IN;         // if EVERYONE on screen fits in this width, frame them all

export type CamPath = { t0: number; xs: number[]; establishing: boolean; legacy: boolean };

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/** One path per scene. `speakerFn(t)` = who talks at t (undefined = narrator). First scene in an area gets an establishing pan. */
export function buildCameras(worlds: SceneWorld[], speakerFn: (t: number) => string | undefined): CamPath[] {
  const seen = new Set<string>();
  return worlds.map(sw => {
    const first = !seen.has(sw.location);
    seen.add(sw.location);
    return planScene(sw, speakerFn, first);
  });
}

/** Left edge of the view at time t (clamped to the scene's path). */
export function camX(p: CamPath, t: number): number {
  const f = clamp((t - p.t0) / STEP, 0, p.xs.length - 1), i = Math.floor(f), j = Math.min(i + 1, p.xs.length - 1);
  return p.xs[i] + (p.xs[j] - p.xs[i]) * (f - i);
}

/** Where the view centre should be, and how far off it may rest before the camera moves. */
type Focus = { x: number; slack: number };

/** Not everyone fits: the view centre that keeps `x` (the speaker) whole and cuts the others in half as little as possible (each is best fully in or fully out). Ties go to the centre nearest `x`. */
export function speakerCentre(xs: number[], x: number, width: number): number {
  const clampC = (c: number) => clamp(c, VIEW / 2, Math.max(VIEW / 2, width - VIEW / 2));
  const cutBy = (c: number) => xs.reduce((s, p) => { const d = Math.abs(p - c); return d > IN && d < OUT ? s + Math.min(d - IN, OUT - d) : s; }, 0);
  let best = clampC(x), cost = cutBy(best);
  for (let d = 5; d <= IN && cost > 0; d += 5)
    for (const c of [clampC(x - d), clampC(x + d)]) { const k = cutBy(c); if (k < cost - 0.5) { best = c; cost = k; } }
  return best;
}

function focusOf(sw: SceneWorld, t: number, speaker: string | undefined): Focus | undefined {
  // A group shot whenever everyone fits. Otherwise the camera stays on `x`, placed so the others are not sliced by the frame edge.
  const shot = (ps: Pose[], x: number): Focus => {
    const xs = ps.map(p => p.x), lo = Math.min(...xs), hi = Math.max(...xs);
    if (hi - lo <= FIT) return { x: (lo + hi) / 2, slack: Math.min(DEAD, (FIT - (hi - lo)) / 2) };
    return { x: speakerCentre(xs, x, sw.width), slack: 0 };
  };
  const at = (u: number) => sample(sw, u, speaker).filter(p => p.visible && p.x >= 0 && p.x <= sw.width);
  // 1. Entrances and exits (door, window, poof, drop, dig, zoom_up) are THE action: look ahead and frame them before they start.
  for (let d = 0; d <= LOOK + 1e-9; d += 0.2) {
    const ps = at(t + d), fx = ps.find(p => p.appear !== "none" || p.leave !== "none");
    if (!fx) continue;
    // ...but never turn away from someone who is talking: if both do not fit, stay on the speaker.
    const talker = speaker ? ps.find(p => p.character === speaker) : undefined;
    return shot(ps, talker && Math.abs(talker.x - fx.x) > FIT ? talker.x : fx.x);
  }
  // 2. The speaker (with listeners close by).
  const ps = at(t + 0.3), sp = speaker ? ps.find(p => p.character === speaker) : undefined;
  if (sp) return shot(ps, sp.x);
  // 3. Narrator or nobody talking: follow whoever moves, else hold.
  const mv = ps.filter(p => p.how !== "idle");
  return mv.length ? shot(ps, mv.reduce((s, p) => s + p.x, 0) / mv.length) : undefined;
}

function planScene(sw: SceneWorld, speakerFn: (t: number) => string | undefined, first: boolean): CamPath {
  const maxCam = Math.max(0, sw.width - VIEW), mid = maxCam / 2;
  if (sw.legacy || maxCam === 0) return { t0: sw.t0, xs: [mid], establishing: false, legacy: sw.legacy };
  const n = Math.max(1, Math.ceil((sw.t1 - sw.t0) / STEP)) + 1;
  const start = focusOf(sw, sw.t0, speakerFn(sw.t0));
  let target = start?.x, slack = start?.slack ?? DEAD;
  if (target === undefined) {
    const all = sample(sw, sw.t0, undefined).filter(p => p.visible && p.x >= 0 && p.x <= sw.width);
    target = all.length ? all.reduce((s, p) => s + p.x, 0) / all.length : sw.width / 2;
  }
  const goal = clamp(target - VIEW / 2, 0, maxCam);
  let far = goal > mid ? 0 : maxCam;                    // start at the end of the strip away from the action
  // ...but never so far that whoever is already talking is out of the picture (the opening seconds are the hook).
  const talker = speakerFn(sw.t0), sp = talker ? sample(sw, sw.t0, talker).find(p => p.character === talker && p.visible && p.x >= 0 && p.x <= sw.width) : undefined;
  if (sp) far = far < goal ? clamp(Math.max(far, sp.x - FACE_R), 0, goal) : clamp(Math.min(far, sp.x - FACE_L), goal, maxCam);
  const establishing = first && Math.abs(far - goal) > 300;
  let cam = establishing ? far : goal;
  const xs: number[] = [];
  for (let i = 0; i < n; i++) {
    const s = i * STEP, t = sw.t0 + s;
    const f = focusOf(sw, t, speakerFn(t));
    if (f !== undefined) { target = f.x; slack = f.slack; }
    if (establishing && s < PAN) {
      const u = s / PAN, k = u * u * (3 - 2 * u);
      cam = far + (clamp(target - VIEW / 2, 0, maxCam) - far) * k;
    } else {
      const off = target - (cam + VIEW / 2);
      if (Math.abs(off) > slack) {
        const want = target - Math.sign(off) * slack - VIEW / 2;
        cam += clamp((want - cam) * (1 - Math.exp(-EASE * STEP)), -MAXV * STEP, MAXV * STEP);
      }
      cam = clamp(cam, 0, maxCam);
    }
    xs.push(cam);
  }
  return { t0: sw.t0, xs, establishing, legacy: false };
}
