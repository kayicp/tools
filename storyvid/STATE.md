# STATE — the board (single agent; max 90 lines). Full old log: ../trashbin/STATE.full-2026-12-18.md (items 0..0ah, read only if a detail is missing)

## Creator TODO (one batch; everything written since the last PASSED typecheck is unverified: see "Resume here")
RESULT 2026-12-19: typecheck, prompts, season demo, `npm run app` page checks (hands, silence, bakery look, render panel, art gallery) all done: "look good". Skip those. Still open: nothing from before.
NEW this session (wishes, blind-written, never compiled). From storyvid/app, paste ALL output of each:
 1. `npm run typecheck`   (new: src/wishes.ts, scripts/wishlist-io.ts, scripts/wishes.ts; edited: season.ts, budget.ts, scripts/season.ts, package.json "wishes"). Any error = tell me the text.
 2. `npm run prompts`, then open ../prompts/dist/p07-script.md: the NEW-THING BUDGET must list reasons A, B, C, D ("A new: name is allowed ONLY if...") and the PALETTE format must have a `wishes:` line. p01 must have a `WISHES:` line in its OUTPUT FORMAT. No "unknown marker".
 3. Old demo must be UNCHANGED (no WISHES section): `npm run season -- --file ../SPEC/examples/series.world.example.json --file ../SPEC/examples/episode.world.example.json --file ../SPEC/examples/palette.demo.txt`
 4. New demo: the command and the expected output are in the header of ../SPEC/examples/palette.wishes.demo.txt (it uses STORYVID_WISHLIST=/tmp/wish-test.json so your real list stays clean; run it twice, then `npm run wishes`). Tell me any line that differs.
Questions I could not answer from the files: does Remotion's Player play blob: audio inside <Sequence> (needed later for voice); render speed with the sunset/night colour filter on the T430; does `tsx` resolve when app.ts spawns it.

## Decided (creator; details in SPEC)
- Story first: build whatever the story needs. WAM never writes coordinates; the app ENFORCES continuity (SPEC/03 F): no pop-in/teleport/vanish; magic entrances (poof|drop|dig) and exits (poof|zoom_up|dig) are explicit.
- Things: pick_up/put_down/give/reveal conventions (things.ts). Area change = walk to a door/edge, fade_black, enter in the next area (doors are NOT paired by name). time_skip = fade, 0.5 s black, first line after it carries the time cue as a caption (NO card).
- Silence (2026-12-18): voiceover `pause` field, SAID/SHOWN/SILENT beat tags (p05/p06), PAUSE lines (p07), reaction event inside the silence (p08), SOUND OFF (p03) -> VISUAL SIGNATURE (p04) -> used in every episode.
- p04 backdrop = option A: story first, p08 "old way" covers backdrops without spots. Spots exist for burrow_village and bakery_inside (p08 SPOTS block is generated from spots.ts).
- SEASON PALETTE + BUDGET (creator idea 2026-12-19, SPEC/04): p07 turn 2 ends with a PALETTE block so the BUILD LIST is known BEFORE p08; p08 copies palette names, at most ONE extra new: per episode. Adaptive budget (budget.ts): max new: names per season in 6 groups, stage open/growing/mature from the library score. Over budget is reported, never an error. Thresholds and caps are MY GUESSES (OPEN_BELOW 100, GROWING_BELOW 170, CAPS, STAGE_OVERRIDE): tune after the first real season.
- CRITICAL ONLY + WISHES (creator idea 2026-12-19, SPEC/04): reasons that let a new: name pass shrink with the stage (WHEN in budget.ts: open A-D, growing A-C, mature A-B; A = twist/finale/cliffhanger needs it, always allowed). Everything else = WISH: closest menu name is drawn, `wanted=menu_name` goes on bible `WISHES:` (p01, kept by p02) or palette `wishes:` (p07). Season check lists/flags wishes; `--save-wishes` keeps them in app/wishlist.json; `npm run wishes` ranks them; wished in 2+ lists = build next. p08 uses the stand-in, never new:wanted.
- Engineer's call 2026-12-19: episode.bakery.example.json is a TEST fixture only, NOT a second few-shot in p08. Page renders go to an OS temp folder; API only answers 127.0.0.1/localhost and JSON POSTs. Voice clips are NOT in page renders yet.
- Voice ON HOLD until the video is done: per-line clips, phone realme 10 (WAV, STANDARD mode, quiet room, 15-20 cm, 2 s silence at start, ~1.5 s between lines). Needs ONE real phone recording to learn the format.
- Art approved, do NOT redraw: bunny + rat (candy layering, rim shadow), burrow_village strip. Facing polish, rain, shadow tone = deferred by creator.
- Craft rules (2026-12-19, engineer's call): general screenwriting craft only (voice, friction, specificity, escalation, planted clues). I do NOT know what performs best on TikTok; no retention claims. Rules are checkable lines because a weak WAM follows those best.
- Old story = test fixture only. Creator holds p01-p08 (no new story yet; p01 dry run waits until a real story starts). Since p01, p02, p04, p07, p08 changed, re-run `npm run prompts` and use the NEW p01..p08 for the first real season (older chats have no palette/wishes).

## Queue (top = next)
1. Creator verification batch above, then fix what it shows.
2. [art] More backdrops (carrot_stand, backroom, paper_tower): only when a story needs them; add to menus.ts BACKDROPS, strip in assets/src/backdrops/, register in index.tsx + spots.ts + implemented.ts.
3. [app] Voice clips in page renders (audio upload to the render job). Do after the creator has recorded ONE real clip.
4. [art] Remaining actions (only `idle` counts as built in needs.ts: check what Episode.tsx really draws), speed_lines, screen effects, caption styles (`captionStyle` not used by the renderer yet), rain, shadow tone by time of day. When `npm run wishes` has a "BUILD NEXT" entry, build that first.
5. [audio] Music generator into assets/audio/tools/ (street_bouncy + home_cozy + music.manifest.json; creator listen check). ~30 more SFX; when one is made add it to IMPLEMENTED_SFX (implemented.ts). Mixing + ducking.
6. [app] M1 Whisper on the T430 (speed/compat unknown; fallback = tap-along sync). Then voice with per-line clips.
7. Warning when an event happens >1 screen from the speaker within 1.6 s (framing.ts; not calibrated).
8. [app] After the first real season: tune budget.ts thresholds/caps and the WHEN reasons; optionally make the page's main check also compare an episode's new things with the palette (today only the Season check does).

## Resume here
2026-12-19 (session 3): built CRITICAL ONLY + WISHES. New: app/src/wishes.ts (parse `a=b` pairs, wishlist merge/dedupe by hash, ranked text), scripts/wishlist-io.ts (STORYVID_WISHLIST override), scripts/wishes.ts (`npm run wishes`), season.ts (`wishBatchesOf`, paletteOf reads `wishes:`, report has PROBLEMS IN THE WISHES / WISHES, bible-only text mode), scripts/season.ts (`--save-wishes`), budget.ts (WHEN reasons per stage + wish rule in budgetPrompt; fix text mentions wishes), prompts p01 p02 p07 p08 edited, SPEC/04, SPEC/examples/palette.wishes.demo.txt (hand-computed expectations). NOTHING compiled or run this session (file tools only).
Known risks: a weak WAM may write wishes with spaces or prose (parser says "cannot read"); the script may name the wished thing while the picture shows the stand-in (report warns; creator edits the line or grants the wish); bible wishes are only seen if the creator also runs the check on the p02 reply (`npm run season -- --clip --save-wishes` on it); palette parser still expects `group: a, b, c`; p07 turn 2 grew again.
Where things live: app/src = timing.ts, world.ts, camera.ts, continuity.ts, things.ts, framing.ts, validate.ts, needs.ts (BUILD LIST), budget.ts, wishes.ts, season.ts, extract.ts, Episode.tsx (renderer); assets/src = characters/, backdrops/ (VillageStrip, BakeryStrip, spots.ts), items.tsx, held.tsx, emotes.tsx, implemented.ts; prompts/src p01-p08, p10 (`npm run prompts` -> prompts/dist); app/web = main.tsx (page), Extras.tsx (season check, prompts, gallery), Voice.tsx; app/scripts = app.ts (server), render.ts, load.ts, check.ts, season.ts, wishes.ts, wishlist-io.ts.

## Done (short)
- SPEC 00-05 + fixtures (series/episode.example = old slot format; *.world.example + episode.bakery.example = world mode; palette.demo.txt, palette.wishes.demo.txt); schema v1.0 + world model + camera + continuity + things + framing; validator with did-you-mean errors.
- App: Remotion render (1080p 2.0x realtime on the T430), prompt builder, contact sheet, frontend: paste/check/build list/scrubbable preview, render + download MP4, prompt copy buttons + art gallery, season check + budget + wishes, timing engine for per-line clips, voice.ts + Voice.tsx (written, untested).
- Art: bunny + rat, 16 expressions, 5 accessories, 12 emotes, 18 item icons, held art (carrot, watering_can, magnifier, scroll), burrow_village + bakery_inside with time-of-day looks.
- Audio: make_sfx.py + 10 SFX. Prompts: p01-p08 + p10 (p10 waits until posting time). Craft rules in p01-p07 (checked visually by the creator on the page; WAM-untested).
- Safe zones: text/faces in x 120..960, y 240..1260; avoid x>780 below y 840. Machine: i5-3320M, 11 GB, fluidsynth + ffmpeg.

## Notes
- Components are pure functions of props (Remotion renders frames out of order): no hooks, timers, random.
- Music: ORIGINAL, cozy pet-social-game feel, loopable; deliver OGG/MP3 via ffmpeg. Never copy existing melodies.
- `--stdin` may cut very long single lines (~4000 chars) on a terminal; use `--clip` if so (unverified).
- npm warns of 3 moderate vulns + esbuild install script: harmless so far.
- app/wishlist.json (when it exists) holds only wished NAMES + counts, no story text; keep it in git.
