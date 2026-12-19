// Builds the ffmpeg command that lays sound effects and music under a video. Pure and dependency-free (no imports), so it can be tested on its own.
// Used by scripts/mix-audio.ts. Every input is padded to the full length so amix never changes the level when one of them ends.
// The last step is loudnorm (-16 LUFS, peak -1.5 dB, the usual level for phone/social video): without it a mix of quiet music and short effects ends up around -25 LUFS = "mostly silent" on a phone.
export type MixFiles = {
  sfx: { f: string; start: number }[];
  music: { f: string; start: number; end: number; gain: number }[];
};

/**
 * `voice`: the video already has an audio stream (the voiceover).
 * `duck`: with a voice, make the music dip while the voice speaks (ffmpeg sidechaincompress, the voice is the key).
 * Returns undefined when there is nothing to add (no effects, no music).
 */
export function mixArgs(raw: string, final: string, files: MixFiles, seconds: number, voice: boolean, duck: boolean, sfxGain: number): string[] | undefined {
  const T = Math.max(1, seconds).toFixed(3);
  const std = "aformat=sample_rates=44100:channel_layouts=stereo";
  const useDuck = voice && duck && files.music.length > 0;
  // The music gains are set to sit UNDER a voice (the track files are only RMS ~0.15, about -16 dBFS). With no voice nothing competes with the music, so it gets +9.5 dB (x3): otherwise a silent episode sounds like a mostly silent video.
  const musicBoost = voice ? 1 : 3;
  const inputs: string[] = ["-i", raw], chains: string[] = [], labels: string[] = [], beds: string[] = [];
  if (voice) {
    chains.push(`[0:a]${std},apad=whole_dur=${T}${useDuck ? ",asplit=2[v][vk]" : "[v]"}`);
    labels.push("[v]");
  }
  let n = 1;
  for (const h of files.sfx) {
    const ms = Math.round(h.start * 1000);
    inputs.push("-i", h.f);
    chains.push(`[${n}:a]${std},volume=${sfxGain},adelay=${ms}|${ms},apad=whole_dur=${T}[a${n}]`);
    labels.push(`[a${n}]`); n++;
  }
  for (const m of files.music) {
    const ms = Math.round(m.start * 1000), D = m.end - m.start, out = Math.max(0, D - 0.9);
    inputs.push("-stream_loop", "-1", "-i", m.f); // the track repeats until the bed ends
    chains.push(`[${n}:a]${std},atrim=duration=${D.toFixed(3)},afade=t=in:d=0.6,afade=t=out:st=${out.toFixed(3)}:d=0.9,volume=${(m.gain * musicBoost).toFixed(4)},adelay=${ms}|${ms},apad=whole_dur=${T}[a${n}]`);
    beds.push(`[a${n}]`); n++;
  }
  if (beds.length) {
    let bed = beds[0];
    if (beds.length > 1) { // the beds do not overlap much, but if they do: amix divides by the count, so multiply it back
      chains.push(`${beds.join("")}amix=inputs=${beds.length}:duration=longest:dropout_transition=0,volume=${beds.length}[bed]`);
      bed = "[bed]";
    }
    if (useDuck) { chains.push(`${bed}[vk]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=500[duck]`); bed = "[duck]"; }
    labels.push(bed);
  }
  if (labels.length === 0 || (labels.length === 1 && voice)) return undefined;
  chains.push(`${labels.join("")}amix=inputs=${labels.length}:duration=longest:dropout_transition=0,volume=${labels.length},loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100,alimiter=limit=0.95[out]`);
  return ["-y", "-v", "error", ...inputs, "-filter_complex", chains.join(";"), "-map", "0:v", "-map", "[out]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", T, final];
}
