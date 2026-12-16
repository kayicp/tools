/**
 * Offline mixer. Pure math on sample arrays (no Web Audio), so preview and export are the
 * same samples and it can be tested in Node. Voice + looped music (ducked under voice) + SFX.
 */
import { synthAmbience, type AmbCue } from './ambience';
import { jingleSeconds as synthJingleSeconds, synthBgm, synthJingle, type BgmCue, type JingleCue } from './music';
import { synthSfx, type SfxCue } from './sfx';

export const MIX_RATE = 48_000;

/** Channels of one decoded file, already at MIX_RATE. */
export type Channels = Float32Array[];

export interface VoiceClip {
  /** Scene seconds. */
  at: number;
  channels: Channels;
}

export interface MixInput {
  /** Seconds. The mix is exactly this long. */
  duration: number;
  voice?: VoiceClip[];
  music?: Channels | null;
  sfx?: SfxCue[];
  /** Ambience beds. Each runs from its cue until the next cue ('off' = silence), looping. They duck under the voice. */
  ambience?: AmbCue[];
  /** Music beds (`bgm:`). Each runs from its cue until the next cue ('off' = fade out), looping. They duck under the voice and under jingles. */
  bgm?: BgmCue[];
  /** Jingles (`jingle:`): short one-shots. Loudness follows sfxGain. */
  jingles?: JingleCue[];
  /** 0..1, how loud music is when nobody speaks (an uploaded music file AND the `bgm:` beds). Default 0.25. */
  musicGain?: number;
  /** 0..1. Default 0.5. */
  sfxGain?: number;
  /** 0..1. Default 0.5. A guess: nobody has listened to the beds at this level yet. */
  ambienceGain?: number;
}

const peakOf = (c: Channels): number => {
  let p = 0;
  for (const ch of c) for (let i = 0; i < ch.length; i++) p = Math.max(p, Math.abs(ch[i]));
  return p;
};

/** Gain that brings the loudest sample to `target`. Capped, so near-silence is not blown up into noise. */
const normalizeGain = (c: Channels, target: number): number => {
  const p = peakOf(c);
  return p > 0 ? Math.min(8, target / p) : 0;
};

/** 0..1 per sample: 1 while the voice is speaking. Fast to rise, slow to fall. */
function speechEnvelope(bus: Float32Array, n: number): Float32Array {
  const env = new Float32Array(n);
  const block = Math.round(MIX_RATE * 0.01);
  const attack = 1 - Math.exp(-0.01 / 0.05);
  const release = 1 - Math.exp(-0.01 / 0.4);
  let level = 0;
  for (let start = 0; start < n; start += block) {
    const end = Math.min(n, start + block);
    // Look 80ms ahead so the music is already going down when the first word starts.
    const from = start + Math.round(MIX_RATE * 0.08);
    let sum = 0;
    for (let i = from; i < from + block; i++) sum += (bus[i] ?? 0) ** 2;
    const target = Math.sqrt(sum / block) > 0.03 ? 1 : 0;
    level += (target > level ? attack : release) * (target - level);
    env.fill(level, start, end);
  }
  return env;
}

/** Returns [left, right]. Returns null if there is nothing to play. */
export function mixAudio(m: MixInput): [Float32Array, Float32Array] | null {
  const voice = (m.voice ?? []).filter((v) => v.channels.length > 0);
  const music = m.music?.length && m.music[0].length > 0 ? m.music : null;
  const sfx = m.sfx ?? [];
  const amb = [...(m.ambience ?? [])].sort((a, b) => a.t - b.t);
  const bgm = [...(m.bgm ?? [])].sort((a, b) => a.t - b.t);
  const jingles = m.jingles ?? [];
  if (voice.length === 0 && !music && sfx.length === 0 && jingles.length === 0 && !amb.some((c) => c.name !== 'off') && !bgm.some((c) => c.name !== 'off')) return null;

  const n = Math.round(m.duration * MIX_RATE);
  const out: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)];

  // Each clip is levelled on its own, so separate recordings come out equally loud.
  for (const clip of voice) {
    const gain = normalizeGain(clip.channels, 0.8);
    const at = Math.round(clip.at * MIX_RATE);
    out.forEach((o, c) => {
      const src = clip.channels[c] ?? clip.channels[0];
      for (let i = Math.max(0, -at); i < src.length && at + i < n; i++) o[at + i] += src[i] * gain;
    });
  }
  // Only voice is in the output at this point.
  const env = voice.length ? speechEnvelope(out[0], n) : null;

  if (music) {
    const g = normalizeGain(music, 0.8) * (m.musicGain ?? 0.25);
    const fadeIn = MIX_RATE * 0.3;
    const fadeOut = MIX_RATE * 1.2;
    out.forEach((o, c) => {
      const src = music[c] ?? music[0];
      for (let i = 0; i < n; i++) {
        const fade = Math.min(1, i / fadeIn, (n - i) / fadeOut);
        const duck = env ? 1 - 0.65 * env[i] : 1;
        o[i] += src[i % src.length] * g * fade * duck;
      }
    });
  }

  // Ambience: a bed plays from its cue to the next cue and loops. Between two beds the old one fades out while the new one fades in.
  const ambGain = m.ambienceGain ?? 0.5;
  const xf = Math.round(MIX_RATE * 0.5);
  amb.forEach((cue, k) => {
    if (cue.name === 'off') return;
    const bed = synthAmbience(cue.name, MIX_RATE);
    const start = Math.max(0, Math.round(cue.t * MIX_RATE));
    const next = amb[k + 1];
    const stop = next ? Math.round(next.t * MIX_RATE) : n;
    const end = Math.min(n, next ? stop + xf : n);
    const g = ambGain * (cue.gain ?? 1);
    out.forEach((o, c) => {
      const src = bed[c] ?? bed[0];
      for (let i = start; i < end; i++) {
        const fadeIn = Math.min(1, (i - start) / xf);
        const fadeOut = next ? Math.min(1, (end - i) / xf) : Math.min(1, (n - i) / (MIX_RATE * 1.2));
        const duck = env ? 1 - 0.4 * env[i] : 1;
        o[i] += src[(i - start) % src.length] * g * fadeIn * fadeOut * duck;
      }
    });
  });

  // Jingle envelope: 1 while a jingle plays. The beds go down under it (fast down, slower up).
  let jEnv: Float32Array | null = null;
  if (jingles.length > 0) {
    jEnv = new Float32Array(n);
    for (const cue of jingles) {
      const from = Math.max(0, Math.round((cue.t - 0.05) * MIX_RATE));
      const to = Math.min(n, Math.round((cue.t + synthJingleSeconds(cue.name) * 0.8) * MIX_RATE));
      jEnv.fill(1, from, Math.max(from, to));
    }
    let level = 0;
    const up = 1 - Math.exp(-1 / (MIX_RATE * 0.04));
    const down = 1 - Math.exp(-1 / (MIX_RATE * 0.5));
    for (let i = 0; i < n; i++) {
      level += (jEnv[i] > level ? up : down) * (jEnv[i] - level);
      jEnv[i] = level;
    }
  }

  // Music beds (bgm:). Cues with the same bed one after another are ONE bed (the loop keeps going, only the loudness changes).
  // A different bed fades in while the old one fades out. 'off' fades out.
  const bgmXf = Math.round(MIX_RATE * 1);
  const bgmRamp = Math.round(MIX_RATE * 0.4);
  const bgmBase = m.musicGain ?? 0.25;
  const segs: { name: Exclude<BgmCue['name'], 'off'>; start: number; keys: { at: number; gain: number }[] }[] = [];
  const stops: (number | null)[] = [];
  for (const cue of bgm) {
    const at = Math.max(0, Math.round(cue.t * MIX_RATE));
    const last = segs[segs.length - 1];
    if (cue.name === 'off') {
      if (last && stops[segs.length - 1] === null) stops[segs.length - 1] = at;
      continue;
    }
    if (last && last.name === cue.name && stops[segs.length - 1] === null) {
      last.keys.push({ at, gain: cue.gain ?? 1 });
      continue;
    }
    if (last && stops[segs.length - 1] === null) stops[segs.length - 1] = at;
    segs.push({ name: cue.name, start: at, keys: [{ at, gain: cue.gain ?? 1 }] });
    stops.push(null);
  }
  segs.forEach((seg, k) => {
    const bed = synthBgm(seg.name, MIX_RATE);
    const stop = stops[k];
    const end = stop === null ? n : Math.min(n, stop + bgmXf);
    out.forEach((o, c) => {
      const src = bed[c] ?? bed[0];
      let ki = 0;
      let from = seg.keys[0].gain;
      let to = from;
      let rampStart = 0;
      for (let i = seg.start; i < end; i++) {
        while (ki + 1 < seg.keys.length && i >= seg.keys[ki + 1].at) {
          ki++;
          from = from + (to - from) * Math.min(1, (seg.keys[ki].at - rampStart) / bgmRamp); // where the last ramp had got to
          to = seg.keys[ki].gain;
          rampStart = seg.keys[ki].at;
        }
        const gainNow = ki === 0 ? to : from + (to - from) * Math.min(1, (i - rampStart) / bgmRamp);
        const fadeIn = Math.min(1, (i - seg.start) / bgmXf);
        const fadeOut = stop === null ? Math.min(1, (n - i) / (MIX_RATE * 1.2)) : Math.min(1, (end - i) / bgmXf);
        const duck = (env ? 1 - 0.65 * env[i] : 1) * (jEnv ? 1 - 0.55 * jEnv[i] : 1);
        o[i] += src[(i - seg.start) % src.length] * bgmBase * gainNow * fadeIn * fadeOut * duck;
      }
    });
  });

  const sfxGain = m.sfxGain ?? 0.5;
  const cache = new Map<string, Float32Array>();
  for (const cue of sfx) {
    let s = cache.get(cue.name);
    if (!s) cache.set(cue.name, (s = synthSfx(cue.name, MIX_RATE)));
    const at = Math.round(cue.t * MIX_RATE);
    const g = sfxGain * (cue.gain ?? 1);
    for (let i = Math.max(0, -at); i < s.length && at + i < n; i++) {
      out[0][at + i] += s[i] * g;
      out[1][at + i] += s[i] * g;
    }
  }

  // Jingles: like sfx, level set by sfxGain.
  for (const cue of jingles) {
    const j = synthJingle(cue.name, MIX_RATE);
    const at = Math.round(cue.t * MIX_RATE);
    const g = sfxGain * (cue.gain ?? 1);
    out.forEach((o, c) => {
      const src = j[c] ?? j[0];
      for (let i = Math.max(0, -at); i < src.length && at + i < n; i++) o[at + i] += src[i] * g;
    });
  }

  // Soft limiter: untouched below 0.8, bends smoothly instead of clipping above.
  for (const o of out) {
    for (let i = 0; i < n; i++) {
      const a = Math.abs(o[i]);
      if (a > 0.8) o[i] = Math.sign(o[i]) * (0.8 + 0.19 * Math.tanh((a - 0.8) / 0.19));
    }
  }
  return out;
}
