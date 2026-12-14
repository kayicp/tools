# TASKS (short board for Claudes; see HANDOFF Rule Zero)

The long per-task notes, test rows, and the exact "contract" and "HOW TO ADD YOUR THING" live in docs/TASK_NOTES.md. Read it only for the task you touch.

## MODE: FINISH what exists, then BUILD WHAT THE HUMAN ASKS
The human wants to start making videos soon. So:
1. FINISH: do the finish list below (small, concrete jobs that make what exists solid and documented). Do not start NEW generic kits on your own.
2. ON REQUEST: new characters, scenes, props, moves, effects, sounds and abilities (walking, holding, turning...) are built when the human asks for them in chat. Steps: docs/HOW_TO_ADD.md. Check docs/CATALOG.md first so nothing is built twice. Abilities may change critter.ts and director.ts, but every old script must keep working (use `npm run golden` stills before and after).
3. FIXES: whatever the human reports (docs/HUMAN_TODO.md part A).
4. EXCEPTION: the human unfroze T2 (walking, DONE) and T3 (hold/give/toss/drop, NOT built). T3 is built only by a Claude with a shell that can render and look, and only if the human says so (see HANDOFF "FREEZE" and "NEXT FOR A CLAUDE WITH A SHELL").

## Rules
Pick ONE job, write your session name in CLAIMED first. DONE-WHEN for everything: `npm run typecheck` passes; you rendered stills and LOOKED at them (docs/VISUAL_QA.md) in the style of docs/STYLE_GUIDE.md; new things show up in the Studio "Direction words"; docs/CATALOG.md updated; one HANDOFF log line; nothing mentions any story. Ids are plain and generic.

## FINISH LIST (take one; write your session in CLAIMED)

| ID | Job and how to finish it | CLAIMED | STATUS |
|---|---|---|---|
| F1 | Run `npm run typecheck` (and `npm run lint` if it works). Fix every error. Record the result in the HANDOFF log. | | DONE (S32: typecheck 0 errors; lint 7 non-blocking, see KNOWN LIMITS. S34: typecheck passes again on GitHub 4d547f9 plus S33's disk-only exporter.ts line) |
| F2 | (removed in S36 with the story tooling) | | REMOVED |
| F3 | (removed in S36 with the card templates; the verified build steps now live in docs/HOW_TO_ADD.md) | | REMOVED |
| F4 | Make docs/CATALOG.md exactly match the code: every character with palettes, accessories and colors, props, backgrounds with moods, moves (incl. walk/run/sneak), faces, effects, camera, transitions, sounds, ambience, info-graphics, the `stage` words (`name:palette+accessory@slot`), and an "Aliases" section (even if empty). Concise. Keep it under about 6 KB. | | DONE (S31, by reading code, no shell: every list re-checked and matches: 11 characters + palettes, 20 effects, 8 cameras, 7 transitions, 15 moves, 26+7 props, 63 sounds (22+41), 8 backgrounds; file cut from about 8 KB to about 5 KB. Not re-read: the 4 ambience bed names, accessory color list, face list) |
| F5 | Write docs/MAKE_A_VIDEO.md for the human: step by step in the Studio using the REAL button labels (read src/studio/*.ts): paste script rows, ONE voice clip per row (name files 01, 02...), add several clips at once, music, safe-zone overlay and audit, export, cover PNG, what to do when AAC/H.264 is missing. Plain words, short. | | DONE (S29: docs/MAKE_A_VIDEO.md, written from the Studio source; nobody has followed it in a browser yet) |
| F6 | 50-second stress test: make a 10-row script on scene `stage` totalling about 50 s (use generated tone clips if no voice), export on this machine, report time, memory and any crash in the HANDOFF log. Fix crashes. (Cancel button + ETA were BUILT in S32 and polished in S33: exporter.ts `signal`, studio/main.ts `Cancel export`. Typechecked in S34; NOT tried in a browser: do that first, see the S33 log line. The 50 s stress test is still not done.) | | PARTLY (S32/S33: cancel + ETA written, untested; stress test open) |
| F7 | Safe-zone audit: confirm characters, props, counters, charts and accessories are flagged `important` so the audit sees them, that the audit button reports the caption band as off-limits, and that the exported video never contains the overlay. Fix gaps. (S30, by reading code, no shell: props were not `important`; one line fixed in director.ts, UNTESTED, see HANDOFF log. S31 read exporter.ts: it draws only `top` (captions), never the overlay: OK. Still to do with a shell: `npm run typecheck`, audit on props at several sizes/slots, the caption-band positive control HUMAN_TODO 3c.) | | PARTLY (S31) |
| F8 | Ability readiness: write a short "how to add an ability safely" in docs/TASK_NOTES.md: take golden stills before (`npm run golden`), change, take after, compare; list which files an ability may touch; the existing design notes for T3 (hold/give/toss/drop), T10 (turn/peek/back), T11 (crowd). Check the notes still match the code (walk exists now, S26). | | DONE (S30: section "How to add an ability safely" in docs/TASK_NOTES.md; T3 anchors in critter.ts not verified) |
| F9 | Trim: docs/HANDOFF.md under 100 lines (move old text to docs/HISTORY.md), ENGINE.md accurate, no stale mentions of `fx.ts` or other files that do not exist. | | DONE (S30: HANDOFF.md cut from about 33 KB to about 9 KB; the old file is kept whole as docs/HISTORY_HANDOFF_FULL.md; ENGINE.md fixed in S29) |

## Board of built things (for reference)

| ID | Task | STATUS | Notes |
|---|---|---|---|
| T0 | Registries + words set/prop/fx/cam/trans | DONE, human-verified | |
| T1 | Look and fix | DONE (S7) | |
| T4 | Props kit (26) | DONE (S8) | needs human eyes |
| T5 | Backgrounds (8 x 3 moods) | DONE (S11, S12) | needs human eyes: `bg-sheet` |
| T6 | Characters: cat pig fox dog bear chick sheep frog mouse (+ bun, rat) with palettes | DONE | accessories: last row |
| T7 | Effects (20) | DONE (S11) | needs human eyes |
| T8 | Camera words | DONE (S10, S11) | needs human eyes |
| T9 | Transitions | DONE (S10, S11) | needs human eyes |
| T12 | Info-graphics (counter, bar-chart, gauge, meter, stack, arrows) | DONE (S17) | needs human eyes |
| T13 | Mouth follows voice loudness | DONE, needs a real voice clip | |
| T14 | 41 more sounds + 4 ambience beds | DONE and wired, NOT HEARD | human must listen: scene `sound-sheet` |
| T17 | Golden stills + speed (`npm run golden`) | DONE (S16) | speed on the t430 not measured |
| S14 | Scene `stage`: any character by script word | DONE (S14, S15) | needs human check |
| T2 | Walk / run / sneak | DONE (S26) | `walk:<slot>` `run:<slot>` `sneak:<slot>`; needs human eyes |
| - | Accessories (hat, glasses, sunglasses, scarf, bow tie, crown, cape, backpack) | DONE (S20, S21) | scene `cast-accessories`; words `pig+hat:red+glasses@right` |

## CREATOR (asked for by the human in S41; spec: docs/CREATOR.md; all NOT built; need a Claude WITH a shell that can render and LOOK)
Goal: the human pastes a text block (or uses pet-game style controls) and the Studio CREATES characters, props and places; script rows then animate them (scene `stage`). Do the slices IN ORDER, one per session. DONE-WHEN for each: the usual list above, plus `npm run golden` shows NO change to old scripts, plus the test rows in docs/CREATOR.md for that slice.

| ID | Slice | CLAIMED | STATUS |
|---|---|---|---|
| C0 | Plumbing and recolor: `CHARACTER id = species key:value...` lines, runtime registry, Studio `Create` panel (text box, Apply, warnings, saved in IndexedDB), colors (body belly inner nose, outfit), `size`, accessories with hex colors. Needs the 11 species to accept color overrides (CREATOR.md C0). | | DONE (S45: verified by running; all 11 species recolor; golden 120 same; the Studio panel tested in a headless browser) |
| C1 | Shape kits: ears, tail, muzzle, head size, eye size and gap, as `key:value` words. | S52 (Claude A) | PARTLY (S52: BUILT in characters/parts.ts + critter.ts + create/character.ts: ear (14 words), tail (9), teeth, whiskers, pupil, eye-style, lashes, head, eye-size, eye-gap, eye-y, mouth-y, ear-size, ear-gap, tail-size, sleepy, blush, cheeks, eyes. Looked at: bun, rat, mouse with all 9 faces on the human's test looks, 8 other species with kit words. NOT BUILT: muzzle, horns, wings, tuft, tail lizard/fish/spiky/lightning. Typecheck passes, lint clean, golden 120 same. NOT run on the t430 and NOT seen by the human.) |
| C2 | Patterns (spots, stripes, patches, socks, mask), outfits, new accessories. | | OPEN |
| C3 | The pet-game UI: live preview, tabs, swatches, sliders, randomize, save, gallery, two-way with the text. | | OPEN |
| C4 | Places (recolor per mood) and props (recolor, label, small shape-built props). | | OPEN |
| C5 | Help, catalog, export/import file, MAKE_A_VIDEO update; custom things listed in "Direction words". | | OPEN |

### CREATOR V2 (S44, human request: richer parts, more things made by pasted text, less waiting for builders). Spec: docs/CREATOR_V2.md. Two builders can work at once: A = characters, B = everything else. File ownership and order are in that file. New rows:
| ID | Slice | CLAIMED | STATUS |
|---|---|---|---|
| C0b | Split custom.ts into src/library/create/ (index routes lines, character.ts = today's code). "Create words" help box generated from code. No behavior change. First builder to start does it and logs SPLIT DONE. | S46 (Claude B) | DONE (S46: code in src/library/create/ index.ts + character.ts + shared.ts; "Create words" box in the Studio; typecheck, lint, golden 120 same, old-vs-new parser identical on 14 texts; custom.ts left as a one-line re-export, delete when convenient) |
| C1+ | (A) shape kits and numbers, then C2 patterns and equippables by slot (eyes, head, top, bottom, feet, neck, hands, back, face, waist). | | OPEN |
| C4a, C4b | (B) PROP composer (recolor, label, shapes), PLACE composer (mood colors, add: pieces). | S53 (Claude B): C4a only (S48 saved nothing) | OPEN |
| C6, C7 | (B) FX emitter line, SOUND layer line; MOVE keyframe line. | | OPEN |
| RQ | (B) Request books from the outside story tool: cards with TYPE, ID, PRIORITY, LOOK, MOTION, SCRIPT WORDS, FALLBACK. MUST first. Character-part cards go to A. | | OPEN |
| T3 | hold / carry / give / toss / drop: B, only after A logs C1 done (touches critter.ts). | | OPEN |

## Abilities still to be built ON REQUEST (when the human asks)
T3 hold / carry / give / toss / drop (hand anchors). T10 head turn / peek / back view. T11 crowd extras. T15 procedural music (the human can use any music file instead). T16 `@word` anchors (`+seconds` already exists). New faces, riding, sitting, objects with moving parts.
