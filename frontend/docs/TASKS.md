# TASKS: board for builder Claudes (story-blind, see HANDOFF Rule Zero)

How to use: pick ONE OPEN task, put your session name in CLAIMED, build, then set STATUS. Do not take a task another session has claimed. LEAD tasks belong to the lead Claude (the one working with the human on the core rig and the pipeline); take them only if the lead says so in CLAIMED.
BUILDER CARDS: the human may also hand you a card written by the story pipeline (it starts with `===== BUILDER CARD =====`). A card is a task like these: same rules, same done-when. It is story-free by construction. If a card contains a story name, plot, episode number or quote, STOP and tell the human to have it rewritten generically; do not guess the story. Card types: character, prop, background, move, effect, camera, transition, sound, stage. The card says exactly which files to copy and which interface to implement.
Common DONE-WHEN for every task: (1) `npm run typecheck` passes; (2) you rendered stills and LOOKED at them (docs/VISUAL_QA.md) and they follow docs/STYLE_GUIDE.md; (3) new things appear in the Studio "Direction words" help automatically; (4) docs/CATALOG.md updated (BUILT); (5) one line added to the HANDOFF log; (6) nothing in your code or test text refers to any story.
Names: use plain generic ids (pig, jar, night). Never story names.

## Board

| ID | Task | Size | Lane | Depends | STATUS | CLAIMED |
|---|---|---|---|---|---|---|
| T0 | Registries + director words for set / prop / fx / cam / trans | M | LEAD | none | DONE (human ran typecheck and the 4-row Studio test: result as expected, 2026-12-05). Prop size/ground guesses accepted as they are. | S9 lead, continued by S10 (2026-12-05) |
| T1 | LOOK and FIX: render everything now, fix ugly poses and the new rim | S | open | none | DONE by S7, but the human must run `npm run typecheck` once (S7 had no shell on the human's machine; the same code typechecked in a sandbox copy). See "T1 notes" below. | S7 (2026-12-04) |
| T2 | Walk and run (front-view waddle) | M | LEAD | T0 | OPEN | |
| T3 | Hold, carry, give, toss, drop objects (hand anchors) | L | LEAD | T0, T4 | OPEN | |
| T4 | Props kit (25 generic props) | M | open | contract below | DONE by S8, needs the human's `npm run typecheck` (see "T4 notes") | S8 (2026-12-05), took over from S7 |
| T5 | Backgrounds kit (day / sunset / night variants) | L | open | contract below | IN PROGRESS: files in `library/backgrounds/` | S11 (2026-12-06) |
| T6 | More characters (cat pig fox dog bear frog mouse chick sheep) + palette variants + accessories | L | open | none | OPEN | |
| T7 | Effects kit (flat particles) | M | open | contract below | BUILT (20 effects), needs human check (see "T7 notes") | S11 (2026-12-06) |
| T8 | Camera words (push, pull, pan, shake, punch, follow) | S | open | T0 | CHECKED in sandbox by S11, needs human check (see "T7 notes") | S10 (2026-12-05) |
| T9 | Transitions (fade, wipe, iris, pop-circle, slide) | M | open | T0 | CHECKED in sandbox by S11, needs human check (see "T7 notes") | S10 (2026-12-05) |
| T10 | Turn the head, peek, and back view (fake 3D) | L | LEAD | none | OPEN | |
| T11 | Crowd extras (a crowd without crowd cost) | M | open | T6 | OPEN | |
| T12 | Info-graphic kit (counting number, bar chart, arrows, gauge) | M | open | contract | OPEN | |
| T13 | Mouth follows the voice loudness | S | open | none | OPEN | |
| T14 | Sound kit 2: 40 more sounds + 4 ambience beds | M | open | none | OPEN | |
| T15 | Procedural music (4 moods, seeded loops) | L | open | none | OPEN | |
| T16 | Timing inside a line: `+0.8` is DONE (T0). Left: `@word` anchors (start when a word is spoken; needs word timing) | S | open | none | OPEN (only `@word` left) | |
| T17 | Golden stills + speed tests on slow hardware | M | open | none | OPEN | |

## The contract (so many Claudes can build in parallel without clashing)
Each kit exports plain objects with these exact shapes. T0 (done) imports them into `library/registry.ts`. Never edit director.ts to add a thing; see "HOW TO ADD YOUR THING" below.
```ts
// props
export interface PropDef { id: string; make(o?: { label?: string; scale?: number; seed?: number }): { root: Item; update?(t: number): void; grip?: { x: number; y: number } } }
// backgrounds
export interface BackgroundDef { id: string; make(o?: { mood?: 'day' | 'sunset' | 'night'; seed?: number }): Component }
// effects: plays for `dur` seconds starting at its start time. update(s) gets seconds since the start.
export interface FxDef { id: string; dur: number; make(o: { seed: number; scale?: number }): { root: Item; update(s: number): void } }
// characters
export interface CharacterDef { id: string; make(o?: { seed?: number; palette?: string }): Character }
```
Rules: every factory is deterministic (seeded). Origins: props centered on (0,0) with `grip` = where a hand holds it (default 0,0). Characters: feet on (0,0), y up negative, about 570 tall. Backgrounds fill 1080x1920 and keep the lower 45% quiet (ground, no detail that competes with captions).

**HOW TO ADD YOUR THING (T0 built this):** write the file, then add ONE line at the `// ADD HERE` marker for its kind in `src/library/registry.ts` (props go in `PROP_KIT`, props/index.ts). Do NOT edit director.ts. The word then works in scripts and appears in the Studio help. The exact types live in registry.ts (`BackgroundDef`, `FxDef`, `CharacterDef`, `CamDef`, `TransDef`); extra to the shapes above:
- Background: optional `moods?: ('day'|'sunset'|'night')[]` (list the ones it really has; word `set:<id>:night`).
- Fx: optional `area: 'local' | 'screen'`. local (default) = drawn around (0,0), the director moves it to `@slot` at face height. screen = covers the 1080x1920 stage as is (confetti, flash, vignette, rain).
- Camera move (T8): `CamDef { id, dur, pose(s, from, { arg, target }) => CamPose }`. `s` = seconds since it started, `from` = the pose when it started. For s >= dur return the pose it STAYS in (push-in stays zoomed; shake and punch return `from`). `arg` is the text after the second colon (`cam:follow:bun` gives "bun"), `target` = where that character stands. Pure.
- Transition (T9): `TransDef { id, dur, make({seed}) => { root, update(s) } }`. root covers the whole stage; s = seconds since the start (0..dur). A `set:` on the same line swaps the background at dur/2.

## Cards

**T7 notes (S11).** `library/effects.ts` (`FX_KIT`), 20 effects: confetti sparkle coin-rain dust-puff impact-lines speed-lines hearts stars smoke-puff shockwave-ring flash vignette rain snow bubbles zzz exclamation-pop question-pop fireworks spotlight. T8/T9 checked too: stills of all transitions and camera moves look right; fixed a `shake` first-frame empty edge. Sandbox typecheck passed (real tsconfig; props were stubbed and the director was NOT copied). NOT CHECKED: effects/camera/transitions running through the real director in the Studio, motion in real time, export, speed on the t430.
HUMAN TEST: `cd /home/t430/Projects/tools/frontend && npm run typecheck`, then `npm run studio`, scene `duo`, rows: `A // fx:confetti, bun cheer` / `B // fx:hearts@left, bun happy` / `C // fx:smoke-puff@right` / `D // fx:coin-rain, cam:shake` / `E // fx:stars@right, rat shocked` / `F // cam:push-in` / `G // cam:reset, trans:iris` / `H // trans:curtain`.
KNOWN LIMITS: local effects default to center (between the two), so use @left / @right. Effects make no sound (add `sfx:`). rain, snow, vignette last 3 s. Screen effects are inside the camera world, so a zoom crops `vignette` (fix = director change, LEAD). `cam:pull-out` does nothing unless already zoomed in. `set:meadow` uses seed 7 but the starting meadow uses 11, so the layout changes slightly after it.

**T8/T9 notes (S10).** Files: `library/cameras.ts` (push-in pull-out pan-left pan-right follow reset shake punch) and `library/transitions.ts` (fade wipe-left wipe-right slide iris pop-circle curtain), both registered in registry.ts. Camera never zooms below 1 and is kept inside the world, so pans and `follow` also zoom in (pan to at least 1.2, follow to at least 1.25). `shake` adds a 3.5% zoom to hide edges. `cam:follow:bun` does nothing if the name is not a character. Transitions take 0.8 s and are fully covering at 0.4 s; flat ink color (`INK`) except pop-circle (yellow). Human test rows in `duo`: `A // cam:push-in` / `B // cam:shake` / `C // cam:punch` / `D // cam:pan-left` / `E // cam:reset, trans:iris, set:meadow` / `F // trans:curtain`. Expect: smooth zoom toward the faces, a short shake, a quick zoom blip, a slide left, then a circle closing and opening (the meadow swap is invisible because it is the same background), then curtains. (S11 has since looked at stills: see "T7 notes" for the current test rows.) Known limits: a move cut off by the next one keeps its half-way zoom (only matters for `punch` cut short); transition color is not choosable yet.

**T0 notes (S10).** DONE and confirmed by the human. Files: `library/registry.ts` (all registries + the contract types), `library/propmotions.ts` (prop motions), `library/director.ts` (rewritten: old behavior kept, new words added), `library/scenes/duo.ts` (now mounts the director's layers and a Camera). New words: `prop:<id>[@slot][^lift][*size][#TEXT]` + `pop bounce spin shake float fall vanish`, `set:<bg>[:mood]`, `fx:<id>[@slot]`, `cam:<move>[:arg]`, `trans:<name>`, `+seconds` (per character or prop). A `set:` on a `trans:` line swaps at the middle. Registries for fx, cam and trans are EMPTY (T7, T8, T9 fill them), so those words only give a plain "none built yet" warning today. THE HUMAN MUST: (1) `cd /home/t430/Projects/tools/frontend && npm run typecheck` and paste any errors to the next Claude; (2) `npm run studio`, scene `duo`, paste these rows and look: `Hello! // bun happy talk wave` / `Look! // prop:jar@center bounce, rat smug` / `Gone // prop:jar vanish, bun +1 hop` / `Night // set:meadow:night`. Expect: jar pops in the middle and bounces then vanishes, bun hops 1 s late, the last row warns "meadow has no night version yet" and nothing breaks. GUESSES TO CHECK BY EYE: `DEFAULT_PROP_SCALE` 1.5 and `PROP_HALF` 65 at the top of director.ts (props may look too big or small, or float/sink vs the ground). OLD SCENES: `demo`, `cast-*`, `prop-sheet` were not opened; if any of them calls `makeDirector` it still works (the 2nd argument is optional). NOT BUILT: props held by hands (T3), `@word` timing (T16), `prop:` on top of a character's head (T3).

**T1 notes (S7).** Rendered `duo`: all 9 faces on bun and rat, all 15 moves at 3 times each, plus closeups. Faces and the thicker rim look good. FIXED: raised arms (jump, cheer, wave) covered the cheeks because the shoulder pivot sat inside the head; now `critter.ts` slides a raised arm outward and up (reach comes from the head width, so it works for any species). NOT FIXED, on purpose, small: (a) `fall-over` at the left/right slots lands the head on the other character (bun's ears overlap rat); (b) enter/exit slides pass in FRONT of the other character; (c) raised arms look a little detached from the body (the body is hidden under the head). NOT LOOKED AT: `cast-motion`, `demo`, the `talk` mouth frames, a 270px phone-size check, and rat doing every move (only cheer, wave, panic seen). The fix for (a) is a design choice for the human: fall away from the neighbour (goes off screen) or accept the overlap.
**T0 Registries + words (LEAD).** Create `library/registry.ts` (PROPS, BACKGROUNDS, FX, CHARACTERS) and extend the director with words: `set:<background>`, `prop:<id>@<slot>` (appears), `prop:<id> pop|bounce|spin|shake|float|fall|vanish`, `fx:<id>` (optionally `fx:<id>@<slot>`), `cam:<move>`, `trans:<name>`, plus per-character `+seconds` offsets. Done when old scenes still work and the Studio help lists every registered id.

**T1 LOOK and FIX.** Nobody has rendered the director's moves or the thicker rim. Render `duo` with a sample script (VISUAL_QA method A: call `inst.setBeats(...)` before `draw`) for every face and every action at 3 times each, and a contact sheet. Fix ugly poses, clipping, wrong layering, jumps leaving the safe zone. Write a short list of what you fixed in the HANDOFF log.

**T2 Walk and run (LEAD).** Front-view waddle, because characters face the viewer. Add to critter state: `walk` (phase in steps), `walkAmt` 0..1, `walkDir` -1/0/1. Feet lift alternately (lift = max(0, sin(phase)) * 18 px), body bobs (|sin| * 8 px), sways (rotation sin(phase) * 3.5 deg), leans 4 deg toward the direction, arms swing opposite to the feet, ears lag 0.08 s, shadow squashes on each footfall, `step` sound on each footfall. Director words: `walk:<slot>` (speed about 260 px/s with ease-in/out), `run:<slot>` (double rate, lean 8 deg), `sneak:<slot>` (slow, low). Done when a character crosses the stage and looks alive in stills and in the exported video.

**T3 Hold, carry, give, toss, drop (LEAD).** Add anchor items inside the rig: `handL`, `handR` (end of each arm group), `front` (in front of the belly), `head` (on top), `above` (floating over the head). A held prop is parented to an anchor; which anchor holds what is a pure function of the beats. Poses: one-hand hold (arm raised 40 to 70 deg, prop on the hand), two-hand carry (both arms forward and inward, prop at `front`), overhead lift. Words: `hold:<prop>` (arm moves up, prop pops into the hand), `give:<character>` (giver extends an arm, prop travels in an arc of 0.5 s, receiver reaches, `grab` sound), `toss:<character>` (arc with spin), `drop` (falls, bounces, `thud`), `show` (holds it toward the camera, scale up 1.2). Depends on props with a `grip` (T4).

**T4 notes (S8).** All 25 card props plus `coin` are in `src/library/props/` (list: `PROP_KIT` in `index.ts`). Review them in the Studio scene `prop-sheet`. Helpers for any non-round shape are in `props/kit.ts` (`cut`, `cutPath`, `slab`, `patch`, `tube`): reuse them. Labels: `sign` takes max 3 words (keep it near 12 characters or the text gets tiny), `price-tag` takes max 12 characters. Ambient motion: balloon, cake, clock, flag, lightbulb. NOT done: direction words (that is T0; the contract forbids editing director.ts before it), comparison with reference images (`docs/reference/` does not exist), typecheck on the real project (checked in a sandbox with an abridged engine copy).

**T4 Props kit.** 25 generic props as PropDefs, each 3-tone flat via `vol()`: coin-stack, coin-pile, sack, jar, crate, box, sign (with `label`, Fredoka, max 3 words), arrow-up, arrow-down, question-mark, exclamation-mark, heart, letter, key, bag, hat, balloon, cake, clock, lightbulb, gift, flag, door, chest. Size about 100 to 160 px. Also `price-tag` with a number label.

**T5 Backgrounds kit.** BackgroundDefs with `mood` day / sunset / night from one set of shapes by swapping palettes: meadow (exists: wrap it), town-street, shop-interior (wall, floor, window, shelves), room, market, hilltop, cave, plain-color. Gentle ambient motion (clouds, stars twinkle, flags). Lower 45% quiet. Flat 3-tone.

**T6 More characters.** CharacterDefs via `makeCritter` specs, each in its own file under 90 lines: cat, pig, fox, dog, bear, frog, mouse, chick, sheep. Check all 9 faces on a contact sheet for each. Add `palette` variants (same species, different colors) and an accessories kit attachable to the head or body (hat, glasses, scarf, bow tie, crown, cape, backpack). Names are species, never story names.

**T7 Effects kit.** FxDefs, flat style, seeded: confetti, sparkle, coin-rain, dust-puff, impact-lines, speed-lines, hearts, stars (dizzy), smoke-puff (flat blobs), shockwave-ring, flash, vignette, rain (streaks), snow, bubbles, zzz, exclamation-pop, question-pop, fireworks, spotlight. Each 0.5 to 3 s.

**T8 Camera words.** `cam:push-in`, `pull-out`, `pan-left`, `pan-right`, `shake`, `punch` (fast zoom in and settle), `follow:<character>`, `reset`. Use engine/camera.ts. Scene root must hold a `world` group.

**T9 Transitions.** Overlay shapes over the frame: fade, wipe-left, wipe-right, iris (circle close/open), pop-circle, slide, curtain. The background swap (`set:`) happens at the midpoint. Deterministic.

**T10 Head turn, peek, back view (LEAD).** Fake 3D without new art. Head-turn: slide eyes, brows, nose, mouth, blush toward the turn side by up to 55 px, shrink the far-side features to 0.85, shift the ears and the head rotation. Words: `turn:left|right|front|back`, `peek:<slot>`. Back view: hide the face parts, show the back of the head, make the tail prominent; flipping front to back = quick horizontal squash through 0 and back, with the swap at the midpoint. Full side profile is a LATER stretch: only after this works and the human approves how it looks.

**T11 Crowd extras.** `makeCrowd({ n, species[], seed, palette })`: rows of small simple heads (3 tones, no faces or tiny faces) that bob in unison with small offsets. Placed as background extras (do not count as characters). Words: `crowd:<n>@<slot>`, `crowd cheer|gasp|sway`.

**T12 Info-graphic kit.** Props: `counter` (a number that counts up or down, deterministic), `bar-chart` (up to 6 bars, values from a param, bars grow in), `gauge`, `meter`, `stack` (grows/shrinks), arrows. Data comes from params the human types (`counter:0>250`). No real-data accuracy claims; the picture shows what it is told.

**T13 Mouth from voice.** Compute a loudness envelope of each voice clip (30 values per second) at load time; the director uses it for mouth openness instead of the fixed flap. Deterministic. Keep a fallback when there is no clip.

**T14 Sound kit 2.** 40 more synthesized sounds (slide-whistle up/down, bonk, splat, bell, door, clock-tick, alarm, camera-click, zip, bubble, magic-up, magic-down, fail, win, cash-register, footstep variants, whoosh variants, pops) and 4 ambience beds that loop (rain, wind, crickets, birds). Same style as engine/audio/sfx.ts. Add `ambience:<name>` as a direction word with a volume.

**T15 Procedural music.** A seeded generator for 4 moods (playful, tense, sad, triumphant): simple chords, soft plucks/pads/bass/light percussion, loops of 20 to 30 s. Output feeds the existing music input and ducks under the voice. Be honest about quality in the HANDOFF log (listen first).

**T16 Timing in a line.** Direction words may carry `+0.8` (start this move 0.8 s into the line) and `@word` (start when that word is spoken, using word timing from the script when it exists). Update the Studio help.

**T17 Golden stills and speed.** A script that renders a fixed set of stills (faces, actions, backgrounds) into a folder so changes can be compared by eye; plus a timing test (ms per frame) for the `duo` scene at 540p and 1080p. Find and fix the top 3 slow spots (per-frame allocation, clip path creation, layers). The human's computer is old.
