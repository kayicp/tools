/** Browser-only helpers: audio file -> samples, samples -> AudioBuffer. */
import { MIX_RATE, mixAudio, type Channels, type MixInput } from './mix';

/** Decode any audio file the browser understands, resampled to MIX_RATE. */
export async function decodeAudio(file: Blob): Promise<Channels> {
  const ctx = new OfflineAudioContext(2, 1, MIX_RATE);
  const buf = await ctx.decodeAudioData(await file.arrayBuffer());
  return Array.from({ length: Math.min(2, buf.numberOfChannels) }, (_, i) => buf.getChannelData(i));
}

export function mixToBuffer(m: MixInput): AudioBuffer | null {
  const mix = mixAudio(m);
  if (!mix) return null;
  const buf = new AudioBuffer({ numberOfChannels: 2, length: mix[0].length, sampleRate: MIX_RATE });
  mix.forEach((ch, i) => buf.getChannelData(i).set(ch));
  return buf;
}
