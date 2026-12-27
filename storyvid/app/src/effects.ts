// Body motions, camera moves and screen effects that Episode.tsx really draws (creator-approved priority 2026-12-19: every episode has a title text,
// a cliffhanger punch_in and reactions, so these come before more art). All pure functions of time: Remotion renders frames out of order.
// needs.ts reads the IMPLEMENTED_* lists, so the BUILD LIST only shows what is still missing.
import { heldZooms, holdAt } from "./zoom";

export const IMPLEMENTED_ACTIONS = ["idle", "bounce", "hop", "jump", "spin", "nod", "shake_head", "wave", "point", "shiver", "tremble", "dance", "fall_over", "faint", "look_left", "look_right", "lean_in", "back_away",
  "walk_out_left", "walk_out_right", "run_across_left", "run_across_right",
  "droop", "somersault", "float_up", "slam_down", "jolt_back", "dragged_back", "lifted_up",
  "sit", "bow", "clap", "shrug", "thump_chest", "hug", "cover_mouth", "cover_eyes", "lie_down", "high_five", "blow", "stretch", "look_up", "pat", "hold_hands", "stir", "sweep", "scrub", "draw", "hammer"]; // walk_out_* / run_across_* are EXITS: world.ts (LEAVES) turns each into a move to exit_left / exit_right (walk or run), so they have no body pose here and never slide a character
export const IMPLEMENTED_CAMERA = ["static", "slow_zoom_in", "slow_zoom_out", "punch_in", "punch_out", "shake_small", "shake_big", "dutch_tilt", "pan_left", "pan_right", "pan_up", "pan_down", "whip_left", "whip_right", "follow", "push_to_face"];
export const IMPLEMENTED_SCREEN = ["vignette", "spotlight", "flash_white", "flash_red", "night_tint", "sunset_tint", "desaturate", "memory_sepia", "letterbox", "rain", "snow", "sparkles", "confetti", "hearts_float", "speed_lines", "shock_lines", "dizzy_swirl", "steam", "leaves", "butterfly", "fireworks", "lights_out"];

const c01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => { const c = c01(v); return c * c * (3 - 2 * c); };
/** 0 -> 1 over `up` s, stays 1, then 1 -> 0 during the last `down` s of `len`. */
const env = (age: number, len: number, up: number, down: number) => Math.min(ease(age / up), ease((len - age) / down));

// ---------- body motion ----------
/** dx/dy in px (dx: + = forward, the way the character faces), rot in degrees (+ = leaning forward), sx/sy = scale, head in degrees, hands in rig units (rdy < 0 = up). face = turn to look left/right. */
export type Fx = { dx: number; dy: number; rot: number; sx: number; sy: number; head: number; rdx: number; rdy: number; ldx: number; ldy: number; face?: 1 | -1; calm?: boolean; mouth?: "open_small" }; // calm = no talking hand gesture on top of this pose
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
    // ---- body motions added 2026-12-20 (drawn blind; each is a body pose of ONE character: an action NEVER moves a prop or another character). General names: the catalog (catalog.ts) says what each looks like ----
    // droop: the body dips and goes slack for one beat (drained, deflated, a bad feeling), then swings back
    case "droop": { const L = 1.2; if (age > L) return NO_FX; const dip = age < 0.5 ? Math.sin(P * age / 0.5) : 0; return fx({ dy: 16 * dip, sy: 1 - 0.04 * dip, rot: 4 * Math.sin(age * 9) * (1 - age / L), ldy: 6 * dip, rdy: 6 * dip }); }
    // somersault: the CHARACTER turns over once in the air and lands with a small bounce (it never flips an object)
    case "somersault": { const L = 1; if (age > L) return NO_FX; const p = age / L, f = c01(p / 0.75), land = p > 0.75 ? Math.sin(P * (p - 0.75) / 0.25) : 0; // the figure is rotated about its FEET, so shift it to turn about the middle of the body (BODY px above the feet): else the head goes through the floor
      const rot = -360 * ease(f), th = rot * P / 180, BODY = 185;
      return fx({ rot, dx: -BODY * Math.sin(th), dy: -BODY * (1 - Math.cos(th)) - 90 * Math.sin(P * f) - 10 * land, sy: 1 - 0.06 * land, sx: 1 + 0.05 * land }); }
    // float_up: drifts up off the ground, slow, arms loose; stays up until another action ("idle") replaces it
    case "float_up": { const k = ease(age / 1.8), sw = Math.sin(age * 2.2); return fx({ dy: -150 * k + 6 * sw * k, rot: 3 * sw * k, rdy: -16 * k + 4 * sw * k, ldy: -16 * k - 4 * sw * k, rdx: 6 * k, ldx: -6 * k }); }
    // slam_down: wind-up (hand high, leaning back), a fast slam down with a lean forward, a beat of holding, then back
    case "slam_down": { const L = 1.2; if (age > L) return NO_FX; const w = ease(age / 0.35), s = age > 0.35 ? ease((age - 0.35) / 0.12) : 0, r = ease((age - 0.7) / 0.4), up = w * (1 - s), down = s * (1 - r); return fx({ rdy: -60 * up + 34 * down, rot: -6 * up + 10 * down, dy: 10 * down, sy: 1 - 0.04 * down }); }
    // jolt_back: a hard jerk backwards (yanked, shocked by a pull) that shakes and settles
    case "jolt_back": { const L = 1.4; if (age > L) return NO_FX; const j = ease(age / 0.07), rel = ease((age - 0.12) / 0.9), e = j * (1 - rel); return fx({ dx: -34 * e + 3 * Math.sin(age * 60) * e, rot: -8 * e, sy: 1 + 0.03 * e }); }
    // dragged_back: slides backwards flat on the belly, paws out, face down, then scrambles back to where it was (about 3 s)
    case "dragged_back": { const L = 3; if (age > L) return NO_FX; const e = env(age, L, 0.35, 0.5); return fx({ rot: 90 * e, dy: -60 * e, dx: -170 * Math.sin(P * age / L), rdx: 25 * e, ldx: 25 * e }); }
    // lifted_up: yanked up by one arm, feet off the ground, dangling, then dropped (about 3 s)
    case "lifted_up": { const L = 3; if (age > L) return NO_FX; const e = ease(age / 0.18) * (1 - ease((age - 2.4) / 0.5)); return fx({ dy: -150 * e + 6 * Math.sin(age * 7) * e, rdy: -55 * e, ldy: 12 * e, rot: 5 * Math.sin(age * 5) * e }); }
    // ---- added 2026-12-23 (drawn blind) ----
    // sit: plops down low and wide, and STAYS until another action; Episode.tsx drops it while the character travels
    case "sit": { const k = ease(age / 0.35), bump = age > 0.35 && age < 0.6 ? Math.sin(P * (age - 0.35) / 0.25) : 0; return fx({ sy: 1 - 0.2 * k - 0.04 * bump, sx: 1 + 0.1 * k + 0.02 * bump, ldy: 26 * k, rdy: 26 * k, ldx: 14 * k, rdx: -14 * k }); }
    case "bow": { const L = 1.6; if (age > L) return NO_FX; const e = env(age, L, 0.4, 0.45); return fx({ rot: 30 * e, head: 8 * e, dx: 10 * e, rdx: -30 * e, ldx: 10 * e }); }
    // clap: both hands meet in front of the body, about four times a second
    case "clap": { const L = 1.8; if (age > L) return NO_FX; const e = env(age, L, 0.15, 0.2), m = Math.abs(Math.sin(age * 12)); return fx({ ldx: (20 + 32 * m) * e, rdx: -(20 + 32 * m) * e, ldy: -14 * e, rdy: -14 * e, dy: -8 * m * e }); }
    case "shrug": { const L = 1.5; if (age > L) return NO_FX; const e = env(age, L, 0.25, 0.35); return fx({ ldx: -28 * e, rdx: 28 * e, ldy: -34 * e, rdy: -34 * e, head: 10 * e, sy: 1 + 0.03 * e }); }
    // thump_chest: the hands beat the chest one after the other, the body puffs up
    case "thump_chest": { const L = 1.8; if (age > L) return NO_FX; const e = env(age, L, 0.15, 0.3), w = Math.sin(age * 17); return fx({ ldx: 45 * e * Math.max(0, w), rdx: -45 * e * Math.max(0, -w), ldy: -10 * e, rdy: -10 * e, rot: -5 * e, sy: 1 + 0.05 * e, sx: 1 + 0.03 * e, dy: -8 * e * Math.abs(w) }); }
    // hug: leans in with both arms out and holds, then lets go (the compiler gives it to BOTH characters)
    case "hug": { const L = 2.4; if (age > L) return NO_FX; const e = env(age, L, 0.35, 0.4); return fx({ rot: 6 * e, dx: 34 * e, rdx: 50 * e, ldx: 80 * e, rdy: -14 * e, ldy: -14 * e, head: 6 * e }); }
    // ---- added 2026-12-25 (drawn blind) ----
    // cover_mouth: both hands come up over the mouth (mouth = 214,292 on every species; hands rest at 145,402 and 255,402)
    case "cover_mouth": { const L = 1.8; if (age > L) return NO_FX; const e = env(age, L, 0.2, 0.3); return fx({ ldx: 51 * e, rdx: -23 * e, ldy: -106 * e, rdy: -106 * e, head: 4 * e, calm: true }); }
    // cover_eyes: the same hands, up to the eyes (158,252 and 262,252 on every species). Added 2026-12-26, drawn blind
    case "cover_eyes": { const L = 1.8; if (age > L) return NO_FX; const e = env(age, L, 0.2, 0.3); return fx({ ldx: 13 * e, rdx: 7 * e, ldy: -150 * e, rdy: -150 * e, head: 5 * e, calm: true }); }
    // lie_down: a little sit, then rolls gently onto the back and STAYS. dx moves the body so it lies centred where it stood.
    case "lie_down": { const k = ease((age - 0.3) / 0.9), s = ease(age / 0.3) * (1 - k); return fx({ rot: -90 * k, dy: -60 * k, dx: 230 * k, sy: 1 - 0.14 * s, sx: 1 + 0.07 * s, ldx: 30 * k, rdx: -30 * k, calm: true }); }
    // high_five: right hand up high, then forward to meet the other hand at 0.45 s (Episode.tsx keeps the two 390 px apart)
    case "high_five": { const L = 1.6; if (age > L) return NO_FX; const e = env(age, L, 0.3, 0.35), reach = ease((age - 0.25) / 0.2), bump = age > 0.45 && age < 0.65 ? Math.sin(P * (age - 0.45) / 0.2) : 0; return fx({ rdy: -150 * e, rdx: (25 + 55 * reach) * e, rot: 6 * reach * e, dx: 34 * e, dy: -14 * bump, calm: true }); }
    // blow: the right hand (with the candle) comes up to the mouth, leans in, puffs
    case "blow": { const L = 1.6; if (age > L) return NO_FX; const e = env(age, L, 0.3, 0.35), puff = age > 0.4 && age < 1 ? Math.sin(P * (age - 0.4) / 0.6) : 0; return fx({ rdx: 28 * e, rdy: -55 * e, rot: 7 * e, head: 6 * e, sx: 1 + 0.03 * puff, calm: true, mouth: age > 0.35 && age < 1.1 ? "open_small" : undefined }); }
    // ---- added 2026-12-25 session 53 (drawn blind) ----
    // stretch: both arms reach up past the ears and the body grows tall, then relaxes
    case "stretch": { const L = 1.8; if (age > L) return NO_FX; const e = env(age, L, 0.45, 0.45); return fx({ ldx: -26 * e, rdx: 26 * e, ldy: -165 * e, rdy: -165 * e, sy: 1 + 0.09 * e, sx: 1 - 0.04 * e, head: -7 * e, calm: true, mouth: age > 0.4 && age < 1.3 ? "open_small" : undefined }); }
    // look_up: head tipped back, the body leans back a little with it
    case "pat": { const L = 2.2; if (age > L) return NO_FX; const e = env(age, L, 0.35, 0.4), m = Math.sin(age * 9); return fx({ dx: 34 * e, rot: 3 * e, rdx: (100 + 14 * m) * e, rdy: (-180 + 12 * m) * e, calm: true }); }
    case "hold_hands": { const L = 3; if (age > L) return NO_FX; const e = env(age, L, 0.35, 0.4); return fx({ dx: 34 * e, rdx: 84 * e, rdy: -4 * e, calm: true }); }
    // busy hands (2.4 s): the right paw does the work, Episode.tsx draws the tool in it
    case "stir": { const L = 2.4; if (age > L) return NO_FX; const e = env(age, L, 0.3, 0.3), a = age * 7; return fx({ rot: 4 * e, rdx: (46 + 26 * Math.cos(a)) * e, rdy: (-6 + 16 * Math.sin(a)) * e, calm: true }); }
    case "sweep": { const L = 2.4; if (age > L) return NO_FX; const e = env(age, L, 0.3, 0.3), m = Math.sin(age * 5.5); return fx({ rot: (6 + 3 * m) * e, rdx: (40 + 55 * m) * e, rdy: 6 * e, ldx: (20 + 30 * m) * e, calm: true }); }
    case "scrub": { const L = 2.4; if (age > L) return NO_FX; const e = env(age, L, 0.3, 0.3), m = Math.sin(age * 15); return fx({ rot: 7 * e, dy: 4 * m * e, rdx: (60 + 24 * m) * e, rdy: -14 * e, calm: true }); }
    case "draw": { const L = 2.4; if (age > L) return NO_FX; const e = env(age, L, 0.3, 0.3); return fx({ head: 8 * e, rot: 4 * e, rdx: (66 + 16 * Math.sin(age * 9)) * e, rdy: (-34 + 13 * Math.sin(age * 13)) * e, calm: true }); }
    case "hammer": { const L = 2.4; if (age > L) return NO_FX; const e = env(age, L, 0.3, 0.3), p = (age * 1.8) % 1, lift = p < 0.65 ? ease(p / 0.65) : 1 - ease((p - 0.65) / 0.15); return fx({ rot: 3 * e, rdx: 60 * e, rdy: (-20 - 90 * lift) * e, calm: true }); }
    case "look_up": { const L = 1.8; if (age > L) return NO_FX; const e = env(age, L, 0.3, 0.4); return fx({ head: -18 * e, rot: -4 * e }); }
    default: return NO_FX;
  }
}

/** Getting up from lying: `lain` = how long the character had been lying down, u = 0..1 through the get-up. The lying pose unwinds gently, with a small stretch on the way. */
export function getUpFx(lain: number, u: number): Fx {
  const a = actionFx("lie_down", lain), g = ease(u), k = 1 - g, s = Math.sin(P * g);
  return fx({ rot: a.rot * k, dx: a.dx * k, dy: a.dy * k, ldx: a.ldx * k, rdx: a.rdx * k, ldy: -24 * s, rdy: -24 * s, sx: 1 + (a.sx - 1) * k - 0.02 * s, sy: 1 + (a.sy - 1) * k + 0.05 * s, calm: true });
}

// ---------- camera ----------
/** One camera event: `t0` = when it starts (s), `dur` = how long it holds (s; undefined = until the scene ends), intensity 1..3. */
export type CamEv = { move: string; t0: number; dur?: number; intensity: number };
export type CamFx = { zoom: number; ox: number; oy: number; rot: number; blur: number };

export function cameraFx(evs: CamEv[], t: number, maxPunch = Infinity): CamFx {
  let zoom = 1, ox = 0, oy = 0, rot = 0, blur = 0;
  // Zoom-ins never stack or drop out between each other: the strongest one wins (zoom.ts).
  const held = heldZooms(evs);
  let push = 1;
  for (const z of held) {
    if (t < z.t0) continue;
    const k = holdAt(z.until, t), age = t - z.t0;
    push = Math.max(push, z.move === "punch_in" ? Math.min(maxPunch, 1 + 0.08 * z.intensity * ease(age / 0.2) * k) : 1 + 0.18 * z.intensity * ease(age / 0.6) * k); // maxPunch: do not push people off the frame
  }
  zoom *= push;
  for (const e of evs) {
    if (t < e.t0) continue;
    const age = t - e.t0, i = e.intensity;
    const hold = e.dur === undefined || age <= e.dur ? 1 : 1 - ease((age - e.dur) / 0.3); // released after dur
    switch (e.move) {
      // punch_in and push_to_face are handled above. punch_out after a zoom-in just lets it go (no second jump of its own).
      case "punch_out": if (!held.some(z => z.t0 < e.t0 && z.until >= e.t0)) zoom *= 1 + 0.08 * i * (1 - ease(age / 0.35)); break;
      case "shake_small": case "shake_big": {
        const len = e.dur ?? 0.6;
        if (age >= len) break;
        const k = 1 - age / len, amp = (e.move === "shake_big" ? 10 : 4) * i * k;
        ox += amp * Math.sin(age * 47); oy += amp * Math.cos(age * 61); zoom *= 1 + 0.03 * k; // a little zoom so the edges never show
        break;
      }
      case "dutch_tilt": rot += 2.5 * i * ease(age / 0.3) * hold; zoom *= 1 + 0.02 * i * ease(age / 0.3) * hold; break; // a little zoom so the corners never show
      // Pans slide the whole picture (the camera moves the other way); the zoom grows with the slide (2 * shift / screen) so the edge of the backdrop never shows. pan_left = the view moves left, the picture slides right.
      case "pan_left": case "pan_right": { const s = (e.move === "pan_left" ? 1 : -1) * 40 * i * ease(age / 0.9) * hold; ox += s; zoom *= 1 + 2 * Math.abs(s) / 1080; break; }
      case "pan_up": case "pan_down": { const s = (e.move === "pan_up" ? 1 : -1) * 40 * i * ease(age / 0.9) * hold; oy += s; zoom *= 1 + 2 * Math.abs(s) / 1920; break; }
      // A whip is a fast there-and-back slide (0.4 s) with a matching zoom and a short picture blur (cf.blur px, Episode.tsx puts it in the picture filter).
      case "whip_left": case "whip_right": {
        if (age >= 0.4) break;
        const w = Math.sin(P * age / 0.4), s = (e.move === "whip_left" ? 1 : -1) * 90 * i * w; ox += s; zoom *= 1 + 2 * Math.abs(s) / 1080; blur = Math.max(blur, 10 * w); break;
      }
      case "follow": zoom *= 1 + 0.05 * ease(age / 0.5) * hold; break; // the camera engine (camera.ts) already follows the speaker in world scenes; this just leans in a little
    }
  }
  return { zoom, ox, oy, rot, blur };
}

// ---------- screen effects ----------
export type ScreenEv = { name: string; t0: number; dur?: number; target?: string };
export type Layer = { key: string; background: string; opacity: number };
/** A particle effect drawn by fxlayers.tsx: `age` seconds since it started, `len` its length (Infinity = until the scene ends), `k` 0..1 fade in/out. */
export type Part = { key: string; name: string; age: number; len: number; k: number; target?: string };
const FLASH_LEN: Record<string, number> = { flash_white: 0.35, flash_red: 0.45, confetti: 2.8, sparkles: 2.2, hearts_float: 2.8, speed_lines: 1.6, shock_lines: 0.7, dizzy_swirl: 2.2, butterfly: 5, fireworks: 4 }; // default lengths; rain, snow, vignette etc. last until the scene ends
const PARTS = ["rain", "snow", "sparkles", "confetti", "hearts_float", "speed_lines", "shock_lines", "dizzy_swirl", "steam", "leaves", "butterfly", "fireworks"];

/** `filter` goes on the picture, `layers` on top of it (below the fade to black), `bars` 0..1 = letterbox bars, `parts` = moving particles on top of the layers. */
export function screenFx(evs: ScreenEv[], t: number): { filter: string; layers: Layer[]; bars: number; parts: Part[] } {
  const layers: Layer[] = [], filters: string[] = [], parts: Part[] = [];
  let bars = 0;
  for (const e of evs) {
    if (t < e.t0) continue;
    const age = t - e.t0, len = e.dur ?? FLASH_LEN[e.name] ?? Infinity;
    if (age >= len) continue;
    const k = Math.min(ease(age / 0.3), len === Infinity ? 1 : ease((len - age) / 0.3));
    const key = `${e.name}@${e.t0}`;
    if (PARTS.includes(e.name)) { parts.push({ key, name: e.name, age, len, k, target: e.target }); continue; }
    switch (e.name) {
      case "flash_white": layers.push({ key, background: "#ffffff", opacity: 0.9 * (1 - age / len) }); break;
      case "flash_red": layers.push({ key, background: "#ff2d2d", opacity: 0.55 * (1 - age / len) }); break;
      case "vignette": layers.push({ key, background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.6) 100%)", opacity: k }); break;
      case "spotlight": layers.push({ key, background: "radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 22%, rgba(0,0,0,0.78) 62%)", opacity: k }); break;
      case "night_tint": layers.push({ key, background: "rgb(25,35,95)", opacity: 0.38 * k }); break;
      case "sunset_tint": layers.push({ key, background: "rgb(255,150,70)", opacity: 0.24 * k }); break;
      case "desaturate": filters.push(`grayscale(${(0.85 * k).toFixed(3)})`); break;
      case "memory_sepia": filters.push(`sepia(${(0.9 * k).toFixed(3)}) contrast(0.95)`); break;
      case "lights_out": layers.push({ key, background: "rgb(8,10,38)", opacity: 0.68 * k }); break;
      case "letterbox": bars = Math.max(bars, k); break;
    }
  }
  return { filter: filters.join(" "), layers, bars, parts };
}
