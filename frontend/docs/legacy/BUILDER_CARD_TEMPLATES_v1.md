# BUILDER CARD TEMPLATES (for the story AI to copy; for builder Claudes to receive)

A BUILDER CARD is a task for a Claude who builds things in the motion engine. That Claude must NEVER learn the story. So a card is complete by itself and contains NO story: no character names, no plot, no episode numbers, no quotes, no "because". The story AI fills ONLY the fields in [[double brackets]]. Everything else is fixed text: copy it EXACTLY, do not shorten, do not reword.

## Rules for filling a card (for the story AI)
1. IDs are generic: lowercase letters, digits, hyphens. Characters: `species-number` (pig-1, fox-2). Props, backgrounds, moves: what it is (jar, night-market, juggle). NEVER story names, nicknames, titles, or jobs from the story. The human keeps a NAME MAP (story name = asset id).
2. LOOK: max 40 words. Concrete shapes and colors. Say what it looks like, never what it means in the story.
3. MOTION: max 30 words. How it moves in general ("slow and heavy, wobbles when it lands"). Never an event ("jumps when it hears the news").
4. USED FOR: write only a GENERIC use ("appears in several scenes as a small object beside a character"). Never the plot reason.
5. No sentence may contain: a story name, "episode", "chapter", "cliffhanger", "villain", "hero", "secret", "twist", a quote from the narration, or "because".
6. Use the smallest card that works. Prefer an existing item (see docs/CATALOG.md) over a new one.
7. TEST ROWS use neutral words ("Test line.") and only ids from the catalog or from other cards.
8. After the cards, the story AI runs the STORY-LEAK CHECK (at the bottom) on every card and prints "LEAK CHECK: PASSED" or fixes the card.

## Shared header (put at the top of EVERY card, verbatim)
```
===== BUILDER CARD =====
CARD ID: [[B-001, B-002, ...]]     TYPE: [[character | prop | background | move | effect | camera | transition | sound | stage]]
PROJECT: /home/t430/Projects/tools/frontend  (TypeScript, Canvas2D, run `npm run studio`; check `npm run typecheck`)
READ FIRST (in this order, nothing else): docs/HANDOFF.md, docs/STYLE_GUIDE.md, ENGINE.md. Do NOT read docs/story/.
RULE ZERO: you do not know any story and you must not ask for one. This card is complete. If something is unclear, make the most generic sensible choice and note it in the HANDOFF log.
LOOK RULES: flat colors, 3 tones per volume (dark silhouette, inset base, small light patch), hand-cut lumpy shapes, NO outlines, NO gradients, NO blur. Use `vol()` and `tones()` from src/library/style.ts and `organic()` from the engine.
CODE RULES: a frame is a pure function of time t (no Math.random, use rng(seed); no state between frames). Design space 1080x1920. Keep important things above y=1000 (captions live below). Do not edit unrelated files. Do not touch the ICP template files.
```

## TYPE character
```
ID: [[species-number]]            SPECIES: [[cat | pig | fox | dog | bear | frog | mouse | chick | sheep | other animal]]
LOOK (max 40 words): [[...]]
COLORS: [[body base color, inner-ear/belly color, one outfit or accent color: each as a color name and a hex]]
SIZE: [[small | normal | big]] (small = x0.85, normal = x1, big = x1.2 of the standard rig)
MOTION STYLE (max 30 words): [[...]]
ACCESSORY OR OUTFIT: [[one item or NONE]]
USED FOR: [[generic sentence]]
HOW TO BUILD:
 1. Copy src/library/characters/rat.ts as the starting point. The shared rig is src/library/characters/critter.ts: do NOT change it (if you need a rig change, write it in the HANDOFF log as a request).
 2. Write src/library/characters/<id>.ts exporting make<PascalId>(opts?: { seed?: number }): Character, built with makeCritter({ id, look, head, eyeY, mouthY, earX, earY, earBase, baseLid, tailPos, tailWiggle, makeEar, makeTail, makeMuzzle, makeOutfit }).
 3. Every volume uses vol() with tones(). Use a different seed for each shape.
 4. Add the character to a scene's cast the way src/library/scenes/duo.ts does, so the Studio direction box accepts the id.
 5. All 9 faces (neutral happy laughing sad shocked angry smug scared thinking) must read clearly. Render a contact sheet (docs/VISUAL_QA.md) and look at it next to src/library/characters/bun.ts output.
TEST ROWS (paste in the Studio script): Test line. // [[id]] happy talk wave   |   Test line. // [[id]] sad   |   Test line. // [[id]] angry hop
DONE WHEN: typecheck passes; 9-face contact sheet looked at; style checklist in docs/STYLE_GUIDE.md ticked; docs/CATALOG.md updated (BUILT); one HANDOFF log line.
===== END CARD =====
```

## TYPE prop
```
ID: [[object-name]]
LOOK (max 40 words): [[...]]
COLORS: [[2 or 3 colors, each a name and a hex]]
SIZE: [[about 100-160 px across, or give a px number]]
GRIP POINT: [[where a hand holds it, e.g. "bottom center" or "center"]]
MOTION (max 30 words): [[idle motion if any, else NONE]]
LABEL: [[YES (short text, max 3 words or a number) or NO]]
USED FOR: [[generic sentence]]
HOW TO BUILD:
 1. File src/library/props/<id>.ts exporting `<camelId>Def: PropDef` as defined in docs/TASKS.md "The contract": make(o?: { label?: string; scale?: number; seed?: number }) returns { root: Item, update?(t), grip? }.
 2. Centered on (0,0). Every volume via vol()/tones(). If LABEL is YES, draw the text with a TextItem in Fredoka on a flat sign shape.
 3. If src/library/registry.ts exists, register it there. If not, export the Def and write one line in the HANDOFF log.
 4. Render it at scale 1 and at 25% size; it must still read at phone size.
TEST ROWS: Test line. // set:meadow, prop:[[id]]@center-air pop   |   Test line. // prop:[[id]] bounce
DONE WHEN: typecheck passes; stills looked at; style checklist ticked; CATALOG updated; HANDOFF log line.
===== END CARD =====
```

## TYPE background
```
ID: [[place-name]]
LOOK (max 40 words): [[the 3 biggest shapes and what they are]]
PALETTES: [[day colors; sunset colors; night colors: 4 named colors each]]
AMBIENT MOTION (max 30 words): [[e.g. "clouds drift, flags wave"]]
QUIET ZONE: the lower 45% of the screen (y > 1050) must be plain ground or floor: no detail, no high contrast.
USED FOR: [[generic sentence]]
HOW TO BUILD:
 1. File src/library/backgrounds/<id>.ts exporting `<camelId>Def: BackgroundDef` (docs/TASKS.md contract): make(o?: { mood?: 'day'|'sunset'|'night'; seed?: number }) returns a Component { root, update?(t) }. Copy the structure of src/library/backgrounds/meadow.ts.
 2. Fills the full 1080x1920 frame. Flat colors only, three tones per big shape, lumpy edges. Mood changes colors only (same shapes).
 3. Register in src/library/registry.ts if it exists; else export the Def and log it.
TEST ROWS: Test line. // set:[[id]], [[a character id]] happy
DONE WHEN: typecheck passes; one still per mood looked at; lower 45% is quiet; CATALOG updated; HANDOFF log line.
===== END CARD =====
```

## TYPE move
```
ID: [[move-name]]                 APPLIES TO: [[all characters | a character id]]
MOTION (max 40 words, body parts and timing, no story): [[...]]
DURATION: [[seconds, 0.4 to 2.5]]
SOUND: [[one sound name from docs/CATALOG.md, or NONE]]
USED FOR: [[generic sentence]]
HOW TO BUILD:
 1. Add the move to src/library/actions.ts following the existing ones (name, dur, a pure pose function of local time returning the character state fields: hop, squash, lean, armL, armR, x/y offsets, face hints). Optional sfx entries.
 2. It must be finite and smooth over its whole duration, start and end at the neutral pose, and never lift a character above y = 260 on screen or push it outside x 60..1020.
 3. It must work for every character in the cast (check bun and rat).
TEST ROWS: Test line. // [[a character id]] [[id]]   |   Test line. // [[a character id]] happy [[id]], sfx:pop
DONE WHEN: typecheck passes; 4 stills at 0%, 33%, 66%, 100% of the move looked at; CATALOG updated; HANDOFF log line. The Studio "Direction words" help lists it automatically.
===== END CARD =====
```

## TYPE effect (particles and screen effects)
```
ID: [[effect-name]]
LOOK (max 40 words): [[shapes, colors, how many, where they go]]
DURATION: [[0.5 to 3 seconds]]
USED FOR: [[generic sentence]]
HOW TO BUILD:
 1. In src/library/fx.ts (create it if missing, following docs/TASKS.md T7 contract) add `<camelId>Fx: FxDef` with make({ seed, scale }) returning { root, update(s) } where s = seconds since the effect started.
 2. Flat shapes only, seeded with rng(seed), at most 60 shapes, every shape a pure function of s. Use ease functions from the engine.
 3. It must not cover the lower caption band with bright or dense shapes.
TEST ROWS: Test line. // [[a character id]] happy, fx:[[id]]
DONE WHEN: typecheck passes; stills at 3 times looked at; CATALOG updated; HANDOFF log line.
===== END CARD =====
```

## TYPE camera
```
ID: [[camera-word]]
MOTION (max 30 words): [[e.g. "slowly zoom in 12% toward the middle of the action"]]
AMOUNT: [[small number like 0.06 subtle, 0.15 strong]]
USED FOR: [[generic sentence]]
HOW TO BUILD: use src/engine/camera.ts (Camera, shake). Add the word as `cam:<id>` in the director (see docs/TASKS.md T8). Pure function of time. Never leave the camera moved after the row ends unless the word says so.
TEST ROWS: Test line. // [[a character id]] happy, cam:[[id]]
DONE WHEN: typecheck passes; 3 stills looked at; CATALOG updated; HANDOFF log line.
===== END CARD =====
```

## TYPE transition
```
ID: [[transition-name]]
LOOK (max 30 words): [[e.g. "a colored circle grows from the center and covers the screen, then shrinks away revealing the next place"]]
DURATION: [[0.4 to 1.2 seconds]]
HOW TO BUILD: overlay shapes in the engine, see docs/TASKS.md T9. Word `trans:<id>`. The place swap (`set:`) happens at the midpoint. Pure function of time.
TEST ROWS: Test line. // set:[[background id]], trans:[[id]]
DONE WHEN: typecheck passes; stills at 0%, 50%, 100% looked at; CATALOG updated; HANDOFF log line.
===== END CARD =====
```

## TYPE sound
```
ID: [[sound-name]]
DESCRIPTION (max 30 words, describe the sound in plain words): [[e.g. "a short rising two-note sparkle, like a magic chime"]]
LENGTH: [[0.1 to 2 seconds]]
HOW TO BUILD: add the name to SFX_NAMES and a recipe to RECIPES in src/engine/audio/sfx.ts (synthesized, deterministic, no audio files, 3 ms fade in and 10 ms fade out, peak below 0.9). Check with a node script that the samples are finite and not silent. You cannot listen: say so in the HANDOFF log and ask the human to listen.
TEST ROWS: Test line. // [[a character id]] happy, sfx:[[id]]
DONE WHEN: typecheck passes; sample check passes; CATALOG updated; HANDOFF log line.
===== END CARD =====
```

## TYPE stage (the cast and places available to scripts)
```
STAGE ID: stage
CHARACTERS: [[list of character ids]]
BACKGROUNDS: [[list of background ids with the moods needed]]
PROPS: [[list of prop ids]]
HOW TO BUILD: create or extend src/library/scenes/stage.ts: one scene with `makeDirector({ ...the characters })` as src/library/scenes/duo.ts does, the first background, all listed props available to the prop words, registered in scenes/index.ts. If registries exist (src/library/registry.ts) build it from them instead of hard-coding. Characters start off screen unless a row brings them in.
TEST ROWS: Test line. // set:[[background id]], [[character id]] enter-bounce happy
DONE WHEN: typecheck passes; the Studio lists the scene and the Direction words help shows all ids; CATALOG updated; HANDOFF log line.
===== END CARD =====
```

## STORY-LEAK CHECK (the story AI runs this on every card before printing)
For each card answer YES or NO. Any NO: rewrite the card.
 [ ] No story character name, nickname, title or job appears anywhere in the card.
 [ ] No plot, event, secret, twist, villain, hero, or feeling-caused-by-an-event appears.
 [ ] No episode number, no quote from the narration, no word "because".
 [ ] LOOK, MOTION and USED FOR describe only appearance, general movement and a generic use.
 [ ] The id is generic (species-number, or the thing's plain name).
 [ ] The fixed text is unchanged; only [[ ]] fields were filled; the brackets are gone.
 [ ] TEST ROWS use neutral words and only ids from the catalog or other cards.
Print: LEAK CHECK: PASSED (or the list of cards you fixed).

## Worked example (a prop; fill-in fields only shown here)
CARD ID: B-004  TYPE: prop | ID: jar | LOOK: tall rounded glass jar, lid, a label patch on the front, lower third filled with shiny round buttons | COLORS: glass light blue #b9e6f5, buttons warm yellow #ffd23f and coral #ff7a6e, lid brown #9a6a35 | SIZE: about 130 px tall | GRIP POINT: bottom center | MOTION: NONE | LABEL: YES | USED FOR: appears in several scenes as a small object beside a character.
