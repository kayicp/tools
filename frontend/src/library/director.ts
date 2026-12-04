/**
 * The director: turns the script's direction words into character animation. Generic, no story inside.
 * A line's direction is a character name followed by words, for example:   bun happy talk hop
 *   faces   neutral happy ...      stay until changed (blends in over ~0.2s)
 *   talk    mouth moves while the line is spoken
 *   moves   hop wave ...           see actions.ts; several run in order, one after the other
 *   sounds  moves bring their own; add more with sfx:coin ; add the word "silent" to mute the move sounds on that line
 * Several characters on one line: "bun happy talk, rat smug".
 * Everything here is a pure function of t and the beats, so scrubbing and export stay exact.
 *
 * Use in a scene:
 *   const director = makeDirector({ bun, rat });   // AFTER setting each root's x, y, scale
 *   return { root, update(t) { director.apply(t); }, setBeats: director.setBeats,
 *            get sfx() { return director.sfx; }, directionHelp: director.help };
 * The director owns each character's apply() call and root transform (x, y, scale, rotation, visible).
 */
import { SFX_NAMES, W, clamp, type Beat, type SfxCue } from '../engine';
import { ACTIONS, ACTION_NAMES, type ActionCtx, type Pose } from './actions';
import { EXPRESSIONS, type CharState, type Character, type Expr } from './characters/critter';

/** Seconds a face takes to blend into the next one. */
const BLEND = 0.18;
const TALK = 'talk';

interface Plan {
  exprs: { t: number; expr: Expr }[];
  acts: { t: number; end: number; name: string }[];
  talks: { start: number; end: number }[];
  presence: { t: number; visible: boolean }[];
}
interface Base {
  x: number;
  y: number;
  sx: number;
  sy: number;
  rot: number;
}

export interface Director {
  /** Call when the script changes. Returns plain-language warnings (unknown words). */
  setBeats(beats: Beat[]): string[];
  /** Call every frame from the scene's update(t). */
  apply(t: number): void;
  /** Sound effects for the current beats (scene seconds). */
  readonly sfx: SfxCue[];
  /** Text for the Studio: which words work in this scene. */
  readonly help: string;
}

const emptyPlan = (): Plan => ({ exprs: [], acts: [], talks: [], presence: [] });

export function makeDirector(cast: Record<string, Character>): Director {
  const ids = Object.keys(cast);
  const base: Record<string, Base> = {};
  for (const id of ids) {
    const r = cast[id].root;
    base[id] = { x: r.x, y: r.y, sx: r.scaleX, sy: r.scaleY, rot: r.rotation };
  }
  let plans: Record<string, Plan> = {};
  let sfx: SfxCue[] = [];
  const reset = (): void => {
    plans = {};
    for (const id of ids) plans[id] = emptyPlan();
    sfx = [];
  };
  reset();

  const help = [
    'Direction = a character name, then words. Example: bun happy talk hop',
    `Characters: ${ids.join(' ')}`,
    `Faces (stay until you change them): ${EXPRESSIONS.join(' ')}`,
    `Moves (several run one after another): ${ACTION_NAMES.join(' ')}`,
    `talk = the mouth moves during the whole line.`,
    `Sounds: moves play their own. Add one with sfx:name (${SFX_NAMES.join(' ')}). The word "silent" mutes the move sounds on that line.`,
    'Two characters on one line: bun happy talk, rat smug',
    'A row with a direction but no caption is a silent beat.',
    'In pasted text: [2.5] Hello there // bun happy talk',
  ].join('\n');

  function setBeats(beats: Beat[]): string[] {
    reset();
    const warnings: string[] = [];
    for (const beat of beats) {
      const words = beat.dir.toLowerCase().split(/[\s,;]+/).filter(Boolean);
      const silent = words.includes('silent');
      const next = new Map<string, number>(); // when this character's next move may start
      const spoken = new Set<string>(); // characters whose face was named on this line
      const faces = new Map<string, Expr>(); // face suggested by a move
      let who: string | null = null;

      for (const w of words) {
        if (w === 'silent') continue;
        if (ids.includes(w)) {
          who = w;
          continue;
        }
        if (w.startsWith('sfx:')) {
          const name = SFX_NAMES.find((n) => n === w.slice(4));
          if (name) sfx.push({ t: beat.start, name });
          else warnings.push(`Line ${beat.line}: "${w}" is not a sound. Sounds: ${SFX_NAMES.join(' ')}`);
          continue;
        }
        if (who === null) {
          warnings.push(`Line ${beat.line}: start with a character name (${ids.join(' or ')}) before "${w}".`);
          continue;
        }
        const plan = plans[who];
        const expr = EXPRESSIONS.find((e) => e === w);
        if (expr) {
          plan.exprs.push({ t: beat.start, expr });
          spoken.add(who);
        } else if (w === TALK) {
          plan.talks.push({ start: beat.start, end: Math.max(beat.end, beat.start + 0.5) });
        } else if (ACTION_NAMES.includes(w)) {
          const def = ACTIONS[w];
          const t = next.get(who) ?? beat.start;
          next.set(who, t + def.dur);
          plan.acts.push({ t, end: t + def.dur, name: w });
          if (!silent) for (const s of def.sfx ?? []) sfx.push({ t: t + s.at, name: s.name });
          if (def.presence) plan.presence.push({ t: def.presence === 'enter' ? t : t + def.dur, visible: def.presence === 'enter' });
          if (def.face) faces.set(who, def.face);
        } else {
          warnings.push(`Line ${beat.line}: I don't know "${w}". Open "Direction words" under the script to see what works.`);
        }
      }
      for (const [id, face] of faces) if (!spoken.has(id)) plans[id].exprs.push({ t: beat.start, expr: face });
    }
    for (const id of ids) plans[id].presence.sort((a, b) => a.t - b.t);
    sfx.sort((a, b) => a.t - b.t);
    return warnings;
  }

  const visibleAt = (plan: Plan, t: number): boolean => {
    const ev = plan.presence;
    if (ev.length === 0) return true;
    let v = !ev[0].visible; // before the first entrance the character is away; before an exit it is there
    for (const e of ev) {
      if (e.t > t) break;
      v = e.visible;
    }
    return v;
  };

  function apply(t: number): void {
    const speaker = ids.find((id) => plans[id].talks.some((k) => t >= k.start && t < k.end)) ?? null;
    for (const id of ids) {
      const ch = cast[id];
      const b = base[id];
      const plan = plans[id];
      const state: Partial<CharState> = {};

      // Face: blend from the previous face to the newest one. Faces stay until changed.
      let cur: Expr = 'neutral';
      let prev: Expr = 'neutral';
      let since = -Infinity;
      for (const e of plan.exprs) {
        if (e.t > t) break;
        prev = cur;
        cur = e.expr;
        since = e.t;
      }
      const k = clamp((t - since) / BLEND);
      state.expr = k >= 1 ? cur : prev;
      state.blendTo = k >= 1 ? null : cur;
      state.blend = k >= 1 ? 0 : k;

      state.talk = plan.talks.some((s) => t >= s.start && t < s.end) ? 1 : 0;
      // Listening: look toward whoever is talking.
      if (speaker !== null && speaker !== id) state.lookX = clamp(Math.sign(base[speaker].x - b.x) * 0.6, -1, 1);

      // Moves: all that are running right now. Later ones win on the same field.
      const ctx: ActionCtx = { baseX: b.x, side: b.x < W / 2 ? 1 : -1 };
      let dx = 0;
      let dy = 0;
      let rot = 0;
      let sx = 1;
      let pop = 1;
      for (const a of plan.acts) {
        if (t < a.t || t >= a.end) continue;
        const pose: Pose = ACTIONS[a.name].pose(t - a.t, ctx);
        Object.assign(state, pose.state);
        dx += pose.dx ?? 0;
        dy += pose.dy ?? 0;
        rot += pose.rot ?? 0;
        sx *= pose.sx ?? 1;
        pop *= pose.pop ?? 1;
      }

      ch.apply(state, t);
      const r = ch.root;
      r.x = b.x + dx;
      r.y = b.y + dy;
      r.rotation = b.rot + rot;
      r.scaleX = b.sx * sx * pop;
      r.scaleY = b.sy * pop;
      r.visible = visibleAt(plan, t);
    }
  }

  return {
    setBeats,
    apply,
    get sfx() {
      return sfx;
    },
    get help() {
      return help;
    },
  };
}
