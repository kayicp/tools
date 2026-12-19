// The sound of an episode: which sound file starts when, and how loud. Pure (no files): scripts/mix-audio.ts turns the plan into one ffmpeg command.
// Why ffmpeg and not Remotion: the page preview has no sound server, and one mixing step is easy to test on its own.
import { timelineOf, anchorTime } from "./timing";
import type { Clip } from "./timing";
import type { EpisodeT } from "./schema";

/** Music sits UNDER the voice. Event/scene volume 1..3 -> gain. */
export const MUSIC_GAIN: Record<number, number> = { 1: 0.07, 2: 0.12, 3: 0.2 };
/** The sfx files are normalised to a peak of 0.7, so this keeps them clear but below the voice. */
export const SFX_GAIN = 0.8;

export type SfxHit = { name: string; start: number };
export type MusicBed = { track: string; start: number; end: number; gain: number };
export type MixPlan = { total: number; sfx: SfxHit[]; music: MusicBed[] };

export function mixPlan(episode: EpisodeT, audio?: { file: string; seconds: number }, clips?: Clip[]): MixPlan {
  const tl = timelineOf(episode, audio, clips);
  const sfx: SfxHit[] = [], cues: { t: number; track: string; gain: number }[] = [];
  for (const sc of episode.scenes) {
    if (sc.music) cues.push({ t: tl.lines[sc.from].start, track: sc.music.track, gain: MUSIC_GAIN[sc.music.volume] ?? MUSIC_GAIN[2] });
    for (const e of sc.events) {
      if (e.type === "sfx") sfx.push({ name: e.name, start: Math.max(0, anchorTime(episode, tl, e.at)) });
      else if (e.type === "music") cues.push({ t: Math.max(0, anchorTime(episode, tl, e.at)), track: e.track, gain: MUSIC_GAIN[e.volume ?? 2] ?? MUSIC_GAIN[2] });
    }
  }
  sfx.sort((a, b) => a.start - b.start);
  cues.sort((a, b) => a.t - b.t);
  // Music keeps playing until another cue; the same track named again in the next scene does NOT restart it.
  const kept = cues.filter((c, i) => i === 0 || c.track !== cues[i - 1].track);
  const music: MusicBed[] = [];
  kept.forEach((c, i) => {
    const end = Math.min(tl.total, kept[i + 1]?.t ?? tl.total);
    if (c.track !== "silence" && end - c.t > 0.3) music.push({ track: c.track, start: c.t, end, gain: c.gain });
  });
  return { total: tl.total, sfx, music };
}

/** One line for the creator: what the mix will contain. */
export const planText = (p: MixPlan): string =>
  `${p.sfx.length} sound effect(s), ${p.music.length} music bed(s)` + (p.music.length ? ` (${p.music.map(m => `${m.track} ${m.start.toFixed(1)}-${m.end.toFixed(1)} s`).join(", ")})` : "");
