// Builds the ffmpeg command that lays sound effects and music under a video. Pure and dependency-free (no imports), so it can be tested on its own.
// Used by scripts/mix-audio.ts. Every input is padded to the full length so amix never changes the level when one of them ends.
//
// LEVELS (why it is built this way): the sfx files are leveled to the same peak loudness and the music tracks to the same bed loudness (assets/audio/tools/dsp.py),
// so the gains in src/mix.ts decide the balance. The last step is ONE fixed gain that brings the whole mix to TARGET_LUFS (measured in a first pass), then a plain peak limiter.
// It is NOT ffmpeg's loudnorm: in its one-pass mode loudnorm keeps changing the gain while the sound plays (music swells between effects, dips on hits = "some loud, some quiet"),
// and on a short clip its meter reads about 1.5 LU off.
export type MixFiles = {
  sfx: { f: string; start: number; gain?: number; dur?: number }[]; // dur: only the first `dur` seconds of the file
  music: { f: string; start: number; end: number; gain: number }[]; // gain = final linear gain (the caller picks the with-voice or no-voice table)
};

/**
 * `voice`: the video already has an audio stream (the voiceover).
 * `duck`: with a voice, make the music dip while the voice speaks (ffmpeg sidechaincompress, the voice is the key).
 * `finalGainDb`: "measure" -> returns a command that only measures the mix (it prints `I: .. LUFS` on stderr, parse the LAST match);
 *                a number -> returns the command that writes `final` with that fixed gain applied.
 * Returns undefined when there is nothing to add (no effects, no music).
 */
export function mixArgs(raw: string, final: string, files: MixFiles, seconds: number, voice: boolean, duck: boolean, sfxGain: number, finalGainDb: number | "measure"): string[] | undefined {
  const T = Math.max(1, seconds).toFixed(3);
  const std = "aformat=sample_rates=44100:channel_layouts=stereo";
  const useDuck = voice && duck && files.music.length > 0;
  const inputs: string[] = ["-i", raw], chains: string[] = [], labels: string[] = [], beds: string[] = [];
  if (voice) {
    chains.push(`[0:a]${std},apad=whole_dur=${T}${useDuck ? ",asplit=2[v][vk]" : "[v]"}`);
    labels.push("[v]");
  }
  let n = 1, l = 1; // n = ffmpeg input number, l = label number (they differ once a file is used twice)
  // Each sound file is opened ONCE and copied to every place it plays (footsteps and birds repeat dozens of times).
  const uses = new Map<string, number>(), taps = new Map<string, string[]>();
  for (const h of files.sfx) uses.set(h.f, (uses.get(h.f) ?? 0) + 1);
  for (const [f, count] of uses) {
    inputs.push("-i", f);
    const out = count > 1 ? Array.from({ length: count }, (_, i) => `[s${n}_${i}]`) : [`[${n}:a]`];
    if (count > 1) chains.push(`[${n}:a]asplit=${count}${out.join("")}`);
    taps.set(f, out); n++;
  }
  for (const h of files.sfx) {
    const ms = Math.round(h.start * 1000);
    const cut = h.dur ? `atrim=duration=${h.dur.toFixed(3)},afade=t=out:st=${Math.max(0, h.dur - 0.06).toFixed(3)}:d=0.06,` : "";
    chains.push(`${taps.get(h.f)!.shift()}${std},${cut}volume=${h.gain === undefined ? sfxGain : (sfxGain * h.gain).toFixed(4)},adelay=${ms}|${ms},apad=whole_dur=${T}[a${l}]`);
    labels.push(`[a${l}]`); l++;
  }
  for (const m of files.music) {
    const ms = Math.round(m.start * 1000), D = m.end - m.start, out = Math.max(0, D - 0.9);
    inputs.push("-stream_loop", "-1", "-i", m.f); // the track repeats until the bed ends
    chains.push(`[${n}:a]${std},atrim=duration=${D.toFixed(3)},afade=t=in:d=0.6,afade=t=out:st=${out.toFixed(3)}:d=0.9,volume=${m.gain.toFixed(4)},adelay=${ms}|${ms},apad=whole_dur=${T}[a${l}]`);
    beds.push(`[a${l}]`); n++; l++;
  }
  if (beds.length) {
    let bed = beds[0];
    if (beds.length > 1) { // the beds do not overlap much, but if they do: amix divides by the count, so multiply it back
      chains.push(`${beds.join("")}amix=inputs=${beds.length}:duration=longest:dropout_transition=0,volume=${beds.length}[bed]`);
      bed = "[bed]";
    }
    if (useDuck) { chains.push(`${bed}[vk]sidechaincompress=threshold=0.02:ratio=4:attack=15:release=350[duck]`); bed = "[duck]"; }
    labels.push(bed);
  }
  if (labels.length === 0 || (labels.length === 1 && voice)) return undefined;
  const sum = `${labels.join("")}amix=inputs=${labels.length}:duration=longest:dropout_transition=0,volume=${labels.length}`;
  if (finalGainDb === "measure") {
    chains.push(`${sum},ebur128=framelog=quiet[out]`); // passes the sound through unchanged and prints the integrated loudness at the end
    return ["-nostats", "-v", "info", ...inputs, "-filter_complex", chains.join(";"), "-map", "[out]", "-t", T, "-f", "null", "-"];
  }
  // level=false: alimiter's automatic level-matching would quietly change the loudness
  chains.push(`${sum},volume=${finalGainDb.toFixed(2)}dB,aresample=44100,alimiter=limit=0.89:attack=5:release=100:level=false[out]`);
  return ["-y", "-v", "error", ...inputs, "-filter_complex", chains.join(";"), "-map", "0:v", "-map", "[out]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", T, final];
}
