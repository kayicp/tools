# STATE — the board (single agent; max 90 lines). Full history (read only if a detail is missing): ../trashbin/STATE.full-2026-12-27.md (older: -12-21, -12-20, -12-18)

## Creator TODO
The creator CANNOT run commands (2026-12-26). Do not ask them to. Work by reading + sandbox checks and say what is unverified.
- Watch one story in the page: does the bed scene look right, and are close-ups clear?
- Paste the warnings the page shows after a real DeepSeek reply (the notes box). That tells which mistakes to automate next.
- Voice: one real clip is still untested (realme 10, WAV, quiet room).

## Resume here
2026-12-27 session 110 (sandbox + written to disk; creator: "keep going": prompt, sfx, music, app, visual): (1) reader takes ~60 more AI phrasings (compile.ts IDIOMS batch 4, phrasing.ts) and no longer drops emoji / {SEE} lines; self-test "reader". (2) new sounds munch/swish/tap_tap/firework, in the prompt too; existing sound files measure clean, not heard. (3) bed: sleeper now propped on the pillow, no blanket unless "tucks in" (creator: blanket may go); close-up name tags no longer cut off. Stills only, not seen moving. verify All PASS in sandbox incl. sounds. Page looked at (empty state only; Sounds hint no longer asks for a terminal). fuzz 2000 unchanged (off screen 4, jump 2). Next: those leftovers, or the creator's notes on a watched story.
2026-12-27 session 109 (sandbox + written to disk): new scripts/fuzz.ts (random stories, frame checks). Fixed from it: standing apart no longer pushes anyone past the set's edge (world.ts EDGE); camera leaves early for a next speaker who would be out of the picture; a walk ordered right after "comes back" waits for them (bug from session 107). Left per 2000 stories: speaker off screen 4, jump 2. verify: all PASS except sound files (sandbox). Creator cannot make stories/prompts now.
2026-12-27 session 108 (sandbox + written to disk): camera MAXV 1100 (creator agreed; speaker off screen 2 of 2300 frames); reader takes "falls down", "moves closer", "trembles with fear" etc. (compile.ts); self-test "motion" (no jumps, pan cap). Still warns on purpose: sneezes, skips, tiptoes (no target), licks lips, taps foot. Open: names at top edge in close-ups (unchecked). verify: all PASS except sound files (sandbox).
2026-12-27 session 107 (sandbox at 3bcb329 + written to disk): motion audit (every frame, 4 stories) found leave-then-return teleport across town; now 0.6 s gone first (world.ts AWAY). Camera hits its cap MAXV 1500 px/s on long pans (asked creator: slower?). verify: all PASS except sound files (sandbox).
2026-12-27 session 106 (sandbox + written to disk): a thing on the floor keeps its place from landing to pick-up (world.ts placeThings; the old fan/aside in Episode.tsx is gone; self-test "floor things"). A passer-by is never between a holder and the held thing: time-of-day tint is per body (one wrapper filter made a single layer), every body has its own rank. Checked on night stills, not in motion. verify: all PASS except sound files (sandbox). Creator declined: watermark move.
2026-12-27 session 105 (sandbox + written to disk): name tags of non-talkers fade to 50% while a character talks (creator); whisper bubble text bigger/darker; video now ends on who stays, not on the leaver's empty door (camera.ts rule 0). Stills only, not seen moving. Offered: move watermark off the feet; soft backing for narrator text. Creator does NOT write scripts: no script-editing prompt.
2026-12-27 session 104 (sandbox clone e9c7ce0, written to disk): tuck-in blanket redrawn in house style (creator: it broke the style; Episode.tsx Blanket); soup pot + easel for stir/draw (WorkProp); story.md says what caring/chore commands look like + 4 tested moments (src + dist + selftest). Busy hands + living world (session 103 NEXT) are built; stills of them looked at once, not seen moving. verify: all PASS except sound files (not generated in the sandbox); typecheck clean.
2026-12-27 session 103 (sandbox + written to disk): creator wants all 4 richness groups. DONE: caring (pat, hold hands, feed, share food, tuck in, put hat on friend) + outfits (puts on/takes off). verify All PASS, some stills, not seen moving; feed/share/crown not looked at. NEXT: busy hands (cook stir sweep wash plant draw fix), then living world (leaves butterfly lights fireworks balloon).
2026-12-27 session 102 (sandbox + written to disk): creator: discard A/B/C; automate so DeepSeek makes fewer mistakes. Built: name typos, "SEE x" without colon, bracketed directions, "starts to X", adverbs/together (compile.ts read(), phrasing.ts) + selftest. Guessed mistakes, no real reply seen. verify All PASS. NEXT: from real warnings; then shorten story.md rules the app now covers.
2026-12-27 session 101 (sandbox + written to disk): creator: DROP the bigger-characters idea; wants richer story and animation. Built automatic acting (src/acting.ts: ? ! ... shape the speaker, listeners lean and nod); story.md + dist + selftest. verify All PASS, stills looked at, not seen moving. NEXT: the creator's A/B/C pick above.
2026-12-27 session 100 (sandbox clone fe46089, written to disk): fixed (1) a friend who answers no longer walks onto the sleeper's bed (compile.ts walk-over + selftest): the sleeper stopped short by the bookshelf and the friend was off screen. This was very likely the old "bed scene fix" question; do not shrink the sleeper unless the creator still asks. (2) close-up words no longer cover the thing (Episode.tsx CLOSEUP_FLOOR). verify All PASS, stills looked at, not seen moving.
Seen, not fixed (minor): held candle overlaps a floor cup; things gather at feet across scenes; names can touch the top edge while a close-up pushes in.
Sandbox stills: stub src/fonts.ts, use /opt/pw-browsers headless shell, and pass the episode through repair() + validate() before rendering (skipping it gives a false NaN zoom).

## Queue (top = next)
1. Creator's notes on a watched story.
2. First real season / story with DeepSeek (creator-gated), then `npm run wishes`.
3. Voice clips in page renders: written, NOT run; waits for one real clip.
4. Checks: scenery-word check; warn when an event is >1 screen from the speaker within 1.6 s; repair.ts 'dots' placeholder is a guess.
5. Art: more backdrops only when a story needs them (menus.ts BACKDROPS + strip + index.tsx + spots.ts + implemented.ts).
6. Sound PARKED by the creator: do not reopen unless asked.

## Decided (creator; details in SPEC and the full history)
- NAMING: old demos never block a rename; names the SAVED SEASON uses are never renamed (read season/current/palette.txt first). verify enforces it.
- PROMPT = APP: whatever the app can do or draw, prompts/src/story.md teaches in the SAME change, plus a selftest sentence. story.md has NO story-craft lessons: idea, cast, app limits, format, example.
- NO BUILD LIST for scripts: unknown SEE/things are warnings in the notes pasted back to the writer. Writer = DeepSeek V4.1 Flash.
- Staging never blocks a video: continuity/things/not-on-screen are warnings.
- Style: new backdrops use assets/src/backdrops/style.ts kit(); LOOK at renders before showing. Camera/effects gentle.
- TASTE: cute, soft, clean, quiet; no realistic sfx; music not high, not bass-heavy. No big-circle close-up (zoom instead). No time-skip card.
- Watermark "(c) anonfiniti". Pace lives in pace.ts only.
- Art approved, do not redraw: bunny, rat, burrow_village strip.
- Only the CURRENT season is kept (season/current). Delete = move to ../trashbin/. Never touch the ICP files in ../.

## Where things live
app/src: compile (SEE words -> events), world (walking, spacing), camera, zoom, effects, Episode.tsx (renderer), things, looks, repair, validate, check, mix, voice, menus, catalog, schema.
assets/src: characters/, backdrops/ (strips, style.ts, spots.ts), items.tsx. assets/audio/tools: make_sfx.py, make_music.py, dsp.py.
app/web: main.tsx (page), Extras, Voice, PreviewSound. app/scripts: app, verify, selftest, report, showcase.txt. Walkthrough: ../GUIDE.md.
Safe zones: text/faces x 120..960, y 240..1260. Components are pure functions of props (no hooks, timers, random).
