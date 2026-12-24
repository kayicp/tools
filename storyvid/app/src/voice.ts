// Voiceover helpers (SPEC/01 v1.1). Pure functions on raw samples: no DOM, so node can test them.
export const HOP = 0.01; // seconds per loudness value

/** Loudness every 10 ms (RMS over 20 ms). */
export function envelope(x: Float32Array, sr: number): Float32Array {
  const hop = Math.max(1, Math.round(sr * HOP)), win = hop * 2;
  const out = new Float32Array(Math.ceil(x.length / hop));
  for (let i = 0; i < out.length; i++) {
    const a = i * hop, b = Math.min(x.length, a + win);
    let s = 0;
    for (let j = a; j < b; j++) s += x[j] * x[j];
    out[i] = b > a ? Math.sqrt(s / (b - a)) : 0;
  }
  return out;
}

/** "Silence" level: a fraction of how loud the speech is (95th percentile), never below a tiny floor. */
export function threshold(env: Float32Array): number {
  if (!env.length) return 1e-4;
  const sorted = Float32Array.from(env).sort();
  return Math.max(sorted[Math.floor(sorted.length * 0.95)] * 0.12, 1e-4);
}

export type Run = { start: number; end: number }; // seconds

/** Quiet stretches at least `minLen` seconds long (including the one at the very start/end). */
export function silences(env: Float32Array, thr: number, minLen: number): Run[] {
  const runs: Run[] = [];
  let from = -1;
  for (let i = 0; i <= env.length; i++) {
    const quiet = i < env.length && env[i] < thr;
    if (quiet && from < 0) from = i;
    if (!quiet && from >= 0) {
      if ((i - from) * HOP >= minLen) runs.push({ start: from * HOP, end: i * HOP });
      from = -1;
    }
  }
  return runs;
}

/** Guess the `lines - 1` cut points of one long recording: the middle of the longest pauses. May return fewer than wanted. */
export function autoCuts(x: Float32Array, sr: number, lines: number): number[] {
  if (lines < 2) return [];
  const env = envelope(x, sr), thr = threshold(env), total = env.length * HOP;
  let best: Run[] = [];
  for (const minLen of [0.6, 0.4, 0.25, 0.15]) {
    best = silences(env, thr, minLen).filter(r => r.start > 0 && r.end < total - 0.005);
    if (best.length >= lines - 1) break;
  }
  return best
    .sort((a, b) => (b.end - b.start) - (a.end - a.start))
    .slice(0, lines - 1)
    .map(r => (r.start + r.end) / 2)
    .sort((a, b) => a - b);
}

/** Sample range of the speech inside [a, b] seconds, with 80 ms of breathing room kept on both sides. */
export function trimRange(x: Float32Array, sr: number, a: number, b: number, thr: number): [number, number] {
  const s0 = Math.max(0, Math.floor(a * sr)), s1 = Math.min(x.length, Math.ceil(b * sr));
  const env = envelope(x.subarray(s0, s1), sr);
  const i0 = env.findIndex(v => v >= thr);
  if (i0 < 0) return [s0, s1];
  let i1 = env.length - 1;
  while (i1 > i0 && env[i1] < thr) i1--;
  const pad = Math.round(0.08 * sr);
  return [Math.max(s0, s0 + Math.round(i0 * HOP * sr) - pad), Math.min(s1, s0 + Math.round((i1 + 1) * HOP * sr) + pad)];
}

/** How loud speech is made in every recording (RMS of the parts that are not silence). A phone take can be 20 dB under the sound effects, and two takes rarely match. */
export const VOICE_RMS = 0.12;

/** A copy of one line's recording at the same speaking level as every other line. Gain is capped (x16), and by the peaks (all but the loudest 0.1% stay under full scale). Near-silence is left as it is. */
export function levelled(x: Float32Array, sr: number): Float32Array {
  const env = envelope(x, sr), thr = threshold(env);
  let sum = 0, n = 0;
  for (const v of env) if (v >= thr) { sum += v * v; n++; }
  const rms = n ? Math.sqrt(sum / n) : 0;
  if (rms < 0.002) return Float32Array.from(x);
  const sorted = x.map(Math.abs).sort(), peak = sorted[Math.floor((sorted.length - 1) * 0.999)] || 1e-4;
  const gain = Math.min(VOICE_RMS / rms, 0.97 / peak, 16);
  return x.map(v => Math.max(-1, Math.min(1, v * gain)));
}

/** Average all channels into one. */
export function mono(b: { numberOfChannels: number; length: number; getChannelData(c: number): Float32Array }): Float32Array {
  const out = new Float32Array(b.length);
  for (let c = 0; c < b.numberOfChannels; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < out.length; i++) out[i] += d[i] / b.numberOfChannels;
  }
  return out;
}

/** Biggest absolute sample in each of `columns` equal slices, for drawing the waveform. */
export function peaks(x: Float32Array, columns: number): Float32Array {
  const out = new Float32Array(columns), step = x.length / columns;
  for (let c = 0; c < columns; c++) {
    let m = 0;
    for (let i = Math.floor(c * step), e = Math.min(x.length, Math.floor((c + 1) * step)); i < e; i++) m = Math.max(m, Math.abs(x[i]));
    out[c] = m;
  }
  return out;
}

/** 16-bit mono WAV file bytes. */
export function wav(x: Float32Array, sr: number): ArrayBuffer {
  const buf = new ArrayBuffer(44 + x.length * 2), v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + x.length * 2, true); str(8, "WAVE"); str(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, "data"); v.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) {
    const s = Math.max(-1, Math.min(1, x[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buf;
}
