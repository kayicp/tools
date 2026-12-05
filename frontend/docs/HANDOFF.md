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

## Current state (2026-12-06, session 11)
Built and typechecking (human-verified earlier): engine, Studio, script editor, voiceover, captions (srt/json/txt), music, offline mixer, 22 synth sounds, AAC export, safe-zone audit.
Characters: `bun`, `rat` (one rig, 9 faces). Background: `meadow` (animated). Props: 26 (`library/props/`). Scenes: `duo` (script-driven, first in the list), `cast-sheet`, `cast-motion`, `demo`, `prop-sheet`.
S10 built T0 (confirmed by the human: typecheck passes, Studio test as expected): `library/registry.ts` (one list per kind: props, backgrounds, fx, characters, cam moves, transitions; add a thing = one line at `// ADD HERE`), `library/propmotions.ts`, a rewritten `director.ts`, and `duo` now has a Camera. Props, `set:`, `+seconds` work in script words.
S10 built T8 (cameras) + T9 (transitions); S11 checked both in a sandbox and built T7 (20 effects, `library/effects.ts`). Waiting on the human: `npm run typecheck` + the test rows in TASKS.md "T7 notes". If errors appear, fix them FIRST.
NEXT: open tasks T5 backgrounds (recommended: biggest visible gap, only meadow exists), T6 characters, T13 mouth follows voice, T14 sounds. LEAD tasks (only if the human says you are lead): T2 walk, T3 hold/give, T10 head turn. Lead tasks are visual, so do them only with a way to render and look.
Actions (director): hop jump wave nod shake-head shrug cheer panic spin fall-over enter-bounce enter-slide-left/right exit-slide-left/right, talk, faces, `sfx:name`, `silent`.
NOT built: walk, point, hold/give/toss objects, turn-around, more backgrounds, more characters, per-word timing (`@word`), mouth from voice loudness.
Session 7 (T1): rendered `duo`, all faces and moves. They look right; the thicker rim looks good. Fixed raised arms covering the face (critter.ts). Small quirks left: TASKS.md "T1 notes". The human still has to run `npm run typecheck` once for S7's edit.
Unknown: a "session 5" note said walk/hold/props/fx/camera were built in a sandbox and delivered as `animations.patch`. That file does NOT exist in the project and `library/fx.ts` does not exist, so it was never applied. Do not assume it exists. If you have that patch, apply it and mark the tasks done.

## How to work
1. Take ONE task from docs/TASKS.md (or do the BUILDER CARD the human gives you: a story-free task from the story pipeline, see TASKS.md). Write your name/session in its CLAIMED column first (so nobody duplicates it).
2. Build it. `cd /home/t430/Projects/tools/frontend && npm run typecheck` must pass.
3. Render stills and look (VISUAL_QA.md). Add a still-test row in the Studio if relevant.
4. Update: the task's STATUS in TASKS.md, docs/CATALOG.md (BUILT/PLANNED), and ONE line in the Log below. Keep this file short: if it grows past 100 lines, move old text to HISTORY.md.
5. If the build breaks: fix forward. Never `git checkout -- <files>`.

## Pitfalls
- Always `cd /home/t430/Projects/tools/frontend` before npm commands. Git root is /home/t430/Projects/tools.
- Item.set() only copies known keys; subclasses set their own fields after super().
- Canvas text needs `loadFonts`. Old hardware (hostname t430): keep previews light, avoid many `layer: true` or filters.
- mediabunny: numeric `bitrate`. H.264/AAC may be missing in Linux Chrome; exporter falls back and warns.
- Sandbox filesystem resets between tasks: only the human's project persists. (Not always: S7 found an old leftover folder in /home/claude/p. Check before you trust it.)
- No shell on the human's machine? CHEAPEST: VISUAL_QA.md "Method F" (GitHub clone). Otherwise use VISUAL_QA.md "Method D" (copy the source into your sandbox, typecheck and render there). For new standalone art, use the cheaper "Method E".
- Save to the project after each finished batch and note progress in TASKS.md, so a cut-off session loses little.

## Log (newest first, one line each)
- S11: T8/T9 checked (typecheck + stills), shake edge bug fixed. T7 built: 20 effects, rendered and looked at, saved file sizes match the tested copy. Added VISUAL_QA Method F. NOT seen in the real Studio yet.
- S10: T8 camera moves + T9 transitions written (cameras.ts, transitions.ts, registered). NOT run: needs typecheck + the 6 rows in TASKS.md "T8/T9 notes".
- S10: T0 DONE, human-confirmed.
- S8: T4 done. 25 card props + coin, helpers in props/kit.ts, `prop-sheet` scene. Rendered and checked, incl. 270px width; saved file sizes match the tested copy. Needs the human's `npm run typecheck`.
- S7: T1 done. Faces and 15 moves rendered and checked; fixed raised arms over the face (critter.ts arm x/y). Needs the human's `npm run typecheck`. Method D added to VISUAL_QA.md.
- S6: story prompts P1-P4 now in docs/story/ with BUILDER_CARD_TEMPLATES (story-free task cards for builders); P4 outputs the Studio's `caption // direction` rows.
- S6: rim fix in vol(); handoff trimmed (old text in HISTORY.md); TASKS.md board; story prompts now live in docs/story/ (builders do not read them).
- S3-S5: director + 16 actions, 22 sounds, script editor, animated meadow. See HISTORY.md.
- S1-S2: engine, Studio, character kit, final assembly. See HISTORY.md.
