import { Renderer, type SceneDef } from './scene';
import { CAPTION_BAND, SAFE, UI_ZONES, W } from './stage';

export type OverlayMode = 'off' | 'zones' | 'mock';

/**
 * Preview-only guide drawn on top of the canvas. Never part of an export:
 * the exporter renders straight from the scene and never calls this.
 */
export function drawOverlay(ctx: CanvasRenderingContext2D, mode: OverlayMode, scale: number): void {
  if (mode === 'off') return;
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  ctx.fillStyle = 'rgba(255, 40, 70, 0.28)';
  for (const z of UI_ZONES) ctx.fillRect(z.x, z.y, z.w, z.h);

  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.strokeRect(SAFE.x, SAFE.y, SAFE.w, SAFE.h);
  ctx.strokeStyle = 'rgba(80, 255, 140, 0.95)';
  ctx.strokeRect(CAPTION_BAND.x, CAPTION_BAND.y, CAPTION_BAND.w, CAPTION_BAND.h);
  ctx.setLineDash([]);

  ctx.font = '600 26px system-ui, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('TOP BAR', 70, 20);
  ctx.fillText('USERNAME / CAPTION / SOUND', 70, 1420);
  ctx.fillText('RAIL', 940, 900);
  ctx.fillStyle = 'rgba(80, 255, 140, 1)';
  ctx.fillText('caption band', CAPTION_BAND.x + 10, CAPTION_BAND.y + 8);

  if (mode === 'mock') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(W - 90, 960 + i * 100, 36, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillRect(60, 1560, 560, 28);
    ctx.fillRect(60, 1610, 760, 22);
    ctx.fillRect(60, 1660, 420, 22);
    ctx.fillRect(330, 150, 420, 28);
  }
  ctx.restore();
}

export interface Violation {
  zone: string;
  label: string;
  firstTime: number;
  lastTime: number;
  samples: number;
}

/**
 * Renders ONLY items marked important, at low resolution, every `step` seconds,
 * and reports any that touch a TikTok UI zone. Captions are important by default.
 * It cannot judge what is important: that is why items must be marked.
 */
export function auditSafeZones(def: SceneDef, step = 0.2): Violation[] {
  const scale = 0.25;
  const r = new Renderer(scale);
  const inst = def.build();
  const found = new Map<string, Violation>();
  const zones = inst.captionBandReserved === false
    ? UI_ZONES
    : [...UI_ZONES, { id: 'captions', label: 'Caption band (the Studio burns captions here)', ...CAPTION_BAND }];
  for (let t = 0; t <= def.duration + 1e-6; t += step) {
    r.draw(inst, t, { onlyImportant: true, transparent: true });
    for (const z of zones) {
      const x = Math.floor(z.x * scale);
      const y = Math.floor(z.y * scale);
      const w = Math.max(1, Math.ceil(z.w * scale));
      const h = Math.max(1, Math.ceil(z.h * scale));
      const data = r.ctx.getImageData(x, y, w, h).data;
      let hits = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 24) hits++;
      if (hits < 6) continue;
      const v = found.get(z.id);
      if (v) {
        v.lastTime = t;
        v.samples++;
      } else {
        found.set(z.id, { zone: z.id, label: z.label, firstTime: t, lastTime: t, samples: 1 });
      }
    }
  }
  return [...found.values()];
}
