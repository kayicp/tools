# HANDOFF (builders: read ONLY this file, then your ONE task from docs/TASKS.md)

Short on purpose (trimmed in S30 and S47). The full old HANDOFF with every long session log (S1 to S29) is `docs/HISTORY_HANDOFF_FULL.md`; the full log lines S32 to S46 are at its end; older plans are in `docs/HISTORY.md`. Read them only if you must know WHY something is the way it is.

## RULE ZERO: no story in this project
This is a motion studio. It knows NOTHING about any story, episode or script text, and nothing here may mention one. You build characters, props, backgrounds, animations, effects, transitions, sounds and tools. Everything must be generic and reusable. Ids are plain (a "pig" character, a "jar" prop). Test words ("Hello!", `bun happy talk`) are only for testing. The users of the Studio are the human and Claudes. The human asks for what is needed directly in chat; no cards, no other pipeline.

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

## Current state (S39, 2026-12-08; Creator changes after that are in the log)
BUILT. `npm run typecheck` PASSES and `npm run lint` is CLEAN (0 errors) as of S47 (run on a GitHub clone plus every logged disk change; NOT run on the t430 itself):
- Engine, Studio, script editor, voice (mouth follows loudness), captions, music, offline mixer, AAC export, safe-zone audit, `npm run golden` stills.
- Scene `stage` (first in the Studio): ANY registry character by script word: `pig`, `pig:grey`, `pig+hat:red+glasses@right`. Also `duo` (bun, rat), `sound-sheet`, `cast-*`, `prop-sheet`, `bg-sheet`, `demo`.
- 11 characters (bun rat cat pig fox dog bear chick sheep frog mouse; palettes), 8 accessories, 8 backgrounds x 3 moods, 33 props (26 + 7 info-graphics with numbers in the text), 20 effects, 8 camera moves, 7 transitions, 63 `sfx:` sounds, 4 `ambience:` beds, moves (hop jump wave nod ... enter/exit slides), `walk:|run:|sneak:<slot>` (S26).
- Creator (S43 to S47): the Studio's Create panel makes characters from pasted `CHARACTER` lines; code in `src/library/create/`; "Create words" box with a Copy all button. Spec: docs/CREATOR.md, docs/CREATOR_V2.md.
- Full lists: docs/CATALOG.md (the Studio's "Direction words" box is generated from the code and is the truth for words).

NOT BUILT: T3 hold/give/toss/drop (S28 started it, left NO code), T10 turn/peek/back view, T11 crowd, T15 music, T16 `@word`. (Export cancel button + ETA: BUILT in S32, see HISTORY_HANDOFF_FULL, not yet tried in a browser.)

NEVER SEEN BY THE HUMAN yet (docs/HUMAN_TODO.md part A has the tests): new species and palettes, accessories, walking, backgrounds, effects/cameras/transitions, info props, scene `stage`. NEVER HEARD by anyone: all 63 sounds, 4 beds, footstep loudness. The t430's real speed is not measured. If the human reports errors or ugly results: fix THOSE FIRST.

KNOWN LIMITS: walkers walk THROUGH others; no walk-in/out from off screen; front view only; 3 characters at the far slots plus `cam:push-in` or pans flag the safe-zone audit; `fx:vignette` is a hard-edged ellipse. Lint is not part of DONE-WHEN, but it is clean: keep it clean.

MODE and FREEZE (details: docs/TASKS.md "MODE"): finish the F-list, then build only what the human asks for. No new generic kits on your own. The human unfroze T2 (walking, DONE) and T3 (NOT built; only for a Claude with a shell that can render and LOOK, and only if the human says so). Allowed: fixes for what the human reports, the F-list in docs/TASKS.md, and anything the human asks for in chat (how: docs/HOW_TO_ADD.md).

NEXT FOR A CLAUDE WITH A SHELL: (0) the human's CREATOR request (S41, extended in S44): read docs/CREATOR.md and docs/CREATOR_V2.md. C0 is DONE (S45) and C0b is DONE (S46, SPLIT DONE), so Claude A does C1 and Claude B does C4a (V2 says who owns which files if two builders work at once); outside request books (cards) are slice RQ; (1) F6 and F7 in docs/TASKS.md (F1, F4, F5, F8, F9 are DONE; F2 and F3 were removed with the story material, S36); (2) T3 slice 1 (`hold:<prop>`, `show`, `lift`, `drop`; design in docs/TASK_NOTES.md "T3") only if the human says so. T3 and the other LEAD tasks are visual: do them only if you can render and LOOK.

OPEN SMALL ISSUES: (a) in scene `stage`, an unknown character word warns `start with a character name ()` with an EMPTY list, twice per row (director.ts line 379 builds the list from a cast that `stage` does not have); (b) the Create text box is narrow (about 180 px, CSS width); (c) DONE in S50: `src/library/custom.ts` was moved to /home/t430/Projects/tools/tobedelete (nothing imports it).

## How to work
1. Take ONE task (docs/TASKS.md; long notes docs/TASK_NOTES.md; adding a thing: docs/HOW_TO_ADD.md) or ONE request from the human. Write your session in CLAIMED first.
2. LOG FIRST: before code, add ONE line to the Log below ("S<n> started: <what>, not finished"); update it at the end. (S14, S19, S25, S28 ran out of limit with no result and no clean log.)
3. Build. `cd /home/t430/Projects/tools/frontend && npm run typecheck` must pass.
4. Render stills and look (VISUAL_QA.md). `npm run golden` shows what changed vs the last accepted baseline.
5. Update: the task STATUS, docs/CATALOG.md, ONE log line. Keep this file under about 10 KB: when the log grows, move the older lines (full text) to the end of docs/HISTORY_HANDOFF_FULL.md and keep only the newest 3 here, short.
6. If the build breaks: fix forward. Never `git checkout -- <files>`.

## Pitfalls
- No shell? You cannot typecheck or render: do docs and reading only, say so in the Log (S20 wrote code blind and it broke typecheck; S29/S30 stayed docs-only).
- NEVER `git reset --hard` / `git checkout` in a sandbox clone without `git status` and `git diff` first (S15 lost work this way). Say "NOT saved to disk" in the Log if you could not save.
- The human pushes to GitHub (kayicp/tools, public). You cannot push; you write files to the disk with the file tools (`edit_file` with exact old/new text is cheapest). The clone can be OLDER than the disk, and the human force-pushes: `git fetch --depth=1 origin && git reset --hard origin/main` (after the check above), then compare file sizes with the disk.
- Git root is /home/t430/Projects/tools. Always `cd /home/t430/Projects/tools/frontend` before npm commands. In a clone `npm ci` takes about 1 minute; esbuild is at /opt/npm-tools/node_modules/.bin/esbuild. Playwright is at /opt/npm-tools/node_modules/playwright (browsers in /opt/pw-browsers): `npm run golden` and a headless Studio test work in the cloud shell.
- Item.set() only copies known keys; subclasses set their own fields after super(). Canvas text needs `loadFonts`. Old hardware (hostname t430): few `layer: true`, no filters. mediabunny: numeric `bitrate`; H.264/AAC may be missing in Linux Chrome (exporter falls back and warns).
- Sandbox filesystem resets between tasks; only the human's project persists. Check old leftover folders before trusting them.
- VISUAL_QA.md has the render methods (F = GitHub clone, D = copy source, E = standalone art, G = `node tools/shot.mjs`).
- The file tools have no delete: say which file the human should delete.

## Log (newest first, short; full text of S32 to S46 at the end of docs/HISTORY_HANDOFF_FULL.md)
- S54 STARTED, NOT FINISHED (Claude B): slice C4a PROP composer again from zero (S53 saved nothing). Plan: cloud clone, typecheck, then WIP on the disk, then render and test. Nothing of it on the disk yet.
- S53 STARTED, NOT FINISHED (Claude B): (1) tiny job DONE: `Copy all` button on the Studio "Direction words" box (src/studio/scriptPanel.ts; clipboard = `DIRECTION WORDS:` line + exactly the box text; tested in headless Chromium: label shows Copied! then Copy all, clipboard text exact, 0 console errors, LOOKED at a screenshot; typecheck passes; disk size 12022 = clone). (2) slice C4a PROP composer (create/prop.ts + ONE route in create/index.ts): IN PROGRESS, nothing of it on the disk yet. Cloud shell on a GitHub clone (ae8dcdb).
- S52 C1 PARTLY DONE (Claude A, characters; cloud shell on clone 1b3d822; every file written to the disk and size-checked against the clone; S51 had left nothing on the disk). BUILT: characters/parts.ts (new), critter.ts reads `parts`, the 11 species pass `opts.parts`, rat/mouse whiskers are named `whiskers`, create/character.ts keys: ear (14 words) tail (9) teeth whiskers pupil eye-style lashes head eye-size eye-gap eye-y mouth-y ear-size ear-gap tail-size sleepy blush cheeks eyes. LOOKED AT: bun, rat, mouse with all 9 faces on the human's test looks (ear long/floppy/one-up-one-down, tail puff/long/thin, teeth buck, whiskers long, big-round ears pink inside), 26 one-word variants on bun, and the other 8 species with kit words. Typecheck passes, lint clean, golden 120 same, bad words give plain warnings. NOT BUILT (so C1 is not complete): muzzle, horns, wings, tuft, tail lizard/fish/spiky/lightning. NOT DONE: run on the t430, seen by the human, the Studio panel clicked (the parser was tested through tools/shot.mjs only). KNOWN: on bun `tail:puff` only peeks out a little (front view hides it); with one-up-one-down the up ear sits nearer the middle than the down ear. NEXT: finish C1 (muzzle, horns, wings, tuft), then C2.
- S51 STARTED, NOT FINISHED (Claude A, characters): slice C1 shape kits, bun/rat/mouse FIRST. Cloud shell (node 22, Playwright) on a fresh clone of GitHub main; finished files are written to the disk with the file tools. NOTHING is on the disk yet except this line and the CLAIMED mark in docs/TASKS.md.
- S50 DONE (lead Claude; NO shell, docs and prompts only, NO code): story prompts v4 edited in place. Every prompt is now ONE message (the prompt, then the input under it; no READY, no GO); P2, P6 and P8 got teaching blocks; README rewritten. Old v1 to v3, the old story material and custom.ts are in /home/t430/Projects/tools/tobedelete for the human to delete (nothing imports custom.ts: checked against the clone, imports go through `../create`). NEXT: Claude A does C1 (bun, rat, mouse FIRST), Claude B does C4a, then the Direction words copy button. Briefs: story-prompts/v4/BUILDERS.md.
- S49 NOT FINISHED, NOTHING ON THE DISK (lead Claude hit its limit). It had claimed pet-game parts (critter.ts, create/pet.ts, Studio picker). RELEASED: those files are free again. The pet-game work is slice C1 and C2 (Claude A).
- S48 STARTED, NOT FINISHED (Claude B): slice C4a PROP composer (create/prop.ts + ONE route in create/index.ts). Cloud shell on clone 5dd3068 (same file sizes as the disk); finished files are written to the disk with the file tools. Nothing is on the disk yet except this line and the CLAIMED mark in docs/TASKS.md.
- S47 DONE (Claude B; cloud shell on clone a0634b0 + S46 changes; edits written to the disk with file tools): (1) Studio "Create words" box got a `Copy all` button (clipboard = exactly the box text, tested in headless Chromium, button says "Copied!", 0 console errors, LOOKED at a screenshot; if the browser blocks it the label says "Could not copy" and the Log says why). (2) This file trimmed from about 19 KB to about 10 KB: log lines S32 to S46 moved word for word to the end of HISTORY_HANDOFF_FULL.md; added OPEN SMALL ISSUES and the Playwright pitfall. Typecheck PASSES, lint CLEAN on the clone. NOT run on the t430 itself.
- S46 DONE, SPLIT DONE (Claude B): slice C0b. `src/library/custom.ts` became `src/library/create/` (`index.ts` routes lines by first word; `character.ts` = the CHARACTER code, owner Claude A; `shared.ts` = helpers). Studio "Create words" box generated from the code. Golden 120 same; old vs new parser identical on 14 texts. Add a new line kind = a new `create/<kind>.ts` plus ONE route in `index.ts`. Full text in the history file.
- S45 DONE (Claude A): slice C0 VERIFIED by running (all 11 species recolor, 9 faces on 3 made species, edge cases give plain warnings, Studio Create panel works, golden 120 same). Added a `{"create": "CHARACTER ..."}` job to tools/shot.mjs and tools/golden/shot.ts. Open issues (a) and (b) above came from this session. Full text in the history file.
