import { z } from "zod";
import * as M from "./menus";
import { Series, Episode, type SeriesT, type EpisodeT } from "./schema";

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
const LABELS: [string, readonly string[]][] = [["sfx", M.SFX], ["expression", M.EXPRESSIONS], ["action", M.ACTIONS], ["emote", M.EMOTES], ["prop", M.PROPS], ["camera move", M.CAMERA_MOVES], ["screen effect", M.SCREEN_EFFECTS], ["transition", M.TRANSITIONS], ["music", M.MUSIC], ["backdrop", M.BACKDROPS], ["species", M.SPECIES], ["color", M.COLORS], ["slot", M.SLOTS], ["enter", M.ENTER], ["prop enter", M.PROP_ENTER]];
const label = (xs: readonly unknown[]) => { const l = LABELS.find(([, v]) => v.join() === xs.join()); return l ? ` ${l[0]}` : ""; };
function zodErrors(file: string, err: z.ZodError, raw: unknown): string[] {
  return err.issues.map(i => {
    const got = i.path.reduce<any>((o, k) => o?.[k as any], raw);
    const where = file + fmt(i.path);
    if (i.code === "invalid_value") return got === undefined
      ? `${where}: this field is missing. Allowed: ${i.values.join(", ")}.`
      : `${where}: ${JSON.stringify(got)} is not allowed. Allowed${label(i.values)}: ${i.values.join(", ")}.${suggest(got, i.values)}`;
    if (i.code === "unrecognized_keys") return `${where}: remove or rename unknown field(s): ${i.keys.join(", ")}.`;
    if (i.code === "invalid_union" && i.path.at(-1) === "type") return `${where}: ${JSON.stringify(got)} is not an event type. Allowed: expression, action, emote, sfx, camera, screen, prop, music.`;
    if (got === undefined) return `${where}: this field is missing. Add it.`;
    return `${where}: ${i.message} (you wrote ${JSON.stringify(got)}).`;
  });
}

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
    else if (n > 1 && at.occurrence === undefined) warnings.push(`${where}.word: "${at.word}" appears ${n} times in line ${at.line}. The first one is used. Add "occurrence" to pick another.`);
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
    if (["follow", "push_to_face"].includes(sc.camera.move) && sc.camera.target === "scene") errors.push(`${w}.camera: "${sc.camera.move}" needs "target" set to a cast id.`);
    const here = sc.actors.map(x => x.character);
    const inScene = (where: string, x: string) => {
      if (!cast.includes(x)) ref(where, x, cast, "cast id");
      else if (!here.includes(x)) errors.push(`${where}: "${x}" is not on screen in this scene. Add them to ${w}.actors or use one of: ${here.join(", ") || "(nobody is on screen)"}.`);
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
      if (ev.type === "camera") {
        if (ev.target !== "scene") inScene(`${we}.target`, ev.target);
        if (["follow", "push_to_face"].includes(ev.move) && ev.target === "scene") errors.push(`${we}: "${ev.move}" needs "target" set to a cast id.`);
      }
      if (ev.type === "screen") {
        if (ev.target !== undefined && ev.target !== "scene") inScene(`${we}.target`, ev.target);
        else if (ev.name === "spotlight") errors.push(`${we}: "spotlight" needs "target" set to a cast id.`);
      }
      if (ev.type === "prop" && ev.op === "show" && !ev.slot) errors.push(`${we}: a prop with "op":"show" needs a "slot".`);
    });
    sc.onScreenText.forEach((t, j) => anchor(`${w}.onScreenText[${j}]`, t.at));
    const n = ep.voiceover.slice(a, b + 1).reduce((t, l) => t + words(l.text).length, 0);
    if (a >= 0 && b >= a && n / 2.5 > 5 && sc.events.length < 2) warnings.push(`${w}: about ${Math.round(n / 2.5)} s long with ${sc.events.length} event(s). Add events so something changes every 3-4 s.`);
    if (i >= 2 && [i - 1, i - 2].every(k => ep.scenes[k].camera.move === sc.camera.move)) warnings.push(`${w}.camera: "${sc.camera.move}" is used 3 scenes in a row.`);
  });
  if (next < lines.length) errors.push(`scenes: lines from ${lines[next]} onward are not inside any scene.`);
  ep.emphasis.forEach((x, i) => { ref(`emphasis[${i}].line`, x.line, lines, "voiceover line id"); word(`emphasis[${i}]`, x); });
  if (ep.episode.coverLine !== undefined) ref("episode.coverLine", ep.episode.coverLine, lines, "voiceover line id");
  const total = ep.voiceover.reduce((t, l) => t + words(l.text).length, 0);
  if (total < 100 || total > 160) warnings.push(`voiceover: ${total} words. Aim for 110-150 (about 60 s).`);
  const first = ep.voiceover[0], sc0 = ep.scenes[0];
  const early = [...sc0.events, ...sc0.onScreenText].some(x => x.at.line === first.id && (("word" in x.at && (findWord(first.text, x.at.word)[(x.at.occurrence ?? 1) - 1] ?? 99) < 5) || ("edge" in x.at && x.at.edge === "start")));
  if (!early) warnings.push("scenes[0]: nothing happens in the first 2 seconds (weak hook). Add an event on the first words of the first line.");
  if (!ep.episode.endCard.nextTeaser && ep.episode.number < 8) warnings.push("episode.endCard.nextTeaser is empty. Add a cliffhanger teaser.");
  if (ep.scenes.length > 12 || ep.scenes.length < 5) warnings.push(`scenes: there are ${ep.scenes.length}. Aim for 5 to 12.`);
  return { errors, warnings, series, episode: ep };
}
