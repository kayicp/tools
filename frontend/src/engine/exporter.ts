import { registerAacEncoder } from '@mediabunny/aac-encoder';
import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  canEncodeAudio,
  getFirstEncodableVideoCodec,
} from 'mediabunny';
import { mixToBuffer } from './audio/load';
import type { MixInput } from './audio/mix';
import type { Item } from './item';
import { Renderer, type SceneDef } from './scene';
import type { Beat } from './script';
import { H, W } from './stage';

export interface ExportOptions {
  fps?: number;
  /** Video bits per second. Default 14 Mbps (TikTok re-compresses anyway). */
  bitrate?: number;
  /** Voice, music and volumes. Duration and the scene's sound effects are filled in here. */
  audio?: Omit<MixInput, 'duration' | 'sfx' | 'ambience' | 'bgm' | 'jingles'>;
  /** Drawn on top of every frame (captions). */
  top?: Item | null;
  /** The script's directions (from arrangeScript). Scenes that support directing use them. */
  beats?: Beat[];
  onProgress?: (fraction: number, message: string) => void;
  /** Abort to stop the export. exportMp4 then rejects with a DOMException named 'AbortError'. */
  signal?: AbortSignal;
}

export interface ExportResult {
  blob: Blob;
  codec: string;
  hasAudio: boolean;
  warnings: string[];
}

const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

let aacRegistered = false;
/** Linux Chrome may have no built-in AAC encoder. Then use the bundled WASM one. */
async function ensureAac(): Promise<void> {
  if (aacRegistered || (await canEncodeAudio('aac'))) return;
  registerAacEncoder();
  aacRegistered = true;
}

/**
 * Frame-by-frame export. Each frame is drawn for an exact time t, so the result
 * is perfectly smooth no matter how slow the computer is. It never records the
 * screen and never includes the safe-zone overlay.
 */
export async function exportMp4(def: SceneDef, o: ExportOptions = {}): Promise<ExportResult> {
  const fps = o.fps ?? def.fps ?? 30;
  const warnings: string[] = [];
  const say = o.onProgress ?? ((): void => undefined);

  const renderer = new Renderer(1);
  const inst = def.build();
  // Directions must be set BEFORE the sound mix reads inst.sfx.
  warnings.push(...(inst.setBeats?.(o.beats ?? []) ?? []));
  inst.setVoice?.(o.audio?.voice ?? []);

  const codec = await getFirstEncodableVideoCodec(['avc', 'vp9', 'av1'], { width: W, height: H });
  if (!codec) throw new Error('This browser cannot encode video at 1080x1920. Use desktop Chrome.');
  if (codec !== 'avc') warnings.push(`H.264 is not available here, so this file uses ${codec}. Check that TikTok accepts it.`);

  const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
  const video = new CanvasSource(renderer.canvas, { codec, bitrate: o.bitrate ?? 14_000_000 });
  output.addVideoTrack(video);

  const audioBuffer = mixToBuffer({ ...o.audio, duration: def.duration, sfx: inst.sfx, ambience: inst.ambience, bgm: inst.bgm, jingles: inst.jingles });
  let audioSource: AudioBufferSource | null = null;
  if (audioBuffer) {
    await ensureAac();
    audioSource = new AudioBufferSource({ codec: 'aac', bitrate: 192_000 });
    output.addAudioTrack(audioSource);
  }

  await output.start();
  const total = Math.round(def.duration * fps);
  for (let i = 0; i < total; i++) {
    if (o.signal?.aborted) {
      await output.cancel();
      throw new DOMException('Export cancelled', 'AbortError');
    }
    const t = i / fps;
    renderer.draw(inst, t, { top: o.top });
    await video.add(t, 1 / fps);
    if (i % 6 === 0) {
      say(i / total, `Frame ${i + 1} / ${total}`);
      await tick();
    }
  }
  // A cancel that arrives after the last frame must still stop the export.
  if (o.signal?.aborted) {
    await output.cancel();
    throw new DOMException('Export cancelled', 'AbortError');
  }
  if (audioSource && audioBuffer) await audioSource.add(audioBuffer);
  say(0.99, 'Finishing file');
  await output.finalize();

  const buf = output.target.buffer;
  if (!buf) throw new Error('Encoder returned no data');
  say(1, 'Done');
  return { blob: new Blob([buf], { type: 'video/mp4' }), codec, hasAudio: audioSource !== null, warnings };
}

/** Full-resolution PNG of one moment. Use it for a TikTok cover. */
export async function exportCover(def: SceneDef, t: number, top: Item | null = null, beats: Beat[] = []): Promise<Blob> {
  const renderer = new Renderer(1);
  const inst = def.build();
  inst.setBeats?.(beats);
  renderer.draw(inst, t, { top });
  return new Promise((resolve, reject) => {
    renderer.canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png');
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
