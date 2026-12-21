// CRAFT PATTERNS: proven ways to build one funny, warm, SHOWABLE moment out of the app's real parts (creator 2026-12-21: "teach the WAM craft, not just rules").
// Used by prompt p05 (outline) through {{CRAFT}} in build-prompts.ts. `npm run catalog-check` (a verify step) fails if a pattern names a prop, action, emote, sound, camera move,
// screen effect or face that is not in a menu (or is not built), so a pattern can never promise a picture the app cannot draw.
// Rules for adding one: name it by what it DOES (never by a story), 3 to 5 short beats, only things the app really shows (see LIMITS in catalog.ts), and list every menu name it uses in `names`.
import { GROUP_MENU } from "./catalog";
import type { Group } from "./catalog";

export type Pattern = { title: string; use: string; beats: string[]; names: Partial<Record<Group, string[]>> };

export const PATTERNS: Pattern[] = [
  { title: "PLANT, THEN PAY OFF", use: "the twist and the season finale (a fair surprise)",
    beats: ["Early (first third), a character handles or passes ONE prop and says something plain about it, with a tiny ding. Nobody makes a fuss, and the prop stays in sight at its spot.",
      "At the twist the same prop is the answer: a face turns to it, then the camera pushes in on the face that understands.",
      "Spend one short line, then silence. Never explain the clue twice."],
    names: { sfx: ["ding", "shimmer_chime"], emotes: ["exclaim"], camera_moves: ["punch_in"], expressions: ["surprised"] } },
  { title: "TWO LOOK-ALIKES", use: "a mix-up, a copy, 'which one is real?'",
    beats: ["Two DIFFERENT props that look alike lie at one spot (two is the most the app shows). The words say which is which.",
      "A character picks one. Wrong pick: a low sad sound and a confused face. Right pick: a bright rising sound and a smile.",
      "A double icon over a head shows 'two of the same thing' when a character sees a copy."],
    names: { props: ["jar", "bowl"], emotes: ["seeing_double"], sfx: ["dull_low_pair", "ding_rising_pair"], expressions: ["confused", "happy"] } },
  { title: "TRY, FAIL, FAIL BIGGER", use: "the middle of an episode (escalation in threes)",
    beats: ["Try 1: a small fail from the character's own FLAW (a soft plop sound, a sad face).",
      "Try 2: a bigger fail (the character sags or tips over, with a slip-and-thud sound).",
      "Try 3: the biggest (a clatter, a small camera shake, a sweat drop). The words get shorter each time.",
      "Then idle ends the fall and the character stands up: the next beat starts from there."],
    names: { sfx: ["plop", "slide_and_thud", "crash_small"], expressions: ["sad"], actions: ["droop", "fall_over", "idle"], camera_moves: ["shake_small"], emotes: ["sweat_drop"] } },
  { title: "THE BEAT AFTER THE TWIST", use: "right after the twist lands (the silent reaction)",
    beats: ["A record scratch, and the music stops for this one moment.",
      "No words for 1 to 3 seconds (a PAUSE). Every face shows something different: one surprised, one scared, one with a dots bubble.",
      "The camera pushes in on the funniest face. The next line is tiny."],
    names: { sfx: ["record_scratch"], music: ["silence"], emotes: ["dots"], camera_moves: ["push_to_face"], expressions: ["surprised", "scared"] } },
  { title: "THE RULE BREAKS", use: "a world rule is the engine of the trouble",
    beats: ["Say the rule in one short line in the first 15 seconds, so everyone knows it.",
      "A character breaks it on purpose, with a sneaky grin.",
      "A sharp pluck sound, a snapping cord icon and burst lines: everyone freezes, then a gasp."],
    names: { expressions: ["mischievous"], sfx: ["twang", "gasp"], emotes: ["broken_cord"], screen_effects: ["shock_lines"] } },
  { title: "SNEAK AND GET CAUGHT", use: "a scheme, a secret, a surprise party gone wrong",
    beats: ["The sneaker moves with the sneak style and tiptoe sounds.",
      "The watcher is already on screen with the face turned AWAY (look_left or look_right). The viewer sees both, the watcher does not.",
      "The watcher turns toward the sneaker, an exclamation icon pops, a gasp. The sneaker freezes: scared face, sweat drop."],
    names: { move_how: ["sneak"], sfx: ["tiptoe_steps", "gasp"], actions: ["look_left", "look_right"], emotes: ["exclaim", "sweat_drop"], expressions: ["scared"] } },
  { title: "SAY IT BIG, SHOW IT SMALL", use: "a huge number, a crowd, a mountain of something",
    beats: ["The WORDS say the big number ('forty-three jars!').",
      "The picture shows ONE prop (or two) and a character with a wide-eyed icon. The viewer is never asked to count.",
      "A slow push-in on the one prop makes it feel like a lot."],
    names: { props: ["jar"], emotes: ["exclaim", "star_eyes"], camera_moves: ["slow_zoom_in"] } },
  { title: "THE WARM TURN", use: "once per episode: a grumpy or scheming character does one small kind thing",
    beats: ["The character gives a prop (a give event) with no speech or one short line.",
      "The receiver's face melts: love or happy, a heart icon.",
      "Hearts float up and the music goes soft. No joke on top: let it be warm for two seconds."],
    names: { expressions: ["love", "happy"], emotes: ["heart"], screen_effects: ["hearts_float"], music: ["cozy_slow"] } },
  { title: "THE ECHO", use: "the last 15 seconds, paying off the first 15",
    beats: ["Repeat the opening shot: same place, same spots, same music.",
      "Repeat the opening line with ONE word changed.",
      "The one change is the joke or the growth (the worried one now hums a happy note icon)."],
    names: { emotes: ["music_note"], music: ["cozy_slow"] } },
  { title: "THE KNOCK", use: "the cliffhanger (something arrives and the answer is NOT shown)",
    beats: ["In a PAUSE, a knock or a phone ring.",
      "Every character turns to the same side with a surprised face.",
      "One tiny line ('Who is that?'). A punch-in on the nearest face. Cut."],
    names: { sfx: ["door_knock", "phone_ring"], actions: ["look_right"], expressions: ["surprised"], camera_moves: ["punch_in"] } },
  { title: "SAME THING, OPPOSITE FACES", use: "two characters react to one event or prop (the difference is the joke)",
    beats: ["Both face the same prop or news.",
      "One is thrilled (excited face, sparkle icon). The other is horrified (scared face, sweat drop).",
      "Each says ONE line that proves their side."],
    names: { expressions: ["excited", "scared"], emotes: ["sparkle", "sweat_drop"] } },
];

export function craftText(): string {
  const head = "CRAFT PATTERNS (proven ways to build one funny, warm moment from the app's real parts. Use a pattern when it fits a twist, a reaction, a cliffhanger or a middle beat; bend it to THIS story; a pattern never replaces the creator's premise. Do not name a pattern in your answer. A 90-second episode uses 2 or 3 patterns; do not use the same pattern in every episode.)";
  const body = PATTERNS.map((p, i) => `${i + 1}) ${p.title} (use for: ${p.use})\n${p.beats.map(b => `   - ${b}`).join("\n")}\n   Made from: ${Object.entries(p.names).map(([g, ns]) => `${g} ${(ns ?? []).join(", ")}`).join("; ")}`).join("\n");
  return `${head}\n${body}`;
}

/** Problems (empty = fine). `built` = the names that really have art or code (same lists build-prompts.ts passes to the catalog). */
export function craftProblems(built: Partial<Record<Group, readonly string[]>> = {}): string[] {
  const out: string[] = [], seen = new Set<string>();
  for (const p of PATTERNS) {
    if (seen.has(p.title)) out.push(`craft.ts: the pattern "${p.title}" is written twice.`); seen.add(p.title);
    if (p.beats.length < 3 || p.beats.length > 5) out.push(`craft.ts: "${p.title}" has ${p.beats.length} beats (want 3 to 5).`);
    for (const b of p.beats) if (b.split(/\s+/).length > 45) out.push(`craft.ts: "${p.title}" has a beat over 45 words: shorten it (the WAM reads all patterns).`);
    for (const [g, ns] of Object.entries(p.names) as [Group, string[]][])
      for (const n of ns) {
        if (!GROUP_MENU[g].includes(n)) out.push(`craft.ts: "${p.title}" uses ${g} "${n}", which is not in the menu. Rename it to the real name or remove it.`);
        else if (built[g] && !built[g]!.includes(n)) out.push(`craft.ts: "${p.title}" uses ${g} "${n}", which is in the menu but NOT BUILT. A pattern may only use built things.`);
      }
  }
  return out;
}
