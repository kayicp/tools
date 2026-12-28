// Automatic acting (creator 2026-12-27: richer animation): the line's punctuation shapes the speaker's body, and the others listen.
// Pure functions of time. head = degrees, lift = px (negative = up), hands = rig units added to the usual gesture.
export type Act = { head: number; lift: number; rdx: number; rdy: number; ldy: number; gaze: number };
const ease = (v: number) => { const c = Math.min(1, Math.max(0, v)); return c * c * (3 - 2 * c); };
const none = (): Act => ({ head: 0, lift: 0, rdx: 0, rdy: 0, ldy: 0, gaze: 0 });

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

/** Someone listening watches the talker and answers the way the line sounds. `seat` (0, 1, 2) makes each friend a beat later than the last: they used to lean and nod as one. */
export function listenerAct(text: string, age: number, len: number, seat = 0): Act {
  const a = none(), s = text.trim(), late = 0.12 + seat * 0.22, after = age - len - seat * 0.18;
  const k = ease((age - late) / 0.35) * ease((0.7 - after) / 0.3);
  a.gaze = 8 * k;
  if (s.endsWith("!")) {                                                  // a shout: a small start backwards
    const u = (age - late) / 0.35;
    if (u > 0 && u < 1) a.lift = -16 * Math.sin(Math.PI * u);
    a.head = -5 * k;
  } else if (s.endsWith("?")) a.head = (seat % 2 ? 7 : -6) * k;           // a question: head to one side
  else if (/(\.\.\.|…)$/.test(s)) a.head = 8 * k;                           // trailing off: leans right in
  else {
    a.head = 4 * k;
    if (seat % 2 === 0 && after > 0.05 && after < 0.5) a.head += 7 * Math.sin(Math.PI * (after - 0.05) / 0.45); // a nod, not from everyone
  }
  return a;
}
