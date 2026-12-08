BUILDER CARD TEMPLATES

A BUILDER CARD is a task for a Claude who builds things in the motion engine. That Claude must NEVER learn the story. So a card is complete by itself and contains NO story: no character names, no plot, no episode numbers, no quotes, no "because". You (the story AI) do NOT know what the engine already has, and you must not try to guess. Ask for everything the story needs. The builder Claude checks what exists and builds only what is missing.
You fill ONLY the fields in [[double brackets]]. Everything else is fixed text: copy it EXACTLY, do not shorten, do not reword.

RULES FOR FILLING A CARD
1. IDs are generic: lowercase letters, digits, hyphens. Characters: `species-number` (pig-1, fox-2, rabbit-1). Props, backgrounds, moves: what the thing plainly is (jar, night-market, juggle). NEVER story names, nicknames, titles, or jobs from the story. The human keeps the NAME MAP (story name = asset id).
2. LOOK: max 40 words. Concrete shapes and colors. Say what it looks like, never what it means in the story.
3. MOTION: max 30 words. How it moves in general ("slow and heavy, wobbles when it lands"). Never an event ("jumps when it hears the news").
4. USED FOR: write only a GENERIC use ("appears in several scenes as a small object beside a character"). Never the plot reason.
5. No sentence may contain: a story name, "episode", "chapter", "cliffhanger", "villain", "hero", "secret", "twist", a quote from the narration, or "because".
6. Write one card per needed item, even if you suspect it exists. Do not skip an item because you think the engine has it. Never invent facts about what the engine has.
7. TEST ROWS use neutral words ("Test line.") and only ids from other cards.
8. After the cards, run the STORY-LEAK CHECK (at the bottom) on every card and print "LEAK CHECK: PASSED" or fix the card.

SHARED HEADER (put at the top of EVERY card, verbatim)
===== BUILDER CARD =====
CARD ID: [[B-001, B-002, ...]]     TYPE: [[ability | character | prop | background | move | effect | camera | transition | sound | stage]]
PROJECT: /home/t430/Projects/tools/frontend  (TypeScript, Canvas2D; `npm run studio` to look, `npm run typecheck` to check)
READ FIRST (in this order, nothing else): docs/HANDOFF.md, docs/STYLE_GUIDE.md, ENGINE.md, docs/CATALOG.md. Do NOT read docs/story/ or docs/legacy/.
RULE ZERO: you do not know any story and you must not ask for one. This card is complete. If something is unclear, make the most generic sensible choice and note it in the HANDOFF log.
STEP 0, EXISTENCE CHECK (do this BEFORE building anything):
 a) Read docs/CATALOG.md and look at the files under src/library/ (characters/, props/, backgrounds/, registry.ts, actions.ts, effects.ts, cameras.ts, transitions.ts, accessories.ts) and src/engine/audio/ (sfx.ts, sfx2.ts).
 b) The item ALREADY EXISTS if there is an item of the same TYPE that is the same kind of thing. character: same species AND same main body-color family AND same outfit/accessory idea. prop: same object. background: same kind of place. move: same body action. effect, camera, transition, sound: same described behavior. Differences only in size, small color shifts or tiny details do NOT make it new.
 c) If it exists: do NOT build. Make this card's ID work as a word in the Studio script by registering the existing thing under the card's ID with ONE alias line, exactly as docs/TASK_NOTES.md "Aliases" says for this TYPE. Add one line under "Aliases" in docs/CATALOG.md: `CARD-ID = existing-id`. In docs/cards/INDEX.md set this card's status to SKIPPED-EXISTS (alias of existing-id). Add one HANDOFF log line. Stop.
 d) If something CLOSE exists (same kind, different color or accessory): extend it with a variant or palette option instead of copying files, register the card's ID as that variant, and set the status to BUILT (variant of existing-id).
 e) If nothing matches: build it with the steps below.
LOOK RULES: flat colors, 3 tones per volume (dark silhouette, inset base, small light patch), hand-cut lumpy shapes, NO outlines, NO gradients, NO blur. Use `vol()` and `tones()` from src/library/style.ts and `organic()` from the engine.
CODE RULES: a frame is a pure function of time t (no Math.random, use rng(seed); no state between frames). Design space 1080x1920. Keep important things above y=1000 (captions live below). Register new things with ONE line at the `// ADD HERE` marker of the right list in src/library/registry.ts (exceptions, said in the type's steps: props, moves, sounds). Do not edit director.ts or critter.ts unless this card's TYPE is ability. Do not touch the ICP template files (App.tsx, vite.config.ts, backend).
WHEN DONE: set this card's status in docs/cards/INDEX.md (BUILT / SKIPPED-EXISTS), update docs/CATALOG.md, add one HANDOFF log line, run `npm run typecheck`.

TYPE character
ID: [[species-number]]            SPECIES: [[cat | pig | fox | dog | bear | frog | mouse | chick | sheep | rabbit | rat | other animal]]
LOOK (max 40 words): [[...]]
COLORS: [[body base color, inner-ear/belly color, one outfit or accent color: each as a color name and a hex]]
SIZE: [[small | normal | big]] (small = x0.85, normal = x1, big = x1.2 of the standard rig)
MOTION STYLE (max 30 words): [[...]]
ACCESSORY OR OUTFIT: [[one item or NONE]]
USED FOR: [[generic sentence]]
HOW TO BUILD (only if STEP 0 says it does not exist):
 1. Copy the most similar existing file in src/library/characters/ as a starting point. The shared rig is src/library/characters/critter.ts: do NOT change it (if you need a rig change, write it in the HANDOFF log as a request).
 2. Write src/library/characters/<id>.ts exporting make<PascalId>(opts: { seed?: number; palette?: string } = {}): Character, built with makeCritter({ id, look, head, eyeY, mouthY, earX, earY, earBase, baseLid, tailPos, tailWiggle, makeEar, makeTail, makeMuzzle, makeOutfit }).
 3. Every volume uses vol() with tones(). Use a different seed for each shape. SIZE: the rig has no size option and the stage draws every character at the same scale, so for small or big multiply the shape numbers in your file (head, ears, eye and mouth positions) by 0.85 or 1.2. If ACCESSORY OR OUTFIT is already in the accessory list (docs/CATALOG.md), do not draw it: put it on in make with dressUp (docs/TASK_NOTES.md "Aliases").
 4. Register it at the characters `// ADD HERE` marker: `{ id: '<id>', palettes: [...], make: (o) => make<PascalId>(o) }`, so the Studio direction box accepts the id.
 5. All 9 faces (neutral happy laughing sad shocked angry smug scared thinking) must read clearly. Render a contact sheet (docs/VISUAL_QA.md) and look at it next to an existing character.
TEST ROWS (paste in the Studio script): Test line. // [[id]] happy talk wave   |   Test line. // [[id]] sad   |   Test line. // [[id]] angry hop
DONE WHEN: typecheck passes; 9-face contact sheet looked at; docs/STYLE_GUIDE.md checklist ticked; CATALOG, INDEX and HANDOFF updated.
===== END CARD =====

TYPE prop
ID: [[object-name]]
LOOK (max 40 words): [[...]]
COLORS: [[2 or 3 colors, each a name and a hex]]
SIZE: [[about 100-160 px across, or give a px number]]
GRIP POINT: [[where a hand holds it, e.g. "bottom center" or "center"]]
MOTION (max 30 words): [[idle motion if any, else NONE]]
LABEL: [[YES (short text, max 3 words or a number) or NO]]
USED FOR: [[generic sentence]]
HOW TO BUILD (only if STEP 0 says it does not exist):
 1. File src/library/props/<id>.ts exporting a `PropDef` made with `prop('<id>', (seed, label) => ({ parts, grip }))` from src/library/props/kit.ts (it also has cut, cutPath, slab, patch, tube for non-round shapes). `grip` = the GRIP POINT, in px from the center.
 2. Centered on (0,0). Every volume via vol()/tones(). If LABEL is YES, draw `label` with `text()` from the engine, the way the labeled props in things.ts and money.ts do; keep a default text.
 3. Add it to the PROP_KIT list in src/library/props/index.ts (an import line and one list entry; props have no marker in registry.ts).
 4. Render it at scale 1 and at 25% size; it must still read at phone size.
TEST ROWS: Test line. // prop:[[id]]@center pop   |   Test line. // prop:[[id]] bounce
DONE WHEN: typecheck passes; stills looked at; style checklist ticked; CATALOG, INDEX and HANDOFF updated.
===== END CARD =====

TYPE background
ID: [[place-name]]
LOOK (max 40 words): [[the 3 biggest shapes and what they are]]
PALETTES: [[day colors; sunset colors; night colors: 4 named colors each]]
AMBIENT MOTION (max 30 words): [[e.g. "clouds drift, flags wave"]]
QUIET ZONE: the lower 45% of the screen (y > 1050) must be plain ground or floor: no detail, no high contrast.
USED FOR: [[generic sentence]]
HOW TO BUILD (only if STEP 0 says it does not exist):
 1. File src/library/backgrounds/<id>.ts exporting a `BackgroundDef` (types in src/library/registry.ts): make(o?: { mood?, seed? }) returns a Component { root, update?(t) }. Copy the structure of an existing background file.
 2. Fills the full 1080x1920 frame. Flat colors only, three tones per big shape, lumpy edges. Mood changes colors only (same shapes); list the real moods in `moods`.
 3. Register at the backgrounds `// ADD HERE` marker.
TEST ROWS: Test line. // set:[[id]]   |   Test line. // set:[[id]]:night
DONE WHEN: typecheck passes; one still per mood looked at; lower 45% is quiet; CATALOG, INDEX and HANDOFF updated.
===== END CARD =====

TYPE move
ID: [[move-name]]                 APPLIES TO: [[all characters]]
MOTION (max 40 words, body parts and timing, no story): [[...]]
DURATION: [[seconds, 0.4 to 2.5]]
SOUND: [[a short sound idea in plain words, or NONE]]
USED FOR: [[generic sentence]]
HOW TO BUILD (only if STEP 0 says it does not exist):
 0. If the move cannot be made with the existing pose fields (hop, squash, lean, arm angles, offsets, face hints), STOP: set this card's status to NEEDS-ABILITY in docs/cards/INDEX.md and add one HANDOFF line naming the missing ability. Do not change critter.ts for a move card.
 1. Add a new key to the ACTIONS list in src/library/actions.ts following the existing ones: `'<id>': { dur, pose: (p, c) => ({ state: {...}, dx, dy, rot }), sfx: [{ at, name }], face }` where p = seconds since the move started (0 to dur) and state holds the rig fields (hop, squash, lean, arm angles, face hints). sfx and face are optional.
 2. It must be finite and smooth over its whole duration, start and end at the neutral pose, keep `hop` at 230 or less (the head must stay below the TikTok top bar) and never push the character outside x 60..1020.
 3. It must work for every character that exists (check at least two different ones).
TEST ROWS: Test line. // [[a character id]] [[id]]   |   Test line. // [[a character id]] happy [[id]], sfx:pop
DONE WHEN: typecheck passes; 4 stills at 0%, 33%, 66%, 100% of the move looked at; CATALOG, INDEX and HANDOFF updated. The Studio "Direction words" help lists it automatically.
===== END CARD =====

TYPE effect
ID: [[effect-name]]
LOOK (max 40 words): [[shapes, colors, how many, where they go]]
DURATION: [[0.5 to 3 seconds]]
AREA: [[local (around a character) | screen (covers the whole picture)]]
USED FOR: [[generic sentence]]
HOW TO BUILD (only if STEP 0 says it does not exist):
 1. Make an `FxDef` (types in src/library/registry.ts) as a new entry of the FX_KIT list in src/library/effects.ts, using its `local(id, dur, build)` or `screen(id, dur, build)` helper like the other entries. make({ seed, scale }) returns { root, update(s) } where s = seconds since the effect started.
 2. Flat shapes only, seeded with rng(seed), at most about 80 shapes (old laptop), every shape a pure function of s.
 3. It must not cover the lower caption band with bright or dense shapes.
TEST ROWS: Test line. // [[a character id]] happy, fx:[[id]]
DONE WHEN: typecheck passes; stills at 3 times looked at; CATALOG, INDEX and HANDOFF updated.
===== END CARD =====

TYPE camera
ID: [[camera-word]]
MOTION (max 30 words): [[e.g. "slowly zoom in 12% toward the middle of the action"]]
AMOUNT: [[small number like 0.06 subtle, 0.15 strong]]
USED FOR: [[generic sentence]]
HOW TO BUILD (only if STEP 0 says it does not exist): add a `CamDef` to the CAM_MOVES list in src/library/cameras.ts (types in registry.ts; contract in docs/TASK_NOTES.md "HOW TO ADD YOUR THING"). pose(s, from, o) is a pure function of time; for s >= dur it returns the pose the camera STAYS in: return `from` unless the word means a lasting move (like a zoom-in).
TEST ROWS: Test line. // [[a character id]] happy, cam:[[id]]
DONE WHEN: typecheck passes; 3 stills looked at; CATALOG, INDEX and HANDOFF updated.
===== END CARD =====

TYPE transition
ID: [[transition-name]]
LOOK (max 30 words): [[e.g. "a colored circle grows from the center and covers the screen, then shrinks away"]]
DURATION: [[0.4 to 1.2 seconds]]
HOW TO BUILD (only if STEP 0 says it does not exist): add a `TransDef` to the TRANS_KIT list in src/library/transitions.ts (types in registry.ts; contract in docs/TASK_NOTES.md). Its `def()` helper uses the shared duration; for another DURATION write `{ id, dur, make }` yourself. Pure function of time. The place swap (`set:`) happens at the midpoint.
TEST ROWS: Test line. // set:[[a background id]], trans:[[id]]
DONE WHEN: typecheck passes; stills at 0%, 50%, 100% looked at; CATALOG, INDEX and HANDOFF updated.
===== END CARD =====

TYPE sound
ID: [[sound-name]]
DESCRIPTION (max 30 words, describe the sound in plain words): [[e.g. "a short rising two-note sparkle, like a magic chime"]]
LENGTH: [[0.1 to 2 seconds]]
HOW TO BUILD (only if STEP 0 says it does not exist): add the name to SFX2_NAMES and a recipe to RECIPES2 in src/engine/audio/sfx2.ts (SFX_NAMES in sfx.ts is built from the two lists; do not edit it). Synthesized, deterministic, no audio files; build it with `P(peak, (r) => render(r, seconds, (t) => ...))` like the others (render fades 3 ms in and 10 ms out; keep peak below 0.9). Check with a node script (bundle it with esbuild) that synthSfx('<id>', 48000) is finite and not silent. You cannot listen: say so in the HANDOFF log and ask the human to listen.
TEST ROWS: Test line. // [[a character id]] happy, sfx:[[id]]
DONE WHEN: typecheck passes; sample check passes; CATALOG, INDEX and HANDOFF updated.
===== END CARD =====

TYPE ability (a NEW capability of the engine itself: it changes the engine, so ask for it rarely; the story gets at most 3)
ID: [[ability-name]]            EXAMPLES: walk, carry-object, turn-around, crowd, sit-on-object, ride, new-face
WHAT THE VIEWER SEES (max 50 words, general, no story): [[...]]
WHERE IT IS USED: [[generic sentence, e.g. "a character crosses the stage from one side to the other, several times in a series"]]
SCRIPT WORDS IT SHOULD ADD (the words a script row will use): [[e.g. walk:right, hold:jar]]
HOW TO BUILD (only if STEP 0 says no existing ability covers it):
 1. Read the design notes of the matching LEAD task in docs/TASK_NOTES.md (T2 walk, T3 hold/give/toss/drop, T10 turn/peek/back, T11 crowd) if there is one, and follow them.
 2. For this card you MAY change src/library/characters/critter.ts (the shared rig) and src/library/director.ts, but every old script must keep working exactly as before: render the old stills before and after (`npm run golden`, docs/VISUAL_QA.md) and compare them. Read docs/TASK_NOTES.md "How to add an ability safely".
 3. The new words must appear in the Studio "Direction words" help automatically. A frame stays a pure function of time.
 4. Test with at least two different existing species.
TEST ROWS: Test line. // [[a character id]] [[one of the new words]]
DONE WHEN: typecheck passes; before/after stills of the old behavior are identical; stills of the new ability looked at; CATALOG, INDEX and HANDOFF updated. Do ability cards BEFORE the move and stage cards that use them.
===== END CARD =====

TYPE stage (the cast and places the scripts will use; write ONE of these)
STAGE ID: stage
CHARACTERS: [[list of ALL character ids the series uses]]
BACKGROUNDS: [[list of background ids with the moods needed]]
PROPS: [[list of prop ids]]
HOW TO BUILD: nothing to draw. The Studio scene `stage` builds any registered character the first time a script row names it. Check that EVERY listed character id is in CHARACTERS, every background id in BACKGROUNDS and every prop id in PROPS (src/library/registry.ts), and that each mood listed is in that background's `moods`. Fix any missing registration. Then paste the TEST ROWS into the Studio scene `stage`; none may produce a warning. Do this card LAST, after the other cards are BUILT or SKIPPED-EXISTS.
TEST ROWS: Test line. // set:[[background id]], [[character id]] enter-bounce happy
DONE WHEN: typecheck passes; the Studio lists the scene and its "Direction words" help shows every id above; CATALOG, INDEX and HANDOFF updated.
===== END CARD =====

STORY-LEAK CHECK (run on every card before printing; any NO means rewrite the card)
 [ ] No story character name, nickname, title or job appears anywhere in the card.
 [ ] No plot, event, secret, twist, villain, hero, or feeling-caused-by-an-event appears.
 [ ] No episode number, no quote from the narration, no word "because".
 [ ] LOOK, MOTION and USED FOR describe only appearance, general movement and a generic use.
 [ ] The id is generic (species-number, or the thing's plain name).
 [ ] The fixed text is unchanged; only [[ ]] fields were filled; the double brackets are gone.
 [ ] TEST ROWS use neutral words and only ids from the cards.
Print: LEAK CHECK: PASSED (or the list of cards you fixed).

WORKED EXAMPLE (a prop; only the filled fields are shown)
CARD ID: B-004 | TYPE: prop | ID: jar | LOOK: tall rounded glass jar with a lid and a label patch, lower third filled with shiny round buttons | COLORS: glass light blue #b9e6f5, buttons warm yellow #ffd23f and coral #ff7a6e, lid brown #9a6a35 | SIZE: about 130 px tall | GRIP POINT: bottom center | MOTION: NONE | LABEL: YES | USED FOR: appears in several scenes as a small object beside a character.
