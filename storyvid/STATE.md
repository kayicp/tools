# STATE — the board (single agent; max 90 lines; keep it CURRENT, rewrite old notes, do not stack them)
History (read only if a detail is missing): ../trashbin/STATE.full-2027-01-02.md (older: -12-31, -12-27, -12-21, -12-20, -12-18)

## ALWAYS (creator 2027-01-02): log the task here BEFORE starting it, and the result after. A chat can be cut off at any moment.

## Now (session 186)
- TASK NOW (creator 2027-01-02): 'fix/improve/polish the STORY problems that ALL test videos have' (they will not say which; story-craft teaching in story.md is now allowed). Read all ds replies, get a blind second reader, find repeated faults, fix story.md (never their story) or the app; then ask for new replies. Camera items below wait.
  Faults in 8 ds replies (me + blind reader): turn only reported; stake/want unclear; ending swaps in a quip (8/8); logic holes; unearned changes of heart; cryptic lines; countdown in nearly every one.
  DONE, SAVED (story.md src+dist): rules for each. Selftest PASS, verify fails only sounds. NOT TRIED with DeepSeek. Stand-in (haiku, 2 ideas, no old-prompt baseline): turn shown on screen, no countdown, no quip ending, plain lines; still weak: planting, soft "best friends" closers.
  NEXT for story: creator makes NEW DeepSeek replies with the new prompts/dist/story.md; judge those before adding more rules.
  Test ideas given (new DeepSeek chat each, save as app/out/ds-21..25): 21 'the crown is broken'; 22 'she won't give the key back'; 23 'one friend is hiding something'; old ideas skipped (creator no longer has them).
  TASK NOW: creator saved app/out/ds-1, ds-2, ds-3 (= ideas 21,22,23, NEW story.md) and pushed. Judging them (story + app playback).
  Found: turn/ending much better, but joke tag after the answer 3/3, ds-2 has a countdown + no real turn, ds-3 copied the EXAMPLE (@example, momo/kiki, Grandma). NOW: rewriting story.md's example to obey the rules.
  JUDGED ds-4,5,6 (session 188): joke tag after the answer 3/3 -> about 1/3. Still: invented stake/urgency (ds-4 '5 minutes' countdown), turn forced by sudden rain (ds-5), contrived logic (ds-6 padlocked lunch), ds-6 copies the EXAMPLE's skeleton (hungry, sits, 'half each', share food). DeepSeek breaks rules already written: do NOT pile on more.
  DONE, SAVED (session 188): anti-copy line in CHECK 6 (src+dist); close-up no longer pushes the current talker out (Episode.tsx, frame-check catches it). 6 ds: speaker off screen 3->0, bubble over face 1->0, no new faults. Selftest PASS, verify fails only sounds. Motion not watched.
  NEXT: new DeepSeek replies (ds-7..9). Agent next: thing cut at side (7x), name tag under bubble (2x), bent vs fixed crown looks the same.
  DONE, SAVED (session 187): new example (Tilly and Bram, 20 lines, 136 words, no joke ending), 'invent new names' note, CHECK 6 deletes a joke tag. Sandbox: selftest PASS, verify fails only sounds. NOT TRIED with DeepSeek; example not watched.
- Done and on disk (sessions 183-184): only the story's main thing gets a close-up (first+last); held close-up no longer bobs; shared view not zoomed; pans ease in and brake (MAXV 900, ACC 2000). ds jerks 23->9, reversals 40->26. Motion not watched by eye.
- DONE, SAVED (Episode.tsx punchOk): punch_in skipped when the camera travels >100 px in the next second (9 ds: only ds-18c 71.9 skipped). Selftest PASS, no new frame faults; no automated check added.
  ds-18c 70-75 s pans are MOTIVATED (nib speaks from the far end, then walks across): left as is.
- NEXT: the opening zooms out in 0.3 s at ~3.5 s (ease it); then friends walking through each other (ds-18c first 10 s).
  Tried, NOT kept: aim the entrance pan at where the walker stops: no real gain, selftest 'door seen' fails (seeing the door is intended).
  Tried, NOT kept: no pan if the talker is whole and nobody is half cut: no change in numbers.
  Measured: STANDING friends are too far apart for one picture only 1% of the time, so spacing is not the cause.

## Creator TODO
- git commit + push. Then new DeepSeek chat per idea with prompts/dist/story.md: 'the crown is broken', 'she won't give the key back', 'one friend is hiding something'; save as app/out/ds-7, ds-8, ds-9.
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
