# HANDOFF (builders: read ONLY this file, then your ONE task from docs/TASKS.md)

Short on purpose (trimmed in S30). The full old HANDOFF with every long session log (S1 to S29) is `docs/HISTORY_HANDOFF_FULL.md`; older plans are in `docs/HISTORY.md`. Read them only if you must know WHY something is the way it is.

## RULE ZERO: builders are story-blind
You build characters, props, backgrounds, animations, effects, transitions, sounds and tools. You know NOTHING about any story, episode, caption or script, and you never ask. Never read `docs/story/` (exception: tasks F2/F3 name it). Everything you make must be generic and reusable in any story. If a task mentions plot, names, or lines, the task is badly written: build the generic version (a "pig character", not "the baker from episode 3"). Test words ("Hello!", `bun happy talk`) are only for testing.

## The project in 5 lines
TikTok videos, 1080x1920, drawn in code, rendered to mp4 in the browser (Canvas2D + WebCodecs). No image generators, no CapCut. The Studio (`npm run studio`) previews, takes a script (caption + "direction" words per row), voiceover, captions, music, and exports mp4 with sound. Flat cute cartoon animals, hand-cut look: docs/STYLE_GUIDE.md. The human's steps: docs/MAKE_A_VIDEO.md.

## The human
Not a programmer. Wants: honesty, no wasted words, plain language. Before work: say your role and why. Questions: give options with tradeoffs and a recommendation. Say "I don't know" when you don't. If you are weak at something, say what the human should do. Push quality beyond the obvious.

## Hard decisions
- Flat 3-tone, no outlines, no gradients (STYLE_GUIDE). Check by RENDERING a still and LOOKING at it (docs/VISUAL_QA.md).
- 30 fps. Plain TypeScript + Canvas2D. No React in the engine. A frame is a pure function of time `t` (no `Math.random`, no state between frames; use `rng(seed)`).
- Layout numbers only in `src/engine/stage.ts`. Caption band (y 1020-1320) and TikTok zones must stay free of important things. Faces/action in the upper-middle.
- Slots (`SLOT_X`): far-left 240, left 320, center 490, right 660, far-right 740. There are NO `-air` slots. Characters closer than 200 px overlap: 2 characters = left+right, 3 = far-left+center+far-right.
- Direction grammar lives in `src/library/director.ts` (header). New direction words must appear in the Studio's "Direction words" help automatically. Add a thing = one line at `// ADD HERE` in `library/registry.ts` (never edit director.ts for that).
- Add a dependency only if needed, and tell the human to run `npm install`.

## Current state (S30, 2026-12-07)
BUILT and typechecking (the human ran `npm run typecheck`, the Studio and all scenes after S29/S30's docs edits: all good; S28 to S30 changed ONE code line, see the S30 log line):
- Engine, Studio, script editor, voice (mouth follows loudness), captions, music, offline mixer, AAC export, safe-zone audit, `npm run golden` stills.
- Scene `stage` (first in the Studio): ANY registry character by script word: `pig`, `pig:grey`, `pig+hat:red+glasses@right`. Also `duo` (bun, rat), `sound-sheet`, `cast-*`, `prop-sheet`, `bg-sheet`, `demo`.
- 11 characters (bun rat cat pig fox dog bear chick sheep frog mouse; palettes), 8 accessories, 8 backgrounds x 3 moods, 33 props (26 + 7 info-graphics with numbers in the text), 20 effects, 8 camera moves, 7 transitions, 63 `sfx:` sounds, 4 `ambience:` beds, moves (hop jump wave nod ... enter/exit slides), `walk:|run:|sneak:<slot>` (S26).
- Full lists: docs/CATALOG.md (P4 pastes it; after changing it the human reruns `npm run prompts`).

NOT BUILT: T3 hold/give/toss/drop (S28 started it, left NO code), T10 turn/peek/back view, T11 crowd, T15 music, T16 `@word`, export cancel button and ETA (percent exists).

NEVER SEEN BY THE HUMAN yet (docs/HUMAN_TODO.md part A has the tests): new species and palettes, accessories, walking, backgrounds, effects/cameras/transitions, info props, scene `stage`. NEVER HEARD by anyone: all 63 sounds, 4 beds, footstep loudness. The t430's real speed is not measured. If the human reports errors or ugly results: fix THOSE FIRST.

KNOWN LIMITS: walkers walk THROUGH others; no walk-in/out from off screen; front view only; 3 characters at the far slots plus `cam:push-in` or pans flag the safe-zone audit; `fx:vignette` is a hard-edged ellipse; `npm run lint` has 2 nits (unused `_dc` in engine/item.ts:238, useless `\-` in props/infographic.ts:40) and 2 config errors (tools/golden/*.ts not in a tsconfig), not part of DONE-WHEN.

FREEZE (S18, partly lifted by the human for T2 and T3): no new generic kits. Allowed: fixes for what the human reports, builder cards (docs/cards/INDEX.md, empty today), the F-list in docs/TASKS.md, and abilities only when a card or the human asks.

NEXT FOR A CLAUDE WITH A SHELL: (1) `npm run typecheck` and record it; (2) F1, F2, F3, F6, F7, F8 in docs/TASKS.md; (3) T3 slice 1 (`hold:<prop>`, `show`, `lift`, `drop`; design in docs/TASK_NOTES.md "T3") only if the human says so. T3 and the other LEAD tasks are visual: do them only if you can render and LOOK.

## How to work
1. Take ONE task (docs/TASKS.md; long notes docs/TASK_NOTES.md) or ONE card. Write your session in CLAIMED first.
2. LOG FIRST: before code, add ONE line to the Log below ("S<n> started: <what>, not finished"); update it at the end. (S14, S19, S25, S28 ran out of limit with no result and no clean log.)
3. Build. `cd /home/t430/Projects/tools/frontend && npm run typecheck` must pass.
4. Render stills and look (VISUAL_QA.md). `npm run golden` shows what changed vs the last accepted baseline.
5. Update: the task STATUS, docs/CATALOG.md, ONE log line. Keep this file under about 10 KB: older log lines go to docs/HISTORY_HANDOFF_FULL.md.
6. If the build breaks: fix forward. Never `git checkout -- <files>`.

## Pitfalls
- No shell? You cannot typecheck or render: do docs and reading only, say so in the Log (S20 wrote code blind and it broke typecheck; S29/S30 stayed docs-only).
- NEVER `git reset --hard` / `git checkout` in a sandbox clone without `git status` and `git diff` first (S15 lost work this way). Say "NOT saved to disk" in the Log if you could not save.
- The human pushes to GitHub (kayicp/tools, public). You cannot push; you write files to the disk with the file tools (`edit_file` with exact old/new text is cheapest). The clone can be OLDER than the disk, and the human force-pushes: `git fetch --depth=1 origin && git reset --hard origin/main` (after the check above), then compare file sizes with the disk.
- Git root is /home/t430/Projects/tools. Always `cd /home/t430/Projects/tools/frontend` before npm commands. In a clone `npm ci` takes about 1 minute; esbuild is at /opt/npm-tools/node_modules/.bin/esbuild.
- Item.set() only copies known keys; subclasses set their own fields after super(). Canvas text needs `loadFonts`. Old hardware (hostname t430): few `layer: true`, no filters. mediabunny: numeric `bitrate`; H.264/AAC may be missing in Linux Chrome (exporter falls back and warns).
- Sandbox filesystem resets between tasks; only the human's project persists. Check old leftover folders before trusting them.
- VISUAL_QA.md has the render methods (F = GitHub clone, D = copy source, E = standalone art, G = `node tools/shot.mjs`).

## Log (newest first, short; long versions in docs/HISTORY_HANDOFF_FULL.md)
- S32 STARTED (cloud shell on a fresh clone of GitHub 55292f3, which matched the disk; files written to the disk with file tools). DONE so far: F1 `npm run typecheck` PASSES (0 errors). Lint: 7 errors, none block (see KNOWN LIMITS; new: captionfile.ts:17 irregular whitespace, scriptPanel.ts:52 hooks rule false alarm on a `use` name, vite.studio.config.ts not in a tsconfig). F2 DONE: `npm run prompts` writes P1..P4 with no leftover include and an INPUT slot at the end; P3/P4 contain limits and templates, P4 the catalog; `npm run cards` with a fake file works (2 cards written, 1 with a story name rejected, status kept on rerun). Fixed docs/story/src/P4.md (it told the story writer `-air` slots exist). Human must rerun `npm run prompts`. NOTE: git does not keep the empty docs/cards/, so INDEX.md does not exist until `npm run cards` runs once. IN PROGRESS: F7 audit check and F6 export cancel + ETA. Not finished unless a line below says DONE.
- S31 DONE (file tools only, NO shell, NO code changed): F4 DONE: re-read registry.ts, effects.ts, transitions.ts, actions.ts, props/index.ts, sfx.ts, sfx2.ts; all CATALOG lists matched the code, so CATALOG.md was rewritten shorter (about 8 KB to 5 KB, same content, nothing dropped). Human must run `npm run prompts` again. F7: read exporter.ts: it draws only `top` (captions), never the overlay. F6: wrote the cancel/ETA design into the F6 row of TASKS.md; NOT built (needs a shell). Not verified: ambience bed names, accessory colors, face list, prop id strings (hyphens vs camelCase). Still blocked on a shell or the human: `npm run typecheck` after the S30 director.ts line, F1, F2, F3, F6, caption-band audit control (HUMAN_TODO 3c). T3 is only for a shell session that can render and look, and only if the human asks.
- S30 DONE (file tools only, NO shell): trimmed this file (old one moved whole to docs/HISTORY_HANDOFF_FULL.md, nothing deleted). The human then typechecked, ran the Studio and looked at all scenes: all good (the docs-only state). F7 by READING code: characters are `important` (stage.ts), accessories inherit it; the caption band is audited by default (safe.ts); the overlay is only drawn by the Player and main.ts passes none to export. GAP FOUND: props and info-graphics (counter, bar-chart, gauge, meter, stack) were NOT `important`, so the audit never saw them (a big prop in the caption band was never reported). ONE CODE LINE CHANGED, UNTESTED (no shell): director.ts, the prop `holder` now has `important: true`. NEXT CLAUDE WITH A SHELL: `npm run typecheck`; run the Studio audit on `prop:jar@center` and `prop:counter@far-right#0>250` at default and `*2` size; if a normal prop now gives a false alarm, revert that one line or shrink the default. exporter.ts was not read. HUMAN RESULT: with the line in, Studio audit on a normal prop (default size) says clean. Positive control (a prop put in the caption band on purpose, HUMAN_TODO 3c) not reported yet. `npm run typecheck` result after the line: not reported yet. F4 extra check: the 8 camera moves match the catalog exactly (read cameras.ts); transitions and effects lists not fully re-read.
- S29 DONE (file tools only, no code): NEW docs/MAKE_A_VIDEO.md; CATALOG fixed (it claimed `-air` slots exist: false); ENGINE.md stale lines fixed (auto video length = last row end + 0.8 s, min = scene duration); TASKS F4/F9 PARTLY, F5 DONE. Open: docs/story/src/ENGINE_LIMITS.md and P4.md may still mention `-air`/old slots (builders must not read docs/story; F2/F3 may). Human must rerun `npm run prompts`.
- S28 started T3 slice 1 (cloud shell) and left NO code on disk. T3 is OPEN from scratch.
- S27 DONE (cloud shell, typecheck PASSES, no code changed): checked walking in the real Studio (headless Chromium): 4-row walk script no warnings, audit clean, export H.264 1080x1920 30 fps + AAC, about 30 footstep bursts at regular spacing. Not done: footstep loudness by ear, t430 speed, two walkers crossing.
- S26 DONE (cloud shell): T2 walking: `library/walking.ts`, `critter.ts` (CharState `walk`, `walkAmt`), `director.ts` (`walk:|run:|sneak:<slot>`, step sounds `step-soft`, character stays where it stops). Rendered and looked at; speeds walk 260, run 560, sneak 120 px/s; step `gain` in `GAITS` is a guess.
- S25 started T2, left no code (S26 rebuilt it).
- S24 DONE (doc only): HUMAN_TODO test script fixed for slot overlap (2-character block, 3-character block). Found: 3 characters at far slots + `cam:push-in` flag the audit.
- S23 DONE (cloud shell): typecheck passes, `npm run golden` 120 stills ok, cloud speed 10 ms/frame (1080p, 3 characters); looked at all backgrounds, effects, moves, faces, cameras, transitions: fine. `stage` help text fixed.
- S22 DONE: `stage` warns when two characters are closer than `MIN_GAP` 200 px.
- S21 DONE: typechecked and rendered S20's accessories (look right); new tool `node tools/shot.mjs <outDir> <jobs.json>`; cameras fixed so `push-in`/`follow` keep feet out of the caption band.
- S1 to S20: see docs/HISTORY_HANDOFF_FULL.md (T0 registries, T1 look and fix, T4 props, T5 backgrounds, T6 species + frog/mouse + accessories, T7 effects, T8 cameras, T9 transitions, T12 info props, T13 mouth, T14 sounds, T17 golden, scene `stage`).
