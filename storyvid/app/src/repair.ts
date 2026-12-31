// AUTO-REPAIR (creator 2026-12-20: "is there a way to not have errors at all? I copy-paste them between the WAM and the page").
// Runs BEFORE validation, on a copy of the pasted JSON. It fixes only MECHANICAL slips, where there is one obviously right answer and the story does not change:
//   unknown fields, near-miss menu names (case, spaces, one typo, tiptoe -> sneak), ids written in the wrong case, a word that is not quite in its line,
//   a gap or overlap between scenes, numbers outside their range, a reaction that lands after the next line has started, a missing reaction inside a silence.
// It never invents story (no new characters, props, lines or places), but it DOES fix staging: it keeps or walks in cast members who speak or act. Everything it changes is returned in `fixed`, shown on the page as "auto-fixed", never hidden.
// Anything it cannot fix with certainty stays an error for the WAM. Pure: no node-only code (the page uses it).
import { Series, Episode } from "./schema";
import { PROPS, EMOTES, EXPRESSIONS, MAGIC_OUT, COLORS, ACCESSORIES } from "./menus";
import { findWord } from "./validate";
import { AREAS } from "../../assets/src/backdrops/spots";

/** An icon written as an actor's face -> the closest face. */
const FACE_FOR_ICON: Record<string, string> = { sparkle: "excited", heart: "love" };

type J = any;
const isObj = (x: unknown): x is Record<string, J> => !!x && typeof x === "object" && !Array.isArray(x);
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const norm = (w: string) => w.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
const words = (t: string) => t.trim().split(/\s+/).filter(Boolean);
function dist(a: string, b: string): number {
  let r = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const n = [i];
    for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    r = n;
  }
  return r[b.length];
}
const getAt = (root: J, path: PropertyKey[]): J => path.reduce((o: J, k) => (o === undefined || o === null ? undefined : o[k as any]), root);
const setAt = (root: J, path: PropertyKey[], v: J) => { const p = getAt(root, path.slice(0, -1)); if (p !== undefined && p !== null) p[path[path.length - 1] as any] = v; };
const fmt = (p: PropertyKey[]) => p.reduce<string>((s, k) => (typeof k === "number" ? `${s}[${k}]` : s ? `${s}.${String(k)}` : String(k)), "") || "(top level)";

/** Words a WAM uses for how a character travels, and the menu name that means it (MOVE_HOW). */
const HOW: Record<string, string> = { tiptoe: "sneak", tiptoes: "sneak", tiptoeing: "sneak", creep: "sneak", creeping: "sneak", sneaking: "sneak", sprint: "run", dash: "run", jog: "run", running: "run", skip: "hop", hopping: "hop", stroll: "walk", step: "walk", walking: "walk" };

/** The one menu name a wrong name obviously means: same name in another case / with spaces or hyphens, or exactly one typo. undefined = not sure. */
function nearest(got: string, values: string[]): string | undefined {
  const n = got.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (values.includes(n)) return n;
  // Singular / plural of the same word ("slip" -> "slips"): the story says one, the art is named for two.
  if (values.includes(`${n}s`)) return `${n}s`;
  if (n.endsWith("s") && values.includes(n.slice(0, -1))) return n.slice(0, -1);
  // No typo guessing for THINGS: "rose" is not a mistyped "rope", nor "corn" a mistyped "coin". An unknown thing stays an error (or new:).
  if (n.length < 4 || values.join() === PROPS.join()) return undefined;
  let best: string | undefined, bd = 99, tie = false;
  for (const v of values) { const d = dist(n, v); if (d < bd) { bd = d; best = v; tie = false; } else if (d === bd) tie = true; }
  return bd <= 1 && !tie ? best : undefined;
}

/** Structural repairs driven by the schema's own complaints (unknown fields, wrong enum names, numbers out of range). */
function schemaPass(schema: { safeParse: (x: unknown) => J }, raw: J, file: string, fixed: string[]) {
  for (let pass = 0; pass < 6; pass++) {
    const res = schema.safeParse(raw);
    if (res.success) return;
    let did = false;
    for (const i of res.error.issues as J[]) {
      const path = i.path as PropertyKey[], got = getAt(raw, path), where = `${file}${fmt(path)}`;
      if (i.code === "unrecognized_keys") {
        const o = getAt(raw, path);
        if (isObj(o)) for (const k of i.keys as string[]) { delete o[k]; fixed.push(`${where}: removed the unknown field "${k}".`); did = true; }
      } else if (i.code === "invalid_value") {
        const values = (i.values as unknown[]).map(String);
        if (path.length === 1 && path[0] === "schemaVersion" && ["1", "1.0"].includes(String(got))) { setAt(raw, path, "1.0"); fixed.push(`${where}: set to "1.0".`); did = true; continue; }
        if (typeof got !== "string") continue;
        let fix = path[path.length - 1] === "how" ? HOW[got.trim().toLowerCase()] : undefined;
        if (path[path.length - 1] === "expression") fix = FACE_FOR_ICON[got.trim().toLowerCase()];
        if (!fix || !values.includes(fix)) fix = nearest(got, values);
        if (fix && fix !== got) { setAt(raw, path, fix); fixed.push(`${where}: "${got}" is not a menu name, used "${fix}" (same thing).`); did = true; }
      } else if ((i.code === "too_big" || i.code === "too_small") && i.origin === "number" && typeof got === "number" && i.inclusive !== false) {
        const v = i.code === "too_big" ? Number(i.maximum) : Number(i.minimum);
        if (Number.isFinite(v)) { setAt(raw, path, v); fixed.push(`${where}: ${got} is outside the allowed range, set to ${v}.`); did = true; }
      }
    }
    if (!did) return;
  }
}

/** Case slips in ids ("l3" for L3, "Kiki" for kiki): snap to the id that really exists. */
function snap(o: J, key: string, ids: string[], where: string, fixed: string[]) {
  const v = o?.[key];
  if (typeof v !== "string" || ids.includes(v)) return;
  const hit = ids.find(x => x.toLowerCase() === v.trim().toLowerCase());
  if (hit) { o[key] = hit; fixed.push(`${where}: "${v}" written as "${hit}".`); }
}

export type Repaired = { series: J; episode: J; fixed: string[] };

// A colour the app does not have ("cloud_gray", "brown") stopped the whole video: take the nearest one by its colour word.
const COLOR_WORDS: Record<string, string> = { gray: "silver", grey: "silver", white: "snow_white", black: "charcoal", brown: "cocoa_brown", tan: "caramel", beige: "cream", orange: "sunset_orange", peach: "sunset_orange",
  yellow: "honey_yellow", gold: "honey_yellow", golden: "honey_yellow", green: "leaf_green", teal: "mint", blue: "sky_blue", navy: "ocean_blue", purple: "grape_purple", violet: "lavender", lilac: "lavender", pink: "bubblegum_pink", red: "rose_red" };
function colors(s: J, fixed: string[]) {
  const sets = [...(Array.isArray(s.cast) ? s.cast.map((c: J) => c?.colors) : []), s.series?.themeColors];
  for (const set of sets) if (isObj(set)) for (const [k, v] of Object.entries(set)) {
    if (typeof v !== "string" || (COLORS as readonly string[]).includes(v)) continue;
    const word = v.toLowerCase().split(/[^a-z]+/).reverse().find(w => Object.hasOwn(COLOR_WORDS, w));
    if (!word) continue; // no colour word in it: the checker names the allowed ones
    (set as J)[k] = COLOR_WORDS[word];
    fixed.push(`colour "${v}" is not one the app has: used ${COLOR_WORDS[word]}.`);
  }
}

/** A piece of clothing listed in the wrong place (a bandana on the neck) is moved or swapped. Clothes are never worth stopping the video. */
function clothes(s: J, fixed: string[]) {
  const menus = ACCESSORIES as unknown as Record<string, readonly string[]>;
  (Array.isArray(s.cast) ? s.cast : []).forEach((c: J, i: number) => {
    if (!isObj(c)) return;
    const top = c as J; // writers put "held" beside "accessories": it used to be deleted as an unknown field
    if (typeof top.held === "string") { top.accessories = { held: top.held, ...(isObj(top.accessories) ? top.accessories : {}) }; delete top.held; }
    const a = top.accessories as J;
    if (!isObj(a)) return;
    for (const slot of Object.keys(a)) {
      const v = (a as J)[slot], menu = menus[slot];
      if (!menu || typeof v !== "string" || menu.includes(v) || /^new[:_]/.test(v)) continue;
      delete (a as J)[slot];
      const home = Object.keys(menus).find(k => menus[k]!.includes(v) && !(a as J)[k]);
      const next = slot === "neck" && v === "bandana" ? "scarf_red" : undefined;
      if (next) (a as J)[slot] = next; else if (home) (a as J)[home] = v;
      fixed.push(`series.json cast[${i}].accessories.${slot}: "${v}" cannot be worn there, ${next ? `used "${next}"` : home ? `moved to "${home}"` : "left off"}.`);
    }
  });
}

export function repair(rawSeries: unknown, rawEp: unknown): Repaired {
  const fixed: string[] = [];
  if (!isObj(rawSeries) || !isObj(rawEp)) return { series: rawSeries, episode: rawEp, fixed };
  const s: J = clone(rawSeries), ep: J = clone(rawEp);
  try {
    colors(s, fixed);
    clothes(s, fixed);
    schemaPass(Series, s, "series.json ", fixed);
    schemaPass(Episode, ep, "", fixed);
    story(s, ep, fixed);
    schemaPass(Episode, ep, "", fixed); // numbers that the story pass set (offsetMs, durationMs) must be in range too
  } catch {
    // Repair is a convenience: if it ever trips on a strange file, hand the ORIGINAL to the validator, which explains what is wrong.
    return { series: rawSeries, episode: rawEp, fixed: [] };
  }
  return { series: s, episode: ep, fixed: [...new Set(fixed)] };
}

function story(s: J, ep: J, fixed: string[]) {
  const vo: J[] = Array.isArray(ep.voiceover) ? ep.voiceover.filter(isObj) : [];
  const scenes: J[] = Array.isArray(ep.scenes) ? ep.scenes.filter(isObj) : [];
  if (!vo.length || !scenes.length) return;
  const lines = vo.map(l => String(l.id)), text = (id: string) => vo.find(l => l.id === id)?.text as string | undefined;
  const cast: string[] = Array.isArray(s.cast) ? s.cast.filter(isObj).map((c: J) => String(c.id)) : [];
  const locs: string[] = Array.isArray(s.locations) ? s.locations.filter(isObj).map((l: J) => String(l.id)) : [];

  vo.forEach((l, i) => snap(l, "speaker", ["narrator", ...cast], `voiceover[${i}].speaker`, fixed));
  snap(ep.episode, "coverLine", lines, "episode.coverLine", fixed);
  (Array.isArray(ep.emphasis) ? ep.emphasis : []).forEach((x: J, i: number) => { if (isObj(x)) { snap(x, "line", lines, `emphasis[${i}].line`, fixed); fixWord(x, x, text(x.line), `emphasis[${i}]`, false, fixed); } });
  // Emphasis only colours a caption word: "Three" finds "3", and a word that is nowhere in its line is dropped, never an error.
  if (Array.isArray(ep.emphasis)) ep.emphasis = ep.emphasis.filter((x: J, i: number) => {
    if (!isObj(x) || typeof x.word !== "string" || !lines.includes(x.line as string)) return true;
    const said = String(text(x.line)), has = (w: string) => findWord(said, w).length > 0;
    if (has(x.word)) return true;
    const n = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"].indexOf(x.word.toLowerCase().replace(/[^a-z]/g, ""));
    if (n >= 0 && has(String(n))) { x.word = String(n); delete x.occurrence; return true; }
    fixed.push(`emphasis[${i}]: "${x.word}" is not in line ${x.line}, so it is not highlighted.`);
    return false;
  });

  scenes.forEach((sc, i) => {
    const w = `scenes[${i}]`;
    snap(sc, "location", locs, `${w}.location`, fixed); snap(sc, "from", lines, `${w}.from`, fixed); snap(sc, "to", lines, `${w}.to`, fixed);
    (Array.isArray(sc.actors) ? sc.actors : []).forEach((a: J, j: number) => isObj(a) && snap(a, "character", cast, `${w}.actors[${j}].character`, fixed));
    if (isObj(sc.camera) && sc.camera.target !== "scene") snap(sc.camera, "target", cast, `${w}.camera.target`, fixed);
    (Array.isArray(sc.events) ? sc.events : []).forEach((ev: J, j: number) => {
      if (!isObj(ev)) return;
      const we = `${w}.events[${j}]`;
      // A face used as an emote ("smug") or an icon used as a face ("sparkle"): the name only exists in the other menu, so the event type is what was wrong.
      if (ev.type === "emote" && typeof ev.name === "string") {
        const n = ev.name.trim().toLowerCase();
        if (!EMOTES.includes(n) && EXPRESSIONS.includes(n)) { ev.type = "expression"; ev.value = n; delete ev.name; delete ev.durationMs; delete ev.durationLines; fixed.push(`${we}: "${n}" is a face, not an emote icon; made it an expression event.`); }
      } else if (ev.type === "expression" && typeof ev.value === "string") {
        const n = ev.value.trim().toLowerCase();
        if (!EXPRESSIONS.includes(n) && EMOTES.includes(n)) { ev.type = "emote"; ev.name = n; delete ev.value; fixed.push(`${we}: "${n}" is an icon, not a face; made it an emote event.`); }
      }
      snap(ev, "character", cast, `${we}.character`, fixed);
      if (ev.type === "give") snap(ev, "to", cast, `${we}.to`, fixed);
      if (isObj(ev.at)) { snap(ev.at, "line", lines, `${we}.at.line`, fixed); fixWord(ev.at, ev.at, text(ev.at.line), `${we}.at`, true, fixed); }
    });
    (Array.isArray(sc.onScreenText) ? sc.onScreenText : []).forEach((t: J, j: number) => {
      if (isObj(t) && isObj(t.at)) { snap(t.at, "line", lines, `${w}.onScreenText[${j}].at.line`, fixed); fixWord(t.at, t.at, text(t.at.line), `${w}.onScreenText[${j}].at`, true, fixed); }
    });
  });

  // Scenes must cover every line once, in order. A gap or an overlap: the scene starts at the first line nobody has yet.
  let next = 0;
  scenes.forEach((sc, i) => {
    const a = lines.indexOf(sc.from), b = lines.indexOf(sc.to);
    if (a < 0 || b < 0 || b < a) return;
    if (a !== next && next < lines.length && next <= b) { fixed.push(`scenes[${i}].from: was ${sc.from}, now ${lines[next]} (scenes must cover every line once, in order).`); sc.from = lines[next]; }
    next = Math.max(next, b + 1); // never step back: a scene lying inside an earlier one must not drag a later, correct scene into an overlap
  });
  const last = scenes[scenes.length - 1];
  if (next < lines.length && lines.indexOf(last.to) >= 0) { fixed.push(`scenes[${scenes.length - 1}].to: was ${last.to}, now ${lines[lines.length - 1]} (the last scene must reach the last line).`); last.to = lines[lines.length - 1]; }

  // A thing's "at" must be a spot. A WAM that read "sits on a cookie" writes at: "cookie": use the cookie's own spot.
  scenes.forEach((sc, i) => {
    const props: J[] = Array.isArray(sc.props) ? sc.props.filter(isObj) : [];
    props.forEach(p => {
      const thing = typeof p.at !== "string" ? undefined : PROPS.includes(p.at) ? p.at : PROPS.includes(`${p.at}s`) ? `${p.at}s` : undefined;
      if (!thing) return;
      const real = (h: J) => h !== p && typeof h.at === "string" && !PROPS.includes(h.at) && !PROPS.includes(`${h.at}s`);
      const host = props.find(h => real(h) && h.name === thing) ?? props.find(real);
      if (host) { fixed.push(`scenes[${i}].props: ${p.name} was "at" the thing "${p.at}"; put it at "${host.at}".`); p.at = host.at; }
    });
  });

  // PRESENCE (creator 2026-12-22: stop sending staging slips back to the WAM). Whoever speaks or acts is on screen, whoever was there stays, and whoever is new walks in.
  const inWorld = scenes.some(sc => (sc.actors ?? []).some((a: J) => a?.at) || (sc.events ?? []).some((e: J) => e?.type === "move" || e?.type === "enter"));
  const spotOfChar: Record<string, string> = {}; // character -> the spot they were last at
  let prev: { loc: string; present: string[] } | undefined, skip = false;
  scenes.forEach((sc, i) => {
    const area = AREAS[String((s.locations ?? []).find((l: J) => l?.id === sc.location)?.backdrop)];
    if (!area || !inWorld) { prev = undefined; skip = sc.transitionOut === "time_skip" || !!scenes[i + 1]?.timeJump; return; }
    const events: J[] = Array.isArray(sc.events) ? sc.events : (sc.events = []);
    const actors: J[] = Array.isArray(sc.actors) ? sc.actors : (sc.actors = []);
    const carried = prev && !skip && prev.loc === sc.location ? prev.present : [];
    const fresh = i === 0 || skip || scenes[i - 1].location !== sc.location; // people may simply be standing there: a new place is not a "pop-in"
    const listed = (c: string) => actors.some(a => a?.character === c);
    const entering = (c: string) => events.some(e => e?.type === "enter" && e.character === c);
    const freeSpot = () => {
      const taken = new Set<string>([...actors.map(a => a?.at ?? spotOfChar[a?.character]), ...events.filter(e => e?.type === "enter").map(e => e.to)]);
      const xs = area.spots.filter(p => taken.has(p.name)).map(p => p.x);
      const mid = xs.length ? xs.reduce((t, x) => t + x, 0) / xs.length : area.width / 2;
      const ground = area.spots.filter(p => p.kind === "ground").sort((p, q) => Math.abs(p.x - mid) - Math.abs(q.x - mid));
      return ground.find(p => !taken.has(p.name)) ?? ground[0]!;
    };
    // Come in by the shortest way: the nearest door, or the nearer screen edge.
    const walkIn = (c: string, to: { name: string; x: number }, face?: unknown) => {
      const at = { line: sc.from, edge: "start" };
      const side = to.x < area.width / 2 ? "left" : "right", edge = side === "left" ? to.x : area.width - to.x;
      const door = area.spots.filter(p => p.kind === "door").sort((p, q) => Math.abs(p.x - to.x) - Math.abs(q.x - to.x))[0];
      const from = door && Math.abs(door.x - to.x) < edge ? door.name : side;
      events.unshift({ at, type: "enter", character: c, from, to: to.name });
      if (typeof face === "string") events.unshift({ at, type: "expression", character: c, value: face });
      fixed.push(`scenes[${i}]: ${c} had no way of being there; they now come in from ${from} to ${to.name}.`);
    };
    for (const a of [...actors]) {
      if (!isObj(a) || fresh || carried.includes(a.character) || entering(a.character) || !cast.includes(a.character)) continue;
      const to = area.spots.find(p => p.name === a.at && p.kind === "ground") ?? freeSpot();
      actors.splice(actors.indexOf(a), 1);
      walkIn(a.character, to, a.expression);
    }
    for (const c of carried) if (!listed(c) && !entering(c) && actors.length < 4) { actors.push({ character: c }); fixed.push(`scenes[${i}]: ${c} was still on screen, so they stay.`); }
    const a0 = lines.indexOf(sc.from), a1 = lines.indexOf(sc.to);
    const needed = new Set<string>([
      ...vo.slice(Math.max(a0, 0), a1 + 1).map(l => String(l.speaker)),
      ...events.flatMap(e => [e?.character, e?.type === "give" ? e.to : undefined, e?.type === "camera" || e?.type === "screen" ? e.target : undefined]),
    ].filter((c): c is string => typeof c === "string" && cast.includes(c)));
    for (const c of needed) {
      if (listed(c) || entering(c)) continue;
      if (fresh && actors.length < 4) { actors.push({ character: c, at: freeSpot().name }); fixed.push(`scenes[${i}]: ${c} speaks or acts here, so they are on screen.`); }
      else walkIn(c, freeSpot());
    }
    for (const e of events) {
      // Someone who walks in AND handles a thing in that SAME line sets off when the scene starts, so they have arrived by then. (A later line leaves time to walk, and must not move the entrance the story timed.)
      // (Not the compiler's own entrances (walkMs / magic): it has timed them already, and moving them put a door entrance under the fade.)
      if (e?.type === "enter" && e.walkMs === undefined && !["poof", "drop", "dig"].includes(e.from) && events.some(x => x?.character === e.character && x.at?.line === e.at?.line && ["pick_up", "put_down", "give", "reveal", "eat"].includes(x.type))) e.at = { line: sc.from, edge: "start" };
      // A hand-over comes before either of the two walks away.
      if (e?.type !== "give") continue;
      for (const m of events) {
        const away = m?.type === "move" && (m.to === "exit_left" || m.to === "exit_right" || area.spots.find(p => p.name === m.to)?.kind === "door");
        if (away && m.walkMs === undefined && (m.character === e.character || m.character === e.to) && m.at?.line === e.at?.line) { m.at = { line: e.at.line, edge: "end" }; fixed.push(`scenes[${i}]: ${m.character} now walks off after the hand-over, not before it.`); }
      }
    }
    const present: string[] = [];
    for (const c of new Set<string>([...actors.map(a => a?.character), ...events.filter(e => e?.type === "enter").map(e => e.character)])) {
      const a = actors.find(x => x?.character === c);
      if (a?.at) spotOfChar[c] = a.at;
      const mine = events.filter(e => e?.character === c && (e.type === "move" || e.type === "enter")).sort((p, q) => lines.indexOf(p.at?.line) - lines.indexOf(q.at?.line));
      const last = mine[mine.length - 1];
      if (last) spotOfChar[c] = last.to;
      const gone = last?.type === "move" && (last.to === "exit_left" || last.to === "exit_right" || (MAGIC_OUT as readonly string[]).includes(last.to) || (area.spots.find(p => p.name === last.to)?.kind === "door" && last.inside !== false));
      if (!gone) present.push(c);
    }
    prev = { loc: sc.location, present };
    skip = sc.transitionOut === "time_skip" || !!scenes[i + 1]?.timeJump;
  });

  // Exactly one silent beat short (the script's job, but cheap to add): a 1 s breath late in the episode, before the ending.
  if (vo.length >= 18 && vo.filter(l => typeof l.pause === "number").length === 2) {
    for (let k = vo.length - 2; k > 0; k--)
      if (!vo[k]!.pause && !vo[k - 1]!.pause && !vo[k + 1]!.pause) { vo[k]!.pause = 1; fixed.push(`voiceover: added a 1 s silent beat after ${vo[k]!.id}.`); break; }
  }

  // A body that sags or drops cannot keep grinning: "mo droops" after an earlier "mo happy" turns the face sad.
  const CHEERFUL = ["happy", "laugh", "excited", "smug"];
  scenes.forEach(sc => {
    const events: J[] = Array.isArray(sc.events) ? sc.events : [];
    const face: Record<string, unknown> = {};
    for (const a of Array.isArray(sc.actors) ? sc.actors : []) face[a?.character] = a?.expression;
    const when = (ev: J) => lines.indexOf(ev?.at?.line) * 1e6 + (ev?.at?.edge === "end" ? 2e5 : ev?.at?.word ? 1e5 : 0) + (ev?.at?.offsetMs ?? 0);
    for (const ev of [...events].sort((a, b) => when(a) - when(b))) {
      if (ev?.type === "expression") face[ev.character] = ev.value;
      else if (ev?.type === "action" && (ev.name === "droop" || ev.name === "faint") && CHEERFUL.includes(face[ev.character] as string)) {
        events.push({ at: { ...ev.at }, type: "expression", character: ev.character, value: "sad" });
        face[ev.character] = "sad";
      }
    }
  });

  const pauseOf = (id: string): number => { const p = vo.find(l => l.id === id)?.pause; return typeof p === "number" ? p : 0; };
  scenes.forEach((sc, i) => {
    const events: J[] = Array.isArray(sc.events) ? sc.events : [];
    // A reaction after a line's end can only land inside that line's silence.
    events.forEach((ev, j) => {
      const at = ev?.at;
      if (!isObj(at) || at.edge !== "end" || typeof at.offsetMs !== "number") return;
      const room = pauseOf(at.line) * 1000;
      if (at.offsetMs > room + 150) { const v = Math.max(0, room - 100); fixed.push(`scenes[${i}].events[${j}]: waited ${at.offsetMs} ms after ${at.line}, but the silence there is ${room} ms; now ${v} ms.`); at.offsetMs = v; }
    });
    // A silence with nothing in it: a small "..." bubble over whoever spoke, so the beat is never empty (a placeholder: a real reaction from the WAM is better).
    const lastId = String(sc.to), pause = pauseOf(lastId);
    // (A line that already showed something, a high five or a throw, has earned its quiet: a "..." on top read as awkward silence.)
    const busy = events.some(ev => isObj(ev?.at) && ev.at.line === lastId && ["action", "move", "enter", "give", "pick_up", "put_down", "eat", "change"].includes(ev.type) && ev.name !== "idle");
    if (pause > 0 && !busy && lines.indexOf(lastId) >= 0 && !events.some(ev => isObj(ev?.at) && ev.at.line === lastId && (ev.at.edge === "end" ? (ev.at.offsetMs ?? 0) > 0 || (ev.type === "expression" && ev.value !== "neutral") : (ev.at.offsetMs ?? 0) > 1500))) {
      const here = [...(Array.isArray(sc.actors) ? sc.actors : []).map((a: J) => a?.character), ...events.filter(ev => ev?.type === "enter").map(ev => ev.character)].filter((x): x is string => typeof x === "string");
      const speaker = vo.find(l => l.id === lastId)?.speaker as string | undefined;
      const who = speaker && here.includes(speaker) ? speaker : here[0];
      if (who) {
        const off = Math.max(0, Math.min(400, pause * 1000 - 100));
        events.push({ at: { line: lastId, edge: "end", offsetMs: off }, type: "emote", character: who, name: "dots", durationMs: Math.max(500, pause * 1000 - 200) });
        sc.events = events;
        fixed.push(`scenes[${i}]: nothing happened in the ${pause} s of silence after ${lastId}; added a "dots" bubble over ${who} as a placeholder.`);
      }
    }
  });
}

/** `at.word` (or an emphasis word) that is not in its line: the closest real word; for events with no close word, the start of the line. */
function fixWord(holder: J, at: J, lineText: string | undefined, where: string, canEdge: boolean, fixed: string[]) {
  if (typeof at.word !== "string" || lineText === undefined) return;
  const ws = words(lineText).map(norm).filter(Boolean);
  const count = (w: string) => ws.filter(x => x === norm(w)).length;
  const n = count(at.word);
  if (n === 0) {
    const first = at.word.trim().split(/\s+/)[0] ?? "";
    const target = norm(count(first) ? first : at.word);
    if (count(first)) { fixed.push(`${where}.word: "${at.word}" is not one word of the line, used "${first}".`); holder.word = first; return; }
    let best = "", bd = 99;
    for (const c of ws) { const d = dist(target, c); if (d < bd) { bd = d; best = c; } }
    if (best && bd <= Math.max(1, Math.floor(target.length / 3))) { fixed.push(`${where}.word: "${at.word}" is not in the line, used "${best}".`); holder.word = best; delete holder.occurrence; return; }
    if (canEdge) { fixed.push(`${where}.word: "${at.word}" is not in the line, so it now happens at the start of the line.`); delete holder.word; delete holder.occurrence; holder.edge = "start"; }
  } else if (typeof at.occurrence === "number" && at.occurrence > n) {
    fixed.push(`${where}.occurrence: "${at.word}" appears ${n} time(s), so occurrence ${at.occurrence} became ${n}.`); holder.occurrence = n;
  }
}
