// Automatic acting (creator 2026-12-27: richer animation): the line's punctuation shapes the speaker's body, and the others listen.
// Pure functions of time. head = degrees, lift = px (negative = up), hands = rig units added to the usual gesture.
export type Act = { head: number; lift: number; rdx: number; rdy: number; ldy: number };
const ease = (v: number) => { const c = Math.min(1, Math.max(0, v)); return c * c * (3 - 2 * c); };
const none = (): Act => ({ head: 0, lift: 0, rdx: 0, rdy: 0, ldy: 0 });

/** The speaker, `age` s into a line that lasts `len` s. */
export function speakerAct(text: string, age: number, len: number): Act {
  const a = none(), s = text.trim(), k = ease(age / 0.25) * ease((len - age) / 0.25);
  if (/(\.\.\.|…)$/.test(s)) a.head = 7 * k;                                            // trailing off: head down
  else if (s.endsWith("?")) { a.head = -9 * k; a.rdx = 14 * k; a.rdy = -22 * k; }       // asking: head tilts, a hand comes up
  else if (s.endsWith("!")) {                                                           // calling out: a little hop, both hands up
    a.lift = age < 0.35 ? -34 * Math.sin(Math.PI * Math.max(0, age) / 0.35) : 0;
    a.rdy = -40 * k; a.ldy = -40 * k;
  }
  return a;
}

/** Someone listening: leans the head in while the other talks, then nods once. `age` s since the line began, `len` its length. */
export function listenerAct(age: number, len: number): Act {
  const a = none(), after = age - len;
  a.head = 4 * ease((age - 0.2) / 0.4) * ease((0.7 - after) / 0.3);
  if (after > 0.05 && after < 0.5) a.head += 7 * Math.sin(Math.PI * (after - 0.05) / 0.45);
  return a;
}
