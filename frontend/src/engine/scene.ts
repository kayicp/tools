import type { AmbCue } from './audio/ambience';
import type { BgmCue, JingleCue } from './audio/music';
import type { VoiceClip } from './audio/mix';
import type { SfxCue } from './audio/sfx';
import { CanvasPool, type Item } from './item';
import type { Beat } from './script';
import type { Timeline } from './timeline';
import { H, W } from './stage';

/** A reusable piece (background, prop, character) that may animate itself. */
export interface Component {
  root: Item;
  update?: (t: number) => void;
}

/** What build() returns. Keep ALL state inside it, never in module globals. */
export interface SceneInstance {
  root: Item;
  timeline?: Timeline;
  /**
   * Called every frame after the timeline. MUST be a pure function of t:
   * set properties from t, never accumulate (no x += 1), no Math.random(), no Date.now().
   */
  update?: (t: number) => void;
  /** Sound effects, in scene seconds. May be a getter that follows the current beats. */
  sfx?: SfxCue[];
  /** Ambience beds (rain, wind...), in scene seconds. A bed runs until the next cue. May be a getter like sfx. */
  ambience?: AmbCue[];
  /** Music beds (`bgm:`), in scene seconds. A bed runs until the next cue. May be a getter like sfx. */
  bgm?: BgmCue[];
  /** Jingles (`jingle:`), one-shots, in scene seconds. May be a getter like sfx. */
  jingles?: JingleCue[];
  /**
   * Optional. The Studio and the exporter call this with the script's directions (before reading sfx and before drawing).
   * Returns plain-language warnings. See library/director.ts. Scenes without it ignore directions.
   */
  setBeats?: (beats: Beat[]) => string[];
  /** Optional. The Studio and the exporter call this with the voice clips (after setBeats) so mouths can follow the voice loudness. */
  setVoice?: (clips: VoiceClip[]) => void;
  /** Optional. Words that work in this scene's direction boxes. Shown in the Studio. */
  directionHelp?: string;
  /** Canvas color behind everything. Default black. */
  background?: string;
  /**
   * Default true: captions are added later in CapCut, so the audit treats the caption band
   * as off-limits for important items. Set false only if the engine burns captions in.
   */
  captionBandReserved?: boolean;
}

export interface SceneDef {
  id: string;
  title: string;
  /** Seconds. */
  duration: number;
  /** Export frame rate. Default 30. */
  fps?: number;
  build: () => SceneInstance;
}

export const defineScene = (def: SceneDef): SceneDef => def;

export interface DrawOptions {
  /** Draw only items marked important (used by the safe-zone audit). */
  onlyImportant?: boolean;
  /** Skip the background fill. */
  transparent?: boolean;
  /** Drawn above the scene (captions). */
  top?: Item | null;
}

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  scale: number;
  private pool: CanvasPool;

  /** scale 1 = 1080x1920 (export). 0.5 = faster draft preview. */
  constructor(scale = 1, canvas?: HTMLCanvasElement) {
    this.canvas = canvas ?? document.createElement('canvas');
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas is not supported in this browser');
    this.ctx = ctx;
    this.scale = scale;
    this.pool = new CanvasPool(1, 1);
    this.setScale(scale);
  }

  setScale(scale: number): void {
    this.scale = scale;
    this.canvas.width = Math.round(W * scale);
    this.canvas.height = Math.round(H * scale);
    this.pool = new CanvasPool(this.canvas.width, this.canvas.height);
  }

  draw(inst: SceneInstance, t: number, opts: DrawOptions = {}): void {
    inst.timeline?.apply(t);
    inst.update?.(t);
    const ctx = this.ctx;
    const { width, height } = this.canvas;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none';
    ctx.clearRect(0, 0, width, height);
    if (!opts.transparent) {
      ctx.fillStyle = inst.background ?? '#000000';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    const dc = { ctx, time: t, onlyImportant: opts.onlyImportant ?? false, pool: this.pool, scale: this.scale };
    inst.root.render(dc, false);
    opts.top?.render(dc, false);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
}
