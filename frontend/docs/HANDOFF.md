# HANDOFF (builders: read ONLY this file, then your ONE task from docs/TASKS.md)

Short on purpose (trimmed in S30). The full old HANDOFF with every long session log (S1 to S29) is `docs/HISTORY_HANDOFF_FULL.md`; older plans are in `docs/HISTORY.md`. Read them only if you must know WHY something is the way it is.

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

## Current state (S39, 2026-12-08)
BUILT. `npm run typecheck` PASSES and `npm run lint` is CLEAN (0 errors) as of S39 (run on a GitHub 4d547f9 clone plus every logged disk change since; NOT run on the t430 itself):
- Engine, Studio, script editor, voice (mouth follows loudness), captions, music, offline mixer, AAC export, safe-zone audit, `npm run golden` stills.
- Scene `stage` (first in the Studio): ANY registry character by script word: `pig`, `pig:grey`, `pig+hat:red+glasses@right`. Also `duo` (bun, rat), `sound-sheet`, `cast-*`, `prop-sheet`, `bg-sheet`, `demo`.
- 11 characters (bun rat cat pig fox dog bear chick sheep frog mouse; palettes), 8 accessories, 8 backgrounds x 3 moods, 33 props (26 + 7 info-graphics with numbers in the text), 20 effects, 8 camera moves, 7 transitions, 63 `sfx:` sounds, 4 `ambience:` beds, moves (hop jump wave nod ... enter/exit slides), `walk:|run:|sneak:<slot>` (S26).
- Full lists: docs/CATALOG.md (the Studio's "Direction words" box is generated from the code and is the truth for words).

NOT BUILT: T3 hold/give/toss/drop (S28 started it, left NO code), T10 turn/peek/back view, T11 crowd, T15 music, T16 `@word`. (Export cancel button + ETA: BUILT in S32, see log, not yet tried in a browser.)

NEVER SEEN BY THE HUMAN yet (docs/HUMAN_TODO.md part A has the tests): new species and palettes, accessories, walking, backgrounds, effects/cameras/transitions, info props, scene `stage`. NEVER HEARD by anyone: all 63 sounds, 4 beds, footstep loudness. The t430's real speed is not measured. If the human reports errors or ugly results: fix THOSE FIRST.

KNOWN LIMITS: walkers walk THROUGH others; no walk-in/out from off screen; front view only; 3 characters at the far slots plus `cam:push-in` or pans flag the safe-zone audit; `fx:vignette` is a hard-edged ellipse. Lint is not part of DONE-WHEN, but it was clean in S39: keep it clean.

MODE and FREEZE (details: docs/TASKS.md "MODE"): finish the F-list, then build only what the human asks for. No new generic kits on your own. The human unfroze T2 (walking, DONE) and T3 (NOT built; only for a Claude with a shell that can render and LOOK, and only if the human says so). Allowed: fixes for what the human reports, the F-list in docs/TASKS.md, and anything the human asks for in chat (how: docs/HOW_TO_ADD.md).

NEXT FOR A CLAUDE WITH A SHELL: (1) F6 and F7 in docs/TASKS.md (F1, F4, F5, F8, F9 are DONE; F2 and F3 were removed with the story material, S36); (2) T3 slice 1 (`hold:<prop>`, `show`, `lift`, `drop`; design in docs/TASK_NOTES.md "T3") only if the human says so. T3 and the other LEAD tasks are visual: do them only if you can render and LOOK.

## How to work
1. Take ONE task (docs/TASKS.md; long notes docs/TASK_NOTES.md; adding a thing: docs/HOW_TO_ADD.md) or ONE request from the human. Write your session in CLAIMED first.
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
- S39 DONE (cloud shell on GitHub clone 4d547f9 + S36/S37 disk changes copied in; edits written to the disk with file tools, each matched the disk text): (1) story words: none in code logic; removed "Not a story" / "no story" / "story-free" / "builder cards" from comments in 14 files (director, accessories, critter, registry, sfx2, props/kit, scenes accessories/stage/demo/cast/bg-sheet/sound-sheet/species/duo/prop-sheet); fixed 3 dead pointers to docs/TASKS.md (now HOW_TO_ADD.md / TASK_NOTES.md). `containers.ts` `card` = cardboard color, kept. docs/HISTORY*.md not touched (archives). (2) typecheck PASSES; S37's lint edits confirmed working (7 errors -> 3). (3) fixed the last 3: captionfile.ts byte-order-mark regex rewritten without the invisible character (same result, tested); scriptPanel.ts param `use` renamed `onFiles` (React-hooks false alarm); tsconfig.node.json now includes vite.studio.config.ts (`tsc -p tsconfig.node.json` passes). `npm run lint`: 0 errors. NOT run on the t430 disk itself: the human's `npm run typecheck && npm run lint` is the final check.
- S38 DONE (file tools only, NO shell, NO code changed): the human's "pending" note is in NO file; the human said "fix the stale wording yourself". So the "pending" item is CLOSED. Done: HANDOFF "Current state" (was S30, now says what changed since the S34 typecheck), FREEZE became "MODE and FREEZE" matching TASKS MODE, NEXT list now has lint + the story-word grep. HUMAN_TODO A1 adds `npm run lint`, A2 wording, A6 adds the never-tried Cancel export test. frontend/CLAUDE.md: "ONE task from TASKS.md or ONE request from the human". The human uses DeepSeek outside this project: not our concern (Rule Zero).
- S37 DONE (file tools only, NO shell; typecheck and lint NOT run): 3 tiny blind edits for the lint nits. (1) props/infographic.ts parseRange regex `[^\d.\-]` became `[^\d.-]` (same meaning). (2) engine/item.ts `drawSelf(_dc)`: added an eslint-disable comment (the parameter must stay, or subclass overrides stop typechecking). (3) tsconfig.json now also references tsconfig.studio.json, so ESLint's projectService can find tools/golden/*.ts. A shell Claude: run `npm run typecheck` and `npm run lint`; if lint still reports the golden files, undo (3) and add `tools/golden` to the eslint ignores instead. The story-word search in src/tools/docs (S36 NOT cleaned) is still open.
- S36 DONE (file tools only, NO shell, NO studio code changed; typecheck unaffected, NOT run): all story material is OUT of frontend/. MOVED (not deleted: no delete tool; inside /home/t430/Projects/tools/story-removed/, git-ignored via the root .gitignore): docs/story, docs/cards, docs/legacy, tools/make-prompts.mjs, tools/extract-cards.mjs. package.json: scripts `prompts` and `cards` removed. NEW docs/HOW_TO_ADD.md (the verified build steps from the old card templates, story-free). Story words removed from CLAUDE.md, ENGINE.md, HANDOFF (Rule Zero is now "no story in this project"), TASKS (cards gone, F2/F3 REMOVED, work comes from the human's request in chat), TASK_NOTES, CATALOG, HUMAN_TODO, STYLE_GUIDE. NOT cleaned: docs/HISTORY.md and docs/HISTORY_HANDOFF_FULL.md (old logs still mention the story pipeline), and src/ comments (not searched: no grep tool). A shell Claude should run `grep -rli story src tools docs` from frontend/ and fix hits.
- S35 DONE (file tools only, NO shell, NO code changed): checked S34's work on the disk (INDEX.md empty table, CLAUDE.md wording): F2/F3 need nothing more. Moved the long S32/S33/S34 lines to HISTORY_HANDOFF_FULL.md. OPEN: the "mode section" fix from the human's "pending" note was never found. BEST GUESS done (human said "do what is best"): TASKS.md MODE section got item 4 (T2/T3 unfrozen, T3 needs no card). If the real note said something else, ask the human to paste it.
- S34 DONE (cloud shell): `npm run typecheck` PASSES incl. export-cancel code (NOT tried in a browser). F2: 3 bugs in tools/extract-cards.mjs fixed; docs/cards/INDEX.md exists (empty table). F3: 8 card types + an alias of each checked, 12 template fixes, alias recipes in TASK_NOTES.md "Aliases" (ability and stage by reading only). CLAUDE.md and HUMAN_TODO part D fixed.
- S33 DONE (no shell): exporter.ts got a second `signal.aborted` check after the frame loop, so Cancel during 'Finishing file' saves nothing (typechecked in S34, NOT tried in a browser). NEXT with a shell and a browser: in the Studio press Cancel at about 30% and again during 'Finishing file' (expect 'Export cancelled. No file was saved.', no download), then a normal export; then F6 stress test and F7 audit tests (HUMAN_TODO 3c).
- S32 (cloud shell): F1 typecheck 0 errors; lint 7 non-blocking errors (KNOWN LIMITS); F2 first pass; wrote F6 export cancel + ETA code. Git does not keep an empty docs/cards/.
- S1 to S31: see docs/HISTORY_HANDOFF_FULL.md (S30: props made `important` for the audit; S29: MAKE_A_VIDEO.md; S27/S26: T2 walking built and checked; S23: golden stills, 10 ms/frame in the cloud; S21: accessories, shot.mjs; S1-S20: T0 registries, T1 look and fix, T4 props, T5 backgrounds, T6 species + frog/mouse + accessories, T7 effects, T8 cameras, T9 transitions, T12 info props, T13 mouth, T14 sounds, T17 golden, scene `stage`).
