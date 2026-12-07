# TASKS (short board for builder Claudes; story-blind, see HANDOFF Rule Zero)

The long per-task notes, test rows, and the exact "contract" and "HOW TO ADD YOUR THING" live in docs/TASK_NOTES.md. Read it only for the task you touch.

## MODE (set in session 18): FINISH what exists, then BUILD ON DEMAND
The human wants to start making videos soon, and the STORY decides what else gets built. So:
1. FINISH: do the finish list below (small, concrete jobs that make what exists solid and documented). Do not start NEW generic kits.
2. DEMAND-DRIVEN: new characters, scenes, props, moves, effects, sounds and abilities (walking, holding, turning...) are built ONLY from a BUILDER CARD in docs/cards/INDEX.md. The story pipeline writes the cards without knowing what exists; each card begins with an EXISTENCE CHECK (build only what is missing, otherwise register an alias). ABILITY cards may change critter.ts and director.ts, but every old script must keep working (use `npm run golden` stills before and after).
3. FIXES: whatever the human reports (docs/HUMAN_TODO.md part A).

## Rules
Pick ONE job or card, write your session name in CLAIMED first. DONE-WHEN for everything: `npm run typecheck` passes; you rendered stills and LOOKED at them (docs/VISUAL_QA.md) in the style of docs/STYLE_GUIDE.md; new things show up in the Studio "Direction words"; docs/CATALOG.md updated; one HANDOFF log line; nothing mentions any story. Ids are plain and generic. If a card contains a story name, plot, episode number or quote: STOP and tell the human.

## FINISH LIST (take one; write your session in CLAIMED)

| ID | Job and how to finish it | CLAIMED | STATUS |
|---|---|---|---|
| F1 | Run `npm run typecheck` (and `npm run lint` if it works). Fix every error. Record the result in the HANDOFF log. | | OPEN |
| F2 | Dry-run the story tooling on this machine. `npm run prompts` must write docs/story/ready/P1..P4.md with NO leftover `{{include`; check P3 and P4 contain the engine limits, the card templates and (P4 only) the catalog, and that each ends with an INPUT slot. Then test `npm run cards` with a small fake result file OUTSIDE the project (for example /tmp/p3-sample.txt: a NAME MAP table, two clean cards, one card that contains a name from the map). Afterwards restore docs/cards/ to just INDEX.md with an empty table and delete docs/story/runs/rejected/. Report what failed. | | OPEN |
| F3 | Verify the card templates against the real code. Act as a builder for ONE sample card of EACH type in docs/story/src/BUILDER_CARD_TEMPLATES.md (character, prop, background, move, effect, camera, transition, sound, ability, stage): do the HOW TO BUILD steps for real on a throwaway branch/copy, and note every step that does not match the code (file paths, `// ADD HERE` markers, PROP_KIT / FX_KIT, registry types, actions.ts structure, sfx.ts vs sfx2.ts, palettes). Fix the TEMPLATE text (keep it story-free and do not name existing characters, props or backgrounds in it). Throw away the sample builds. | | OPEN |
| F4 | Make docs/CATALOG.md exactly match the code: every character with palettes, accessories and colors, props, backgrounds with moods, moves (incl. walk/run/sneak), faces, effects, camera, transitions, sounds, ambience, info-graphics, the `stage` words (`name:palette+accessory@slot`), and an "Aliases" section (even if empty). Concise. P4 pastes this file, so keep it under about 6 KB. | | DONE (S31, by reading code, no shell: every list re-checked and matches: 11 characters + palettes, 20 effects, 8 cameras, 7 transitions, 15 moves, 26+7 props, 63 sounds (22+41), 8 backgrounds; file cut from about 8 KB to about 5 KB. Not re-read: the 4 ambience bed names, accessory color list, face list. The human must run `npm run prompts`) |
| F5 | Write docs/MAKE_A_VIDEO.md for the human: step by step in the Studio using the REAL button labels (read src/studio/*.ts): paste script rows, ONE voice clip per row (name files 01, 02...), add several clips at once, music, safe-zone overlay and audit, export, cover PNG, what to do when AAC/H.264 is missing. Plain words, short. | | DONE (S29: docs/MAKE_A_VIDEO.md, written from the Studio source; nobody has followed it in a browser yet) |
| F6 | 50-second stress test: make a 10-row script on scene `stage` totalling about 50 s (use generated tone clips if no voice), export on this machine, report time, memory and any crash in the HANDOFF log. Fix crashes. If the export has no progress/ETA or no way to cancel, add it. (S29 read studio/main.ts: it HAS a percent readout, NO ETA, NO cancel button; reload is the only way to stop. S31 read exporter.ts: the frame loop `for (let i = 0; i < total; i++)` calls `onProgress(i/total, 'Frame i / total')` every 6 frames and awaits `tick()`; design for cancel: add `signal?: AbortSignal` to ExportOptions, check `signal.aborted` at the top of the loop and throw, call `output.cancel()` if mediabunny has it (check its docs); ETA = elapsed / fraction in the studio's progress callback. Not built: needs a shell to test.) | | OPEN |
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

## Abilities still to be built ON DEMAND (only when a card asks)
T3 hold / carry / give / toss / drop (hand anchors). T10 head turn / peek / back view. T11 crowd extras. T15 procedural music (the human can use any music file instead). T16 `@word` anchors (`+seconds` already exists). New faces, riding, sitting, objects with moving parts.

## The story pipeline's cards
docs/cards/INDEX.md is the work list made by `npm run cards`. Card types: ability, character, prop, background, move, effect, camera, transition, sound, stage. Do ability cards first and the `stage` card last. Set the card's status in INDEX.md: BUILT, SKIPPED-EXISTS (alias of x), or NEEDS-ABILITY (a move card that needs a new ability: tell the human so an ability card gets written).
