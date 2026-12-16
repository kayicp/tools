/**
 * The director: turns the script's direction words into what happens on stage. Generic.
 * A line's direction is a character name followed by words, for example:   bun happy talk hop
 *   faces   neutral happy ...      stay until changed (blends in over ~0.2s)
 *   talk    mouth moves while the line is spoken
 *   moves   hop wave ...           see actions.ts; several run in order, one after the other
 *   sounds  moves bring their own; add more with sfx:coin ; add the word "silent" to mute the move sounds on that line
 *   ambience:rain  ambience:wind:60  ambience:off   a looping bed under the video from this line on (60 = percent loudness; a new bed replaces the old one)
 *   bgm:cozy  bgm:cozy:60   the looping MUSIC bed from this line on (see engine/audio/music.ts). Music never stops: no bgm word = cozy from the start. jingle:win  a short one-shot sting
 * Several characters on one line: "bun happy talk, rat smug".
 * Timing:   +0.8 = the words after it start 0.8 s into the line (per character or prop: "bun +1 wave, rat shrug").
 * Things on stage (lists come from registry.ts, so new things need no change here):
 *   prop:jar@center            a prop appears at a slot (far-left left center right far-right). Options glued on: ^200 lift, *1.5 size, #HELLO_WORLD label
 *   prop:jar bounce            motions for the prop named last (propmotions.ts): pop bounce spin shake float fall vanish
 *   set:meadow[:night]         swap the background (moods day sunset night, if the background has them)
 *   fx:confetti[@slot]         an effect plays
 *   cam:push-in  cam:follow:bun   camera move (the scene must apply director.camera(t), see duo.ts)
 *   trans:iris                 a transition over everything; a set: on the same line swaps at the middle
 * Everything here is a pure function of t and the beats, so scrubbing and export stay exact.
 *
 * Use in a scene (see scenes/duo.ts):
 *   const director = makeDirector({ bun, rat }, { background: bg });   // AFTER setting each root's x, y, scale
 *   const world = g({}, [director.layers.back, rat.root, bun.root, director.layers.props, director.layers.fx]);
 *   const camera = new Camera(world);
 *   root = g({}, [world, director.layers.over]);
 *   update(t) { director.apply(t); Object.assign(camera, director.camera(t)); camera.apply(); }
 * The director owns each character's apply() call and root transform (x, y, scale, rotation, visible).
 */
import { AIR_Y, AMBIENCE_NAMES, BGM_NAMES, ENV_FPS, DEFAULT_BGM, GROUND_Y, JINGLE_NAMES, SFX_NAMES, SLOT_X, W, clamp, g, loudnessEnvelope, type AmbCue, type Beat, type BgmCue, type Component, type Item, type JingleCue, type SfxCue, type VoiceClip } from '../engine';
import { ACTIONS, ACTION_NAMES, type ActionCtx, type Pose } from './actions';
import { EXPRESSIONS, type CharState, type Character, type Expr } from './characters/critter';
import { makeCrowd, CROWD_MAX, type Crowd, type CrowdCue } from './crowd';
import { PROP_MOTIONS, PROP_MOTION_NAMES } from './propmotions';
import { TAP_DUR, TAP_HITS, makeTap, type TapFx } from './tap';
import { GAITS, GAIT_NAMES, footfalls, planWalk, standAt, type GaitName, type Walk } from './walking';
import type { PropInstance } from './props';
import {
  BACKGROUNDS, CAMS, CAM_REST, FX, PROPS, TRANSITIONS,
  type BackgroundDef, type CamDef, type CamPose, type FxDef, type Mood, type TransDef,
} from './registry';

/** Seconds a face takes to blend into the next one. */
const BLEND = 0.18;
const TALK = 'talk';
/** Props are drawn about 100 to 160 px at scale 1. This makes them readable next to a 456 px character. Change after looking at stills. */
const DEFAULT_PROP_SCALE = 1.5;
/** Half the height of a typical prop at scale 1, so a prop stands ON the ground line instead of sinking into it. */
const PROP_HALF = 65;

const PROP_RE = /^prop:([a-z0-9-]+)(?:@([a-z-]+))?(?:\^(-?\d+(?:\.\d+)?))?(?:\*(\d*\.?\d+))?(?:#(.+))?$/i;
const FX_RE = /^fx:([a-z0-9-]+)(?:@([a-z-]+))?(?:\*(\d*\.?\d+))?$/;
const SET_RE = /^set:([a-z0-9-]+)(?::([a-z]+))?$/;
const CAM_RE = /^cam:([a-z0-9-]+)(?::([a-z0-9-]+))?$/;
const TRANS_RE = /^trans:([a-z0-9-]+)$/;
const OFFSET_RE = /^\+(\d+(?:\.\d+)?)$/;
const CROWD_RE = /^crowd(?::([a-z0-9]+))?(?:@([a-z-]+))?$/;
const WALK_RE = /^(walk|run|sneak):([a-z-]+)$/;
/** Seconds to sit down and to stand up (R-004). */
const SIT_TIME = 0.5;
/** Seconds for a half spin to the back view and back (R-005). */
const TURN_TIME = 0.5;
/** Holding (R-001): seconds for the arms to rise or lower, and the size of a held prop (1 = its own size). */
const HOLD_TIME = 0.4;
const HOLD_SCALE = 1.0;
/** Held prop: how far above the middle of the torso its middle sits (character pixels), so it covers the chest and not the feet. */
const HOLD_LIFT = -58;
/** Overhead carry (lift:): size of the prop, and how far above the slot its middle sits (character pixels). */
const LIFT_SCALE = 1.3;
const LIFT_PROP_Y = -50;
const TAP_RE = /^tap-twice:([a-z0-9-]+)$/;
const HOLD_RE = /^(hold|lift):([a-z0-9-]+)(?:#(.+))?$/i;
const MOODS: string[] = ['day', 'sunset', 'night', 'dawn', 'morning', 'dusk', 'evening', 'dark'];

interface Plan {
  exprs: { t: number; expr: Expr }[];
  acts: { t: number; end: number; name: string }[];
  /** from = start of the script line (a voice clip of the line starts there, even when the words are delayed by +seconds). */
  talks: { from: number; start: number; end: number }[];
  presence: { t: number; visible: boolean }[];
  /** walk: / run: / sneak: in time order (library/walking.ts). The character stays where the last one ends. */
  walks: Walk[];
  /** sit-down: from t the character lowers (SIT_TIME), stays until `end`, then rises (SIT_TIME). end = Infinity while it is still sitting. */
  sits: { t: number; end: number }[];
  /** turn-around: from t the character spins to its back (TURN_TIME) and stays until `end`, then spins to the front (TURN_TIME). end = Infinity while it shows its back. */
  turns: { t: number; end: number }[];
  /** hold:<prop> / drop: the prop sits on the chest from t until `end` (Infinity = still held). holder is in the character's holdSlot. */
  holds: { t: number; end: number; id: string; label?: string; up?: boolean; holder: Item; inst: PropInstance }[];
}
interface Base {
  x: number;
  y: number;
  sx: number;
  sy: number;
  rot: number;
}
interface PropRun {
  key: string;
  holder: Item;
  inst: PropInstance;
  x: number;
  y: number;
  appear: number;
  motions: { t: number; name: string }[];
}
interface FxRun {
  t: number;
  def: FxDef;
  inst: { root: Item; update(s: number): void };
}
interface TransRun {
  t: number;
  def: TransDef;
  inst: { root: Item; update(s: number): void };
}
interface CamCue {
  t: number;
  def: CamDef;
  arg?: string;
  target?: { x: number; y: number };
}
type Ctx =
  | { kind: 'char'; key: string }
  | { kind: 'prop'; key: string; run: PropRun }
  | { kind: 'skip'; key: string };

export interface DirectorOpts {
  /** The scene's normal background. Shown until the first set: word; the director then hides it and shows the chosen one. */
  background?: Component;
}

export interface Director {
  /** Call when the script changes. Returns plain-language warnings (unknown words). */
  setBeats(beats: Beat[]): string[];
  /** Call after setBeats with the voice clips: talking mouths then follow the loudness of the clip. Lines without a clip keep the fixed flap. */
  setVoice(clips: VoiceClip[]): void;
  /** Call every frame from the scene's update(t). */
  apply(t: number): void;
  /** Where the camera should be at time t. The scene copies it into its Camera (see header). */
  camera(t: number): CamPose;
  /** Sound effects for the current beats (scene seconds). */
  readonly sfx: SfxCue[];
  /** Ambience beds for the current beats (scene seconds). */
  readonly ambience: AmbCue[];
  /** Music beds (bgm:) for the current beats (scene seconds). */
  readonly bgm: BgmCue[];
  /** Jingles (jingle:) for the current beats (scene seconds). */
  readonly jingles: JingleCue[];
  /** Text for the Studio: which words work in this scene. */
  readonly help: string;
  /** Put these in the scene: back = backgrounds (first, below characters), props and fx = above characters, over = transitions (above the camera world). */
  readonly layers: { back: Item; props: Item; fx: Item; over: Item };
}

const emptyPlan = (): Plan => ({ exprs: [], acts: [], talks: [], presence: [], walks: [], sits: [], turns: [], holds: [] });
const names = (o: Record<string, unknown>): string => Object.keys(o).join(' ');
const orNone = (s: string): string => (s === '' ? '(none built yet)' : s);

export function makeDirector(cast: Record<string, Character>, opts: DirectorOpts = {}): Director {
  const ids = Object.keys(cast);
  const base: Record<string, Base> = {};
  for (const id of ids) {
    const r = cast[id].root;
    base[id] = { x: r.x, y: r.y, sx: r.scaleX, sy: r.scaleY, rot: r.rotation };
  }
  const layers = { back: g({ name: 'director-back' }), props: g({ name: 'director-props' }), fx: g({ name: 'director-fx' }), over: g({ name: 'director-over' }) };
  const defaultBg = opts.background ?? null;

  let plans: Record<string, Plan> = {};
  let sfx: SfxCue[] = [];
  let ambience: AmbCue[] = [];
  let bgm: BgmCue[] = [];
  let jingles: JingleCue[] = [];
  let voices: { at: number; env: Float32Array }[] = [];
  let bgs: Component[] = [];
  let sets: { t: number; comp: Component }[] = [];
  let propRuns: PropRun[] = [];
  let fxRuns: FxRun[] = [];
  let tapRuns: { t: number; inst: TapFx }[] = [];
  let transRuns: TransRun[] = [];
  let camCues: CamCue[] = [];
  let crowd: Crowd | null = null; // built the first time a script says `crowd:` (old scripts never pay for it)
  let crowdCues: CrowdCue[] = [];
  const reset = (): void => {
    plans = {};
    for (const id of ids) plans[id] = emptyPlan();
    sfx = [];
    ambience = [];
    bgm = [];
    jingles = [];
    sets = [];
    propRuns = [];
    fxRuns = [];
    tapRuns = [];
    transRuns = [];
    camCues = [];
    crowdCues = [];
    bgs = defaultBg ? [defaultBg] : [];
    // Item has no remove(): empty the layers directly.
    for (const l of Object.values(layers)) l.children.length = 0;
    for (const id of ids) if (cast[id].holdSlot) cast[id].holdSlot.children.length = 0;
    if (defaultBg) layers.back.add(defaultBg.root);
  };
  reset();

  const help = [
    'Direction = a character name, then words. Example: bun happy talk hop',
    `Characters: ${ids.join(' ')}`,
    `Faces (stay until you change them): ${EXPRESSIONS.join(' ')}`,
    `Moves (several run one after another): ${ACTION_NAMES.join(' ')}`,
    `Walking: ${GAIT_NAMES.map((n) => `${n}:<slot>`).join(' ')} (slots: ${names(SLOT_X)}). The character walks there at ${GAIT_NAMES.map((n) => `${n} ${GAITS[n].speed} px/s`).join(', ')} and STAYS there; the next move starts when it arrives. Example: cat walk:right wave. It walks THROUGH others (it does not go around them), so pick a free slot.`,
    `Sitting: sit-down lowers the character onto a block of bedding (0.5 s) and it stays there. A second sit-down, any move or a walk stands it up first (0.5 s), then the move starts. Faces, talk, props and effects do not stand it up. Example: bun@left sit-down talk`,
    `Back view: turn-around spins the character to show its back (no face, only the back of the head, ears, clothes and tail) in 0.5 s and it stays that way. A second turn-around spins it back to the front (0.5 s). Faces and talk have no effect while the back shows. Example: bun@center turn-around`,
    `Holding: hold:<prop> makes the character lift that prop with both arms and press it to its chest (0.4 s). The prop travels with the body through every walk, hop and sit-down and the arms stay up. Then drop (or hold alone) lowers the arms (0.4 s) and the prop falls to the floor at its feet, where prop words work on it again. Example: bun@left hold:note-page, bun drop`,
    `Carrying overhead: lift:<prop> makes the character raise that prop above its head with both arms stretched up (0.5 s), like carrying a crate or a bucket on the head. The prop travels with the body. Use it for BIG things (crate, bucket, chest, table, sign); use hold:<prop> for small things (page, pen, key, jar, letter). drop lowers it and it falls to the floor. Never put an ordinary prop above a head with ^ instead. Example: bun@left lift:crate, bun drop`,
    `Tapping: tap-twice:<prop> sends a short pale paw in from the character's side to tap that prop twice (0.9 s); each tap throws a ring of thin lines and plays a knock (no sfx word needed). The prop must already be on stage: held (hold:<prop> by another character) or put there with prop:<id>. Example: bun@left hold:note-page, rat@right tap-twice:note-page`,
    `Crowd: crowd:idle (or crowd:6 for six) brings up to ${CROWD_MAX} small dim bunnies in two rows behind everyone; crowd:cheer makes them all bounce once with arms up; crowd:point@<slot> aims every arm at that place and keeps them aiming; the word crowd alone sends them away (0.5 s). Example: crowd:point@right, fx:confetti`,
    `talk = the mouth moves during the whole line (it follows the voice clip's loudness when the line has one).`,
    `Sounds: moves play their own. Add one with sfx:name (${SFX_NAMES.join(' ')}). The word "silent" mutes the move sounds on that line.`,
    `Music (the Studio makes it; it goes down by itself under a voice): bgm:<name> picks the looping bed. Music NEVER stops and there is no bgm:off: with no bgm word the bed is ${DEFAULT_BGM} from the start; a later bgm:<name> fades to another bed and stays (bgm:<name>:60 = 60% loud; the same bed again only changes the loudness). jingle:<name> plays a short sting ONCE and the bed goes down under it. Beds: ${BGM_NAMES.join(' ')}. Jingles: ${JINGLE_NAMES.join(' ')}. Example: bgm:cozy ... jingle:reveal ... bgm:tense`,
    `Ambience (a bed under the video until the next one): ambience:<name> or ambience:<name>:60 for 60% loudness, ambience:off to stop. Beds: ${AMBIENCE_NAMES.join(' ')}`,
    'Timing: +0.8 starts the words after it 0.8 seconds into the line, for the character or prop named before it. Example: bun +1 wave, rat smug',
    `Props: prop:<id>@<slot> puts one on stage. Props: ${names(PROPS)}`,
    `  Slots: ${names(SLOT_X)}. Glue options on the same word: ^200 lifts it 200 up, *1.5 makes it bigger, #SALE_50 sets its text (_ = space). Example: prop:sign@center#SALE_50`,
    'Info props take numbers in the text: prop:counter#0>250 (counts up), prop:bar-chart#3/5/2/8 (up to 6 bars, separate with / or -), prop:gauge#20>85, prop:meter#10>90 (percent), prop:stack#0>6 (blocks). One number (#250) counts from 0. They start moving 0.35 s after they appear.',
    `  Words after a prop (it keeps its name until you name someone else): ${PROP_MOTION_NAMES.join(' ')}. Example: prop:jar@center bounce vanish`,
    `Backgrounds: set:<id> or set:<id>:night (moods: ${MOODS.join(' ')}). Backgrounds: ${orNone(Object.values(BACKGROUNDS).map((b) => `${b.id}[${(b.moods ?? ['day']).join('/')}]`).join(' '))}`,
    `Effects: fx:<id> or fx:<id>@<slot>. Effects: ${orNone(names(FX))}`,
    `Camera: cam:<move>, and cam:follow:<character> for follow. Moves: ${orNone(names(CAMS))}`,
    `Transitions: trans:<name>. Transitions: ${orNone(names(TRANSITIONS))}. Put set:<id> on the same line to swap the background at the middle of the transition.`,
    'Two characters on one line: bun happy talk, rat smug',
    'A row with a direction but no caption is a silent beat.',
    'In pasted text: [2.5] Hello there // bun happy talk',
  ].join('\n');

  const bgCache = new Map<string, Component>();
  function getBackground(def: BackgroundDef, mood: string): Component {
    const key = `${def.id}:${mood}`;
    let comp = bgCache.get(key);
    if (!comp) {
      comp = def.make({ mood: mood as Mood, seed: 7 });
      comp.root.visible = false;
      bgCache.set(key, comp);
    }
    if (!bgs.includes(comp)) {
      bgs.push(comp);
      layers.back.add(comp.root);
    }
    return comp;
  }

  function setBeats(beats: Beat[]): string[] {
    reset();
    const warnings: string[] = [];
    const warn = (line: number, msg: string): void => {
      warnings.push(`Line ${line}: ${msg}`);
    };
    const unknownWord = (line: number, word: string, kind: string, list: Record<string, unknown>): void => {
      const n = names(list);
      warn(line, n === '' ? `no ${kind} is built yet, so "${word}" does nothing.` : `"${word}" is not a ${kind}. Choose from: ${n}`);
    };

    const walkX: Record<string, number> = {}; // where each character will stand after the walks planned so far
    for (const id of ids) walkX[id] = base[id].x;

    for (const beat of beats) {
      const words = beat.dir.split(/[\s,;]+/).filter(Boolean);
      const silent = words.some((w) => w.toLowerCase() === 'silent');
      const next = new Map<string, number>(); // when this character's (or prop's) next move may start
      const off = new Map<string, number>(); // "+seconds" given for each character or prop on this line
      const spoken = new Set<string>(); // characters whose face was named on this line
      const faces = new Map<string, Expr>(); // face suggested by a move
      const created: { run: PropRun; t0: number }[] = [];
      const lineSets: { t: number; comp: Component }[] = [];
      let lineTrans: TransRun | null = null;
      let ctx: Ctx | null = null;
      const keyOf = (): string => ctx?.key ?? '*';
      /** Start time of a word that has no chain: the line start plus the "+seconds" of whoever was named last. */
      const tOf = (): number => beat.start + (off.get(keyOf()) ?? 0);

      /** A sitting character stands up first (SIT_TIME) before a move or a walk. Returns when that move may start. */
      const standFirst = (plan: Plan, t: number): number => {
        const open = plan.sits[plan.sits.length - 1];
        if (!open || open.end !== Infinity) return t;
        open.end = Math.max(t, open.t + SIT_TIME);
        return open.end + SIT_TIME;
      };

      for (const raw of words) {
        const w = raw.toLowerCase();
        if (w === 'silent') continue;

        // ---- "+seconds"
        const mo = OFFSET_RE.exec(w);
        if (mo) {
          const k = keyOf();
          off.set(k, Number(mo[1]));
          next.set(k, beat.start + Number(mo[1]));
          continue;
        }

        // ---- a character
        if (ids.includes(w)) {
          ctx = { kind: 'char', key: w };
          continue;
        }

        // ---- the crowd
        if (w === 'crowd' || w.startsWith('crowd:') || w.startsWith('crowd@')) {
          const m = CROWD_RE.exec(w);
          const sub = m?.[1];
          const slotWord = m?.[2];
          const cuet = tOf();
          if (!m) warn(beat.line, `"${w}" is not a crowd word. Use crowd:idle, crowd:6, crowd:cheer, crowd:point@right, or just crowd to send them away.`);
          else if (sub === undefined) crowdCues.push({ t: cuet, kind: 'clear' });
          else if (sub === 'idle') crowdCues.push({ t: cuet, kind: 'idle' });
          else if (sub === 'cheer') crowdCues.push({ t: cuet, kind: 'cheer' });
          else if (sub === 'point') {
            if (slotWord && !Object.hasOwn(SLOT_X, slotWord)) warn(beat.line, `"${slotWord}" is not a slot. Slots: ${names(SLOT_X)}. The crowd points at center.`);
            crowdCues.push({ t: cuet, kind: 'point', x: SLOT_X[(slotWord && Object.hasOwn(SLOT_X, slotWord) ? slotWord : 'center') as keyof typeof SLOT_X] });
          } else if (/^\d+$/.test(sub) && Number(sub) >= 1 && Number(sub) <= CROWD_MAX) crowdCues.push({ t: cuet, kind: 'idle', n: Number(sub) });
          else warn(beat.line, `"${w}": the crowd knows idle, a number 1 to ${CROWD_MAX}, cheer, point@<slot>, or nothing (send them away).`);
          continue;
        }

        // ---- sounds
        if (w.startsWith('sfx:')) {
          const name = SFX_NAMES.find((n) => n === w.slice(4));
          if (name) sfx.push({ t: tOf(), name });
          else warn(beat.line, `"${w}" is not a sound. Sounds: ${SFX_NAMES.join(' ')}`);
          continue;
        }

        // ---- ambience
        if (w.startsWith('ambience:')) {
          const m = /^ambience:([a-z-]+)(?::(\d{1,3}))?$/.exec(w);
          const name = m ? (m[1] === 'off' ? 'off' : AMBIENCE_NAMES.find((n) => n === m[1])) : undefined;
          if (m && name) ambience.push({ t: tOf(), name, gain: m[2] ? clamp(Number(m[2]) / 100, 0, 1) : undefined });
          else warn(beat.line, `"${w}" is not an ambience. Use ambience:<name> or ambience:<name>:60 or ambience:off. Beds: ${AMBIENCE_NAMES.join(' ')}`);
          continue;
        }

        // ---- music
        if (w.startsWith('bgm:')) {
          const m = /^bgm:([a-z-]+)(?::(\d{1,3}))?$/.exec(w);
          const name = m ? BGM_NAMES.find((n) => n === m[1]) : undefined;
          if (m && name) bgm.push({ t: tOf(), name, gain: m[2] ? clamp(Number(m[2]) / 100, 0, 1) : undefined });
          else if (m && m[1] === 'off') warn(beat.line, `"${w}" does not exist: the music never stops. To change it pick another bed. Beds: ${BGM_NAMES.join(' ')}`);
          else warn(beat.line, `"${w}" is not a music bed, so the music stays as it was. Use bgm:<name> or bgm:<name>:60. Beds: ${BGM_NAMES.join(' ')}`);
          continue;
        }
        if (w.startsWith('jingle:')) {
          const m = /^jingle:([a-z-]+)(?::(\d{1,3}))?$/.exec(w);
          const name = m ? JINGLE_NAMES.find((n) => n === m[1]) : undefined;
          if (m && name) jingles.push({ t: tOf(), name, gain: m[2] ? clamp(Number(m[2]) / 100, 0, 1) : undefined });
          else warn(beat.line, `"${w}" is not a jingle. Use jingle:<name> or jingle:<name>:60. Jingles: ${JINGLE_NAMES.join(' ')}`);
          continue;
        }

        // ---- background
        if (w.startsWith('set:')) {
          const m = SET_RE.exec(w);
          const def = m ? BACKGROUNDS[m[1]] : undefined;
          if (!m || !def) {
            unknownWord(beat.line, w, 'background', BACKGROUNDS);
            continue;
          }
          let mood = 'day';
          if (m[2]) {
            if (!MOODS.includes(m[2])) warn(beat.line, `"${m[2]}" is not a mood. Moods: ${MOODS.join(' ')}. Using day.`);
            else if (m[2] !== 'day' && !(def.moods ?? []).includes(m[2])) {
              warn(beat.line, `"${def.id}" has no ${m[2]} version yet (it has: ${(def.moods ?? ['day']).join(' ')}). Using day.`);
            } else mood = m[2];
          }
          lineSets.push({ t: tOf(), comp: getBackground(def, mood) });
          continue;
        }

        // ---- camera
        if (w.startsWith('cam:')) {
          const m = CAM_RE.exec(w);
          const def = m ? CAMS[m[1]] : undefined;
          if (!m || !def) {
            unknownWord(beat.line, w, 'camera move', CAMS);
            continue;
          }
          const arg = m[2];
          const at = arg && base[arg] ? { x: walkX[arg], y: base[arg].y - 300 } : undefined;
          camCues.push({ t: tOf(), def, arg, target: at });
          continue;
        }

        // ---- transition
        if (w.startsWith('trans:')) {
          const m = TRANS_RE.exec(w);
          const def = m ? TRANSITIONS[m[1]] : undefined;
          if (!m || !def) {
            unknownWord(beat.line, w, 'transition', TRANSITIONS);
            continue;
          }
          const inst = def.make({ seed: beat.line * 100 + transRuns.length });
          inst.root.visible = false;
          layers.over.add(inst.root);
          lineTrans = { t: tOf(), def, inst };
          transRuns.push(lineTrans);
          continue;
        }

        // ---- effect
        if (w.startsWith('fx:')) {
          const m = FX_RE.exec(w);
          const def = m ? FX[m[1]] : undefined;
          if (!m || !def) {
            unknownWord(beat.line, w, 'effect', FX);
            continue;
          }
          const slot = m[2];
          if (slot && !(slot in SLOT_X)) warn(beat.line, `"${slot}" is not a slot. Slots: ${names(SLOT_X)}. Using center.`);
          const inst = def.make({ seed: beat.line * 100 + fxRuns.length, scale: m[3] ? Number(m[3]) : undefined });
          if (def.area !== 'screen') {
            inst.root.x = SLOT_X[(slot && slot in SLOT_X ? slot : 'center') as keyof typeof SLOT_X];
            inst.root.y = AIR_Y;
          }
          inst.root.visible = false;
          layers.fx.add(inst.root);
          fxRuns.push({ t: tOf(), def, inst });
          continue;
        }

        // ---- a prop
        if (w.startsWith('prop:')) {
          const m = PROP_RE.exec(raw);
          const def = m ? PROPS[m[1].toLowerCase()] : undefined;
          if (!m || !def) {
            unknownWord(beat.line, w, 'prop', PROPS);
            ctx = { kind: 'skip', key: `skip${beat.line}` };
            continue;
          }
          const id = m[1].toLowerCase();
          const slotWord = m[2]?.toLowerCase();
          if (slotWord && !(slotWord in SLOT_X)) warn(beat.line, `"${slotWord}" is not a slot. Slots: ${names(SLOT_X)}. Using center.`);
          const before = [...propRuns].reverse().find((r) => r.key.startsWith(`prop:${id}#`));
          if (!slotWord && before) {
            ctx = { kind: 'prop', key: before.key, run: before }; // "prop:jar" alone = talk about the jar that is already there
            continue;
          }
          const slot = (slotWord && slotWord in SLOT_X ? slotWord : 'center') as keyof typeof SLOT_X;
          const size = (m[4] ? Number(m[4]) : 1) * DEFAULT_PROP_SCALE;
          const lift = m[3] ? Number(m[3]) : 0;
          const inst = def.make({ label: m[5]?.replace(/_/g, ' '), scale: size, seed: beat.line * 100 + propRuns.length });
          const x = SLOT_X[slot];
          const y = GROUND_Y - lift - PROP_HALF * size;
          const holder = g({ x, y, visible: false, important: true }, [inst.root]); // important: the safe-zone audit must see props too (S30)
          layers.props.add(holder);
          const t0 = tOf();
          inst.start?.(t0);
          const run: PropRun = { key: `prop:${id}#${propRuns.length}`, holder, inst, x, y, appear: t0, motions: [] };
          propRuns.push(run);
          created.push({ run, t0 });
          off.set(run.key, t0 - beat.start);
          next.set(run.key, t0);
          ctx = { kind: 'prop', key: run.key, run };
          continue;
        }

        // ---- words that need someone named before them
        if (ctx === null) {
          warn(beat.line, `start with a character name (${ids.join(' or ')}) or a prop: word before "${w}".`);
          continue;
        }
        if (ctx.kind === 'skip') continue;

        if (ctx.kind === 'prop') {
          const motion = PROP_MOTIONS[w];
          if (!motion) {
            warn(beat.line, `a prop does not know "${w}". Prop words: ${PROP_MOTION_NAMES.join(' ')}. (To talk to a character, name them first.)`);
            continue;
          }
          const t = next.get(ctx.key) ?? tOf();
          next.set(ctx.key, t + motion.dur);
          ctx.run.motions.push({ t, name: w });
          if (!silent) for (const s of motion.sfx ?? []) sfx.push({ t: t + s.at, name: s.name });
          continue;
        }

        // ---- a character's words
        const who = ctx.key;
        const plan = plans[who];
        const start = beat.start + (off.get(who) ?? 0);
        const expr = EXPRESSIONS.find((e) => e === w);
        const wm = WALK_RE.exec(w);
        if (wm) {
          const gait = wm[1] as GaitName;
          const slot = wm[2];
          if (!Object.hasOwn(SLOT_X, slot)) {
            warn(beat.line, `"${w}" is not a place to walk to. Slots: ${names(SLOT_X)}. Example: ${gait}:right`);
            continue;
          }
          let t = standFirst(plan, next.get(who) ?? start);
          const last = plan.walks[plan.walks.length - 1];
          if (last && t < last.end) {
            warn(beat.line, `${who} is still walking from an earlier line, so "${w}" starts when it arrives (${(last.end - t).toFixed(1)} s later). Give the earlier walk more time or put this walk on a later line.`);
            t = last.end;
          }
          const walk = planWalk(gait, t, walkX[who], SLOT_X[slot as keyof typeof SLOT_X]);
          if (!walk) {
            warn(beat.line, `${who} is already at ${slot}, so "${w}" does nothing.`);
            continue;
          }
          plan.walks.push(walk);
          walkX[who] = walk.to;
          next.set(who, walk.end);
          if (!silent) for (const ft of footfalls(walk)) sfx.push({ t: ft, name: GAITS[gait].sfx, gain: GAITS[gait].gain });
        } else if (expr) {
          plan.exprs.push({ t: start, expr });
          spoken.add(who);
        } else if (w === TALK) {
          plan.talks.push({ from: beat.start, start, end: Math.max(beat.end, start + 0.5) });
        } else if (w === 'sit-down') {
          const t = next.get(who) ?? start;
          const open = plan.sits[plan.sits.length - 1];
          if (open && open.end === Infinity) {
            // a second sit-down = stand up
            open.end = Math.max(t, open.t + SIT_TIME);
            next.set(who, open.end + SIT_TIME);
          } else {
            plan.sits.push({ t, end: Infinity });
            next.set(who, t + SIT_TIME);
          }
        } else if (w === 'tap-twice' || w.startsWith('tap-twice:')) {
          const tm = TAP_RE.exec(w);
          let t = next.get(who) ?? start;
          if (!tm) {
            warn(beat.line, `"${w}" needs a prop: write tap-twice:<prop>, for example tap-twice:note-page.`);
            continue;
          }
          const pid = tm[1];
          let target: { x: number; y: number } | null = null;
          // a prop held by another character right now (the middle of the chest), else the latest prop of that name on stage
          for (const cid of ids) {
            const hs = plans[cid].holds;
            const h = hs[hs.length - 1];
            if (cid !== who && h && h.id === pid && h.t <= t && t < h.end) {
              t = Math.max(t, h.t + HOLD_TIME); // wait until the prop is all the way up
              target = { x: standAt(plans[cid].walks, base[cid].x, t).x, y: GROUND_Y + (-105 + HOLD_LIFT) * Math.abs(base[cid].sx) };
            }
          }
          if (!target) {
            const run = [...propRuns].reverse().find((r) => r.key.startsWith(`prop:${pid}#`));
            if (run) {
              let dx = 0;
              let dy = 0;
              for (const mo2 of run.motions) {
                if (mo2.t > t) continue;
                const pp = PROP_MOTIONS[mo2.name].pose(t - mo2.t);
                if (pp.dx !== undefined) dx = pp.dx;
                if (pp.dy !== undefined) dy = pp.dy;
              }
              target = { x: run.x + dx, y: run.y + dy };
            }
          }
          if (!target) {
            warn(beat.line, `${who} has no "${pid}" to tap. Put it on stage first (prop:${pid}@<slot>) or let someone hold it (hold:${pid}).`);
            continue;
          }
          const sxw = Math.abs(base[who].sx);
          const cxw = standAt(plan.walks, base[who].x, t).x;
          const side = target.x >= cxw ? 1 : -1;
          const inst = makeTap(cxw + side * 88 * sxw, GROUND_Y - 140 * sxw, target.x, target.y, Math.max(0.6, sxw * 1.25));
          layers.fx.add(inst.root);
          tapRuns.push({ t, inst });
          next.set(who, t + TAP_DUR);
          if (!silent) for (const h of TAP_HITS) sfx.push({ t: t + h, name: 'knock' });
        } else if (w === 'drop' || w === 'hold' || w.startsWith('hold:') || w.startsWith('lift:')) {
          const t = next.get(who) ?? start;
          const open = plan.holds[plan.holds.length - 1];
          /** Let go of the prop held now: it leaves the chest and falls to the floor where the character stands. */
          const letGo = (at: number): void => {
            if (!open || open.end !== Infinity) return;
            open.end = at;
            const dd = PROPS[open.id];
            const size = (open.up ? LIFT_SCALE : HOLD_SCALE) * Math.abs(base[who].sx); // same size in the world as it had on the chest
            const x = standAt(plan.walks, base[who].x, at).x;
            const y = GROUND_Y - PROP_HALF * size;
            const inst = dd.make({ label: open.label, scale: size, seed: beat.line * 100 + propRuns.length });
            const holder = g({ x, y, visible: false, important: true }, [inst.root]);
            layers.props.add(holder);
            inst.start?.(at);
            propRuns.push({ key: `prop:${open.id}#${propRuns.length}`, holder, inst, x, y, appear: at, motions: [{ t: at, name: open.up ? '_dropHigh' : 'drop' }] });
            if (!silent) for (const s of PROP_MOTIONS[open.up ? '_dropHigh' : 'drop'].sfx ?? []) sfx.push({ t: at + s.at, name: s.name });
          };
          if (w === 'drop' || w === 'hold') {
            if (!open || open.end !== Infinity) warn(beat.line, `${who} is not holding anything, so "${w}" does nothing. Start with hold:<prop>.`);
            else {
              letGo(t);
              next.set(who, t + HOLD_TIME);
            }
            continue;
          }
          const m = HOLD_RE.exec(raw);
          const def = m ? PROPS[m[2].toLowerCase()] : undefined;
          const up = m?.[1].toLowerCase() === 'lift';
          const slotItem = cast[who].holdSlot;
          if (!m || !def) {
            unknownWord(beat.line, w, 'prop', PROPS);
            continue;
          }
          if (!slotItem) {
            warn(beat.line, `${who} cannot hold things.`);
            continue;
          }
          letGo(t); // a second hold: the first prop falls
          const label = m[3]?.replace(/_/g, ' ');
          const inst = def.make({ label, scale: up ? LIFT_SCALE : HOLD_SCALE, seed: beat.line * 100 + plan.holds.length });
          const holder = g({ y: up ? LIFT_PROP_Y : HOLD_LIFT, visible: false, important: true }, [inst.root]);
          slotItem.add(holder);
          inst.start?.(t);
          plan.holds.push({ t, end: Infinity, id: m[2].toLowerCase(), label, up, holder, inst });
          next.set(who, t + HOLD_TIME);
          if (!silent) sfx.push({ t, name: 'pop' });
        } else if (w === 'turn-around') {
          const t = next.get(who) ?? start;
          const open = plan.turns[plan.turns.length - 1];
          if (open && open.end === Infinity) {
            // a second turn-around = turn back to the front
            open.end = Math.max(t, open.t + TURN_TIME);
            next.set(who, open.end + TURN_TIME);
          } else {
            plan.turns.push({ t, end: Infinity });
            next.set(who, t + TURN_TIME);
          }
        } else if (ACTION_NAMES.includes(w)) {
          const def = ACTIONS[w];
          const t = standFirst(plan, next.get(who) ?? start);
          next.set(who, t + def.dur);
          plan.acts.push({ t, end: t + def.dur, name: w });
          if (!silent) for (const s of def.sfx ?? []) sfx.push({ t: t + s.at, name: s.name });
          if (def.presence) plan.presence.push({ t: def.presence === 'enter' ? t : t + def.dur, visible: def.presence === 'enter' });
          if (def.face) faces.set(who, def.face);
        } else {
          warn(beat.line, `I don't know "${w}". Open "Direction words" under the script to see what works.`);
        }
      }

      for (const [id, face] of faces) if (!spoken.has(id)) plans[id].exprs.push({ t: beat.start + (off.get(id) ?? 0), expr: face });

      // A prop with no motion word just pops in. With one, it shows up when its first motion starts.
      for (const { run, t0 } of created) {
        if (run.motions.length === 0) {
          run.motions.push({ t: t0, name: 'pop' });
          if (!silent) sfx.push({ t: t0, name: 'pop' });
        }
        run.appear = Math.min(...run.motions.map((mm) => mm.t));
      }
      // A set: that shares a line with a transition swaps at the transition's middle.
      for (const s of lineSets) sets.push({ t: lineTrans ? (lineTrans as TransRun).t + (lineTrans as TransRun).def.dur / 2 : s.t, comp: s.comp });
    }

    for (const id of ids) plans[id].presence.sort((a, b) => a.t - b.t);
    for (const r of propRuns) r.motions.sort((a, b) => a.t - b.t);
    sets.sort((a, b) => a.t - b.t);
    camCues.sort((a, b) => a.t - b.t);
    crowdCues.sort((a, b) => a.t - b.t);
    if (crowdCues.length > 0) {
      crowd ??= makeCrowd();
      layers.back.add(crowd.root); // after the backgrounds, so it draws over them and behind the characters
      const kids = layers.back.children;
      kids.splice(kids.indexOf(crowd.root), 1);
      kids.push(crowd.root);
    }
    sfx.sort((a, b) => a.t - b.t);
    ambience.sort((a, b) => a.t - b.t);
    bgm.sort((a, b) => a.t - b.t);
    // Music never stops: it starts with the video (the first bed named, or the default one).
    if (bgm.length === 0) bgm.push({ t: 0, name: DEFAULT_BGM });
    else if (bgm[0].t > 0) bgm[0] = { ...bgm[0], t: 0 };
    jingles.sort((a, b) => a.t - b.t);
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

  function applyStage(t: number): void {
    if (crowd && crowdCues.length > 0) crowd.update(t, crowdCues);
    // Background: the newest set: that has started. Only that one is visible and updated.
    let active: Component | null = defaultBg;
    for (const s of sets) {
      if (s.t > t) break;
      active = s.comp;
    }
    for (const c of bgs) c.root.visible = c === active;
    active?.update?.(t);

    // Props: later motions win on the same field.
    for (const r of propRuns) {
      let dx = 0;
      let dy = 0;
      let rot = 0;
      let sc = 1;
      for (const m of r.motions) {
        if (m.t > t) break;
        const p = PROP_MOTIONS[m.name].pose(t - m.t);
        if (p.dx !== undefined) dx = p.dx;
        if (p.dy !== undefined) dy = p.dy;
        if (p.rot !== undefined) rot = p.rot;
        if (p.scale !== undefined) sc = p.scale;
      }
      r.holder.visible = t >= r.appear && sc > 0.002;
      if (!r.holder.visible) continue;
      r.holder.x = r.x + dx;
      r.holder.y = r.y + dy;
      r.holder.rotation = rot;
      r.holder.scale = sc;
      r.inst.update?.(t);
    }

    for (const tr of tapRuns) tr.inst.update(t - tr.t);
    for (const f of fxRuns) {
      const s = t - f.t;
      const on = s >= 0 && s < f.def.dur;
      f.inst.root.visible = on;
      if (on) f.inst.update(s);
    }
    for (const x of transRuns) {
      const s = t - x.t;
      const on = s >= 0 && s < x.def.dur;
      x.inst.root.visible = on;
      if (on) x.inst.update(s);
    }
  }

  function camera(t: number): CamPose {
    let cur = CAM_REST;
    for (let i = 0; i < camCues.length; i++) {
      const c = camCues[i];
      if (c.t > t) break;
      const nxt = camCues[i + 1];
      // A move that is cut off by the next one is measured at the moment the next one starts.
      const until = nxt && nxt.t <= t ? nxt.t : t;
      cur = c.def.pose(until - c.t, cur, { arg: c.arg, target: c.target });
    }
    return cur;
  }

  function setVoice(clips: VoiceClip[]): void {
    voices = clips.filter((c) => c.channels.length > 0).map((c) => ({ at: c.at, env: loudnessEnvelope(c.channels) }));
  }

  /** Mouth openness 0..1 from the voice clip of a talk line, or null when the line has no clip. Pure in t. */
  function voiceLevel(k: { from: number; end: number }, t: number): number | null {
    const clip = voices.find((c) => c.at >= k.from - 0.1 && c.at < k.end);
    if (!clip) return null;
    const x = (t - clip.at) * ENV_FPS;
    if (x < 0 || x >= clip.env.length - 1) return 0; // the clip is over: mouth closed
    const i = Math.floor(x);
    return clip.env[i] + (clip.env[i + 1] - clip.env[i]) * (x - i);
  }

  function apply(t: number): void {
    applyStage(t);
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

      const talking = plan.talks.find((k) => t >= k.start && t < k.end);
      state.talk = talking ? 1 : 0;
      if (talking) {
        const level = voiceLevel(talking, t);
        if (level !== null) state.talkLevel = level;
      }
      // Listening: look toward whoever is talking.
      if (speaker !== null && speaker !== id) state.lookX = clamp(Math.sign(base[speaker].x - b.x) * 0.6, -1, 1);

      // Moves: all that are running right now. Later ones win on the same field.
      const stand = standAt(plan.walks, b.x, t);
      if (stand.gait) {
        // Walking: step phase, step size, a little lean toward where it goes, a crouch for sneaking.
        const G = GAITS[stand.gait];
        state.walk = stand.phase;
        state.walkAmt = G.amt;
        state.lean = stand.dir * G.lean * stand.speed;
        state.squash = G.crouch * stand.speed;
      }
      // Sitting: eased down and up. 0 = off, and then the state is not touched at all.
      let sit = 0;
      for (const sp of plan.sits) {
        if (t < sp.t) break;
        const down = clamp((t - sp.t) / SIT_TIME);
        const up = t >= sp.end ? clamp((t - sp.end) / SIT_TIME) : 0;
        sit = Math.max(sit, down * down * (3 - 2 * down) * (1 - up * up * (3 - 2 * up)));
      }
      if (sit > 0) state.sit = sit;
      // Back view: eased 0 to 1 over TURN_TIME, and back. The body squeezes flat at the middle, where the faces swap.
      let back = 0;
      for (const tp of plan.turns) {
        if (t < tp.t) break;
        const spin = clamp((t - tp.t) / TURN_TIME);
        const unspin = t >= tp.end ? clamp((t - tp.end) / TURN_TIME) : 0;
        back = Math.max(back, spin * (1 - unspin));
      }
      if (back > 0) state.back = back;
      // Holding: arms ease up and down over HOLD_TIME; the prop pops in with the arms and leaves the chest when let go.
      let hold = 0;
      let lift = 0;
      for (const h of plan.holds) {
        const up = clamp((t - h.t) / HOLD_TIME);
        const down = t >= h.end ? clamp((t - h.end) / HOLD_TIME) : 0;
        const amount = up * up * (3 - 2 * up) * (1 - down * down * (3 - 2 * down));
        if (h.up) lift = Math.max(lift, amount);
        else hold = Math.max(hold, amount);
        const on = t >= h.t && t < h.end;
        h.holder.visible = on;
        if (on) {
          h.holder.scale = Math.max(0.001, up * up * (3 - 2 * up));
          h.inst.update?.(t);
        }
      }
      if (hold > 0) state.hold = hold;
      if (lift > 0) state.lift = lift;
      const ctx: ActionCtx = { baseX: stand.x, side: stand.x < W / 2 ? 1 : -1 };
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
      r.x = stand.x + dx;
      r.y = b.y + dy;
      r.rotation = b.rot + rot;
      r.scaleX = b.sx * sx * pop;
      r.scaleY = b.sy * pop;
      r.visible = visibleAt(plan, t);
    }
  }

  return {
    setBeats,
    setVoice,
    apply,
    camera,
    layers,
    get sfx() {
      return sfx;
    },
    get ambience() {
      return ambience;
    },
    get bgm() {
      return bgm;
    },
    get jingles() {
      return jingles;
    },
    get help() {
      return help;
    },
  };
}
