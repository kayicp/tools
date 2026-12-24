// Scene transitions other than the two fades (those are drawn by Episode.tsx dark()). All pure functions of time: Remotion renders frames out of order.
// A transition is `u` in 0..2: 0 -> 1 during the last TRANS_LEN seconds BEFORE the new scene starts (the cover closes: after the old scene's last words and its pause, so it
// hides neither), then 1 -> 2 during the first TRANS_LEN seconds of the NEW scene (the cover opens). The picture changes while u = 1, when nothing but the cover shows.
// needs.ts reads IMPLEMENTED_TRANSITIONS so the BUILD LIST only shows what is still missing. fxlayers.tsx draws the cover (TransitionOverlay).

export const TRANS_LEN = 0.3;
export const OVERLAY_TRANSITIONS = ["pop_wipe", "slide_left", "slide_right", "slide_up", "whip_pan", "zoom_through", "fade_white", "star_wipe", "flip_card"];
export const IMPLEMENTED_TRANSITIONS = ["cut", "fade_black", "time_skip", ...OVERLAY_TRANSITIONS];

const c01 = (v: number) => Math.min(1, Math.max(0, v));

/** Which overlay transition is on screen at time t, and how far (u 0..2). `out` = this scene's transitionOut, `prevOut` = the scene before's, `s0` = when this scene started, `s1` = when the NEXT one starts. Undefined = none. The last scene never transitions out (the end card follows). */
export function transitionAt(out: string | undefined, prevOut: string | undefined, t: number, s0: number, s1: number, isLast: boolean): { name: string; u: number } | undefined {
  if (out && OVERLAY_TRANSITIONS.includes(out) && !isLast && t >= s1 - TRANS_LEN) return { name: out, u: c01((t - (s1 - TRANS_LEN)) / TRANS_LEN) };
  if (prevOut && OVERLAY_TRANSITIONS.includes(prevOut) && t < s0 + TRANS_LEN) return { name: prevOut, u: 1 + c01((t - s0) / TRANS_LEN) };
  return undefined;
}

/** How the picture itself moves during a transition (px / scale / px of blur). Most transitions leave the picture alone and only draw a cover over it. */
export function transitionContent(name: string, u: number): { tx: number; scale: number; scaleX: number; blur: number } {
  const a = u <= 1 ? u : 2 - u; // 0 -> 1 -> 0
  switch (name) {
    case "whip_pan": return { tx: (u <= 1 ? -1 : 1) * 300 * a * a, scale: 1 + 0.55 * a * a, scaleX: 1, blur: 22 * a };
    case "zoom_through": return { tx: 0, scale: 1 + 2.2 * a * a * a, scaleX: 1, blur: 0 };
    case "flip_card": return { tx: 0, scale: 1, scaleX: Math.max(0.001, Math.cos(Math.PI / 2 * a)), blur: 0 };
    default: return { tx: 0, scale: 1, scaleX: 1, blur: 0 };
  }
}
