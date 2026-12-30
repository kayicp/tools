import { z } from "zod";
import * as M from "./menus";
import { LOOKS } from "./looks";

const id = z.string().regex(/^[a-z0-9_]+$/);
const e = (v: readonly [string, ...string[]]) => z.enum(v as [string, ...string[]]);
const color = e(M.COLORS);
const intensity = z.union([z.literal(1), z.literal(2), z.literal(3)]);
// A prop / item name: a menu name, or a `new_<name>` placeholder that needs.ts makes from "new:<name>" (not in the menu yet; it goes on the BUILD LIST).
// Each new thing keeps its OWN placeholder: things.ts tells things apart by name, so two different new things must never share one.
const propName = z.string().superRefine((v, ctx) => {
  if (!(M.PROPS as readonly string[]).includes(v) && !/^new_[a-z0-9_]+$/.test(v)) ctx.addIssue({ code: "invalid_value", values: [...M.PROPS], input: v });
});

export const Series = z.strictObject({
  schemaVersion: z.literal("1.0"),
  series: z.strictObject({
    title: z.string(), slug: z.string().regex(/^[a-z0-9-]+$/, "use only lowercase letters, digits and hyphens"), logline: z.string().default(""), handle: z.string().default(""),
    captionStyle: e(M.CAPTION_STYLES).default("bouncy_pop"),
    themeColors: z.strictObject({ primary: color, accent: color }).default({ primary: "sunset_orange", accent: "sky_blue" }),
  }),
  cast: z.array(z.strictObject({
    id, displayName: z.string(), species: e(M.SPECIES),
    colors: z.strictObject({ main: color, belly: color.default("cream"), accent: color.default("sky_blue") }),
    accessories: z.strictObject({
      ...Object.fromEntries(Object.entries(M.ACCESSORIES).map(([k, v]) => [k, e(v).optional()])),
      held: z.string().min(1).optional(), // anything the character carries; free name, unbuilt ones go on the BUILD LIST
    }).default({}),
    traits: z.array(z.string()).default([]), speechTag: z.string().optional(),
  })).min(1).max(6),
  locations: z.array(z.strictObject({ id, backdrop: e(M.BACKDROPS), label: z.string().default("") })).min(1),
});

const offsetMs = z.number().min(-200).max(12000).optional(); // long enough for a silent beat (voiceover `pause`) after edge "end", or a walk right across a place after edge "start"
const at = z.union([
  z.strictObject({ line: z.string(), word: z.string().min(1), occurrence: z.number().int().min(1).optional(), offsetMs }),
  z.strictObject({ line: z.string(), edge: e(["start", "end"]), offsetMs }),
], { error: 'must look like {"line":"L3","word":"pie"} or {"line":"L3","edge":"start"} (edge: start or end; offsetMs: -200 to 12000)' });
const dur = { durationLines: z.number().int().min(1).optional(), durationMs: z.number().positive().optional() };
const target = z.string().default("scene");

const Event = z.discriminatedUnion("type", [
  z.strictObject({ at, type: z.literal("expression"), character: z.string(), value: e(M.EXPRESSIONS) }),
  z.strictObject({ at, type: z.literal("action"), character: z.string(), name: e(M.ACTIONS) }),
  z.strictObject({ at, type: z.literal("emote"), character: z.string(), name: e(M.EMOTES), ...dur }),
  z.strictObject({ at, type: z.literal("sfx"), name: e(M.SFX) }),
  z.strictObject({ at, type: z.literal("wear"), character: z.string(), slot: e(["head", "face", "neck", "body", "back", "blanket"]), item: z.string() }), // puts something on ("" = takes it off)
  z.strictObject({ at, type: z.literal("camera"), move: e(M.CAMERA_MOVES), target, intensity: intensity.default(2), ...dur }),
  z.strictObject({ at, type: z.literal("screen"), name: e(M.SCREEN_EFFECTS), target: z.string().optional(), ...dur }),
  z.strictObject({ at, type: z.literal("closeup"), item: propName, count: z.number().int().min(2).max(5).optional(), ...dur }), // one thing (or `count` of it) shown BIG in the middle of the screen
  z.strictObject({ at, type: z.literal("change"), item: propName, to: e(LOOKS) }), // something happens to a thing: it breaks, glows, shrinks... (looks.ts)
  z.strictObject({ at, type: z.literal("think"), character: z.string(), item: propName, ...dur }), // thought bubble with a thing: a want, a fear, a memory, readable with no sound
  z.strictObject({ at, type: z.literal("eat"), character: z.string(), item: propName }), // lifted to the mouth, then gone for good (things.ts)
  z.strictObject({ at, type: z.literal("prop"), name: propName, op: e(["show", "hide"]), slot: e(M.SLOTS).optional(), enter: e(M.PROP_ENTER).optional() }),
  z.strictObject({ at, type: z.literal("music"), track: e(M.MUSIC), volume: intensity.optional() }),
  z.strictObject({ at, type: z.literal("door"), character: z.string(), open: z.boolean() }), // the door beside them swings open or shut (door.tsx)
  // SPEC/03 E (v1.1). Spot names depend on the location's backdrop, so validate.ts checks them, not zod.
  z.strictObject({ at, type: z.literal("move"), character: z.string(), to: z.string(), how: e(M.MOVE_HOW).default("walk"), inside: z.boolean().optional(), walkMs: z.number().int().min(0).max(12000).optional() }), // walkMs: how long the walk takes; timing.ts does not cut away before it is over // inside: on a door spot, true = they go through it and are gone; false = they only stand at it
  z.strictObject({ at, type: z.literal("enter"), character: z.string(), from: z.string(), to: z.string(), walkMs: z.number().int().min(0).max(12000).optional() }),
  // SPEC/03 F conventions: the four light cheats. The item snaps to its new place at the anchor; the app plays the reach and the sparkle.
  z.strictObject({ at, type: z.literal("pick_up"), character: z.string(), item: propName }),
  z.strictObject({ at, type: z.literal("put_down"), character: z.string(), item: propName }),
  z.strictObject({ at, type: z.literal("give"), character: z.string(), to: z.string(), item: propName, toss: z.boolean().optional() }), // toss = thrown: it flies over in an arc
  z.strictObject({ at, type: z.literal("reveal"), character: z.string(), item: propName, from: e(M.REVEAL_FROM) }),
]);

export const Episode = z.strictObject({
  schemaVersion: z.literal("1.0"),
  episode: z.strictObject({
    number: z.number().int().min(1), title: z.string(), recap: z.string().default(""), coverLine: z.string().optional(),
    endCard: z.strictObject({ show: z.boolean().default(true), nextTeaser: z.string().default("") }).default({ show: true, nextTeaser: "" }),
  }),
  // `pause` = seconds of SILENCE after this line (0.5 to 4): a visual beat, a reaction, a breath. The app adds it to the timeline; nobody records it.
  voiceover: z.array(z.strictObject({ id: z.string(), speaker: z.string(), text: z.string().trim().min(1), pause: z.number().min(0.5).max(4).optional(), tone: e(["whisper", "shout"]).optional() })).min(1),
  scenes: z.array(z.strictObject({
    id: z.string(), from: z.string(), to: z.string(), location: z.string(),
    timeOfDay: e(M.TIME_OF_DAY).default("day"),
    music: z.strictObject({ track: e(M.MUSIC), volume: intensity.default(2) }).optional(),
    actors: z.array(z.strictObject({
      character: z.string(), slot: e(M.SLOTS).default("center"), at: z.string().optional(), // `at` = named spot of the area (SPEC/03 E); when given it wins over `slot`
      facing: e(["left", "right"]).optional(),
      expression: e(M.EXPRESSIONS).default("neutral"), enter: e(M.ENTER).default("none"), layer: e(["front", "back"]).optional(),
    })).max(4).default([]),
    props: z.array(z.strictObject({ name: propName, slot: e(M.SLOTS).optional(), at: z.string().optional(), enter: e(M.PROP_ENTER).default("none"), layer: e(["front", "back"]).optional() })).default([]),
    camera: z.strictObject({ move: e(M.CAMERA_MOVES), target, intensity: intensity.default(2) }).default({ move: "static", target: "scene", intensity: 2 }),
    events: z.array(Event).default([]),
    onScreenText: z.array(z.strictObject({ at, text: z.string(), style: e(M.TEXT_STYLES), ...dur })).default([]),
    transitionOut: e(M.TRANSITIONS).optional(),
    timeJump: z.boolean().optional(), // time passed before this scene (whatever transition leads into it): nobody is remembered where they stood
  })).min(1),
  tints: z.record(z.string(), z.string()).optional(), // item name -> palette colour the script asked for ("a yellow umbrella")
  emphasis: z.array(z.strictObject({ line: z.string(), word: z.string().min(1), occurrence: z.number().int().min(1).optional(), style: e(M.EMPHASIS_STYLES) })).default([]),
});

export type SeriesT = z.infer<typeof Series>;
export type EpisodeT = z.infer<typeof Episode>;
