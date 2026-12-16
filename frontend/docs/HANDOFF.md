# HANDOFF (builders: read ONLY this file, then your ONE task from docs/TASKS.md)

Short on purpose (trimmed in S30, S47 and S66). The full old HANDOFF with every long session log (S1 to S29) is `docs/HISTORY_HANDOFF_FULL.md`; the full log lines S32 to S65 are at its end; older plans are in `docs/HISTORY.md`. Read them only if you must know WHY something is the way it is.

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

## Current state (S66, 2026-12-15; the request book RQ is finished, see the log)
BUILT. `npm run typecheck` PASSES and `npm run lint` is CLEAN (0 errors) as of S66 (run on a GitHub clone plus every logged disk change; NOT run on the t430 itself):
- Engine, Studio, script editor, voice (mouth follows loudness), captions, music, offline mixer, AAC export, safe-zone audit, `npm run golden` stills.
- Scene `stage` (first in the Studio): ANY registry character by script word: `pig`, `pig:grey`, `pig+hat:red+glasses@right`. Also `duo` (bun, rat), `sound-sheet`, `cast-*`, `prop-sheet`, `bg-sheet`, `demo`.
- 11 characters (bun rat cat pig fox dog bear chick sheep frog mouse; palettes; `patches`), 11 accessories (8 + apron shawl flat-cap), 8 backgrounds x 3 moods + 10 places (moods also dawn morning dusk evening dark), 52 props (26 + 7 info-graphics + 19 from the request book), 20 effects, 8 camera moves, 7 transitions, 63 `sfx:` sounds, 4 `ambience:` beds, moves (hop jump wave nod ... enter/exit slides), `walk:|run:|sneak:<slot>`, abilities `sit-down` `turn-around` `hold:<prop>`/`drop` `tap-twice:<prop>` `crowd`, 21 prop words (pop bounce ... drop). The human saw the art on the t430 ("good enough") and heard the 63 sounds ("ok") in S66.
- Creator (S43 to S47): the Studio's Create panel makes characters from pasted `CHARACTER` lines; code in `src/library/create/`; "Create words" box with a Copy all button. Spec: docs/CREATOR.md, docs/CREATOR_V2.md.
- Full lists: docs/CATALOG.md (the Studio's "Direction words" box is generated from the code and is the truth for words).

NOT BUILT: T3 give/toss/show/point (hold and drop ARE built, S64), T10 peek (turn-around IS built, S63), T16 `@word`. Unwired card moves: the stamp's wet mark, coins spilling from the tin, the carrot drifting sideways.

NOT YET CHECKED by the human (docs/HUMAN_TODO.md part A): the new request-book words (hold, tap-twice, turn-around, crowd, sit-down, the places) in a real export. The t430's real speed is not measured (`node tools/golden.mjs --speed`). If the human reports errors or ugly results: fix THOSE FIRST.

KNOWN LIMITS: walkers walk THROUGH others; no walk-in/out from off screen; front view only; 3 characters at the far slots plus `cam:push-in` or pans flag the safe-zone audit; `fx:vignette` is a hard-edged ellipse. Lint is not part of DONE-WHEN, but it is clean: keep it clean.

MODE and FREEZE (details: docs/TASKS.md "MODE"): finish the F-list, then build only what the human asks for. No new generic kits on your own. The human unfroze T2 (walking, DONE) and T3 (NOT built; only for a Claude with a shell that can render and LOOK, and only if the human says so). Allowed: fixes for what the human reports, the F-list in docs/TASKS.md, and anything the human asks for in chat (how: docs/HOW_TO_ADD.md).

NEXT FOR A CLAUDE WITH A SHELL: the request book RQ (R-001..R-038) is DONE (BUILT LIST: docs/RQ_BUILT_LIST.md). Do only what the human asks in chat or in a new request book (how: docs/HOW_TO_ADD.md). Open candidates: F6 and F7 in docs/TASKS.md, the unwired card moves above, `hold` with big props (ladder, blue-door, roster-board are untested), a darker ring color for tap-twice, run `npm run golden` and `--speed` ON THE t430 and `--accept` after looking.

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

## Log (newest first, short; full text of S32 to S65 at the end of docs/HISTORY_HANDOFF_FULL.md)
- S67 ROUND 3 (Claude C, story prompts teach the music words) DONE, text only, ON THE DISK, NOT run on any model: STUDIO.md (section 3 memory line, section 11 MUSIC block with names and one example, section 12 trick, 13, 14 TYPE music + card advice); P6 (MUSIC line in the STAGE PLAN + rules), P7 (rule 17, SELF-CHECK), P8 (check 14 + improvement idea; the output section is left to Claude A); FOLLOWUPS M and S; README; CREATE_WORDS. Names are the starters of docs/MUSIC_STYLE.md: Claude B must keep them identical in music.ts, and accept `bgm:<name>:<20..100>`, `bgm:off`, a music word before `+seconds`. I made up the limits (2 jingles per episode, a bed change at most once per 3 rows, no jingle with an sfx: in a row): B or the human can change them in STUDIO.md section 11 and P6/P7/P8. B must NOT add NEW THINGS lines for the starter names (they are in section 11).
- S67 ROUND 2 DONE (Claude B, music engine; ON THE DISK; BUILT BUT NOT HEARD). New src/engine/audio/music.ts: 8 beds `bgm:` (cozy curious hopeful bright sneaky tense sad dread; 8-bar loops of 16 to 19 s, C major/minor, 100 to 117 bpm) + 8 jingles `jingle:` (win fail reveal twist question sneak sad cozy). Wired: mix.ts (cross-fade 1 s, same bed twice = no restart, ducks ~8 dB under voice and ~7 dB under a jingle), director.ts (parse + warnings + help text), SceneInstance.bgm/jingles, stage/duo getters, exporter.ts, studio/main.ts (ONE line), new scene `music-sheet`. Volume: Music slider = beds, Effects slider = jingles. MEASURED in Node (48 kHz): no clipping, no DC, loop seam step <= 0.10 of the biggest normal step, beds within 1 dB (dread/tense/sneaky/sad on purpose 1 to 3 dB lower), jingles RMS -15 dBFS (win -19), spectral centre 450 to 1000 Hz (dread 220 on purpose). Typecheck + lint clean; tested in headless Chromium (words parse, bad names warn, no console errors). KNOWN LIMITS: (1) NOBODY HAS HEARD IT: melodies are a seeded random walk on a pentatonic scale, may sound random; `sneaky` pitch analysis says E-flat is strongest, not C (may sound like E-flat major). (2) First use of a bed renders it: 0.5 to 0.9 s on the cloud machine, maybe 3 s on the t430 (then cached). (3) A bed starts at its row's time, not on a beat. (4) `bgm:` loudness in a repeated bed row is literal (bare `bgm:cozy` after `bgm:cozy:60` goes back to 100). (5) Jingle `win` is 4 dB quieter than the others. Listening checklist: docs/HUMAN_TODO.md 4b. mp3 test files were given to the human in chat.
- S66 ROUND 7 DONE (Claude, slice RQ; ON THE DISK). Request book R-001..R-038 finished: 38 BUILT, 0 skipped, 0 aliases (docs/RQ_BUILT_LIST.md). Smoke test: all 38 `I WOULD WRITE` lines run with no warnings and were LOOKED at on one contact sheet. Typecheck passes, lint clean (clone). Golden: 137 stills rendered in the cloud, no baseline made (a baseline only counts on the t430: run `npm run golden`, look, then `--accept`; also `--speed`). This file trimmed from 23 KB; log lines S45 to S65 moved word for word to the end of docs/HISTORY_HANDOFF_FULL.md.
- S65 ROUND 6b DONE: R-002 `tap-twice:<prop>` (src/library/tap.ts + director.ts `tapRuns`): a pale paw taps a prop held by another character or placed on stage, twice, with two automatic knocks. LIMITS: rings faint on light bodies, long arm for far targets, the prop does not react. Full text in the history file.
- S67 ROUND 1 DONE (Claude, ON THE DISK; plan: docs/ROUNDS.md). Studio script panel: paste a many-line block ANYWHERE (caption, direction or time box, or the empty page; ``` fence lines are skipped); new "Script as text" box (Replace script / Copy script); direction box is now a growing textarea; "Video name" field names the mp4 and cover files; panels wider. Typecheck + lint clean; tested in headless Chromium on a clone. The S64 log line was dropped here (its full text is in the history file).
