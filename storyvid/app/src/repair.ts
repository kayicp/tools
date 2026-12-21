// AUTO-REPAIR (creator 2026-12-20: "is there a way to not have errors at all? I copy-paste them between the WAM and the page").
// Runs BEFORE validation, on a copy of the pasted JSON. It fixes only MECHANICAL slips, where there is one obviously right answer and the story does not change:
//   unknown fields, near-miss menu names (case, spaces, one typo, tiptoe -> sneak), ids written in the wrong case, a word that is not quite in its line,
//   a gap or overlap between scenes, numbers outside their range, a reaction that lands after the next line has started, a missing reaction inside a silence.
// It never invents story: it never adds characters, props, lines or places. Everything it changes is returned in `fixed`, shown on the page as "auto-fixed", never hidden.
// Anything it cannot fix with certainty stays an error for the WAM. Pure: no node-only code (the page uses it).
import { Series, Episode } from "./schema";
import { PROPS } from "./menus";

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

export function repair(rawSeries: unknown, rawEp: unknown): Repaired {
  const fixed: string[] = [];
  if (!isObj(rawSeries) || !isObj(rawEp)) return { series: rawSeries, episode: rawEp, fixed };
  const s: J = clone(rawSeries), ep: J = clone(rawEp);
  try {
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

  scenes.forEach((sc, i) => {
    const w = `scenes[${i}]`;
    snap(sc, "location", locs, `${w}.location`, fixed); snap(sc, "from", lines, `${w}.from`, fixed); snap(sc, "to", lines, `${w}.to`, fixed);
    (Array.isArray(sc.actors) ? sc.actors : []).forEach((a: J, j: number) => isObj(a) && snap(a, "character", cast, `${w}.actors[${j}].character`, fixed));
    if (isObj(sc.camera) && sc.camera.target !== "scene") snap(sc.camera, "target", cast, `${w}.camera.target`, fixed);
    (Array.isArray(sc.events) ? sc.events : []).forEach((ev: J, j: number) => {
      if (!isObj(ev)) return;
      const we = `${w}.events[${j}]`;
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
    if (pause > 0 && lines.indexOf(lastId) >= 0 && !events.some(ev => isObj(ev?.at) && ev.at.edge === "end" && ev.at.line === lastId && (ev.at.offsetMs ?? 0) > 0)) {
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
