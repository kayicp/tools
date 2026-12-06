/**
 * Loudness envelope of a voice clip (T13): ENV_FPS values per second, each 0..1, used to open the mouth.
 * Pure and deterministic. Each clip is measured against its OWN loud level, so a quiet recording and a loud one
 * move the mouth the same amount (same idea as the mixer, which levels each clip on its own).
 */
import { MIX_RATE, type Channels } from './mix';

export const ENV_FPS = 30;

const CACHE = new WeakMap<Channels, Float32Array>();

/** RMS per 1/30 s window (all channels averaged), noise-gated, scaled so the loud parts reach about 1. */
export function loudnessEnvelope(channels: Channels): Float32Array {
  const hit = CACHE.get(channels);
  if (hit) return hit;
  const n = channels[0]?.length ?? 0;
  const step = Math.round(MIX_RATE / ENV_FPS);
  const frames = Math.ceil(n / step);
  const rms = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    const from = f * step;
    const to = Math.min(n, from + step);
    let sum = 0;
    for (const ch of channels) for (let i = from; i < to; i++) sum += ch[i] * ch[i];
    rms[f] = Math.sqrt(sum / (Math.max(1, to - from) * channels.length));
  }
  // "Loud level" = the 90th percentile, so one click or breath does not set the scale.
  const sorted = Float32Array.from(rms).sort();
  const ref = sorted[Math.floor(0.9 * (frames - 1))] ?? 0;
  const out = new Float32Array(frames);
  if (ref > 1e-5) {
    const gate = 0.12 * ref;
    for (let f = 0; f < frames; f++) out[f] = Math.min(1, Math.max(0, (rms[f] - gate) / (ref - gate))) ** 0.7;
  }
  CACHE.set(channels, out);
  return out;
}
