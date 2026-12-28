import { z } from "zod";
import * as M from "./menus";
import { Series, Episode, type SeriesT, type EpisodeT } from "./schema";
import { AREAS } from "../../assets/src/backdrops/spots";
import { continuity } from "./continuity";
import { PACE, WORDS_PER_SECOND } from "./pace";

const fmt = (p: PropertyKey[]) => p.reduce<string>((s, k) => typeof k === "number" ? `${s}[${k}]` : s ? `${s}.${String(k)}` : String(k), "") || "(top level)";
function dist(a: string, b: string): number {
  let r = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const n = [i];
    for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    r = n;
  }
  return r[b.length];
}
function suggest(x: unknown, xs: readonly unknown[]) {
  if (typeof x !== "string") return "";
  const c = xs.map(String);
  const inside = c.filter(v => x.includes(v)).sort((a, b) => b.length - a.length)[0];
  const best = inside ?? c.sort((a, b) => dist(x, a) - dist(x, b))[0];
  return best && (inside || dist(x, best) <= Math.max(2, x.length / 3)) ? ` Did you mean "${best}"?` : "";
}
const LABELS: [string, readonly string[]][] = [["sfx", M.SFX], ["expression", M.EXPRESSIONS], ["action", M.ACTIONS], ["emote", M.EMOTES], ["prop", M.PROPS], ["camera move", M.CAMERA_MOVES], ["screen effect", M.SCREEN_EFFECTS], ["transition", M.TRANSITIONS], ["music", M.MUSIC], ["backdrop", M.BACKDROPS], ["species", M.SPECIES], ["color", M.COLORS], ["slot", M.SLOTS], ["enter", M.ENTER], ["prop enter", M.PROP_ENTER], ["how", M.MOVE_HOW], ["reveal from", M.REVEAL_FROM]];
const label = (xs: readonly unknown[]) => { const l = LABELS.find(([, v]) => v.join() === xs.join()); return l ? ` ${l[0]}` : ""; };
function zodErrors(file: string, err: z.ZodError, raw: unknown): string[] {
  return err.issues.map(i => {
    const got = i.path.reduce<any>((o, k) => o?.[k as any], raw);
    const where = file + fmt(i.path);
    if (i.code === "invalid_value") return got === undefined
      ? `${where}: this field is missing. Allowed: ${i.values.join(", ")}.`
      : `${where}: ${JSON.stringify(got)} is not allowed. Allowed${label(i.values)}: ${i.values.join(", ")}.${suggest(got, i.values)}`;
    if (i.code === "unrecognized_keys") return `${where}: remove or rename unknown field(s): ${i.keys.join(", ")}.`;
    if (i.code === "invalid_union" && i.path.at(-1) === "type") return `${where}: ${JSON.stringify(got)} is not an event type. Allowed: expression, action, emote, sfx, camera, screen, prop, music, move, enter, pick_up, put_down, give, reveal, closeup, change, think, eat.`;
    if (got === undefined) return `${where}: this field is missing. Add it.`;
    return `${where}: ${i.message} (you wrote ${JSON.stringify(got)}).`;
  });
}

import { spokenCount } from "./numbers";
export const words = (t: string) => t.trim().split(/\s+/);
const norm = (w: string) => w.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
/** Positions (in words(text)) where the quoted word appears. */
export const findWord = (text: string, word: string) => words(text).flatMap((w, i) => norm(w) && norm(w) === norm(word) ? [i] : []);

export type Result = { errors: string[]; warnings: string[]; series?: SeriesT; episode?: EpisodeT };

export function validate(rawSeries: unknown, rawEp: unknown): Result {
  const s = Series.safeParse(rawSeries), p = Episode.safeParse(rawEp);
  const errors = [...(s.success ? [] : zodErrors("series.json ", s.error, rawSeries)), ...(p.success ? [] : zodErrors("", p.error, rawEp))];
  const warnings: string[] = [];
  if (!s.success || !p.success) return { errors, warnings };
  const series = s.data, ep = p.data;
  const dup = (what: string, ids: string[]) => ids.forEach((x, i) => ids.indexOf(x) !== i && errors.push(`${what}: id "${x}" is used twice. Make every id unique.`));
  dup("cast", series.cast.map(c => c.id)); dup("locations", series.locations.map(l => l.id));
  dup("voiceover", ep.voiceover.map(l => l.id)); dup("scenes", ep.scenes.map(x => x.id));
  const cast = series.cast.map(c => c.id), locs = series.locations.map(l => l.id);
  const lines = ep.voiceover.map(l => l.id);
  const ref = (where: string, x: string, xs: string[], what: string) => { if (!xs.includes(x)) errors.push(`${where}: "${x}" is not a ${what}. Allowed: ${xs.join(", ")}.${suggest(x, xs)}`); };
  const word = (where: string, at: { line: string; word: string; occurrence?: number }) => {
    const l = ep.voiceover.find(v => v.id === at.line);
    if (!l) return;
    const n = findWord(l.text, at.word).length;
    if (!n) errors.push(`${where}.word: "${at.word}" is not in line ${at.line}. The words in ${at.line} are: ${words(l.text).map(norm).filter(Boolean).join(", ")}.${suggest(norm(at.word), words(l.text).map(norm).filter(Boolean))}`);
    else if ((at.occurrence ?? 1) > n) errors.push(`${where}.occurrence: "${at.word}" appears ${n} time(s) in line ${at.line}, so occurrence must be 1 to ${n} (you wrote ${at.occurrence}).`);
  };
  ep.voiceover.forEach((l, i) => ref(`voiceover[${i}].speaker`, l.speaker, ["narrator", ...cast], "speaker"));
  let next = 0;
  ep.scenes.forEach((sc, i) => {
    const w = `scenes[${i}]`;
    ref(`${w}.location`, sc.location, locs, "location id");
    ref(`${w}.from`, sc.from, lines, "voiceover line id"); ref(`${w}.to`, sc.to, lines, "voiceover line id");
    const a = lines.indexOf(sc.from), b = lines.indexOf(sc.to);
    if (a >= 0 && b >= 0) {
      if (b < a) errors.push(`${w}: "to" (${sc.to}) comes before "from" (${sc.from}).`);
      else {
        if (a !== next) errors.push(`${w}.from: must be ${lines[next] ?? "nothing (all lines are already covered)"} but is ${sc.from}. Scenes must cover every line once, in order, with no gaps or overlaps.`);
        next = b + 1;
      }
    }
    sc.actors.forEach((x, j) => ref(`${w}.actors[${j}].character`, x.character, cast, "cast id"));
    const back = series.locations.find(l => l.id === sc.location)?.backdrop ?? "";
    const spots = AREAS[back]?.spots ?? [], spotIds = spots.map(s => s.name);
    sc.actors.forEach((x, j) => {
      if (x.at === undefined) return;
      if (!spots.length) warnings.push(`${w}.actors[${j}].at: the backdrop "${back}" has no named spots yet, so "at" is ignored and the slot is used.`);
      else ref(`${w}.actors[${j}].at`, x.at, spotIds, "spot of this backdrop");
    });
    sc.props.forEach((x, j) => {
      if (!x.slot && !x.at) errors.push(`${w}.props[${j}]: needs "slot", or "at" (a spot of the area) in world mode.`);
      if (x.at && !spots.length) warnings.push(`${w}.props[${j}].at: the backdrop "${back}" has no named spots yet, so "at" is ignored.`);
    });
    if (["follow", "push_to_face"].includes(sc.camera.move) && sc.camera.target === "scene") errors.push(`${w}.camera: "${sc.camera.move}" needs "target" set to a cast id.`);
    // On screen = listed in actors, or walks in through an `enter` event of this scene.
    const here = [...sc.actors.map(x => x.character), ...sc.events.flatMap(ev => (ev.type === "enter" ? [ev.character] : []))];
    const talkers = new Set(ep.voiceover.slice(Math.max(a, 0), b + 1).map(l => l.speaker));
    talkers.forEach(t => { if (cast.includes(t) && !here.includes(t)) warnings.push(`${w}: ${t} speaks in this scene but is not on screen. Add them to the scene's actors or give them an enter event.`); });
    const inScene = (where: string, x: string) => {
      if (!cast.includes(x)) ref(where, x, cast, "cast id");
      else if (!here.includes(x)) warnings.push(`${where}: "${x}" is not on screen in this scene, so this does not show.`);
    };
    if (sc.camera.target !== "scene") inScene(`${w}.camera.target`, sc.camera.target);
    const anchor = (where: string, at: { line: string; word?: string; occurrence?: number }) => {
      ref(`${where}.at.line`, at.line, lines, "voiceover line id");
      if (at.word !== undefined) word(`${where}.at`, { ...at, word: at.word });
      const k = lines.indexOf(at.line);
      if (k >= 0 && a >= 0 && b >= a && (k < a || k > b)) warnings.push(`${where}.at.line: ${at.line} is outside this scene (${sc.from} to ${sc.to}), so it will not play as expected.`);
    };
    sc.events.forEach((ev, j) => {
      const we = `${w}.events[${j}]`;
      anchor(we, ev.at);
      if ("character" in ev) inScene(`${we}.character`, ev.character);
      if (ev.type === "give") inScene(`${we}.to`, ev.to);
      if (ev.type === "camera") {
        if (ev.target !== "scene") inScene(`${we}.target`, ev.target);
        if (["follow", "push_to_face"].includes(ev.move) && ev.target === "scene") errors.push(`${we}: "${ev.move}" needs "target" set to a cast id.`);
      }
      if (ev.type === "screen") {
        if (ev.target !== undefined && ev.target !== "scene") inScene(`${we}.target`, ev.target);
        else if (ev.name === "spotlight") errors.push(`${we}: "spotlight" needs "target" set to a cast id.`);
      }
      if (ev.type === "prop" && ev.op === "show" && !ev.slot) errors.push(`${we}: a prop with "op":"show" needs a "slot".`);
      if ((ev.type === "move" || ev.type === "enter") && !spots.length) warnings.push(`${we}: the backdrop "${back}" has no named spots yet, so this ${ev.type} event is ignored.`);
      else if (ev.type === "move") ref(`${we}.to`, ev.to, [...spotIds, "exit_left", "exit_right", ...M.MAGIC_OUT], "spot of this backdrop, exit_left/exit_right, or a magic exit");
      else if (ev.type === "enter") {
        ref(`${we}.from`, ev.from, [...spots.filter(s => s.kind !== "ground").map(s => s.name), "left", "right", ...M.MAGIC_IN], "door/window spot of this backdrop, screen edge (left/right), or a magic entrance");
        ref(`${we}.to`, ev.to, spotIds, "spot of this backdrop");
      }
    });
    sc.onScreenText.forEach((t, j) => anchor(`${w}.onScreenText[${j}]`, t.at));
    const n = ep.voiceover.slice(a, b + 1).reduce((t, l) => t + spokenCount(l.text), 0);
    if (a >= 0 && b >= a && n / WORDS_PER_SECOND > 6 && sc.events.length < 2) warnings.push(`${w}: about ${Math.round(n / WORDS_PER_SECOND)} s long with ${sc.events.length} event(s). Add events so something changes every 4-5 s.`);
    if (i >= 2 && [i - 1, i - 2].every(k => ep.scenes[k].camera.move === sc.camera.move)) warnings.push(`${w}.camera: "${sc.camera.move}" is used 3 scenes in a row.`);
  });
  if (next < lines.length) errors.push(`scenes: lines from ${lines[next]} onward are not inside any scene.`);
  ep.emphasis.forEach((x, i) => { ref(`emphasis[${i}].line`, x.line, lines, "voiceover line id"); word(`emphasis[${i}]`, x); });
  if (ep.episode.coverLine !== undefined) ref("episode.coverLine", ep.episode.coverLine, lines, "voiceover line id");
  const total = ep.voiceover.reduce((t, l) => t + spokenCount(l.text), 0);
  if (total < PACE.words.min || total > PACE.words.max) warnings.push(`voiceover: ${total} words. Aim for ${PACE.words.min}-${PACE.words.max} (about 90 s with the breaths between lines).`);
  if (ep.voiceover.length < PACE.lines.min || ep.voiceover.length > PACE.lines.max) warnings.push(`voiceover: ${ep.voiceover.length} lines. Aim for ${PACE.lines.min}-${PACE.lines.max}.`);
  // Silence + show-don't-tell audit. Warnings only: prompts p05-p08 ask for these, a script that skips them still plays.
  const pauses = ep.voiceover.filter(l => l.pause !== undefined);
  const silence = pauses.reduce((t, l) => t + (l.pause ?? 0), 0);
  if (pauses.length < PACE.pauses.min) warnings.push(`voiceover: ${pauses.length} silent beat(s) (lines with "pause"). A good episode has ${PACE.pauses.min} to ${PACE.pauses.max}: a reaction after the twist, after a joke, before a surprise.`);
  else if (pauses.length > PACE.pauses.max) warnings.push(`voiceover: ${pauses.length} lines have a pause. More than ${PACE.pauses.max} makes the video feel slow.`);
  if (silence > PACE.pauses.maxSeconds) warnings.push(`voiceover: ${silence} s of pauses in total. Keep it to about ${PACE.pauses.maxSeconds} s.`);
  ep.scenes.forEach((sc, i) => {
    const last = ep.voiceover[lines.indexOf(sc.to)];
    // (something shown during the line itself, a high five or a throw, earns the quiet too: the same rule as the filler bubble in repair.ts)
    if (last?.pause !== undefined && !sc.events.some(ev => "edge" in ev.at && ev.at.line === last.id && ((ev.at.offsetMs ?? 0) > (ev.at.edge === "end" ? 0 : 1500) || (ev.at.edge === "end" && ev.type === "expression" && ev.value !== "neutral") || (["action", "move", "enter", "give", "pick_up", "put_down", "eat", "change"].includes(ev.type) && (ev as { name?: string }).name !== "idle"))))
      warnings.push(`scenes[${i}]: ${last.id} is followed by ${last.pause} s of silence but nothing happens in it. Add a reaction (expression, emote or action) at {"line":"${last.id}","edge":"end","offsetMs":400}.`);
    sc.events.forEach((ev, j) => {
      const at = ev.at;
      if (!("edge" in at) || at.edge !== "end") return;
      const off = at.offsetMs ?? 0, room = (ep.voiceover.find(l => l.id === at.line)?.pause ?? 0) * 1000;
      if (off > room + 150) warnings.push(`scenes[${i}].events[${j}]: waits ${off} ms after ${at.line} ends, but the silence after ${at.line} is ${room ? `only ${room} ms` : "0 (it has no pause)"}, so it lands after the next line has started. Lower offsetMs or give ${at.line} a longer pause.`);
    });
  });
  const nar = ep.voiceover.filter(l => l.speaker === "narrator").length;
  if (nar * 2 > ep.voiceover.length) warnings.push(`voiceover: ${nar} of ${ep.voiceover.length} lines are the narrator. Aim for at least half spoken by characters: let them say it and let the picture show the rest.`);
  let run = 0;
  ep.voiceover.forEach(l => { run = l.speaker === "narrator" ? run + 1 : 0; if (run === 4) warnings.push(`voiceover: the narrator speaks 4 lines in a row, ending at ${l.id}. Break it up with a character line or a pause.`); });
  const first = ep.voiceover[0], sc0 = ep.scenes[0];
  const early = [...sc0.events, ...sc0.onScreenText].some(x => x.at.line === first.id && (("word" in x.at && (findWord(first.text, x.at.word)[(x.at.occurrence ?? 1) - 1] ?? 99) < 5) || ("edge" in x.at && x.at.edge === "start")));
  if (!early) warnings.push("scenes[0]: nothing happens in the first 2 seconds (weak hook). Add an event on the first words of the first line.");
  if (!ep.episode.endCard.nextTeaser && ep.episode.number < 8) warnings.push("episode.endCard.nextTeaser is empty. Add a cliffhanger teaser.");
  if (ep.scenes.length > PACE.scenes.max || ep.scenes.length < PACE.scenes.min) warnings.push(`scenes: there are ${ep.scenes.length}. Aim for ${PACE.scenes.min} to ${PACE.scenes.max}: a scene is one place, one time of day and one group of characters, and it runs several lines.`);
  // Cross-scene continuity (pop-ins, vanishings, teleports, time of day). Story order of an anchor = line index, then word position.
  const order = (at: { line: string; word?: string; occurrence?: number; edge?: string; offsetMs?: number }) => {
    const li = lines.indexOf(at.line), text = ep.voiceover[li]?.text ?? "";
    const wi = at.word !== undefined ? (findWord(text, at.word)[(at.occurrence ?? 1) - 1] ?? 0) : at.edge === "end" ? 999 : 0;
    return li * 1000 + wi + (at.offsetMs ?? 0) / 1000;
  };
  const cont = continuity(series, ep, order, b => (AREAS[b]?.spots.length ?? 0) > 0, (b, n) => AREAS[b]?.spots.find(s => s.name === n)?.kind);
  // STAGING never blocks the video and is not listed (creator 2026-12-22: nothing on that list could be acted on). repair.ts fixes what it can before this;
  // the renderer skips or fudges an impossible item event.
  warnings.push(...cont.warnings);
  // Things (objects): trackThings' own messages are for tests and debugging; only what it DOES matters here (world.ts runs it again to draw).
  return { errors, warnings, series, episode: ep };
}
