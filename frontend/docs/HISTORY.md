# HANDOFF (read this first, update it at the end of EVERY work session)

If you are a Claude picking this up: read this file, then ENGINE.md, then docs/STYLE_GUIDE.md. Do not ask the human to re-explain the project. When you stop (limit, end of work), update the sections "Current state", "Next" and "Log" below, so the next Claude can continue. Commit with git if you can.

## The project (one paragraph)

The human makes TikTok explainer videos (1080x1920, vertical) about money/economics with cute animal characters (bunnies, rats, coins). They refuse image generators (unreliable) and CapCut (watermark). So everything is drawn in code and rendered to mp4 in the browser by this engine. Another AI writes stories, captions and visual briefs; builder Claudes (you) make the visuals WITHOUT knowing the story (docs/PIPELINE.md).

## The human (working agreement)

Not a programmer. Wants: maximum honesty, no wasted tokens, plain simple language. Before work, say what role you take and why. When asking questions give options, each with tradeoffs, plus your recommendation and why. If you don't know, say so. If you are weak at something, say what the human should do instead. After finishing, suggest outside-the-box ideas. They want quality pushed beyond the obvious ("you can do more").

## Hard decisions already made

- Style: flat 3-tone, hand-cut shapes, NO outlines, NO gradients (docs/STYLE_GUIDE.md). The first attempt violated this and was rejected.
- No CapCut, no image generation. The ENGINE must do final assembly: captions (read from a project file), voiceover, SFX, music, export mp4.
- Captions are text the human provides (captions.txt / .json / .srt, in the project). Visual builders stay story-agnostic. Keep the caption band (y 1020-1320) free of important visuals.
- Voiceover is recorded by the human and loaded in the Studio (file picker exists). Export muxes it as AAC if the browser can encode AAC.
- Frame rate stays 30 (24 only saves render time and looks choppier for bouncy cartoon motion; 60 doubles export time for no TikTok gain).
- Plain TypeScript + Canvas2D. No React for the engine. mediabunny + WebCodecs for mp4.
- TikTok safe zones in src/engine/stage.ts are conservative guesses (no official numbers exist). Human should verify on a phone.

## Current state (end of session 1)

VERIFIED by the human: `npm run typecheck` passes; `npm run studio` works; the old demo scene played; Export MP4 produced a playable ~8 MB file; cover PNG export works.
DONE and rendered/looked at by Claude in a sandbox, NOT yet seen by the human in their Studio:
- engine additions: `organic()` in shapes.ts, `camera.ts` (Camera, shake), layout constants in stage.ts (GROUND_Y, AIR_Y, CHAR_SCALE, SLOT_X), `Component` in scene.ts.
- library/style.ts (`tones`, `vol`), characters/critter.ts (generic rig: 9 expressions, blink, breathing, squash, hop, talk, arm raise, ears, tail), bun.ts, rat.ts, props/coin.ts, backgrounds/meadow.ts, scenes/cast.ts (cast-sheet, cast-motion).
- Claude typechecked these with strict flags in the sandbox (clean). Not yet run through the human's `npm run typecheck`.
NOT BUILT: brief loader/interpreter, SRT/captions loader in Studio, audio engine (voice mixing, SFX synth, music), transitions, particle effects, more characters/props/backgrounds, named actions library (enter-bounce, wave, ...) mapping to CharState, validator, phrase-anchor sync.
Note: engine Captions class exists (burned-in, pop, word highlight) but is NOT used in scenes yet.

## Session 2: final assembly built (this overrides "NOT BUILT" above for captions and audio)

Built: `engine/audio/{sfx,mix,load}.ts` (10 synth effects, offline mixer with music ducking), `engine/captionfile.ts` (srt/json/txt), Studio inputs for captions/music/volumes, captions drawn over any scene, new Web Audio player clock, export with AAC (WASM fallback), `sfx` on SceneInstance (cast-motion uses it).

Tested in sandbox: sfx, mixer, caption parsing (node); a real MP4 with H.264 + AAC from exporter.ts in headless Chromium (with stub scene/renderer). Strict typecheck of new modules passed.
NOT tested: studio/main.ts, player.ts, the captions.ts shrink-to-fit change, and anything against the project's real item.ts. Never run on the human's machine.

## Session 2, round 2 (written, awaiting human test)

Human confirmed after `npm install`: Studio runs, SFX play, style "will do for now".
Built on request: script editor in the Studio (`studio/scriptPanel.ts`: row = text + voice clip + optional start; auto timing in `engine/script.ts`; saved in IndexedDB via `studio/store.ts`), `mix.ts` takes many clips, video length follows the script (`player.def` is the scene with duration overridden), animated meadow (sun rays, trees, grass, daisies, petals, butterflies). No new dependencies.
Tested in sandbox: timing + mixing (node); editor add/clips/reload/clear in Chromium with a stub engine; meadow stills with stand-in shapes. Not tested on the real project.
Known limits: scene actions and sound effects have FIXED times, they do not follow script lines. One script is shared by all scenes.

## Session 3: script lines now direct the characters (written, NOT run on the human's machine)

What it does: each script row has a second box, "Direction" (yellow text). Words: a character name, then faces / moves / talk / sounds. Example row: caption `Hello!`, direction `bun happy talk wave`. Full word list is shown in the Studio under the script ("Direction words") and comes from the scene, so it never goes stale.
- Grammar (src/library/director.ts header has it): `bun happy talk hop, rat smug` / `sfx:coin` adds a sound / `silent` mutes the automatic move sounds on that line. Several moves for one character run one after the other. A face stays until changed (blends 0.18s). A character not talking looks toward the one who is. A row with a direction and no caption is a silent beat (1.2s).
- Paste format: `[2.5] Hello there // bun happy talk` (the `//` needs spaces around it). The story AI can write this.
- New files: `src/library/actions.ts` (16 named actions from CATALOG), `src/library/director.ts`, `src/library/scenes/duo.ts` (scene id `duo`, now FIRST in the dropdown).
- Changed files: `engine/script.ts` (ScriptLine.dir, Beat, Arranged.beats, parseTypedLine returns dir), `engine/scene.ts` (SceneInstance.setBeats, directionHelp, sfx may be a getter), `engine/exporter.ts` (ExportOptions.beats, exportCover gets beats), `library/characters/critter.ts` (state.lookX/lookY now move the EYES; before, only the head tilted. cast-motion looks slightly different: rat now really looks left), `studio/main.ts`, `studio/scriptPanel.ts` (saved scripts without directions still load), `studio/studio.css`, `library/scenes/index.ts`.
- How a scene opts in: `makeDirector({ bun, rat })` AFTER setting root x/y/scale, then pass `setBeats`, a `sfx` getter and `directionHelp` in the returned scene (see duo.ts). Old scenes (cast-sheet, cast-motion, demo) ignore directions and still work.
- The Studio audit now runs with the directions applied, so hops/jumps/falls are checked against the TikTok zones too.
Tested in sandbox (node, strict tsc with noUnusedLocals/Parameters, erasableSyntaxOnly): direction parsing, timing, face blend, talk, listening gaze, sfx list, enter/exit visibility, fall-over direction, every action finite and positive over its whole length, jump height <= 230. The sandbox used STAND-IN versions of Item, engine barrel and critter types (same signatures as the real ones, copied by reading the files).
NOT tested: the real `npm run typecheck`, the real Studio UI, how it LOOKS (nobody has seen the moves rendered), the real fall-over and spin on screen, `critter.ts` eye change.
If the build is broken: FIX it forward. Do NOT use `git checkout -- <files>`: session 2 was not committed (as far as known), so that would also erase session 2's work. Commit as soon as it works.

## Session 4: more sounds; animation work waiting for files

Added 12 effects in engine/audio/sfx.ts (step grab poof kaching tada wrong scratch drumroll heartbeat rise fall splash). Usable now as `sfx:name` in a direction. Tested in node + strict tsc; nobody has heard them.
Human wants: walk, hold object, transfer object, more actions, visual effects. Plan: director keeps positions and who-holds-what (words walk:slot point:x hold:coin give:rat toss:rat drop, fx:name, cam:name), walk cycle (feet) in critter.ts, new library/fx.ts and props.
GitHub (kayicp/tools, public) is an OLD copy without the engine (last commit 2 Dec). To see renders, get the real files from the human (zip upload or push).

## Session 5 (in progress)

Building walk/hold/give/props/fx/camera in a sandbox clone of GitHub 72be1a9; delivered to the human as a git patch (animations.patch). If this note is here and library/fx.ts does not exist, the patch was never applied.

## Next (in this order)

0. Human: `cd /home/t430/Projects/tools/frontend && npm run typecheck`. If it prints errors, a Claude with file access fixes them first (paste the errors). Then `npm run studio`; the "Bun and Rat" scene opens first. Test: type 3 rows, e.g. `Hello!` / `bun happy talk wave`, `Hmm.` / `rat smug talk`, `Oh no!` / `bun scared panic`. Press play, check sound and motion, click "Audit safe zones", export. Report what looks wrong.
1. LOOK at the moves: render stills of `duo` with a sample script (VISUAL_QA.md method A, call `inst.setBeats(...)` before `draw`) for hop, jump, wave, cheer, panic, fall-over, spin at several times. Fix ugly poses. Nobody has seen them yet.
2. Mouth movement from voice loudness (now talk is a fixed flap while the line lasts).
3. Walk/point/hold actions (need slots and props): `walk-to:<slot>`, `point:<slot>`, `hold:<prop>`.
4. Update docs/WRITER_PROMPT.md so the story AI writes lines as `[time] caption // direction` using only the words in CATALOG.
5. Idea: a word timing option inside a direction (`+0.8` = start this move 0.8s into the line) so a wave can land on a specific word.

## Older list

3. Actions library: named actions from docs/CATALOG.md (enter-bounce, hop, wave, ...) implemented as functions of (t, startTime) producing CharState, plus a brief interpreter that builds a Scene from brief.json.
4. Effects and transitions: particles (seeded), confetti, coin-rain, dust-puff, sweat-drops, impact-lines; transitions fade, wipe, pop-circle. All flat style.
5. More assets: backgrounds (town-street, shop-interior, night-sky), props (carrot, crate, stall, price-sign with label, money-printer, sack, arrows), more critters via makeCritter specs.
6. Studio quality of life: scene list, "Load brief", scene duration that follows the voiceover length.

## Pitfalls learned

- Always give commands with the full `cd /home/t430/Projects/tools/frontend` first. The human ran npm in another folder and got "Missing script" (session 2, install still pending).
- Adding a dependency breaks the running Studio ("Failed to resolve import") until the human runs `npm install`. Say so up front.
- Git repo is at /home/t430/Projects/tools (`.git`).

- Do not use gradients/outlines (style). Do not make perfect ellipses for characters.
- Canvas text needs fonts loaded first (`loadFonts`). Layout numbers only in stage.ts.
- Item.set() only copies known keys; subclasses must set their own fields after super() (class fields overwrite).
- `/bin/sh` mkdir does not expand braces. The sandbox filesystem resets between tasks: everything must live in the human's project.
- mediabunny: numeric `bitrate` works; newer docs also show `quality`. H.264/AAC encode may be missing in Linux Chrome; exporter falls back and warns.
- The human's machine may be a very old ThinkPad (hostname t430): keep preview at Draft 540p, avoid heavy `layer: true`/filters.

## Log

- Session 3: script lines drive characters (director, 16 actions, direction box in the script panel, scene `duo`). Tested logic in a sandbox, nothing run on the human's machine. See "Session 3" above.

- Session 2: built final assembly (captions + audio + AAC fallback). Fixed docs that still said CapCut / gradients. No git commit possible (file access only, no shell on the human's machine).

- Session 1: built engine, Studio, export, safe-zone audit, doc pipeline (PIPELINE/BRIEF_SPEC/CATALOG/WRITER_PROMPT), then character kit. First character art rejected (gradients, outlines); rewrote in flat 3-tone. Learned Claude can render PNGs in the sandbox (docs/VISUAL_QA.md).
