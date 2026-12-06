# HANDOFF (builders: read ONLY this file, then your task in docs/TASKS.md)

Old sessions, old plans and long logs moved to docs/HISTORY.md. Read it only if you need to know why something is the way it is.

## RULE ZERO: builders are story-blind
You build characters, props, backgrounds, animations, effects, transitions, sounds and tools. You know NOTHING about any story, episode, caption or script, and you never ask. Everything you make must be generic and reusable in any story. If a task mentions plot, names, or lines, the task is badly written: build the generic version (for example "a pig character", not "the baker from episode 3"). The human writes captions and scripts. A different AI writes stories. You never see them.
Test words and sample rows ("Hello!" / `bun happy talk`) are only for testing.

## The project in 5 lines
TikTok videos, 1080x1920, drawn in code, rendered to mp4 in the browser (Canvas2D + WebCodecs). No image generators, no CapCut. The Studio (`npm run studio`) previews, takes a script (caption + "direction" words per row), a voiceover, captions, music, and exports mp4 with sound. Flat cute cartoon animals, hand-cut look: docs/STYLE_GUIDE.md.

## The human
Not a programmer. Wants: honesty, no wasted words, plain language. Before work: say your role and why. Questions: give options with tradeoffs and a recommendation. Say "I don't know" when you don't. If you are weak at something, say what the human should do. Push quality beyond the obvious.

## Hard decisions
- Flat 3-tone, no outlines, no gradients (STYLE_GUIDE). Check by RENDERING a still and LOOKING at it (docs/VISUAL_QA.md).
- 30 fps. Plain TypeScript + Canvas2D. No React in the engine. A frame is a pure function of time `t` (no `Math.random`, no state between frames; use `rng(seed)`).
- Layout numbers only in `src/engine/stage.ts`. Caption band (y 1020-1320) and TikTok zones must stay free of important things. Keep faces/action in the upper-middle.
- Direction grammar lives in `src/library/director.ts` (header). New direction words must appear in the Studio's "Direction words" help automatically.
- Add a dependency only if needed, and tell the human to run `npm install` (the Studio breaks until then).

## Current state (2026-12-06, session 16)
Built and typechecking (human-verified earlier): engine, Studio, script editor, voiceover, captions (srt/json/txt), music, offline mixer, 22 synth sounds, AAC export, safe-zone audit.
Characters: `bun`, `rat` (one rig, 9 faces) plus S13's `cat pig fox dog bear chick sheep` (2 palettes each, `characters/kit.ts` helpers; not yet seen in the real Studio). Backgrounds: 8, each with day/sunset/night (`library/backgrounds/`, T5). Props: 26 (`library/props/`). Scenes: `duo` (script-driven, first in the list), `cast-sheet`, `cast-motion`, `demo`, `prop-sheet`, `bg-sheet`.
S10 built T0 (confirmed by the human: typecheck passes, Studio test as expected): `library/registry.ts` (one list per kind: props, backgrounds, fx, characters, cam moves, transitions; add a thing = one line at `// ADD HERE`), `library/propmotions.ts`, a rewritten `director.ts`, and `duo` now has a Camera. Props, `set:`, `+seconds` work in script words.
S10 built T8 (cameras) + T9 (transitions); S11 checked both in a sandbox and built T7 (20 effects, `library/effects.ts`). S12: typecheck PASSES on the pushed project (GitHub dfc515c + `bg-sheet` registered), real engine, so T7/T8/T9/T5 all compile. Still waiting on the human's EYES in the Studio: test rows in TASKS.md "T7 notes" and "T5 notes". If the human reports errors or ugly results, fix those FIRST.
S15 (typecheck: PASSES on the pushed commit 31bb5b8 plus S15's edits, run in a clone, real engine): wired T14 sounds (63 `sfx:` names, 4 `ambience:` beds; see Log) and fixed S14's one type error. NEXT: the human's EARS on scene `sound-sheet` (nobody has heard any T14 sound; Claude cannot hear) and EYES on `cast-species` / `cast-palettes` (S13, T6) and `stage` (S14); fix what they report FIRST. Then take an open task (good picks for a builder: T6 rest = accessories only (frog and mouse are done), T12, T11, T15). S14 solved the cast gap WITHOUT touching director.ts: the Studio scene `stage` (first in the list) builds any registered character when a script row names it (`pig`, `pig:grey`, `pig@right`, `pig:grey@right`; placed left, right, center by first mention). S15 ran `stage` through the real director in a browser (stills looked at: pig, cat:orange, fox:white, dog:white, 4 at once, warnings for bad palette / slot clash / bad ambience word); the human still has to try the test rows in TASKS.md "S14 notes". Other open tasks: T6 rest (accessories). T5 is built; small quirks are listed in "T5 notes". LEAD tasks (only if the human says you are lead): T2 walk, T3 hold/give, T10 head turn. Lead tasks are visual, so do them only with a way to render and look.
Sounds (S15): `sfx:<name>` now has 63 names (22 old + 41 from `engine/audio/sfx2.ts`, merged in sfx.ts); `ambience:rain|wind|crickets|birds[:percent]` and `ambience:off` start a looping bed that runs until the next ambience word (`engine/audio/ambience.ts`, mixed in mix.ts, ducks under the voice, 0.5 s cross-fade). Both are in the Studio help automatically.
Actions (director): hop jump wave nod shake-head shrug cheer panic spin fall-over enter-bounce enter-slide-left/right exit-slide-left/right, talk, faces, `sfx:name`, `silent`.
NOT built: walk, point, hold/give/toss objects, turn-around, accessories, per-word timing (`@word`). Mouth from voice loudness (T13) IS built (S16 checked it; needs the human's eyes with a real recording). (Choosing the cast and a palette from script words works in scene `stage`, not in `duo`.)
Session 7 (T1): rendered `duo`, all faces and moves. They look right; the thicker rim looks good. Fixed raised arms covering the face (critter.ts). Small quirks left: TASKS.md "T1 notes". The human still has to run `npm run typecheck` once for S7's edit.
Unknown: a "session 5" note said walk/hold/props/fx/camera were built in a sandbox and delivered as `animations.patch`. That file does NOT exist in the project and `library/fx.ts` does not exist, so it was never applied. Do not assume it exists. If you have that patch, apply it and mark the tasks done.

## How to work
1. Take ONE task from docs/TASKS.md, or ONE OPEN card from docs/cards/INDEX.md (story-free build tasks made by the story pipeline; each card starts with an EXISTENCE CHECK: build only what does not exist yet, otherwise register an alias; see TASKS.md "BUILDER CARDS"). Write your name/session in its CLAIMED column (or the card's status) first, so nobody duplicates it.
2. Build it. `cd /home/t430/Projects/tools/frontend && npm run typecheck` must pass.
3. Render stills and look (VISUAL_QA.md). Add a still-test row in the Studio if relevant. If Playwright is installed, `npm run golden` renders 120 stills and shows what CHANGED against the last accepted baseline (T17).
4. Update: the task's STATUS in TASKS.md, docs/CATALOG.md (BUILT/PLANNED), and ONE line in the Log below. Keep this file short: if it grows past 100 lines, move old text to HISTORY.md.
5. If the build breaks: fix forward. Never `git checkout -- <files>`.

## Pitfalls
- NEVER `git reset --hard` / `git checkout` in a sandbox clone without first running `git status` and `git diff`: an old clone can hold unsaved work from an earlier session (S15 lost some this way: it was rebuilt from the leftover files, but the original is gone). Save work to the human's disk as you go, and say "NOT saved to disk" in the Log if you could not.
- The human pushes to GitHub (kayicp/tools, public, clone works without login). The pushed commit has been the same as the disk (compare sizes). You cannot push; you can only write files to the disk through the file tools (`edit_file` with exact old/new text is the cheapest way to move a change from your clone to the disk).
- Always `cd /home/t430/Projects/tools/frontend` before npm commands. Git root is /home/t430/Projects/tools.
- Item.set() only copies known keys; subclasses set their own fields after super().
- Canvas text needs `loadFonts`. Old hardware (hostname t430): keep previews light, avoid many `layer: true` or filters.
- mediabunny: numeric `bitrate`. H.264/AAC may be missing in Linux Chrome; exporter falls back and warns.
- GitHub clone (Method F) can be OLDER than the human's disk, and the human force-pushes: run `git fetch --depth=1 origin && git reset --hard origin/main` in your clone, then compare file sizes with the disk (`list_directory_with_sizes`, 1 KB = 1024 bytes) before trusting it. In S12 the real project typechecked in a clone with `npm ci` (about 1 minute); `npm run typecheck` works there, no stubs needed. Esbuild is at /opt/npm-tools/node_modules/.bin/esbuild (not in the project); harness can import the project's `src/` by absolute path.
- Sandbox filesystem resets between tasks: only the human's project persists. (Not always: S7 found an old leftover folder in /home/claude/p. Check before you trust it.)
- No shell on the human's machine? CHEAPEST: VISUAL_QA.md "Method F" (GitHub clone). Otherwise use VISUAL_QA.md "Method D" (copy the source into your sandbox, typecheck and render there). For new standalone art, use the cheaper "Method E".
- Save to the project after each finished batch and note progress in TASKS.md, so a cut-off session loses little.

## Log (newest first, one line each)
- S16b: T17 built: `npm run golden` (tools/golden.mjs + tools/golden/harness.ts): 120 stills from the registries, compares with a per-computer baseline, speed table. Typechecks; run in the sandbox (120 ok, change detection tested). No slow spot found (about 800 items/frame, 0 layers, 0 filters, 9 ms at 1080p there); t430 speed NOT measured. Needs `npm i -D playwright && npx playwright install chromium` once. Also edited: tsconfig.studio.json (includes tools/golden), package.json (script), .gitignore (golden-out/).
- S16: T13 found already built in the pushed code (envelope.ts, director.setVoice, critter talkLevel) but marked OPEN. Checked: typecheck passes on 6c7caa9 (clone, real engine); envelope numbers right; rendered `duo` with a synthetic voice clip through the real director (open on loud, closed on silence, small on quiet, no clip = old flap). Docs fixed (TASKS T13 + notes, CATALOG). NOT checked: a real voice, export. Disk sizes match the push.
- S15b: T6: built `frog` and `mouse` (registered, looked at with all faces and palettes; frog is low-contrast on the meadow), fixed the dog's sad ears (floppy ears now hang in). Typecheck passes. Still NOT seen in the real Studio. Accessories kit is the only T6 piece left. Saved to the disk, sizes checked.
- S15: T14 WIRED (the files sfx2.ts, synth.ts, ambience.ts, scenes/sound-sheet.ts were on disk/GitHub but not connected, so typecheck failed): sfx.ts merges kit 2, engine index/scene/mixer/exporter/Studio carry `ambience` cues, director word `ambience:`, scene `sound-sheet` registered. Fixed stage.ts type error; stage now warns when two characters share a slot. Typecheck passes; Node-in-browser test: 63 sounds finite, beds start/stop/cross-fade right, mix deterministic. NOT HEARD (Claude cannot listen): levels (`ambienceGain` 0.5, sfx2 peaks) are guesses. Files written to the disk, sizes checked.
- S14: built Studio scene `stage` (any registry character by script word: `pig`, `pig:grey`, `pig@right`), first in the Studio list. No Log line was left; found by S15.
- S13: T6 partly done: 7 new species (cat pig fox dog bear chick sheep) + 2 palettes each, `kit.ts`, `earDir` in critter.ts, Studio scenes `cast-species` and `cast-palettes`. Sandbox typecheck passed on GitHub dfc515c + these files; all faces rendered and looked at. NOT run on the real disk, NOT seen in the real Studio, NOT usable in scripts yet (director cast limit, see TASKS "T6 notes"). Disk has an unexplained `scenes/sound-sheet.ts` (not in index.ts, not S13's).
- S12: checked T5 (8 backgrounds x 3 moods): real-project typecheck passes, rendered `bg-sheet` + night stills + `duo` through the director with `set:` words; registered `bg-sheet` in the Studio; quirks in TASKS.md "T5 notes". Docs updated. NOT seen in the real Studio yet.
- S11: T8/T9 checked (typecheck + stills), shake edge bug fixed. T7 built: 20 effects, rendered and looked at, saved file sizes match the tested copy. Added VISUAL_QA Method F. NOT seen in the real Studio yet.
- S10: T8 camera moves + T9 transitions written (cameras.ts, transitions.ts, registered). NOT run: needs typecheck + the 6 rows in TASKS.md "T8/T9 notes".
- S10: T0 DONE, human-confirmed.
- S8: T4 done. 25 card props + coin, helpers in props/kit.ts, `prop-sheet` scene. Rendered and checked, incl. 270px width; saved file sizes match the tested copy. Needs the human's `npm run typecheck`.
- S7: T1 done. Faces and 15 moves rendered and checked; fixed raised arms over the face (critter.ts arm x/y). Needs the human's `npm run typecheck`. Method D added to VISUAL_QA.md.
- S6: story prompts P1-P4 now in docs/story/ with BUILDER_CARD_TEMPLATES (story-free task cards for builders); P4 outputs the Studio's `caption // direction` rows.
- S6: rim fix in vol(); handoff trimmed (old text in HISTORY.md); TASKS.md board; story prompts now live in docs/story/ (builders do not read them).
- S3-S5: director + 16 actions, 22 sounds, script editor, animated meadow. See HISTORY.md.
- S1-S2: engine, Studio, character kit, final assembly. See HISTORY.md.
