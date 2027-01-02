# STATE — the board (single agent; max 90 lines; keep it CURRENT, rewrite old notes, do not stack them)
History (read only if a detail is missing): ../trashbin/STATE.full-2027-01-02.md (older: -12-31, -12-27, -12-21, -12-20, -12-18)

## ALWAYS (creator 2027-01-02): log the task here BEFORE starting it, and the result after. A chat can be cut off at any moment.

## Now (session 190)
- TASK (2027-01-02): DeepSeek limit reset. A/B old vs lean prompt, then judge the replies. RESULT so far: story-lean.md is on disk; no ds-10+ yet; waiting for the creator. No code changed.
  Files: idea 'she won't give the key back' -> ds-10 (old) + ds-11 (lean); 'one friend is hiding something' -> ds-12 (old) + ds-13 (lean).
- TASK (creator 2027-01-02): fix the STORY problems all test videos have (they will not say which). Judge new DeepSeek replies, fix story.md or the app, ask for new ones. Camera items below wait.
  History: ds-1..3 joke tag 3/3, countdown, copied example -> new example + CHECK 6 lines. ds-4..6 joke tag 1/3, invented stakes, copied example's skeleton. ds-7..9: ds-9 good, ds-7 fair, ds-8 poor (countdown despite the rule). DeepSeek breaks written rules: do NOT pile on more.
  DONE, SAVED: close-up no longer pushes the talker off screen (Episode.tsx). 'puts X on <thing>' now gets a note back to the writer (compile.ts) and story.md says things cannot be joined (selftest added). Sandbox: selftest PASS, verify fails only sounds. Motion not watched; not tried with DeepSeek.
  Left: thing cut at side (mostly background things). Later: ds-9 'gem breaks' at the reveal, though the line says it broke earlier.
  NEXT: new DeepSeek replies (ds-10..12). Agent next: name tag under bubble (2x), bent vs fixed crown looks the same.
  DONE (2027-01-02): NO two-message split (creator rejected it). Researched; wrote prompts/story-lean.md (~1250 words vs 6600; story method first; ~35 commands; app unchanged). 35 shapes read by the app. NOT TRIED with DeepSeek. When the limit resets: A/B old vs lean on the SAME 2 new ideas; if lean wins, move it to src/dist (update selftests).
- Done and on disk (sessions 183-184): only the story's main thing gets a close-up (first+last); held close-up no longer bobs; shared view not zoomed; pans ease in and brake (MAXV 900, ACC 2000). ds jerks 23->9, reversals 40->26. Motion not watched by eye.
- DONE, SAVED (Episode.tsx punchOk): punch_in skipped when the camera travels >100 px in the next second (9 ds: only ds-18c 71.9 skipped). Selftest PASS, no new frame faults; no automated check added.
  ds-18c 70-75 s pans are MOTIVATED (nib speaks from the far end, then walks across): left as is.
- NEXT: the opening zooms out in 0.3 s at ~3.5 s (ease it); then friends walking through each other (ds-18c first 10 s).
  Tried, NOT kept: aim the entrance pan at where the walker stops: no real gain, selftest 'door seen' fails (seeing the door is intended).
  Tried, NOT kept: no pan if the talker is whole and nobody is half cut: no change in numbers.
  Measured: STANDING friends are too far apart for one picture only 1% of the time, so spacing is not the cause.

## Creator TODO
- git commit + push. Then the A/B in 'Now': a new DeepSeek chat for EACH of the 4 files (old = prompts/dist/story.md, lean = prompts/story-lean.md); save whole replies as app/out/ds-10.txt ... ds-13.txt.
- Watch one test story: does the view switching still bother you?

## Creator rules (newest wins)
- Never ask what is wrong with a video or reply; they will not share their idea or its reply. Finding faults is the agent's job.
- "continue" = the agent's recommendation (best for long term). They only say "continue" and git push.
- NEVER ask for or mention voice recording until the agent says the video passes all quality checks as a TikTok viewer.
- They CANNOT run commands. Work by reading + sandbox checks (git clone https://github.com/kayicp/tools); say what is unverified.
- Save to disk after every fix (START.md). Long checks run in the background.
- Judge MOTION, not only stills.

## Camera: the creator's complaint, TOP priority (spelled out 2027-01-02)
1. Sudden view switches between characters/things "competing" for the camera. 
2. Half-left friend facing left / half-right facing right is tiring.
Zooms, pans, snaps are fine IF done like a pro (film editing rules: one clear subject per view; cut only for a reason; friends keep sides; matched eye height and looks; ease in/out, then hold).
Done:
- Calm camera (creator picked A): one view of everyone; only close-up of a friend is the opening. Long unchanged pictures are INTENDED: do not add cuts back (frame-check "unchanged >6 s" ~60% is expected).
- A standing friend faces into the picture (Episode.tsx turnIn): outward frames ds-9 2%, ds-18c 2%, ds-19 0%. Stills not checked.
- Thing close-up holds >= 2.8 s, at most one per 8 s. View moves ds-18c+19+9: 52 -> 39. Selftest PASS; motion not watched.
Left: see NEXT above; opening zooms out in 0.3 s at ~3.5 s.
Tried, not kept: slower push (PUSH_IN 0.5-0.7) fails the zoom selftest, left at 0.35 (do not weaken the test).

## Seen, not fixed (after the camera)
- ds-18c first 10 s: friends walk through each other (~0.8 s); the thing line 1 names (crown) shows only ~6 s later.
- The thing a line is about is often off screen (ds-19 umbrella, first 20 s).
- Friends face the viewer and hardly look at each other (acting.ts gaze is small, listener only).
- Low (creator): washing hard to see, floor fills bottom third. Watermark is NOT a problem, do not move it.
- Creator says many important things in ALL test videos still need fixing, without saying what.

## Open, minor (LEFT on purpose; reopen only if a new story shows it)
- A SEE timed on a spoken word uses its FIRST occurrence (compile.ts at()).
- A pair overlaps a little (GAP 320 vs head ~315 + rat ears). ds-5 far give: loaf crosses the middle friend.
- "bun knocks" shows only a lean + sound. park_gate does not swing on "opens the door" (needs art).
- In a close-up the bubble slides across the face for a split second.
- Held ticket tiny, under watermark; cart "driving" looks like a market stall; no cat art.
- Reading script loses the (how to say it) note on lines with numbers (session 126, not re-checked).
- Story prompt: new "plant the turn" and "trouble in line 1" rules judged OK on ds-15c/18c/20c; logic hard to follow in 18c, 20c: if a real reply is hard to follow, add a plain-logic check to story.md.

## Sandbox recipes
- Real page: `npx tsx scripts/app.ts` + global playwright, paste into 'Paste the reply...', speed 4x, screenshots.
- Frame faults: scripts/frame-check.ts (random + --file). Stills: `npm run frames -- --file <story>`; scripts/fuzz.ts.
- Stills need: stub src/fonts.ts (or Fredoka from npm @fontsource/fredoka into fontdata.ts, never write to disk), STORYVID_BROWSER=/opt/pw-browsers headless shell, and repair() + validate() before rendering.
- Sounds: apt fluidsynth + fluid-soundfont-gm. Without them verify fails only "every listed sound has its file".
- Test stories: app/out/ds-*.txt on the creator's disk (copy into the sandbox).

## Queue (top = next)
1. The camera (above), then "Seen, not fixed".
2. Creator's notes on a watched story (if they volunteer any).
3. First real season / story with DeepSeek (creator-gated), then `npm run wishes`.
4. Voice clips in page renders: waits for one real clip (see voice rule above).
5. Art: more backdrops only when a story needs them (menus.ts BACKDROPS + strip + index.tsx + spots.ts + implemented.ts).
6. Sound PARKED by the creator: do not reopen unless asked.

## Decided (creator; details in SPEC and the full history)
- NAMING: old demos never block a rename; names the SAVED SEASON uses are never renamed (season/current/palette.txt). verify enforces it.
- PROMPT = APP: whatever the app can do or draw, prompts/src/story.md teaches in the SAME change, plus a selftest sentence. Story-craft teaching in story.md is ALLOWED (creator 2027-01-02, replaces the old limit).
- NO BUILD LIST for scripts: unknown SEE/things are warnings in the notes pasted back to the writer. Writer = DeepSeek V4.1 Flash.
- Staging never blocks a video: continuity/things/not-on-screen are warnings.
- Style: new backdrops use assets/src/backdrops/style.ts kit(); LOOK at renders before showing. Keep the current art style.
- TASTE: cute, soft, clean, quiet; no realistic sfx; music not high, not bass-heavy. No big-circle close-up (zoom instead). No time-skip card. No bigger characters.
- Watermark "(c) anonfiniti" (do not move). Pace lives in pace.ts only. One of each item. Only the CURRENT season is kept.
- Art approved, do not redraw: bunny, rat, burrow_village strip.
- Delete = move to ../trashbin/. Never touch the ICP files in ../.

## Where things live
app/src: compile (SEE words -> events), world (walking, spacing), camera, shots, zoom, effects, Episode.tsx (renderer), things, looks, repair, validate, check, mix, voice, menus, catalog, schema.
assets/src: characters/, backdrops/ (strips, style.ts, spots.ts), items.tsx. assets/audio/tools: make_sfx.py, make_music.py, dsp.py.
app/web: main.tsx (page), Extras, Voice, PreviewSound. app/scripts: app, verify, selftest, report, showcase.txt. Walkthrough: ../GUIDE.md.
Safe zones: text/faces x 120..960, y 240..1260. Components are pure functions of props (no hooks, timers, random).
