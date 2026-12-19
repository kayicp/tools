// Body motions, camera moves and screen effects that Episode.tsx really draws (creator-approved priority 2026-12-19: every episode has a title text,
// a cliffhanger punch_in and reactions, so these come before more art). All pure functions of time: Remotion renders frames out of order.
// needs.ts reads the IMPLEMENTED_* lists, so the BUILD LIST only shows what is still missing.

export const IMPLEMENTED_ACTIONS = ["idle", "bounce", "hop", "jump", "spin", "nod", "shake_head", "wave", "point", "shiver", "tremble", "dance", "fall_over", "faint", "look_left", "look_right", "lean_in", "back_away"];
export const IMPLEMENTED_CAMERA = ["static", "slow_zoom_in", "slow_zoom_out", "punch_in", "punch_out", "shake_small", "shake_big", "dutch_tilt"];
export const IMPLEMENTED_SCREEN = ["vignette", "spotlight", "flash_white", "flash_red", "night_tint", "sunset_tint", "desaturate", "memory_sepia", "letterbox"];

const c01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => { const c = c01(v); return c * c * (3 - 2 * c); };
/** 0 -> 1 over `up` s, stays 1, then 1 -> 0 during the last `down` s of `len`. */
const env = (age: number, len: number, up: number, down: number) => Math.min(ease(age / up), ease((len - age) / down));

// ---------- body motion ----------
/** dx/dy in px (dx: + = forward, the way the character faces), rot in degrees (+ = leaning forward), sx/sy = scale, head in degrees, hands in rig units (rdy < 0 = up). face = turn to look left/right. */
export type Fx = { dx: number; dy: number; rot: number; sx: number; sy: number; head: number; rdx: number; rdy: number; ldx: number; ldy: number; face?: 1 | -1 };
export const NO_FX: Fx = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, head: 0, rdx: 0, rdy: 0, ldx: 0, ldy: 0 };
const fx = (o: Partial<Fx>): Fx => ({ ...NO_FX, ...o });
const P = Math.PI;

/** The pose for action `name`, `age` seconds after it started. Short actions return to NO_FX when done; fall_over and faint stay down until another action ("idle") replaces them. */
export function actionFx(name: string, age: number): Fx {
  switch (name) {
    case "bounce": { if (age > 0.9) return NO_FX; const s = Math.abs(Math.sin(P * age / 0.3)); return fx({ dy: -42 * s, sy: 1 + 0.05 * s, sx: 1 - 0.03 * s }); }
    case "hop": { if (age > 0.5) return NO_FX; return fx({ dy: -70 * Math.sin(P * age / 0.5) }); }
    case "jump": { if (age > 0.9) return NO_FX; const s = Math.sin(P * age / 0.9); return fx({ dy: -170 * s, sy: 1 + 0.07 * s, rdy: -34 * s, ldy: -34 * s }); }
    case "spin": { if (age > 0.8) return NO_FX; const p = age / 0.8; return fx({ sx: Math.cos(2 * P * p), dy: -30 * Math.sin(P * p) }); }
    case "nod": { if (age > 0.8) return NO_FX; const p = age / 0.8; return fx({ head: 12 * Math.sin(4 * P * p) * (1 - 0.4 * p) }); }
    case "shake_head": { if (age > 1) return NO_FX; return fx({ head: 16 * Math.sin(6 * P * age) * (1 - 0.5 * age) }); }
    case "wave": { const L = 1.8; if (age > L) return NO_FX; const e = env(age, L, 0.2, 0.25); return fx({ rdy: -48 * e, rdx: 8 * e + 12 * e * Math.sin(age * 16) }); }
    case "point": { const L = 1.4; if (age > L) return NO_FX; const e = env(age, L, 0.2, 0.25); return fx({ rdx: 55 * e, rdy: -8 * e, rot: 4 * e }); }
    case "shiver": { const L = 1.4; if (age > L) return NO_FX; const e = env(age, L, 0.08, 0.3); return fx({ dx: 4 * e * Math.sin(age * 75), head: 2 * e * Math.sin(age * 60) }); }
    case "tremble": { const L = 2.2; if (age > L) return NO_FX; const e = env(age, L, 0.15, 0.4); return fx({ dx: 7 * e * Math.sin(age * 58), rot: 2 * e * Math.sin(age * 43) }); }
    case "dance": { const L = 2.6; if (age > L) return NO_FX; const e = env(age, L, 0.25, 0.3), w = age * 9; return fx({ dy: -26 * e * Math.abs(Math.sin(w)), rot: 8 * e * Math.sin(w), rdy: -30 * e * Math.sin(w), ldy: -30 * e * Math.sin(w + P) }); }
    case "fall_over": { const k = ease(age / 0.5), thud = age > 0.5 && age < 0.8 ? -10 * Math.sin(P * (age - 0.5) / 0.3) : 0; return fx({ rot: -90 * k, dy: -60 * k + thud }); }
    case "faint": { const k = ease(age / 1.1); return fx({ rot: -90 * k, dy: -60 * k, head: -8 * k }); }
    case "look_left": return fx({ face: -1 });
    case "look_right": return fx({ face: 1 });
    case "lean_in": { const L = 2.2; if (age > L) return NO_FX; const e = env(age, L, 0.3, 0.4); return fx({ rot: 9 * e, dx: 22 * e }); }
    case "back_away": { const L = 1.8; if (age > L) return NO_FX; const e = env(age, L, 0.25, 0.35); return fx({ rot: -7 * e, dx: -45 * e }); }
    default: return NO_FX;
  }
}

// ---------- camera ----------
/** One camera event: `t0` = when it starts (s), `dur` = how long it holds (s; undefined = until the scene ends), intensity 1..3. */
export type CamEv = { move: string; t0: number; dur?: number; intensity: number };
export type CamFx = { zoom: number; ox: number; oy: number; rot: number };

export function cameraFx(evs: CamEv[], t: number): CamFx {
  let zoom = 1, ox = 0, oy = 0, rot = 0;
  for (const e of evs) {
    if (t < e.t0) continue;
    const age = t - e.t0, i = e.intensity;
    const hold = e.dur === undefined || age <= e.dur ? 1 : 1 - ease((age - e.dur) / 0.3); // released after dur
    switch (e.move) {
      case "punch_in": zoom *= 1 + 0.08 * i * ease(age / 0.2) * hold; break;
      case "punch_out": zoom *= 1 + 0.08 * i * (1 - ease(age / 0.35)); break;
      case "shake_small": case "shake_big": {
        const len = e.dur ?? 0.6;
        if (age >= len) break;
        const k = 1 - age / len, amp = (e.move === "shake_big" ? 10 : 4) * i * k;
        ox += amp * Math.sin(age * 47); oy += amp * Math.cos(age * 61); zoom *= 1 + 0.03 * k; // a little zoom so the edges never show
        break;
      }
      case "dutch_tilt": rot += 2.5 * i * ease(age / 0.3) * hold; zoom *= 1 + 0.02 * i * ease(age / 0.3) * hold; break; // a little zoom so the corners never show
    }
  }
  return { zoom, ox, oy, rot };
}

// ---------- screen effects ----------
export type ScreenEv = { name: string; t0: number; dur?: number };
export type Layer = { key: string; background: string; opacity: number };
const FLASH_LEN: Record<string, number> = { flash_white: 0.35, flash_red: 0.45 };

/** `filter` goes on the picture, `layers` on top of it (below the fade to black), `bars` 0..1 = letterbox bars. */
export function screenFx(evs: ScreenEv[], t: number): { filter: string; layers: Layer[]; bars: number } {
  const layers: Layer[] = [], filters: string[] = [];
  let bars = 0;
  for (const e of evs) {
    if (t < e.t0) continue;
    const age = t - e.t0, len = e.dur ?? FLASH_LEN[e.name] ?? Infinity;
    if (age >= len) continue;
    const k = Math.min(ease(age / 0.3), len === Infinity ? 1 : ease((len - age) / 0.3));
    const key = `${e.name}@${e.t0}`;
    switch (e.name) {
      case "flash_white": layers.push({ key, background: "#ffffff", opacity: 0.9 * (1 - age / len) }); break;
      case "flash_red": layers.push({ key, background: "#ff2d2d", opacity: 0.55 * (1 - age / len) }); break;
      case "vignette": layers.push({ key, background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.6) 100%)", opacity: k }); break;
      case "spotlight": layers.push({ key, background: "radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 22%, rgba(0,0,0,0.78) 62%)", opacity: k }); break;
      case "night_tint": layers.push({ key, background: "rgb(25,35,95)", opacity: 0.38 * k }); break;
      case "sunset_tint": layers.push({ key, background: "rgb(255,150,70)", opacity: 0.24 * k }); break;
      case "desaturate": filters.push(`grayscale(${(0.85 * k).toFixed(3)})`); break;
      case "memory_sepia": filters.push(`sepia(${(0.9 * k).toFixed(3)}) contrast(0.95)`); break;
      case "letterbox": bars = Math.max(bars, k); break;
    }
  }
  return { filter: filters.join(" "), layers, bars };
}
