// Camera (SPEC/03 E): where the left edge of the 1080-wide view sits in the strip, at any time t.
// Pure and deterministic (Remotion renders frames out of order): a fixed-step simulation per scene, built once, then looked up.
import { sample, sampleThings } from "./world";
import type { SceneWorld, Pose } from "./world";

export const VIEW = 1080;   // visible strip width (frame is 1080 wide)
const STEP = 1 / 30;        // simulation step, seconds
const DEAD = 150;           // dead zone half-width: no pan while the focus stays this close to the view centre
const EASE = 4;             // follow speed (1/s); higher = snappier
const MAXV = 900;           // camera never moves faster than this (px/s): at 1100 a pan to a door read as a whip
const ACC = 2000;            // px/s2: a pan gathers speed and brakes, it never starts at full speed
const LOOK = 1.6;           // the camera starts moving this early (s) toward an entrance or exit that is about to happen, so the viewer sees it
const PAN = 1.6;            // establishing pan length on the first visit to an area (s)
const HALF = 125;           // half a character's body width
const LIE = 100;            // somebody lying down reaches this much further, to both sides (feet one way, head the other)
const FACE_L = 150, FACE_R = 930; // an opening pan keeps the talker's face inside this band of the frame
const ZOOM = 1.08;          // the slow zoom at its strongest
const IN = VIEW / 2 / ZOOM - HALF; // a character this close to the view centre (375 px) is whole, even while zoomed
const OUT = VIEW / 2 + HALF;       // a character this far away is completely out of the picture
const FIT = 2 * IN;         // if EVERYONE on screen fits in this width, frame them all
const WHOLE = VIEW - 2 * HALF; // wider than FIT but still all whole at no zoom: centre them exactly (three friends were left with one cut in half)
const EDGE_IN = 110;        // a thing on show keeps this far inside the frame
const PAIR = 800;           // speaker and listener this close (px) can both be shown whole, even when a third one cannot

/** What the camera must have in the picture besides the talkers: a thing in close-up (lying there, or with whoever holds it), or a sleeper the narrator speaks of. */
export type ShowCue = { t0: number; len: number; item?: string; who?: string; dx?: number };
const ASLEEP_WORD = /\b(?:asleep|sleeping|sleeps|snor\w*)\b/i;
type ShowInput = { voiceover: { id: string; speaker: string; text: string }[]; scenes: { events: { type: string; at?: any; item?: string; to?: string; name?: string; character?: string }[] }[] };
export function showCues(ep: ShowInput, tm: { lines: Record<string, { start: number; end: number }>; words?: { line: string; text: string; start: number }[]; anchor: (at: any) => number }): ShowCue[] {
  const events = ep.scenes.flatMap(s => s.events);
  const cues: ShowCue[] = events.flatMap(e => (e.type === "closeup" ? [{ t0: tm.anchor(e.at), len: 2, item: e.item }] : []));
  // "One very asleep friend": the camera was still on the other one. It sets off just before the sleep word, after what was said first.
  const beds = events.flatMap(e => (e.type === "action" && e.name === "lie_down" ? [{ who: e.character, T: tm.anchor(e.at) }] : []));
  for (const l of ep.voiceover) {
    const at = tm.lines[l.id], bed = at && l.speaker === "narrator" && ASLEEP_WORD.test(l.text) ? beds.filter(b => b.T <= at.end).pop() : undefined;
    if (!at || !bed) continue;
    const word = tm.words?.find(w => w.line === l.id && ASLEEP_WORD.test(w.text));
    // "There she was. Asleep." points at them from the first word; otherwise set off just before the sleep word (at the end of the line was too late)
    const t0 = /^there (?:s?he|they)\b/i.test(l.text) ? at.start : Math.max(at.start, word ? word.start - 0.8 : at.end - 0.4);
    cues.push({ t0, len: at.end + 0.6 - t0, who: bed.who });
  }
  // A thing hanging up high (the balloon in the tree) is what everyone is trying to reach: it stays in the picture until someone has it.
  for (const e of events) if (e.type === "change" && e.to === "up_high") {
    const t0 = tm.anchor(e.at), down = events.filter(d => d.type === "change" && d.item === e.item && d.to === "normal").map(d => tm.anchor(d.at)).find(T => T > t0);
    cues.push({ t0, len: (down ?? t0 + 600) - t0, item: e.item, dx: -120 }); // it drifts a little to the left as it rises (looks.ts)
  }
  return cues;
}
export function thingOnShow(cues: ShowCue[]): (sw: SceneWorld, t: number) => number | undefined {
  return (sw, t) => {
    const c = cues.find(q => q.t0 >= sw.t0 - 0.01 && q.t0 < sw.t1 && t >= q.t0 - LOOK && t < q.t0 + q.len);
    if (!c) return undefined;
    const q = c.who === undefined ? sampleThings(sw, Math.max(t, c.t0)).find(z => z.item === c.item && z.shown) : undefined;
    const who = c.who ?? q?.holder;
    if (who) return sample(sw, Math.max(t, c.t0)).find(p => p.character === who && p.visible && p.x >= 0 && p.x <= sw.width)?.x; // "there she was, with the bread": the holder was off screen
    return q && q.x !== undefined ? q.x + (q.dx ?? 0) + (c.dx ?? 0) : undefined;
  };
}

/** The thing on show has to be in the frame (the push-in cannot zoom on what the camera does not see). The talker stays whole; then as many others as fit. */
function withThing(sw: SceneWorld, t: number, f: Focus | undefined, x: number, speaker: string | undefined): Focus | undefined {
  const seen = VIEW / 2 - EDGE_IN;
  if (f && Math.abs(x - f.x) <= seen) return f;
  const ps = sample(sw, t + 0.3, speaker).filter(p => p.visible && p.x >= 0 && p.x <= sw.width);
  const talker = speaker ? ps.find(p => p.character === speaker) : undefined;
  if (talker) return Math.abs(talker.x - x) <= seen + IN ? { x: clamp(talker.x, x - seen, x + seen), slack: 0 } : f;
  let lo = x, hi = x;
  for (const p of [...ps].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))) if (Math.max(hi, p.x) - Math.min(lo, p.x) <= FIT) { lo = Math.min(lo, p.x); hi = Math.max(hi, p.x); }
  return { x: clamp((lo + hi) / 2, x - seen, x + seen), slack: 0 };
}

export type CamPath = { t0: number; xs: number[]; establishing: boolean; legacy: boolean };

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/** One path per scene. `speakerFn(t)` = who talks at t (undefined = narrator). First scene in an area gets an establishing pan. */
export function buildCameras(worlds: SceneWorld[], speakerFn: (t: number) => string | undefined, quietFn: (t: number) => boolean = () => false,
  talkingFn: (t: number) => boolean = t => !quietFn(t) && speakerFn(t) !== undefined, // talkingFn: words are being said right now
  thingFn: (sw: SceneWorld, t: number) => number | undefined = () => undefined): CamPath[] {
  const seen = new Set<string>();
  return worlds.map((sw, i) => {
    const first = !seen.has(sw.location);
    seen.add(sw.location);
    // keep filming through the silence after the last line (until the next scene starts; the video's end has no next scene).
    // It used to stop at the last spoken word, so whoever walked during a PAUSE left the picture.
    return planScene(sw, speakerFn, quietFn, talkingFn, first, Math.max(sw.t1, worlds[i + 1]?.t0 ?? sw.t1 + 8), i === worlds.length - 1, t => thingFn(sw, t));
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

/** Who the speaker is talking with: the last other one who spoke, else the next one, else the nearest. */
function listener(sw: SceneWorld, t: number, ps: Pose[], sp: Pose): Pose | undefined {
  const others = ps.filter(p => p.character !== sp.character);
  const find = (id: string) => others.find(p => p.character === id);
  const before = [...sw.talk].reverse().find(l => l.t0 <= t && find(l.speaker)), after = sw.talk.find(l => l.t0 > t && find(l.speaker));
  const hit = before ?? after;
  return hit ? find(hit.speaker) : [...others].sort((a, b) => Math.abs(a.x - sp.x) - Math.abs(b.x - sp.x))[0];
}

function focusOf(sw: SceneWorld, t: number, speaker: string | undefined, quiet = false, talking = speaker !== undefined, final = false): Focus | undefined {
  // A group shot whenever everyone fits. Otherwise the camera stays on `x`, placed so the others are not sliced by the frame edge.
  const shot = (ps: Pose[], x: number): Focus => {
    const xs = ps.flatMap(p => (p.lies ? [p.x - LIE, p.x + LIE] : [p.x])), lo = Math.min(...xs), hi = Math.max(...xs);
    if (hi - lo <= FIT) return { x: (lo + hi) / 2, slack: Math.min(DEAD, (FIT - (hi - lo)) / 2) };
    if (hi - lo <= WHOLE) return { x: (lo + hi) / 2, slack: 0 };
    return { x: speakerCentre(xs, x, sw.width), slack: 0 };
  };
  const at = (u: number) => sample(sw, u, speaker).filter(p => p.visible && p.x >= 0 && p.x <= sw.width);
  // 0. The video's last words are over: see the friend go, then come back, so the video ends on whoever stays (not on an empty door).
  const last = sw.talk[sw.talk.length - 1];
  if (final && !talking && last && t >= last.t0) {
    const exit = (id: string) => sw.tracks.find(tr => tr.character === id)?.segs.find(s => s.kind === "exit" && s.t0 >= last.t0);
    const ps = at(t + 0.3), gone = ps.map(p => exit(p.character)).filter(s => s !== undefined), stay = ps.filter(p => !exit(p.character));
    if (stay.length && gone.length && gone.every(s => t >= s.t0 + 0.8 * (s.t1 - s.t0))) return shot(stay, stay[0]!.x);
    // once they are out of `ps` altogether: keep looking at whoever stayed
    if (stay.length && !gone.length && sw.tracks.some(tr => exit(tr.character))) return shot(stay, stay[0]!.x);
  }
  // 1. Entrances and exits (door, window, poof, drop, dig, zoom_up) are THE action: look ahead and frame them before they start.
  for (let d = 0; d <= LOOK + 1e-9; d += 0.2) {
    const ps = at(t + d), fx = ps.find(p => p.appear !== "none" || p.leave !== "none");
    if (!fx) continue;
    // WHOEVER IS TALKING IS IN THE PICTURE, always. The door too when both fit; when they do not, the door gets the camera once the words are over
    // (compile.ts times walks for that). While nobody is talking the door is never left out.
    const talker = talking && speaker ? ps.find(p => p.character === speaker) : undefined;
    // The narrator is still talking about who is here: do not drift off early toward a door or a spot nobody has used yet.
    if (d > 0 && talking && !speaker && ps.some(p => p.character !== fx.character && p.appear === "none" && Math.abs(p.x - fx.x) > FIT) && at(t).every(p => p.character !== fx.character)) break;
    const g = shot(ps, fx.x);
    // (With three on screen, the door's shot could leave the talker out even though the two were close enough.)
    if (talker && Math.abs(g.x - talker.x) > IN) return Math.abs(talker.x - fx.x) <= VIEW - 2 * HALF ? { x: (talker.x + fx.x) / 2, slack: 0 } : shot(ps, talker.x);
    return g;
  }
  const ps = at(t + 0.3), sp = speaker ? ps.find(p => p.character === speaker) : undefined;
  const mv = ps.filter(p => p.how !== "idle");
  const follow = () => shot(ps, mv.reduce((s, p) => s + p.x, 0) / mv.length);
  // 2. A silence: the talker is done. Go with whoever set off during that line, and stay with them after they arrive (lying down, sitting...).
  if (quiet) {
    const since = [...sw.talk].reverse().find(l => l.t0 <= t)?.t0 ?? sw.t0;
    const went = ps.filter(p => sw.tracks.find(tr => tr.character === p.character)?.segs.some(s => s.kind !== "exit" && s.t0 >= since - 0.01 && s.t0 <= t + 0.3));
    if (went.length && !went.some(p => p.character === speaker)) return shot(ps, went.reduce((s, p) => s + p.x, 0) / went.length);
  }
  // 3. The speaker, with the one they talk to.
  if (sp) {
    const mate = listener(sw, t, ps, sp), xs = ps.map(p => p.x);
    if (mate && Math.max(...xs) - Math.min(...xs) > WHOLE && Math.abs(mate.x - sp.x) <= PAIR) return { x: (sp.x + mate.x) / 2, slack: 0 };
    return shot(ps, sp.x);
  }
  // 4. Narrator or nobody talking: follow whoever moves; else hold, but not on empty ground if everyone fits in one picture.
  if (mv.length) return follow();
  // Someone went out through a door or off the side: keep looking where they went. (It snapped to whoever was left.)
  if (sw.tracks.some(tr => tr.segs.some(s => s.kind === "exit" && s.t0 <= t + 0.3))) return undefined;
  const xs = ps.map(p => p.x);
  return ps.length && Math.max(...xs) - Math.min(...xs) <= WHOLE ? shot(ps, xs[0]!) : undefined;
}

function planScene(sw: SceneWorld, speakerFn: (t: number) => string | undefined, quietFn: (t: number) => boolean, talkingFn: (t: number) => boolean, first: boolean, end: number, final = false, thingAt: (t: number) => number | undefined = () => undefined): CamPath {
  const maxCam = Math.max(0, sw.width - VIEW), mid = maxCam / 2;
  if (sw.legacy || maxCam === 0) return { t0: sw.t0, xs: [mid], establishing: false, legacy: sw.legacy };
  const n = Math.max(1, Math.ceil((end - sw.t0) / STEP)) + 1;
  let start = focusOf(sw, sw.t0, speakerFn(sw.t0));
  const first0 = thingAt(sw.t0);
  if (first0 !== undefined) start = withThing(sw, sw.t0, start, first0, speakerFn(sw.t0));
  let target = start?.x, slack = start?.slack ?? DEAD;
  if (target === undefined) {
    const all = sample(sw, sw.t0, undefined).filter(p => p.visible && p.x >= 0 && p.x <= sw.width);
    target = all.length ? all.reduce((s, p) => s + p.x, 0) / all.length : sw.width / 2;
  }
  const goal = clamp(target - VIEW / 2, 0, maxCam);
  let far = goal > mid ? 0 : maxCam;                    // start at the end of the strip away from the action
  // ...but never so far that whoever is already talking is out of the picture (the opening seconds are the hook).
  const talker = speakerFn(sw.t0), sp = talker ? sample(sw, sw.t0, talker).find(p => p.character === talker && p.visible && p.x >= 0 && p.x <= sw.width) : undefined;
  // Under a NARRATOR too: the pan never starts where someone who is about to be in the shot is missing (the first frame showed an empty door, not the subject).
  const cast = sample(sw, sw.t0, talker).filter(p => p.visible && p.x >= 0 && p.x <= sw.width).map(p => p.x);
  const keep = cast.length && Math.max(...cast) - Math.min(...cast) <= FACE_R - FACE_L ? cast : sp ? [sp.x] : cast.filter(x => x - goal >= 0 && x - goal <= VIEW);
  if (keep.length) {
    const lo = Math.max(...keep) - FACE_R, hi = Math.min(...keep) - FACE_L; // camera positions that show all of `keep`
    far = lo <= hi ? clamp(far, Math.min(goal, Math.max(0, lo)), Math.max(goal, Math.min(maxCam, hi))) : goal;
  }
  // No pan when someone comes or goes in these first seconds: the camera was still travelling while they walked through the door.
  const busy = sw.tracks.some(tr => tr.segs.some(s => s.kind !== "move" && s.t0 < sw.t0 + PAN));
  const establishing = first && !busy && first0 === undefined && Math.abs(far - goal) > 300; // opening on a close-up: no pan away from it
  let cam = establishing ? far : goal;
  const xs: number[] = [];
  let vel = 0;
  for (let i = 0; i < n; i++) {
    const s = i * STEP, t = sw.t0 + s;
    const talking = talkingFn(t), quiet = quietFn(t);
    // just before a line, set off for whoever says it, so their first word is in the picture
    const who = speakerFn(!talking && !quiet ? t + 0.4 : t), shown = thingAt(t);
    let f = focusOf(sw, t, who, quiet, talking, final);
    if (shown !== undefined) f = withThing(sw, t, f ?? { x: target!, slack }, shown, who);
    if (f !== undefined) { target = f.x; slack = f.slack; }
    // The next speaker would be out of the picture when they start (walking in from the far end): leave early enough to be there.
    const next = talking ? undefined : sw.talk.find(l => l.t0 > t && l.t0 - t < 1.6);
    const them = next && sample(sw, next.t0 + 0.5, next.speaker).find(p => p.character === next.speaker && p.visible);
    if (next && them) {
      const off = Math.abs(clamp(them.x - VIEW / 2, 0, maxCam) - cam);
      if (off > VIEW / 2 - HALF && next.t0 - t <= off / MAXV + 0.3) { target = them.x; slack = DEAD; }
    }
    if (establishing && s < PAN) {
      const u = s / PAN, k = u * u * (3 - 2 * u);
      cam = far + (clamp(target - VIEW / 2, 0, maxCam) - far) * k;
    } else {
      const off = target - (cam + VIEW / 2);
      if (Math.abs(off) > slack) {
        const want = target - Math.sign(off) * slack - VIEW / 2;
        const far_ = want - cam;
        // never faster than it can still brake from (so it does not overshoot and swing back)
        const goal_ = Math.sign(far_) * Math.min(MAXV, EASE * Math.abs(far_), Math.sqrt(2 * ACC * Math.abs(far_)));
        vel += clamp(goal_ - vel, -ACC * STEP, ACC * STEP);
      } else vel -= clamp(vel, -ACC * STEP, ACC * STEP);
      cam += vel * STEP;
      cam = clamp(cam, 0, maxCam);
    }
    xs.push(cam);
  }
  return { t0: sw.t0, xs, establishing, legacy: false };
}
