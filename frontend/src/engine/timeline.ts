import { resolveEase, type Ease, type EaseFn } from './ease';
import type { Item } from './item';

interface Tween {
  start: number;
  end: number;
  from: number | undefined;
  to: number;
  fn: EaseFn;
}
interface Track {
  target: Record<string, number>;
  prop: string;
  base: number;
  tweens: Tween[];
}

export interface TweenOpts {
  to: number;
  /** Seconds on the scene clock. */
  start: number;
  /** Seconds. 0 means an instant jump. */
  dur?: number;
  /** Value before this tween. Defaults to the previous tween's end value. */
  from?: number;
  ease?: Ease;
}

/**
 * Seek-safe animation. Register tweens once in build(). apply(t) then works out
 * every animated property from scratch for any t, so scrubbing backwards,
 * jumping around and frame-by-frame export all give identical results.
 */
export class Timeline {
  private byTarget = new Map<object, Map<string, Track>>();
  private all: Track[] = [];

  /** Animate target[prop] to a value. Several tweens on one property run in time order. */
  to(target: object, prop: string, o: TweenOpts): this {
    let props = this.byTarget.get(target);
    if (!props) {
      props = new Map();
      this.byTarget.set(target, props);
    }
    let tr = props.get(prop);
    if (!tr) {
      const rec = target as unknown as Record<string, number>;
      tr = { target: rec, prop, base: o.from ?? rec[prop], tweens: [] };
      props.set(prop, tr);
      this.all.push(tr);
    }
    const dur = o.dur ?? 0;
    tr.tweens.push({ start: o.start, end: o.start + dur, from: o.from, to: o.to, fn: resolveEase(o.ease) });
    tr.tweens.sort((a, b) => a.start - b.start);
    return this;
  }

  /** Jump to a value at a time. */
  set(target: object, prop: string, value: number, at: number): this {
    return this.to(target, prop, { to: value, start: at, dur: 0 });
  }

  /** Scale 0 to 1 with overshoot. The default way for things to appear. */
  pop(item: Item, start: number, dur = 0.45): this {
    return this.to(item, 'scale', { from: 0, to: 1, start, dur, ease: 'outBack' });
  }

  /** Fade opacity. Pass from for the first fade of an item. */
  fade(item: Item, start: number, dur: number, to = 1, from?: number): this {
    return this.to(item, 'opacity', { from, to, start, dur, ease: 'inOutQuad' });
  }

  apply(t: number): void {
    for (const tr of this.all) {
      let v = tr.base;
      for (const tw of tr.tweens) {
        if (t < tw.start) break;
        if (t >= tw.end) {
          v = tw.to;
          continue;
        }
        const from = tw.from ?? v;
        v = from + (tw.to - from) * tw.fn((t - tw.start) / (tw.end - tw.start));
      }
      tr.target[tr.prop] = v;
    }
  }
}
