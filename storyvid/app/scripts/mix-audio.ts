// Puts sound effects and music under the rendered video with ffmpeg (the plan comes from src/mix.ts, the command from scripts/ffmpeg-mix.ts).
// Sound files: assets/audio/sfx/<name>.wav and assets/audio/music/<track>.wav (made by assets/audio/tools/make_sfx.py and make_music.py).
// A missing file is skipped with a note: the video is still made. Nothing is stored in the project.
// When the video has a voiceover, the music ducks (gets quieter) while the voice speaks; if that fails the mix is retried without ducking.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { root } from "./load";
import { SFX_GAIN } from "../src/mix";
import type { MixPlan } from "../src/mix";
import { mixArgs } from "./ffmpeg-mix";

export const AUDIO_DIR = path.join(root, "../assets/audio");

function hasAudioStream(file: string): boolean {
  const r = spawnSync("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", file], { encoding: "utf8" });
  return r.status === 0 && r.stdout.trim() !== "";
}

/** Mixes `plan` into `raw` (video, maybe with a voiceover) and writes `final`. Returns notes for the creator. If nothing can be mixed, `raw` is copied. */
export function mixInto(raw: string, final: string, plan: MixPlan, seconds: number): string[] {
  const notes: string[] = [];
  const have = (kind: "sfx" | "music", name: string) => {
    const f = path.join(AUDIO_DIR, kind, name + ".wav");
    return fs.existsSync(f) ? f : undefined;
  };
  const missing = new Set<string>();
  const sfx = plan.sfx.flatMap(h => { const f = have("sfx", h.name); if (!f) { missing.add(`sfx ${h.name}`); return []; } return [{ f, start: h.start }]; });
  const music = plan.music.flatMap(m => { const f = have("music", m.track); if (!f) { missing.add(`music ${m.track}`); return []; } return [{ f, start: m.start, end: m.end, gain: m.gain }]; });
  if (missing.size) notes.push(`No sound file for: ${[...missing].join(", ")} (skipped; run npm run audio-check to see which, or they are on the BUILD LIST).`);

  const voice = hasAudioStream(raw);
  const run = (duck: boolean) => {
    const args = mixArgs(raw, final, { sfx, music }, seconds, voice, duck, SFX_GAIN);
    if (!args) return undefined;
    return spawnSync("ffmpeg", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  };
  let r = run(voice);
  if (r === undefined) { fs.copyFileSync(raw, final); return notes; } // nothing to add
  let ducked = voice && music.length > 0;
  if (r.status !== 0 && ducked) { // the ducking filter is the newest part: retry the plain mix before giving up
    notes.push("Ducking the music under the voice did not work here, so the music stays at its fixed quiet level.");
    r = run(false)!; ducked = false;
  }
  if (r.status !== 0) {
    notes.push(`The sound mix failed, so this video has NO added sound. Copy this to Claude:\n${((r.stderr ?? "") + (r.error ? String(r.error) : "")).slice(-600)}`);
    fs.copyFileSync(raw, final);
  } else {
    notes.push(`Sound mixed in: ${sfx.length} effect(s), ${music.length} music bed(s)${ducked ? ", music ducks under the voice" : ""}.`);
  }
  return notes;
}
