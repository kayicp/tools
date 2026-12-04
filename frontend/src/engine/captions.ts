import { ease } from './ease';
import { Item, type DrawContext, type ItemProps } from './item';
import { clamp } from './math';
import { CAPTION_BAND } from './stage';

export interface Word {
  text: string;
  start: number;
  end: number;
}
export interface Cue {
  start: number;
  end: number;
  text: string;
  /** Optional per-word times. The word being spoken gets the highlight color. */
  words?: Word[];
}

export interface CaptionStyle {
  family: string;
  size: number;
  weight: number;
  fill: string;
  hilite: string;
  outline: string;
  outlineWidth: number;
  lineHeight: number;
  maxWidth: number;
  popDur: number;
  fadeOut: number;
}

export const DEFAULT_CAPTION_STYLE: CaptionStyle = {
  family: 'Fredoka',
  size: 78,
  weight: 700,
  fill: '#ffffff',
  hilite: '#ffd23f',
  outline: '#4a2412',
  outlineWidth: 22,
  lineHeight: 1.18,
  maxWidth: CAPTION_BAND.w,
  popDur: 0.28,
  fadeOut: 0.12,
};

/**
 * Burned-in captions. Sits in the TikTok-safe caption band, pops in per cue,
 * wraps to maxWidth, optionally highlights the spoken word. NOT marked important:
 * it is meant to live in the caption band. The Studio draws it on top of any scene
 * from the human's caption file, so scenes themselves must NOT include it.
 */
export class Captions extends Item {
  cues: Cue[];
  style: CaptionStyle;

  constructor(cues: Cue[], style: Partial<CaptionStyle> = {}, props: ItemProps = {}) {
    super({
      x: CAPTION_BAND.x + CAPTION_BAND.w / 2,
      y: CAPTION_BAND.y + CAPTION_BAND.h / 2,
      important: false,
      ...props,
    });
    this.cues = cues;
    this.style = { ...DEFAULT_CAPTION_STYLE, ...style };
  }

  override drawSelf(dc: DrawContext): void {
    const t = dc.time;
    const cue = this.cues.find((c) => t >= c.start && t < c.end);
    if (!cue) return;
    const s = this.style;
    const ctx = dc.ctx;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    const words: Word[] =
      cue.words ??
      cue.text
        .split(/\s+/)
        .filter((w) => w.length > 0)
        .map((w) => ({ text: w, start: -1, end: -1 }));
    // Long captions get smaller text until they fit the band: at most 3 lines, no line too wide.
    let size = s.size;
    let space = 0;
    let widths: number[] = [];
    let lines: number[][] = [];
    for (;;) {
      ctx.font = `${s.weight} ${size}px ${s.family}`;
      space = ctx.measureText(' ').width;
      widths = words.map((w) => ctx.measureText(w.text).width);
      lines = [[]];
      let lineW = 0;
      words.forEach((_w, i) => {
        const cur = lines[lines.length - 1];
        const add = (cur.length > 0 ? space : 0) + widths[i];
        if (lineW + add > s.maxWidth && cur.length > 0) {
          lines.push([i]);
          lineW = widths[i];
        } else {
          cur.push(i);
          lineW += add;
        }
      });
      if (size <= 44 || (lines.length <= 3 && widths.every((w) => w <= s.maxWidth))) break;
      size -= 6;
    }

    const pop = ease.outBack(clamp((t - cue.start) / s.popDur));
    const fade = clamp((cue.end - t) / s.fadeOut);
    ctx.save();
    ctx.globalAlpha *= fade;
    const k = 0.6 + 0.4 * pop;
    ctx.scale(k, k);
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    for (const pass of ['outline', 'fill'] as const) {
      lines.forEach((line, li) => {
        const lw = line.reduce((sum, wi, j) => sum + widths[wi] + (j > 0 ? space : 0), 0);
        let x = -lw / 2;
        const y = (li - (lines.length - 1) / 2) * size * s.lineHeight;
        for (const wi of line) {
          const w = words[wi];
          if (pass === 'outline') {
            ctx.lineWidth = s.outlineWidth;
            ctx.strokeStyle = s.outline;
            ctx.strokeText(w.text, x, y);
          } else {
            const live = w.start >= 0 && t >= w.start && t < w.end;
            ctx.fillStyle = live ? s.hilite : s.fill;
            ctx.fillText(w.text, x, y);
          }
          x += widths[wi] + space;
        }
      });
    }
    ctx.restore();
  }
}

/** Parse an .srt file (CapCut, Whisper and most tools export this). */
export function parseSrt(src: string): Cue[] {
  const toSec = (s: string): number => {
    const m = /(\d+):(\d+):(\d+)[,.](\d+)/.exec(s);
    return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000 : 0;
  };
  return src
    .replace(/\r/g, '')
    .trim()
    .split(/\n\n+/)
    .flatMap((block): Cue[] => {
      const lines = block.split('\n');
      const i = lines.findIndex((l) => l.includes('-->'));
      if (i < 0) return [];
      const [a, b] = lines[i].split('-->');
      return [{ start: toSec(a), end: toSec(b), text: lines.slice(i + 1).join(' ').trim() }];
    });
}
