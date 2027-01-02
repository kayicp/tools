// Shot choice: the picture CUTS between shots that each have a SUBJECT, the way a dialogue is edited. Not everyone has to be in the picture.
// Speaker = a single. Narrator naming one friend = that friend. A listener's reaction = a single on the listener. Movement or a shared
// action = the people in it. Narrator otherwise = wide. Others are left fully out, or taken fully in: a face is never sliced by the edge.
// Pure functions (Remotion renders out of order).

export type ShotLine = { start: number; end: number; speaker: string; text: string };
export type Reaction = { t: number; who: string };
export type Shot = { start: number; end: number; wish: number; subject: string[] | null }; // null = everyone
/** A character (or a thing that must stay visible) at one moment: screen x before the zoom, half width, and whether they are on the move. */
export type Who = { id: string; x: number; reach: number; busy: boolean };
export const SHOT = { single: 1.7, medium: 1.35, near: 1.45, reaction: 1.8, again: 1.45, most: 2.1, open: 2.4, creep: 0.035, shortest: 2.4, quickest: 1.4, react: 1.6, look: 1.8, hold: 2.2, long: 4.2, together: 9, faceEdge: 165 }; // faceEdge = half a head: this far past the side and no face shows

/** The shots of one scene: a cut at the start of a line, plus cuts to whoever reacts. */
export function shotsOf(lines: ShotLine[], reactions: Reaction[], names: [id: string, name: string][], end: number, lead?: string): Shot[] {
  const ids = new Set(names.map(n => n[0]));
  const named = (text: string): string[] => [...new Set(names.filter(([, n]) => new RegExp(`\\b${n.replace(/[^\p{L}\p{N} ]/gu, "")}\\b`, "iu").test(text)).map(n => n[0]))];
  const cuts: { t: number; subject: string[] | null; wish: number; min: number }[] = [];
  lines.forEach((l, i) => {
    const hit = ids.has(l.speaker) ? [l.speaker] : named(l.text);
    // The very first picture of the video is a face, not a row of small friends: `lead` is whose (the scroll-stopper).
    if (i === 0 && lead) cuts.push({ t: l.start, subject: [hit.length === 1 && hit[0] === lead ? hit[0] : lead], wish: SHOT.most, min: SHOT.shortest });
    else cuts.push(hit.length === 1 ? { t: l.start, subject: hit, wish: SHOT.single, min: SHOT.shortest } : { t: l.start, subject: null, wish: 1, min: SHOT.shortest });
    // a long speech: look at who is listening for the rest of it
    const other = lines.slice(0, i).reverse().find(o => o.speaker !== l.speaker && ids.has(o.speaker))?.speaker;
    if (other && ids.has(l.speaker) && l.end - l.start > SHOT.long) cuts.push({ t: l.start + (l.end - l.start) * 0.6, subject: [other], wish: SHOT.medium, min: SHOT.react });
  });
  for (const r of reactions) if (lines.find(l => r.t >= l.start && r.t < l.end)?.speaker !== r.who) cuts.push({ t: r.t, subject: [r.who], wish: SHOT.reaction, min: SHOT.react });
  // A talk of single faces never showed the two friends together (a whole video about staying beside someone, never both in one picture).
  // So after SHOT.together seconds of singles, the next line is shot on the speaker AND the one they are talking with.
  let both = lines[0]?.start ?? 0;
  for (const c of cuts.filter(c => c.min === SHOT.shortest)) {
    const i = lines.findIndex(l => l.start === c.t), me = c.subject?.length === 1 ? c.subject[0]! : undefined;
    if (!c.subject) { both = c.t; continue; }
    if (i < 1 || !me || lines[i]!.speaker !== me || c.t - both < SHOT.together) continue;
    const other = lines.slice(0, i).reverse().find(o => o.speaker !== me && ids.has(o.speaker))?.speaker;
    if (other) { c.subject = [me, other]; c.wish = SHOT.medium; both = c.t; }
  }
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
    // The same subject again: stay on them, at a clearly different size. (It stepped back to everyone, and a speaker with two lines went tiny at
    // the emotional point. A close shot is slid away from the neighbours now, so the two sizes do come out different.)
    if (prev && String(prev.subject) === String(subject)) {
      if (!subject || c.t - prev.start < SHOT.shortest) continue;
      wish = prev.wish > SHOT.again ? SHOT.again : SHOT.reaction;
    }
    if (prev) prev.end = c.t;
    out.push({ start: c.t, end, wish, subject });
  }
  return out;
}

/** A close shot of `ids` (one friend, or two side by side) slid AWAY from the others: their faces wholly in, every other face out. The picture's centre, or undefined. */
function slid(m: Who[], ids: string[], zoom: number, [left, right]: [number, number], head: number): number | undefined {
  const mine = m.filter(q => ids.includes(q.id)), half = 540 / zoom;
  if (mine.length < ids.length || mine.some(q => q.reach + 10 > half)) return undefined; // not there, or lying down: too wide
  const min = Math.min(...mine.map(q => q.x)), max = Math.max(...mine.map(q => q.x));
  const own = ids.length > 1 ? head : head * 1.07; // a single face gets a little air; a pair has none to give
  let lo = Math.max(left + half, max + own - half), hi = Math.min(right - half, min - own + half);
  for (const o of m) {
    if (ids.includes(o.id) || o.id.startsWith("thing:")) continue;
    if (o.x < min) lo = Math.max(lo, o.x + head * 1.2 + half); // 1.07 + 1.2 must stay under GAP / head (320 / 140), or friends standing GAP apart get no close shot
    else if (o.x > max) hi = Math.min(hi, o.x - head * 1.2 - half);
    else return undefined;
  }
  const slack = Math.min((hi - lo) / 2, head * 0.25); // not right on a limit when there is room: a drawn head leans a little
  return lo <= hi ? Math.min(hi - slack, Math.max(lo + slack, (min + max) / 2)) : undefined;
}

/** What a speaker's close shot may hold: them alone, else (standing between two) them and one neighbour, the nearer first. */
function closeOn(m: Who[], id: string): string[][] {
  const me = m.find(q => q.id === id);
  if (!me) return [];
  const others = m.filter(q => q.id !== id && !q.id.startsWith("thing:")).sort((a, b) => Number(b.busy) - Number(a.busy) || Math.abs(a.x - me.x) - Math.abs(b.x - me.x));
  return [[id], ...others.map(o => [id, o.id])];
}
const PAIR = 1.5; // the least zoom a close shot is worth

/** The stretch [a, b] of a shot's moments around moment k that is all crowded or all clean.
 *  No stretch is shorter than SHOT.hold: a crowded one is stretched to that, and a clean one that is then too short counts as crowded. */
function stretch(moments: Who[][], k: number, isCrowded: (m: Who[]) => boolean): { a: number; b: number; crowded: boolean } {
  const least = Math.ceil(SHOT.hold / 0.2), n = moments.length, crowded = moments.map(isCrowded);
  const fill = (want: boolean) => {
    const was = [...crowded]; // stretches are read from before this pass: a padded one was padded again and again, until it filled the shot
    for (let a = 0, b = 0; a < n; a = b) {
      for (b = a; b < n && was[b] === was[a]; ) b++;
      if (was[a] !== want || b - a >= least) continue;
      if (want) { const from = Math.max(0, Math.min(a, n - least)); for (let j = from; j < Math.min(n, from + least); j++) crowded[j] = true; }
      else for (let j = a; j < b; j++) crowded[j] = true;
    }
  };
  fill(true);
  fill(false);
  const at = Math.min(n - 1, Math.max(0, k));
  let a = at, b = at;
  while (a > 0 && crowded[a - 1] === crowded[at]) a--;
  while (b + 1 < n && crowded[b + 1] === crowded[at]) b++;
  return { a, b, crowded: crowded[at]! };
}

/** Zoom and zoom centre for time t. `at` lists who is where at a moment. */
export function frameShot(shots: Shot[], opening: boolean, t: number, at: (u: number) => Who[], set: (u: number) => [left: number, right: number] = () => [0, 1080], most = SHOT.most, head = SHOT.faceEdge): { zoom: number; mid: number } { // head = half a head as drawn
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1]!.start) i++;
  let s = shots[i];
  const first = opening && i === 0 && most === SHOT.most; // the first picture may come closer than any later one
  const top = first ? SHOT.open : SHOT.most;
  if (first) most = top;
  const flat = { zoom: 1, mid: 540 };
  if (!s) return flat;
  const moments: Who[][] = [];
  for (let u = s.start; ; u += 0.2) {
    moments.push(at(Math.min(u, s.end - 0.02)));
    if (u >= s.end - 0.02) break;
  }
  const seen = (q: Who) => q.x >= 0 && q.x <= 1080;
  // Someone walking through or standing close makes the shot wide only WHILE that lasts. (One step at the start used to keep the whole shot wide, 9 s of tiny faces.)
  const alone = s.subject?.length === 1 ? s.subject[0]! : undefined, edges = set(t);
  const k = Math.floor((t - s.start) / 0.2), here = at(Math.min(Math.max(t, s.start), s.end - 0.02));
  const groups = alone ? closeOn(here, alone) : [], fits = (ids: string[]) => (m: Who[]) => slid(m, ids, ids.length > 1 ? PAIR : top, edges, head) !== undefined;
  const cut = (from: number, to: number) => ({ start: s!.start + from * 0.2, end: to + 1 >= moments.length ? s!.end : s!.start + (to + 1) * 0.2 });
  const creepOf = (u: { start: number; end: number }) => { const age = Math.min(1, Math.max(0, (t - u.start) / (u.end - u.start))); return 1 + SHOT.creep * (opening && i === 0 ? -age : age); };
  // a close shot, over the stretch of the shot in which THIS one can be held. (Each kind is judged by itself: "some close shot fits at every moment" did not mean one fits them all.)
  for (const ids of groups) {
    const run = stretch(moments, k, m => m.some(o => !ids.includes(o.id) && o.busy && seen(o)) || !fits(ids)(m));
    if (run.crowded) continue;
    const held = moments.slice(run.a, run.b + 1), clean = (z: number) => held.every(m => slid(m, ids, z, edges, head) !== undefined);
    const tries: number[] = [];
    for (let z = Math.min(s.wish, most); z <= most + 1e-9; z += 0.05) tries.push(z);
    for (let z = Math.min(s.wish, most) - 0.05; z >= PAIR - 1e-9; z -= 0.05) tries.push(z);
    const z = tries.find(clean);
    if (z === undefined) continue;
    const zoom = Math.min(most, z * creepOf(cut(run.a, run.b)));
    const mid = slid(here, ids, zoom, set(t), head);
    if (mid !== undefined) return { zoom, mid };
    const held_ = slid(here, ids, z, set(t), head); // no room for the slow creep (the opening's closest fit): hold still, keep the face
    if (first && held_ !== undefined) return { zoom: z, mid: held_ };
  }
  if (s.subject) {
    const run = stretch(moments, k, m => m.some(o => !s!.subject!.includes(o.id) && !o.id.startsWith("thing:") && seen(o)
      && (o.busy || (!groups.some(ids => fits(ids)(m)) && m.some(q => s!.subject!.includes(q.id) && Math.abs(o.x - q.x) < 540 / SHOT.most + head)))));
    if (run.a > 0 || run.b < moments.length - 1) {
      s = { ...s, ...cut(run.a, run.b) };
      moments.splice(run.b + 1);
      moments.splice(0, run.a);
    }
  }
  const creep = creepOf(s);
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
  zoom = Math.max(1, zoom * creep);
  // the centre follows the subject through the shot
  const now = spanOf(at(Math.min(Math.max(t, s.start), s.end - 0.02))) ?? spans.find(p => p);
  const mid = now ? (now[0] + now[1]) / 2 : 540;
  // the camera stops at the ends of the set, so the subject is not always in the centre: push in until nobody left out shows half a face
  const [left, right] = set(t), others = at(t).filter(q => !members.has(q.id));
  const sliced = (z: number) => {
    const half = 540 / z, c = Math.min(Math.max(mid, left + half), right - half);
    return others.some(o => [c - half, c + half].some(edge => Math.abs(o.x - edge) < head * 0.8));
  };
  if (zoom > 1.05) { // a gentle zoom slices too: someone running off left a picture with half a friend at each side
    for (let z = zoom; z <= Math.min(most, fit); z += 0.05) if (!sliced(z)) return { zoom: z, mid };
    for (let z = zoom - 0.05; z > 1; z -= 0.05) if (!sliced(z)) return { zoom: z, mid }; // no tighter framing is clean (a friend stepped close): pull back
    return flat; // no framing is clean: the whole picture
  }
  return { zoom, mid };
}
