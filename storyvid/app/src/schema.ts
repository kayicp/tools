import { z } from "zod";
import * as M from "./menus";

const id = z.string().regex(/^[a-z0-9_]+$/);
const e = (v: readonly [string, ...string[]]) => z.enum(v as [string, ...string[]]);
const color = e(M.COLORS);
const intensity = z.union([z.literal(1), z.literal(2), z.literal(3)]);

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
  })).min(2).max(6),
  locations: z.array(z.strictObject({ id, backdrop: e(M.BACKDROPS), label: z.string().default("") })).min(1),
});

const offsetMs = z.number().min(-200).max(1000).optional();
const at = z.union([
  z.strictObject({ line: z.string(), word: z.string().min(1), occurrence: z.number().int().min(1).optional(), offsetMs }),
  z.strictObject({ line: z.string(), edge: e(["start", "end"]), offsetMs }),
], { error: 'must look like {"line":"L3","word":"pie"} or {"line":"L3","edge":"start"} (edge: start or end; offsetMs: -200 to 1000)' });
const dur = { durationLines: z.number().int().min(1).optional(), durationMs: z.number().positive().optional() };
const target = z.string().default("scene");

const Event = z.discriminatedUnion("type", [
  z.strictObject({ at, type: z.literal("expression"), character: z.string(), value: e(M.EXPRESSIONS) }),
  z.strictObject({ at, type: z.literal("action"), character: z.string(), name: e(M.ACTIONS) }),
  z.strictObject({ at, type: z.literal("emote"), character: z.string(), name: e(M.EMOTES), ...dur }),
  z.strictObject({ at, type: z.literal("sfx"), name: e(M.SFX) }),
  z.strictObject({ at, type: z.literal("camera"), move: e(M.CAMERA_MOVES), target, intensity: intensity.default(2), ...dur }),
  z.strictObject({ at, type: z.literal("screen"), name: e(M.SCREEN_EFFECTS), target: z.string().optional(), ...dur }),
  z.strictObject({ at, type: z.literal("prop"), name: e(M.PROPS), op: e(["show", "hide"]), slot: e(M.SLOTS).optional(), enter: e(M.PROP_ENTER).optional() }),
  z.strictObject({ at, type: z.literal("music"), track: e(M.MUSIC), volume: intensity.optional() }),
]);

export const Episode = z.strictObject({
  schemaVersion: z.literal("1.0"),
  episode: z.strictObject({
    number: z.number().int().min(1), title: z.string(), recap: z.string().default(""), coverLine: z.string().optional(),
    endCard: z.strictObject({ show: z.boolean().default(true), nextTeaser: z.string().default("") }).default({ show: true, nextTeaser: "" }),
  }),
  voiceover: z.array(z.strictObject({ id: z.string(), speaker: z.string(), text: z.string().trim().min(1) })).min(1),
  scenes: z.array(z.strictObject({
    id: z.string(), from: z.string(), to: z.string(), location: z.string(),
    timeOfDay: e(M.TIME_OF_DAY).default("day"),
    music: z.strictObject({ track: e(M.MUSIC), volume: intensity.default(2) }).optional(),
    actors: z.array(z.strictObject({
      character: z.string(), slot: e(M.SLOTS), facing: e(["left", "right"]).optional(),
      expression: e(M.EXPRESSIONS).default("neutral"), enter: e(M.ENTER).default("none"), layer: e(["front", "back"]).optional(),
    })).max(4).default([]),
    props: z.array(z.strictObject({ name: e(M.PROPS), slot: e(M.SLOTS), enter: e(M.PROP_ENTER).default("none"), layer: e(["front", "back"]).optional() })).default([]),
    camera: z.strictObject({ move: e(M.CAMERA_MOVES), target, intensity: intensity.default(2) }).default({ move: "static", target: "scene", intensity: 2 }),
    events: z.array(Event).default([]),
    onScreenText: z.array(z.strictObject({ at, text: z.string(), style: e(M.TEXT_STYLES), ...dur })).default([]),
    transitionOut: e(M.TRANSITIONS).optional(),
  })).min(1),
  emphasis: z.array(z.strictObject({ line: z.string(), word: z.string().min(1), occurrence: z.number().int().min(1).optional(), style: e(M.EMPHASIS_STYLES) })).default([]),
});

export type SeriesT = z.infer<typeof Series>;
export type EpisodeT = z.infer<typeof Episode>;
