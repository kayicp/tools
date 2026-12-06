# TASKS (short board for builder Claudes; story-blind, see HANDOFF Rule Zero)

The long per-task notes, test rows, and the exact "contract" and "HOW TO ADD YOUR THING" live in docs/TASK_NOTES.md. Read it only for the task you touch.

## FREEZE (set in session 18, the human wants to start making videos)
The generic engine is feature-complete for a first series. Do NOT start new generic kits or features. Allowed work:
1. Fixes for things the human reports (the human's list: docs/HUMAN_TODO.md).
2. A BUILDER CARD from docs/cards/INDEX.md (story-free tasks written by the story pipeline). Every card starts with an EXISTENCE CHECK: build only what does not exist yet; otherwise register an alias.
3. LEAD tasks T2 (walk), T3 (hold/give/toss) and T10 (turn/peek/back) ONLY when a card or the human asks for that move.
Tasks marked ON DEMAND are built only when a card needs them.

## Rules
Pick ONE task or card, write your session name in CLAIMED first. DONE-WHEN for everything: `npm run typecheck` passes; you rendered stills and LOOKED at them (docs/VISUAL_QA.md) in the style of docs/STYLE_GUIDE.md; new things show up in the Studio "Direction words"; docs/CATALOG.md updated; one HANDOFF log line; nothing mentions any story. Ids are plain and generic. If a card contains a story name, plot, episode number or quote: STOP and tell the human.

## Board

| ID | Task | STATUS | Notes |
|---|---|---|---|
| T0 | Registries + words set/prop/fx/cam/trans | DONE, human-verified | |
| T1 | Look and fix | DONE (S7) | |
| T4 | Props kit (26) | DONE (S8) | needs human eyes |
| T5 | Backgrounds (8 x 3 moods) | DONE (S11, S12) | needs human eyes: `bg-sheet` |
| T6 | Characters: cat pig fox dog bear chick sheep frog mouse (+ bun, rat) with palettes | DONE except accessories and quirks | accessories ON DEMAND |
| T7 | Effects (20) | DONE (S11) | needs human eyes |
| T8 | Camera words | DONE (S10, S11) | needs human eyes |
| T9 | Transitions | DONE (S10, S11) | needs human eyes |
| T12 | Info-graphics (counter, bar-chart, gauge, meter, stack, arrows) | DONE (S17) | needs human eyes |
| T13 | Mouth follows voice loudness | DONE, needs a real voice clip | |
| T14 | 41 more sounds + 4 ambience beds | DONE and wired, NOT HEARD | human must listen: scene `sound-sheet` (register it in scenes/index.ts if it is missing) |
| T17 | Golden stills + speed (`npm run golden`) | DONE (S16) | speed on the t430 not measured |
| S14 | Scene `stage`: any character by script word | DONE (S14, S15) | needs human check |
| T2 | Walk / run / sneak | ON DEMAND (LEAD) | front-view waddle, design in TASK_NOTES |
| T3 | Hold / carry / give / toss / drop | ON DEMAND (LEAD) | hand anchors, design in TASK_NOTES |
| T10 | Head turn / peek / back view | ON DEMAND (LEAD) | |
| T11 | Crowd extras | ON DEMAND | |
| T15 | Procedural music | ON DEMAND | the human can use any music file instead |
| T16 | `@word` anchors | ON DEMAND | only `@word` is left (`+seconds` is done) |
| - | Accessories kit (hat, glasses, sunglasses, scarf, bow tie, crown, cape, backpack) | WIRED by S20, UNVERIFIED | no shell in S20: not typechecked, never rendered. Next Claude with a shell: typecheck, render `cast-accessories` + `stage`, LOOK, fix. Words: `pig+hat:red+glasses@right` |

## The story pipeline's cards
docs/cards/INDEX.md is the work list made by `npm run cards`. Card types: character, prop, background, move, effect, camera, transition, sound, stage. Do the `stage` card last. Set the card's status in INDEX.md (BUILT / SKIPPED-EXISTS) when done.
