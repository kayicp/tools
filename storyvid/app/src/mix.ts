// The sound of an episode: which sound file starts when, and how loud. Pure (no files): scripts/mix-audio.ts turns the plan into ffmpeg commands,
// web/PreviewSound.tsx plays the same plan in the page preview.
// Why ffmpeg and not Remotion for the video: one mixing step is easy to test on its own, and the final loudness is measured on the finished mix.
import { timelineOf, anchorTime } from "./timing";
import type { Clip } from "./timing";
import type { EpisodeT } from "./schema";

/** Music UNDER a voice. Event/scene volume 1..3 -> gain on a track file (the files are all about the same loudness). Steps are about 4 dB.
 *  Session 16: raised by about 3.5 dB (was 0.07 / 0.12 / 0.20) and the duck is gentler (ffmpeg-mix.ts): the old values plus a ratio-8 duck probably left the music 25-30 dB under the voice (my estimate: no voice has been measured yet), and with only 0.15 s between lines the duck never released. Nobody has heard the new values with a real voice yet: tune with the Music slider, then put the number here. */
export const MUSIC_GAIN: Record<number, number> = { 1: 0.08, 2: 0.14, 3: 0.24 }; // 2026-12-26: for music files at -16 LUFS (dsp.py MUSIC_LUFS)
/** Music with NO voice (silent episode, page preview): a bed under the babble and the effects. Steps are 3 dB.
 *  (Computed from the levels, not heard: at volume 2 the bed is about -31 LUFS, effects about -18.5, babble about -22.) */
export const MUSIC_GAIN_ALONE: Record<number, number> = { 1: 0.45, 2: 0.63, 3: 0.9 }; // 2026-12-26 (creator: inaudible, files raised to -16): at volume 2 about -20 LUFS, 3 dB over the effects; +4 dB of slider room in the preview
// 2026-12-25 (creator: unbalanced): the old solo table (0.6 / 0.84 / 1.19) put the music 6 dB OVER the babble voices. Order now, loudest first: effects, babble, music.
/** The sfx files are leveled so every effect's loudest 200 ms is the same (-15.5 LUFS, see assets/audio/tools/dsp.py), so they all play at the same gain. */
export const SFX_GAIN = 0.7;
/** The final mix is scaled (one fixed gain, measured on the whole mix) to this loudness. The usual level for phone/social video. */
export const TARGET_LUFS = -14;

/** The creator's ears: how much louder (+) or quieter (-) the effects and the music are than the built-in balance, in dB (the sliders under the page preview, or STORYVID_LEVELS=sfxDb,musicDb for `npm run render`).
 *  LEVELS_DEFAULT is what a render uses when nothing is given: when the creator finds a balance they like, put the two numbers here. The final loudness is re-measured, so only the balance matters. */
export type Levels = { sfxDb: number; musicDb: number };
export const LEVELS_DEFAULT: Levels = { sfxDb: 0, musicDb: 0 };
export const dbToGain = (db: number): number => Math.pow(10, db / 20);
export const clampDb = (v: unknown): number => { const n = Number(v); return Number.isFinite(n) ? Math.max(-24, Math.min(12, n)) : 0; };
/** "-3,2" -> { sfxDb: -3, musicDb: 2 }; anything unreadable -> the default */
export const parseLevels = (s: string | undefined): Levels => {
  const p = (s ?? "").split(",");
  return p.length === 2 && p.every(x => x.trim() !== "" && Number.isFinite(Number(x))) ? { sfxDb: clampDb(p[0]), musicDb: clampDb(p[1]) } : LEVELS_DEFAULT;
};

/** s two music beds overlap; the same as the fade-out in ffmpeg-mix.ts and the page preview. */
export const CROSSFADE = 0.9;
export type SfxHit = { name: string; start: number; gain?: number; dur?: number }; // gain: 1 = a story sound; the automatic ones sit lower. dur: cut the file after this many s
export type MusicBed = { track: string; start: number; end: number; gain: number; volume: number };
export type MixPlan = { total: number; sfx: SfxHit[]; music: MusicBed[]; auto?: SfxHit[] };

/** Length of one babble take; the same number as TALK_SECONDS in make_sfx.py. A longer line goes quiet after it. */
export const TALK_SECONDS = 8;
/** face -> how the babble sounds (the file is <voice><mood>.wav; any other face = the plain voice) */
const MOOD: Record<string, string> = {
  happy: "_happy", laugh: "_happy", excited: "_happy", love: "_happy", smug: "_happy", mischievous: "_happy",
  sad: "_sad", cry: "_sad", shy: "_sad", sleepy: "_sad", angry: "_angry", determined: "_angry",
  surprised: "_wow", scared: "_wow", confused: "_wow",
};
/** the face the speaker has while saying this line: the scene's starting face, then every change up to the end of the line */
function faceAt(episode: EpisodeT, tl: ReturnType<typeof timelineOf>, speaker: string, line: { start: number; end: number }): string {
  const sc = episode.scenes.find(s => tl.lines[s.from]!.start <= line.start + 0.001 && line.start < tl.lines[s.to]!.end);
  if (!sc) return "neutral";
  let face: string = sc.actors.find(a => a.character === speaker)?.expression ?? "neutral";
  const changes = (sc.events as any[]).filter(e => e.type === "expression" && e.character === speaker)
    .map(e => ({ t: anchorTime(episode, tl, e.at), v: e.value as string })).sort((a, b) => a.t - b.t);
  for (const c of changes) if (c.t < line.end + 0.3) face = c.v;
  return face;
}

/** Game-feel sounds nobody has to write (2026-12-24): a babble "voice" per line when there is no recording, footsteps, a whoosh on moving transitions, birds / crickets outdoors.
 *  Kept apart from `sfx` (the story's own). A sound whose file is not made yet is simply skipped. Numbers are first guesses: nobody has heard them. */
export function autoSounds(episode: EpisodeT, tl: ReturnType<typeof timelineOf>, voiced: boolean, places: Place[] = [], recorded: ReadonlySet<string> = new Set()): SfxHit[] {
  const out: SfxHit[] = [];
  if (!voiced) {
    const order: string[] = [], VOICES = ["talk_mid", "talk_high", "talk_low"]; // each speaker keeps one, in order of first line
    for (const l of episode.voiceover as { id: string; speaker: string; tone?: string }[]) {
      if (l.speaker === "narrator" || !tl.lines[l.id] || recorded.has(l.id)) continue; // a recorded line has its own voice; the others keep the babble
      if (!order.includes(l.speaker)) order.push(l.speaker);
      const span = tl.lines[l.id]!, mood = MOOD[faceAt(episode, tl, l.speaker, span)] ?? (l.tone === "shout" ? "_wow" : "");
      out.push({ name: VOICES[order.indexOf(l.speaker) % VOICES.length]! + mood, start: span.start, dur: Math.min(TALK_SECONDS, span.end - span.start), gain: l.tone === "whisper" ? 0.4 : l.tone === "shout" ? 0.95 : 0.7 });
    }
  }
  episode.scenes.forEach((sc, i) => {
    for (const e of sc.events as any[]) {
      if (e.type !== "move" && e.type !== "enter") continue;
      const how = e.how ?? "walk";
      if (how === "walk" || how === "run") out.push({ name: how === "run" ? "steps_run" : "steps", start: Math.max(0, anchorTime(episode, tl, e.at) + 0.05), gain: 0.35 });
    }
    const t0 = tl.lines[sc.from]!.start, t1 = tl.lines[sc.to]!.end, next = episode.scenes[i + 1];
    if (next && /wipe|slide|whip|zoom|flip/.test(sc.transitionOut ?? "")) out.push({ name: "whoosh", start: Math.max(0, tl.lines[next.from]!.start - 0.3), gain: 0.4 });
    // indoors or out is a matter of the BACKDROP; the place's name is only the fallback (a room can be called anything)
    const backdrop = places.find(p => p.id === sc.location)?.backdrop;
    const indoor = backdrop ? backdrop === "bakery_inside" || backdrop === "home_living" : /baker|home|house|room|bed|kitchen/.test(sc.location);
    // rain that is SEEN is HEARD for as long as it falls (it was silent unless the story asked for one 3 s rain sound). Indoors: muffled, so quieter.
    const raining = sc.timeOfDay === "rainy" || (sc.events as any[]).some(e => e.type === "screen" && e.name === "rain");
    if (raining) for (let at = t0; at < (next ? tl.lines[next.from]!.start : tl.total) - 1; at += 2.95) out.push({ name: "rain_loop", start: at, gain: indoor ? 0.15 : 0.35 });
    if (!raining && !indoor) { // no birdsong in the rain, however the rain was started
      for (let at = t0 + 0.8; at < t1 - 1; at += 6.5) out.push({ name: sc.timeOfDay === "night" ? "crickets" : "birds", start: at, gain: 0.2 });
    }
  });
  return out.sort((a, b) => a.start - b.start);
}

export type Place = { id: string; backdrop: string };

export function mixPlan(episode: EpisodeT, audio?: { file: string; seconds: number }, clips?: Clip[], places?: Place[]): MixPlan {
  const tl = timelineOf(episode, audio, clips);
  const sfx: SfxHit[] = [], cues: { t: number; track: string; volume: number }[] = [];
  for (const sc of episode.scenes) {
    if (sc.music) cues.push({ t: tl.lines[sc.from].start, track: sc.music.track, volume: sc.music.volume });
    for (const e of sc.events) {
      if (e.type === "sfx") sfx.push({ name: e.name, start: Math.max(0, anchorTime(episode, tl, e.at)) });
      else if (e.type === "music") cues.push({ t: Math.max(0, anchorTime(episode, tl, e.at)), track: e.track, volume: e.volume ?? 2 });
    }
  }
  sfx.sort((a, b) => a.start - b.start);
  cues.sort((a, b) => a.t - b.t);
  // Music keeps playing until another cue; the same track named again in the next scene does NOT restart it.
  const kept = cues.filter((c, i) => i === 0 || c.track !== cues[i - 1].track);
  const music: MusicBed[] = [];
  kept.forEach((c, i) => {
    // one tune hands over to the next: the old one fades out WHILE the new one fades in (it used to drop to silence between them)
    const next = kept[i + 1];
    const end = Math.min(tl.total, next ? next.t + (next.track === "silence" ? 0 : CROSSFADE) : tl.total);
    const volume = MUSIC_GAIN[c.volume] ? c.volume : 2;
    if (c.track !== "silence" && end - c.t > 0.3) music.push({ track: c.track, start: c.t, end, gain: MUSIC_GAIN[volume], volume });
  });
  return { total: tl.total, sfx, music, auto: autoSounds(episode, tl, !!audio, places, new Set((clips ?? []).map(c => c.id))) };
}

/** One line for the creator: what the mix will contain. */
export const planText = (p: MixPlan): string =>
  `${p.sfx.length} sound effect(s)${p.auto?.length ? ` + ${p.auto.length} automatic one(s)` : ""}, ${p.music.length} music bed(s)` + (p.music.length ? ` (${p.music.map(m => `${m.track} ${m.start.toFixed(1)}-${m.end.toFixed(1)} s`).join(", ")})` : "");
