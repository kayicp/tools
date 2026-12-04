import type { Item } from './item';
import { clamp } from './math';
import { drawOverlay, type OverlayMode } from './safe';
import { Renderer, type SceneDef, type SceneInstance } from './scene';

/** Preview player: play, pause, seek. When there is sound, the audio clock drives the picture. */
export class Player {
  readonly renderer: Renderer;
  def: SceneDef;
  inst: SceneInstance;
  time = 0;
  playing = false;
  overlay: OverlayMode = 'zones';
  /** Drawn on top of the scene (captions). */
  top: Item | null = null;
  onTick: ((t: number) => void) | null = null;
  private ac: AudioContext | null = null;
  private sound: AudioBuffer | null = null;
  private node: AudioBufferSourceNode | null = null;
  /** Audio clock value that corresponds to scene time 0. */
  private zero = 0;
  private raf = 0;
  private last = 0;

  constructor(def: SceneDef, scale = 0.5) {
    this.renderer = new Renderer(scale);
    this.def = def;
    this.inst = def.build();
  }

  load(def: SceneDef): void {
    this.pause();
    this.def = def;
    this.inst = def.build();
    this.time = 0;
    this.draw();
  }

  draw(): void {
    this.renderer.draw(this.inst, this.time, { top: this.top });
    drawOverlay(this.renderer.ctx, this.overlay, this.renderer.scale);
    this.onTick?.(this.time);
  }

  seek(t: number): void {
    this.time = clamp(t, 0, this.def.duration);
    if (this.playing) this.startSound();
    this.draw();
  }

  play(): void {
    if (this.playing) return;
    this.playing = true;
    this.last = performance.now();
    this.startSound();
    this.raf = requestAnimationFrame(this.loop);
  }

  pause(): void {
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.stopSound();
  }

  toggle(): void {
    if (this.playing) this.pause();
    else this.play();
  }

  /** The finished mix (see audio/mix.ts), or null for silence. */
  setSound(sound: AudioBuffer | null): void {
    this.stopSound();
    this.sound = sound;
    if (this.playing) this.startSound();
  }

  private startSound(): void {
    this.stopSound();
    if (!this.sound || this.time >= this.sound.duration) return;
    this.ac ??= new AudioContext();
    void this.ac.resume();
    this.node = this.ac.createBufferSource();
    this.node.buffer = this.sound;
    this.node.connect(this.ac.destination);
    this.node.start(0, this.time);
    this.zero = this.ac.currentTime - this.time;
  }

  private stopSound(): void {
    this.node?.stop();
    this.node?.disconnect();
    this.node = null;
  }

  private loop = (now: number): void => {
    if (!this.playing) return;
    const dt = (now - this.last) / 1000;
    this.last = now;
    if (this.node && this.ac?.state === 'running') this.time = Math.max(0, this.ac.currentTime - this.zero);
    else this.time += dt;
    if (this.time >= this.def.duration) {
      this.time = 0;
      this.startSound();
    }
    this.draw();
    this.raf = requestAnimationFrame(this.loop);
  };
}
