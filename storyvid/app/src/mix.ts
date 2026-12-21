// The sound of an episode: which sound file starts when, and how loud. Pure (no files): scripts/mix-audio.ts turns the plan into ffmpeg commands,
// web/PreviewSound.tsx plays the same plan in the page preview.
// Why ffmpeg and not Remotion for the video: one mixing step is easy to test on its own, and the final loudness is measured on the finished mix.
import { timelineOf, anchorTime } from "./timing";
import type { Clip } from "./timing";
import type { EpisodeT } from "./schema";

/** Music UNDER a voice. Event/scene volume 1..3 -> gain on a track file (the files are all about the same loudness). Steps are about 4 dB.
 *  Session 16: raised by about 3.5 dB (was 0.07 / 0.12 / 0.20) and the duck is gentler (ffmpeg-mix.ts): the old values plus a ratio-8 duck probably left the music 25-30 dB under the voice (my estimate: no voice has been measured yet), and with only 0.15 s between lines the duck never released. Nobody has heard the new values with a real voice yet: tune with the Music slider, then put the number here. */
export const MUSIC_GAIN: Record<number, number> = { 1: 0.10, 2: 0.18, 3: 0.30 };
/** Music with NO voice (silent episode, page preview): it is the main thing, but still a bed under the effects. Steps are 3 dB: -4.5, -1.5, +1.5 dB.
 *  (Measured: with the effects at SFX_GAIN, a music bed at volume 2 sits about 5 LU below the effect hits. That gap is what keeps loud and quiet from fighting.) */
export const MUSIC_GAIN_ALONE: Record<number, number> = { 1: 0.595, 2: 0.841, 3: 1.189 };
/** The sfx files are leveled so every effect's loudest 200 ms is the same (-15.5 LUFS, see assets/audio/tools/dsp.py), so they all play at the same gain. */
export const SFX_GAIN = 1.0;
/** The final mix is scaled (one fixed gain, measured on the whole mix) to this loudness. The usual level for phone/social video. */
export const TARGET_LUFS = -16;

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

export type SfxHit = { name: string; start: number };
export type MusicBed = { track: string; start: number; end: number; gain: number; volume: number };
export type MixPlan = { total: number; sfx: SfxHit[]; music: MusicBed[] };

export function mixPlan(episode: EpisodeT, audio?: { file: string; seconds: number }, clips?: Clip[]): MixPlan {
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
    const end = Math.min(tl.total, kept[i + 1]?.t ?? tl.total);
    const volume = MUSIC_GAIN[c.volume] ? c.volume : 2;
    if (c.track !== "silence" && end - c.t > 0.3) music.push({ track: c.track, start: c.t, end, gain: MUSIC_GAIN[volume], volume });
  });
  return { total: tl.total, sfx, music };
}

/** One line for the creator: what the mix will contain. */
export const planText = (p: MixPlan): string =>
  `${p.sfx.length} sound effect(s), ${p.music.length} music bed(s)` + (p.music.length ? ` (${p.music.map(m => `${m.track} ${m.start.toFixed(1)}-${m.end.toFixed(1)} s`).join(", ")})` : "");
