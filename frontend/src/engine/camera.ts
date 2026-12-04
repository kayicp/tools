import type { Item } from './item';
import { H, W } from './stage';

/**
 * Virtual camera. Put the whole world (background + characters + props) inside ONE item
 * and give it to the camera. Animate x, y, zoom, rotation with the Timeline, and call
 * apply() from update(t). x,y = the world point at the center of the screen.
 */
export class Camera {
  readonly world: Item;
  x = W / 2;
  y = H / 2;
  zoom = 1;
  rotation = 0;
  /** Extra screen-space offset, used for shake. */
  offX = 0;
  offY = 0;
  constructor(world: Item) {
    this.world = world;
  }
  apply(): void {
    const w = this.world;
    w.originX = this.x;
    w.originY = this.y;
    w.x = W / 2 + this.offX;
    w.y = H / 2 + this.offY;
    w.scale = this.zoom;
    w.rotation = this.rotation;
  }
}

/** Deterministic shake: returns [dx, dy] in pixels at time t for a shake starting at `start`. */
export function shake(t: number, start: number, dur: number, amp: number): [number, number] {
  const p = (t - start) / dur;
  if (p < 0 || p >= 1) return [0, 0];
  const k = amp * (1 - p) * (1 - p);
  return [Math.sin(t * 71.3) * k, Math.cos(t * 59.7) * k];
}
