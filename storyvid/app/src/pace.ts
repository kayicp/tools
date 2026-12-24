// The pace of an episode in ONE place (no imports, so timing.ts, pacing.ts and the prompts' text can all agree).
// Why these numbers (engineer's calls, session 16; web research 2026-12-20 found only typical ranges and NO study of an ideal pace):
// - Social/explainer narration is usually quoted at 140-160 words per minute, "slow" at about 120. A creator voicing a CAST of characters alone needs the slow end and room to switch voices.
// - Pause sources only agree on an order: a beat inside a line < the gap between lines < a longer break between sections. The numbers below are mine; calibrate them on the creator's real clips (`npm run voice-check`).
// - Story craft sources agree on: pace is "story beats per minute", not cuts per minute; vary scene length; let an emotional moment breathe; a silence before a reaction is part of the joke.

/** Seconds per "weight unit" of a line without a clip. A word weighs 0.6 + its syllables; with 0.24 this is about 2 words per second (about 120 words per minute) including the small stops at . , ! ? */
export const UNIT = 0.24;
/** Breath between two spoken lines, in seconds (the app owns it, nobody records it). A question gets a little longer so the viewer can hear it land. */
export const GAP = 0.5;
export const GAP_AFTER_QUESTION = 0.65;
/** Words per second the prompts tell the WAM to assume when it places an event "N words later". */
export const WORDS_PER_SECOND = 2;

/** The length of one episode, in seconds (all lines + breaths + the story's silences + the end card). */
// 2026-12-23: one standalone video per prompt (prompts/src/story.md): over 1 minute, and tighter than the old season episodes.
export const TARGET_SECONDS = 80;
export const MIN_SECONDS = 65;
export const MAX_SECONDS = 100;

/** What the prompts and the checks ask for, so a number is never written in two places. */
export const PACE = {
  words: { min: 115, target: 130, max: 145 },
  lines: { min: 14, target: 18, max: 22 },
  pauses: { min: 2, max: 4, maxSeconds: 12 },
  /** a scene = one place + one time of day + one group of characters; it ends when one of those changes or a beat ends */
  scenes: { min: 5, max: 8, minSeconds: 7, longSeconds: 25 },
  /** per episode */
  timeChanges: 1,
  placeChanges: 2,
  fancyTransitions: 3,
  sfxPerEpisode: { min: 8, max: 16 },
} as const;
