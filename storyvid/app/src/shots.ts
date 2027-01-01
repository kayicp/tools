// Shot choice: the picture CUTS between shots that each have a SUBJECT, the way a dialogue is edited. Not everyone has to be in the picture.
// Speaker = a single. Narrator naming one friend = that friend. A listener's reaction = a single on the listener. Movement or a shared
// action = the people in it. Narrator otherwise = wide. Others are left fully out, or taken fully in: a face is never sliced by the edge.
// Pure functions (Remotion renders out of order).

export type ShotLine = { start: number; end: number; speaker: string; text: string };
export type Reaction = { t: number; who: string };
export type Shot = { start: number; end: number; wish: number; subject: string[] | null }; // null = everyone
/** A character (or a thing that must stay visible) at one moment: screen x before the zoom, half width, and whether they are on the move. */
export type Who = { id: string; x: number; reach: number; busy: boolean };
export const SHOT = { single: 1.7, medium: 1.35, near: 1.45, reaction: 1.8, most: 2.1, creep: 0.035, shortest: 1.8, quickest: 0.8, react: 1.1, look: 1.5, long: 4.2, faceEdge: 165 }; // faceEdge = half a head: this far past the side and no face shows

/** The shots of one scene: a cut at the start of a line, plus cuts to whoever reacts. */
export function shotsOf(lines: ShotLine[], reactions: Reaction[], names: [id: string, name: string][], end: number): Shot[] {
  const ids = new Set(names.map(n => n[0]));
  const named = (text: string): string[] => [...new Set(names.filter(([, n]) => new RegExp(`\\b${n.replace(/[^\p{L}\p{N} ]/gu, "")}\\b`, "iu").test(text)).map(n => n[0]))];
  const cuts: { t: number; subject: string[] | null; wish: number; min: number }[] = [];
  lines.forEach((l, i) => {
    const hit = ids.has(l.speaker) ? [l.speaker] : named(l.text);
    cuts.push(hit.length === 1 ? { t: l.start, subject: hit, wish: SHOT.single, min: SHOT.shortest } : { t: l.start, subject: null, wish: 1, min: SHOT.shortest });
    // a long speech: look at who is listening for the rest of it
    const other = lines.slice(0, i).reverse().find(o => o.speaker !== l.speaker && ids.has(o.speaker))?.speaker;
    if (other && ids.has(l.speaker) && l.end - l.start > SHOT.long) cuts.push({ t: l.start + (l.end - l.start) * 0.6, subject: [other], wish: SHOT.medium, min: SHOT.react });
  });
  for (const r of reactions) if (lines.find(l => r.t >= l.start && r.t < l.end)?.speaker !== r.who) cuts.push({ t: r.t, subject: [r.who], wish: SHOT.reaction, min: SHOT.react });
  const out: Shot[] = [];
  // the speaker's cuts come first; a look at someone else only fits where it leaves both shots long enough to be seen
  const taken: typeof cuts = [];
  for (const c of [...cuts.filter(c => c.min === SHOT.shortest), ...cuts.filter(c => c.min !== SHOT.shortest)]) {
    const line = c.min === SHOT.shortest, gap = line ? SHOT.quickest : SHOT.react;
    if (end - c.t >= SHOT.react && taken.every(o => Math.abs(o.t - c.t) >= gap)) taken.push(c);
  }
  // a look at a listener is short and comes BACK to whoever is talking, or the words seem to be the listener's. No time to come back = no look.
  for (const c of [...taken].sort((a, b) => a.t - b.t)) {
    const l = lines.find(o => c.t >= o.start && c.t < o.end);
    if (!taken.includes(c) || !l || !ids.has(l.speaker) || c.subject?.length !== 1 || c.subject[0] === l.speaker) continue;
    const back = Math.min(c.t + SHOT.look, l.end - SHOT.quickest);
    if (back - c.t < SHOT.react) { taken.splice(taken.indexOf(c), 1); continue; }
    // a later look that would sit on top of the way back gives way
    for (const o of [...taken]) if (o !== c && o.min !== SHOT.shortest && o.t > c.t && o.t < back + SHOT.quickest) taken.splice(taken.indexOf(o), 1);
    taken.push({ t: back, subject: [l.speaker], wish: SHOT.single, min: SHOT.react });
  }
  for (const c of taken.sort((a, b) => a.t - b.t)) {
    const prev = out[out.length - 1];
    let { wish, subject } = c;
    // the same subject again: step back to everyone. (Two sizes of one single often came out as the same zoom, held there by a neighbour.)
    if (prev && String(prev.subject) === String(subject)) {
      if (!subject || c.t - prev.start < SHOT.shortest) continue;
      wish = 1; subject = null;
    }
    if (prev) prev.end = c.t;
    out.push({ start: c.t, end, wish, subject });
  }
  return out;
}

/** Zoom and zoom centre for time t. `at` lists who is where at a moment. */
export function frameShot(shots: Shot[], opening: boolean, t: number, at: (u: number) => Who[], set: (u: number) => [left: number, right: number] = () => [0, 1080], most = SHOT.most, head = SHOT.faceEdge): { zoom: number; mid: number } { // head = half a head as drawn
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1]!.start) i++;
  const s = shots[i], flat = { zoom: 1, mid: 540 };
  if (!s) return flat;
  const moments: Who[][] = [];
  for (let u = s.start; ; u += 0.2) {
    moments.push(at(Math.min(u, s.end - 0.02)));
    if (u >= s.end - 0.02) break;
  }
  const seen = (q: Who) => q.x >= 0 && q.x <= 1080;
  const everyone = [...new Set(moments.flat().filter(seen).map(q => q.id))];
  // the subject may stand just outside the wider view: the shot's camera goes to them
  const present = new Set(moments.flat().map(q => q.id)), aimed = new Set((s.subject ?? []).filter(id => present.has(id)));
  const members = new Set(aimed.size ? aimed : everyone);
  for (const q of moments.flat()) if (q.busy && seen(q)) members.add(q.id);
  // how close each one left out comes to the shot; too close to be pushed out of the picture = they belong in it
  const apart = new Map<string, number>();
  for (let grew = true; grew; ) {
    grew = false;
    apart.clear();
    for (const m of moments) for (const o of m) {
      if (members.has(o.id) || o.id.startsWith("thing:")) continue; // a thing may be cut off: only faces matter
      for (const q of m) if (members.has(q.id)) apart.set(o.id, Math.min(apart.get(o.id) ?? Infinity, Math.abs(o.x - q.x)));
    }
    for (const [id, d] of apart) if (d < 540 / SHOT.most + head && everyone.includes(id)) { members.add(id); grew = true; }
  }
  const spanOf = (m: Who[]): [number, number] | undefined => {
    const in_ = m.filter(q => members.has(q.id) && (aimed.has(q.id) || seen(q)));
    return in_.length ? [Math.min(...in_.map(q => q.x - q.reach)), Math.max(...in_.map(q => q.x + q.reach))] : undefined;
  };
  const spans = moments.map(spanOf);
  const width = Math.max(0, ...spans.map(p => (p ? p[1] - p[0] : 0)));
  if (!width) return flat;
  const fit = 1080 / width;
  const out = Math.max(0, ...[...apart.values()].map(d => (d > head ? 540 / (d - head) : 0))); // zoom that leaves them all out
  // Friends too close to be shot apart give the same picture line after line: every other such shot comes in on all of them.
  const single = !!s.subject && members.size <= s.subject.length;
  const near = !single && i % 2 === 1 && members.size === everyone.length;
  const wish = single ? s.wish : near ? SHOT.near : members.size < everyone.length ? SHOT.medium : most < SHOT.near ? 1 : 1.08; // an umbrella overhead caps the zoom: go wider instead, so the two sizes still differ
  let zoom = Math.max(1, Math.min(fit, most, Math.max(wish, out)));
  if (out > zoom + 0.05) zoom = 1; // no clean way to leave them out: show the whole picture
  const age = Math.min(1, Math.max(0, (t - s.start) / (s.end - s.start)));
  zoom = Math.max(1, zoom * (1 + SHOT.creep * (opening && i === 0 ? -age : age)));
  // the centre follows the subject through the shot
  const now = spanOf(at(Math.min(Math.max(t, s.start), s.end - 0.02))) ?? spans.find(p => p);
  const mid = now ? (now[0] + now[1]) / 2 : 540;
  // the camera stops at the ends of the set, so the subject is not always in the centre: push in until nobody left out shows half a face
  const [left, right] = set(t), others = at(t).filter(q => !members.has(q.id));
  const sliced = (z: number) => {
    const half = 540 / z, c = Math.min(Math.max(mid, left + half), right - half);
    return others.some(o => [c - half, c + half].some(edge => Math.abs(o.x - edge) < head * 0.8));
  };
  if (zoom > 1.2) {
    for (let z = zoom; z <= Math.min(most, fit); z += 0.05) if (!sliced(z)) return { zoom: z, mid };
    for (let z = zoom - 0.05; z > 1; z -= 0.05) if (!sliced(z)) return { zoom: z, mid }; // no tighter framing is clean (a friend stepped close): pull back
  }
  return { zoom, mid };
}
