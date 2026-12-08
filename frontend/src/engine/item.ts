/**
 * Scene graph. Everything on screen is an Item.
 * Item = a group with a transform. Shape and TextItem are Items that also draw something.
 * Rendering is Canvas2D, in a fixed 1080x1920 design space.
 */

export type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Gradient stops as [position 0..1, css color] pairs. */
export type Stops = Array<[number, string]>;

export interface LinearGradient {
  kind: 'linear';
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  stops: Stops;
}
export interface RadialGradient {
  kind: 'radial';
  x0: number;
  y0: number;
  r0: number;
  x1: number;
  y1: number;
  r1: number;
  stops: Stops;
}
/** A css color string, a gradient, or null for "nothing". Gradient coordinates are in the item's local space. */
export type Paint = string | LinearGradient | RadialGradient | null;

export const linear = (x0: number, y0: number, x1: number, y1: number, stops: Stops): LinearGradient => ({
  kind: 'linear',
  x0,
  y0,
  x1,
  y1,
  stops,
});
export const radial = (
  x0: number,
  y0: number,
  r0: number,
  x1: number,
  y1: number,
  r1: number,
  stops: Stops,
): RadialGradient => ({ kind: 'radial', x0, y0, r0, x1, y1, r1, stops });

export interface Stroke {
  color: Paint;
  width: number;
  join?: CanvasLineJoin;
  cap?: CanvasLineCap;
  dash?: number[];
  /** Draw the stroke under the fill. Only the outer half shows: a sticker outline. */
  behind?: boolean;
}
export interface Shadow {
  color: string;
  blur: number;
  x?: number;
  y?: number;
}

export function paintStyle(ctx: Ctx2D, p: Paint): string | CanvasGradient | null {
  if (p === null) return null;
  if (typeof p === 'string') return p;
  const gr =
    p.kind === 'linear'
      ? ctx.createLinearGradient(p.x0, p.y0, p.x1, p.y1)
      : ctx.createRadialGradient(p.x0, p.y0, p.r0, p.x1, p.y1, p.r1);
  for (const [at, color] of p.stops) gr.addColorStop(at, color);
  return gr;
}

/** Reusable offscreen canvases for items with layer: true. */
export class CanvasPool {
  readonly width: number;
  readonly height: number;
  private free: OffscreenCanvas[] = [];

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  acquire(): { canvas: OffscreenCanvas; ctx: OffscreenCanvasRenderingContext2D } {
    const canvas = this.free.pop() ?? new OffscreenCanvas(this.width, this.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context is not available');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none';
    ctx.clearRect(0, 0, this.width, this.height);
    return { canvas, ctx };
  }

  release(canvas: OffscreenCanvas): void {
    this.free.push(canvas);
  }
}

export interface DrawContext {
  ctx: Ctx2D;
  /** Scene time in seconds. */
  time: number;
  /** Audit mode: only draw items marked important. */
  onlyImportant: boolean;
  pool: CanvasPool;
  /** Canvas pixels per design pixel (0.5 in draft preview, 1 in export). */
  scale: number;
}

const scalePx = (filter: string, k: number): string =>
  k === 1 ? filter : filter.replace(/(\d*\.?\d+)px/g, (_m, n: string) => `${parseFloat(n) * k}px`);

export interface ItemProps {
  name?: string;
  x?: number;
  y?: number;
  /** Degrees. */
  rotation?: number;
  /** Sets scaleX and scaleY together. */
  scale?: number;
  scaleX?: number;
  scaleY?: number;
  /** Pivot for rotation and scale, in local space. */
  originX?: number;
  originY?: number;
  opacity?: number;
  visible?: boolean;
  blend?: GlobalCompositeOperation | null;
  /** CSS filter string, e.g. "blur(8px)". px values scale with preview quality. */
  filter?: string | null;
  shadow?: Shadow | null;
  /** Viewer must see this. Checked by the TikTok safe-zone audit. Never mark backgrounds. */
  important?: boolean;
  /** SVG path string in local space. Clips this item and its children. */
  clip?: string | null;
  /**
   * Render this item and its children into one image first, then apply
   * opacity / filter / shadow / blend to the whole image.
   * Needed when fading, blurring or shadowing a group made of overlapping parts.
   */
  layer?: boolean;
}

const KEYS = [
  'name',
  'x',
  'y',
  'rotation',
  'scaleX',
  'scaleY',
  'originX',
  'originY',
  'opacity',
  'visible',
  'blend',
  'filter',
  'shadow',
  'important',
  'clip',
  'layer',
] as const;

export class Item {
  name = '';
  x = 0;
  y = 0;
  rotation = 0;
  scaleX = 1;
  scaleY = 1;
  originX = 0;
  originY = 0;
  opacity = 1;
  visible = true;
  blend: GlobalCompositeOperation | null = null;
  filter: string | null = null;
  shadow: Shadow | null = null;
  important = false;
  clip: string | null = null;
  layer = false;
  parent: Item | null = null;
  readonly children: Item[] = [];
  private clipCache: { d: string; path: Path2D } | null = null;

  constructor(props: ItemProps = {}) {
    this.set(props);
  }

  get scale(): number {
    return this.scaleX;
  }
  set scale(v: number) {
    this.scaleX = v;
    this.scaleY = v;
  }

  set(p: ItemProps): this {
    const self = this as unknown as Record<string, unknown>;
    for (const k of KEYS) {
      const v = p[k];
      if (v !== undefined) self[k] = v;
    }
    if (p.scale !== undefined) this.scale = p.scale;
    return this;
  }

  add(...items: Item[]): this {
    for (const it of items) {
      it.parent = this;
      this.children.push(it);
    }
    return this;
  }

  find(name: string): Item | undefined {
    if (this.name === name) return this;
    for (const c of this.children) {
      const f = c.find(name);
      if (f) return f;
    }
    return undefined;
  }

  /** Like find, but throws if missing. */
  get<T extends Item = Item>(name: string): T {
    const f = this.find(name);
    if (!f) throw new Error(`No item named "${name}"`);
    return f as T;
  }

  /** Subclasses draw their own content here, in local space. The `_dc` name is kept so subclasses may take `dc`. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  drawSelf(_dc: DrawContext): void {}

  render(dc: DrawContext, parentImportant: boolean): void {
    if (!this.visible || this.opacity <= 0) return;
    const imp = parentImportant || this.important;
    const ctx = dc.ctx;
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.rotation !== 0) ctx.rotate((this.rotation * Math.PI) / 180);
    if (this.scaleX !== 1 || this.scaleY !== 1) ctx.scale(this.scaleX, this.scaleY);
    if (this.originX !== 0 || this.originY !== 0) ctx.translate(-this.originX, -this.originY);
    if (this.layer) this.renderLayer(dc, imp);
    else this.renderDirect(dc, imp);
    ctx.restore();
  }

  private renderDirect(dc: DrawContext, imp: boolean): void {
    const ctx = dc.ctx;
    this.applyEffects(dc, ctx);
    if (this.clip) ctx.clip(this.clipPath());
    if (!dc.onlyImportant || imp) this.drawSelf(dc);
    for (const c of this.children) c.render(dc, imp);
  }

  private renderLayer(dc: DrawContext, imp: boolean): void {
    const ctx = dc.ctx;
    const off = dc.pool.acquire();
    off.ctx.setTransform(ctx.getTransform());
    if (this.clip) off.ctx.clip(this.clipPath());
    const sub: DrawContext = { ...dc, ctx: off.ctx };
    if (!dc.onlyImportant || imp) this.drawSelf(sub);
    for (const c of this.children) c.render(sub, imp);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.applyEffects(dc, ctx);
    ctx.drawImage(off.canvas, 0, 0);
    ctx.restore();
    dc.pool.release(off.canvas);
  }

  private applyEffects(dc: DrawContext, ctx: Ctx2D): void {
    if (this.opacity !== 1) ctx.globalAlpha *= this.opacity;
    if (this.blend) ctx.globalCompositeOperation = this.blend;
    if (this.filter) ctx.filter = scalePx(this.filter, dc.scale);
    if (this.shadow) {
      const s = this.shadow;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = s.blur * dc.scale;
      ctx.shadowOffsetX = (s.x ?? 0) * dc.scale;
      ctx.shadowOffsetY = (s.y ?? 0) * dc.scale;
    }
  }

  private clipPath(): Path2D {
    const d = this.clip ?? '';
    if (!this.clipCache || this.clipCache.d !== d) this.clipCache = { d, path: new Path2D(d) };
    return this.clipCache.path;
  }
}

export interface ShapeProps extends ItemProps {
  fill?: Paint;
  stroke?: Stroke | null;
  evenOdd?: boolean;
}

/** One SVG path, filled and/or stroked. Build the path string with the helpers in shapes.ts. */
export class Shape extends Item {
  d: string;
  fill: Paint;
  stroke: Stroke | null;
  evenOdd: boolean;
  private cache: { d: string; path: Path2D } | null = null;

  constructor(d: string, props: ShapeProps = {}) {
    super(props);
    this.d = d;
    this.fill = props.fill === undefined ? null : props.fill;
    this.stroke = props.stroke ?? null;
    this.evenOdd = props.evenOdd ?? false;
  }

  override drawSelf(dc: DrawContext): void {
    const ctx = dc.ctx;
    if (!this.cache || this.cache.d !== this.d) this.cache = { d: this.d, path: new Path2D(this.d) };
    const path = this.cache.path;
    const fill = paintStyle(ctx, this.fill);
    const st = this.stroke;
    const strokeIt = (): void => {
      if (!st) return;
      const s = paintStyle(ctx, st.color);
      if (!s) return;
      ctx.strokeStyle = s;
      ctx.lineWidth = st.width;
      ctx.lineJoin = st.join ?? 'round';
      ctx.lineCap = st.cap ?? 'round';
      ctx.setLineDash(st.dash ?? []);
      ctx.stroke(path);
      ctx.setLineDash([]);
    };
    if (st?.behind) strokeIt();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path, this.evenOdd ? 'evenodd' : 'nonzero');
    }
    if (!st?.behind) strokeIt();
  }
}

export interface TextProps extends ItemProps {
  family?: string;
  size?: number;
  weight?: number | string;
  fill?: Paint;
  /** Drawn under the fill, so only the outer half of the width shows. */
  stroke?: Stroke | null;
  align?: CanvasTextAlign;
  baseline?: CanvasTextBaseline;
  /** Multiplier of size. */
  lineHeight?: number;
}

/** Text. Use "\n" for lines. Fonts must be loaded first (see fonts.ts). */
export class TextItem extends Item {
  text: string;
  family: string;
  size: number;
  weight: number | string;
  fill: Paint;
  stroke: Stroke | null;
  align: CanvasTextAlign;
  baseline: CanvasTextBaseline;
  lineHeight: number;

  constructor(text: string, props: TextProps = {}) {
    super(props);
    this.text = text;
    this.family = props.family ?? 'Fredoka';
    this.size = props.size ?? 64;
    this.weight = props.weight ?? 700;
    this.fill = props.fill === undefined ? '#ffffff' : props.fill;
    this.stroke = props.stroke ?? null;
    this.align = props.align ?? 'center';
    this.baseline = props.baseline ?? 'middle';
    this.lineHeight = props.lineHeight ?? 1.15;
  }

  override drawSelf(dc: DrawContext): void {
    const ctx = dc.ctx;
    ctx.font = `${this.weight} ${this.size}px ${this.family}`;
    ctx.textAlign = this.align;
    ctx.textBaseline = this.baseline;
    const lines = this.text.split('\n');
    const lh = this.size * this.lineHeight;
    const fill = paintStyle(ctx, this.fill);
    const st = this.stroke;
    lines.forEach((line, i) => {
      const y = i * lh;
      if (st) {
        const s = paintStyle(ctx, st.color);
        if (s) {
          ctx.strokeStyle = s;
          ctx.lineWidth = st.width;
          ctx.lineJoin = st.join ?? 'round';
          ctx.miterLimit = 2;
          ctx.strokeText(line, 0, y);
        }
      }
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fillText(line, 0, y);
      }
    });
  }
}

/** Short builders so scene code stays readable. */
export const g = (props: ItemProps = {}, children: Item[] = []): Item => new Item(props).add(...children);
export const shape = (d: string, props: ShapeProps = {}): Shape => new Shape(d, props);
export const text = (str: string, props: TextProps = {}): TextItem => new TextItem(str, props);
