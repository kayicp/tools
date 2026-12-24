// Pacing audit of one episode: how long it runs, how long each scene holds, how often the picture changes place / time of day, and whether sound is used.
// Pure, warnings only (an episode that breaks these still renders). Numbers live in pace.ts; the prompts p05-p08 ask for the same things.
import type { EpisodeT } from "./schema";
import { PACE, MIN_SECONDS, MAX_SECONDS, TARGET_SECONDS } from "./pace";

type Timeline = { lines: Record<string, { start: number; end: number }>; total: number };

export function pacingWarnings(ep: EpisodeT, tl: Timeline): string[] {
  const w: string[] = [];
  const sec = (n: number) => `${Math.round(n)} s`;
  if (tl.total < MIN_SECONDS) w.push(`length: about ${sec(tl.total)} (voice, breaths, silences, end card). Aim for about ${TARGET_SECONDS} s (${MIN_SECONDS}-${MAX_SECONDS}): more story beats, not faster speech.`);
  else if (tl.total > MAX_SECONDS) w.push(`length: about ${sec(tl.total)}. Aim for about ${TARGET_SECONDS} s (${MIN_SECONDS}-${MAX_SECONDS}): cut a line, not the breaths.`);

  // Scene length: a scene that is over in a few seconds feels like a cut, and many cuts feel fast. ONE short scene is allowed (p08: for a big moment).
  const short = ep.scenes.filter((sc, i) => i < ep.scenes.length - 1 && (tl.lines[sc.to]?.end ?? 0) - (tl.lines[sc.from]?.start ?? 0) < PACE.scenes.minSeconds).length;
  ep.scenes.forEach((sc, i) => {
    const a = tl.lines[sc.from], b = tl.lines[sc.to];
    if (!a || !b) return;
    const len = b.end - a.start;
    if (len < PACE.scenes.minSeconds && i < ep.scenes.length - 1) { if (short > 1) w.push(`scenes[${i}] (${sc.id}): only about ${sec(len)} long. Join it to the scene before or after it (same place and time of day), so the story has room to breathe. Short scenes are for a big moment only.`); }
    else if (len > PACE.scenes.longSeconds) w.push(`scenes[${i}] (${sc.id}): about ${sec(len)} long. Fine if things keep happening; if not, add events or a camera move.`);
  });

  // Changes of time of day and place: every one is a jump the viewer has to catch up with.
  const timeChanges = ep.scenes.filter((sc, i) => i > 0 && sc.timeOfDay !== ep.scenes[i - 1].timeOfDay).map(sc => sc.id);
  if (timeChanges.length > PACE.timeChanges) w.push(`time of day changes ${timeChanges.length} times (at ${timeChanges.join(", ")}). Keep it to ${PACE.timeChanges} per episode, and only where the outline has a TIME JUMP. Otherwise keep the same time of day in every scene.`);
  const placeChanges = ep.scenes.filter((sc, i) => i > 0 && sc.location !== ep.scenes[i - 1].location).map(sc => sc.id);
  if (placeChanges.length > PACE.placeChanges) w.push(`the story changes place ${placeChanges.length} times (at ${placeChanges.join(", ")}). Keep it to ${PACE.placeChanges} per episode.`);
  const fancy = ep.scenes.filter((sc, i) => i < ep.scenes.length - 1 && sc.transitionOut !== undefined && sc.transitionOut !== "cut").map(sc => `${sc.id}:${sc.transitionOut}`);
  if (fancy.length > PACE.fancyTransitions) w.push(`${fancy.length} scene ends use a transition other than "cut" (${fancy.join(", ")}). Keep it to ${PACE.fancyTransitions}: one per place change or time jump, "cut" everywhere else.`);

  // Sound: music from the start, and effects at the moments the story points at.
  const sfx = ep.scenes.flatMap(sc => sc.events.filter(e => e.type === "sfx").map(e => (e as { name: string }).name));
  if (!ep.scenes[0]?.music) w.push(`sound: scene 1 has no "music". The episode will have NO background music. Add {"track":"...","volume":2} to scene 1.`);
  if (sfx.length < PACE.sfxPerEpisode.min) w.push(`sound: only ${sfx.length} sound effect(s). Aim for ${PACE.sfxPerEpisode.min}-${PACE.sfxPerEpisode.max}: one on every entrance, pick-up, reveal, reaction and the end sting. Without them the picture feels silent.`);
  else if (sfx.length > PACE.sfxPerEpisode.max) w.push(`sound: ${sfx.length} sound effects. More than ${PACE.sfxPerEpisode.max} gets noisy: keep the ones that mark a story moment.`);
  const count: Record<string, number> = {};
  sfx.forEach(n => { count[n] = (count[n] ?? 0) + 1; });
  const often = Object.entries(count).filter(([, n]) => n > 3).map(([n, c]) => `${n} x${c}`);
  if (often.length) w.push(`sound: the same effect is used more than 3 times (${often.join(", ")}). Vary them.`);
  return w;
}
