# STATE — the board (single agent; max 90 lines). Full history (read only if a detail is missing): ../trashbin/STATE.full-2026-12-31.md (older: -12-27, -12-21, -12-20, -12-18)

## Creator TODO
- git commit + push (session 181: app/src Episode.tsx, phrasing.ts, STATE.md).
- Make your own story with the current prompts/dist/story.md and watch it (tests are done).
- git commit + push (session 178: app/src/compile.ts, prompts/src+dist story.md, STATE.md).
- git commit + push (session 177: app/src shots.ts, Episode.tsx, app/scripts/selftest.ts, prompts/src+dist story.md, STATE.md).
- Make your next story with the NEW prompts/dist/story.md (copy it again into a new DeepSeek chat).
- git commit + push (session 176: app/src shots.ts, compile.ts, timing.ts, app/scripts/selftest.ts, STATE.md).
- git commit + push (sessions 172-173: app/src Episode.tsx, shots.ts, world.ts; STATE.md).
- Try your own idea: paste prompts/dist/story.md into DeepSeek (new chat), idea at the bottom, then paste the reply into the app page. You never have to show the agent the idea or the reply.

## Creator rules (newest win)
- Never ask them what is wrong with a video or reply; they will not share their idea or its reply. Finding faults is the agent's job.
- They only say "continue" and git push; "continue" = the agent's recommendation (best for long term).
- Do not ask for voice lines until the agent has said the quality is high enough.
- They CANNOT run commands. Work by reading + sandbox checks (git clone https://github.com/kayicp/tools, public); say what is unverified.
- Save to disk after every fix (START.md). Run long checks in the background, never sleep-wait.

## Resume here
2026-12-31 session 166 DONE, SAVED (validate.ts, pace.ts): one-scene replies are fine. Scripts never showed the 5-8 scene warning (only the JSON path did); the unused minimum is removed. ds-1..8: 0 errors, 0 warnings. Sandbox verify PASS except sound files. STATE.md shrunk.
VERDICT: app + prompt are good enough for the creator's own idea. Do not comb ds stories further without a new fault.
NEXT: see session 167.
2026-12-31 session 167: creator tried their own idea and is NOT satisfied (no details). Old tests moved to ../trashbin/. NEW harder tests app/out/ds-9..14.txt (trade chain, growing lie, memory, mystery, escalating comedy, split-up). Waiting for replies. Then: run each, stills, judge STORY and PICTURE against the idea (what was dropped or squeezed). Suspect, untested: story.md limits (145 words, 'One problem only', one of each thing) squeeze rich ideas.

Session 168 DONE, SAVED (compile.ts, repair.ts, Episode.tsx, selftest.ts, story.md src+dist): ds-9..14 rendered. Fixed: memory no longer carries people in; hidden thing stays hidden when the hand takes another; "held" beside accessories kept; story.md teaches near misses. Sandbox verify PASS except sound files; disk copy itself not run. Stills: first 54 s of each only (+ fixed parts re-rendered).
Story beats mostly survived: the 145-word-squeeze suspicion is NOT supported.
Left: (1) FIXED, SAVED (session 169, Episode.tsx): a scene with three draws them at 0.85 (TRIO); stills of ds-9, ds-12 checked, motion not watched. Verify PASS except sound files and dist/story.md (differs only by the pasted idea).
(2) FIXED, SAVED (session 170): "finds X" appears only at that moment (compile.ts, story.md, selftest); ds-12 stills checked. A mid-scene "X on counter" still lies there from the start (as the prompt says).
(3) DONE, SAVED (session 171, Episode.tsx): "screen night_tint" is ignored in a night scene (double darkening). Hidden thing peeking past the hip LEFT: it is designed (the viewer sees what is hidden). Verify of 170+171 together: PASS except sound files and dist idea.
Creator tried their own idea, dislikes story AND video, will not say why. Taste test running: app/out/ds-10.txt (DeepSeek) vs ds-10b.txt (Claude, same rules). Mine clearly better -> fix story.md; both as bad -> fix the app; slightly better -> app first, then prompt. Do not tell them what to look for.

2027-01-01 session 172 TASTE TEST DONE (agent judged, blind second viewer, stills only, sound not heard): ds-10 (DeepSeek) slightly BETTER than ds-10b (Claude). So: fix the APP, not the prompt. Faults in both, by cost: line-up staging for 20-40 s; actions do not read (cup break, holding); one line's caption jumps top/middle/bottom; slow gaps; empty bottom third. Also: ds-10 flower shows twice at ~31 s. FIXED, SAVED (Episode.tsx): a line with a close-up holds its bubble at top 370; verify all PASS in sandbox (disk copy not run), stills of ds-9, 10, 10b, 12. Narrator captions still move in close-ups (left).
Session 173 (creator away: "keep going with your recommendations"). DONE, SAVED (world.ts WIDE3=400, shots.ts, Episode.tsx): three friends now get close singles. 30 random stories: single frames 689->1135, unchanged >6 s 37%->19%; sliced faces 4->7 (a friend half out of a wide shot; ds-9 ~4.5 s walk-past), LEFT. A reaction shot now names the talker in the bubble. verify PASS in sandbox (disk copy not run).
NEXT: make a cup break read (now only a crack line); then slow gaps; empty bottom third.
Session 174 DONE, SAVED (compile.ts, world.ts, looks.ts, Episode.tsx, items.tsx, selftest.ts): a trip/drop breaks the thing mid-fall with a burst, lands on the feet side, broken cup has no steam + a spill. ds-10 stills checked; selftest PASS; verify fails only sound files (sandbox; disk copy not run). Next: ds-10b stills, then slow gaps, then empty bottom third.
Session 174b: ds-10b break checked; spill no longer travels with a picked-up cup (Episode.tsx, saved, typecheck only). SLOW GAPS looked at, LEFT: mostly walks (sad exits, runs already) or writer PAUSEs; "run if the story waits >1.5 s" shortened only 1 gap in ds-9..14 by 1 s, not kept. EMPTY BOTTOM THIRD, LEFT: GROUND=1250 and the safe zone ends at 1260 (platform captions sit there). NEXT: make "holding" read (taste test fault); ds stills first. Start in a new chat.

Session 175 holding DONE, SAVED (Episode.tsx, Character.tsx, assets index.ts): paw drawn over held things, thing lifted into the grip, balloon string leans clear of the face. ds-9, 10, 10b stills checked; selftest PASS; verify fails only sound files (sandbox; disk copy not run; motion not watched).
Session 175b DONE, SAVED (Episode.tsx): narrator words keep ONE place through a close-up line (250; 1060 when a title/chapter ribbon has the top; else 450). ds-12, ds-14 stills checked; selftest PASS; verify fails only sound files. NEXT: Queue item 4 (checks). Start in a new chat.

Session 176 STARTED 2027-01-01: creator pushed, made a DeepSeek story, watched it: dislikes video AND story. Wants MOTION judged (not stills). Render ds video, dense frames + motion numbers, list faults as a TikTok viewer.
Faults (ds-10 rendered, dense frames): (1) speaker tiny: wide shot of 2-3 through the emotional climax, floor empty; (2) 3-5 s stretches with <1% pixels moving (39-43, 53-58, 61-64, 67-72 s); (3) trip fires while 'easy does it' is still on screen (not traced); (4) story: slow opening, no hook in first 3 s. Doing (1): single shots slide sideways instead of giving up (shots.ts). frame-check baseline: single 1135, sliced faces 7, unchanged>6s 19%.
Creator rule: NEVER ask for or mention voice recording until the agent says the video passes all quality checks as a TikTok user.
176 SAVED, not fully verified: (1) shots.ts: close single slid away from neighbours, two-shot for a middle speaker, a walk keeps a shot wide only while it lasts. (3) compile.ts, timing.ts, selftest: own trip under a calm line happens at its end. Sandbox: typecheck + selftest PASS.
(2) still stretches NOT reproduced (frame-pair diff on ds-10: none >= 3 s, before or after). frame-check on the saved version (37 stories): sliced 10->7, unchanged >6 s 20%->8%, single-face frames 1670->2153. ds-10 @72.5 and ds-13 @10.8 'speaker out of picture' are deliberate listener reaction shots (bubble names the talker): not bugs.
176b SAVED: watching ds-10 showed the confession tiny again (own margin 1.1 needed 329 px, friends stand 320). Now 1.07 + 1.2; ds-9, ds-10 checked OK. Full frame-check PASS level (unchanged >6 s 7%, sliced 7, single 2331, selftest PASS). NEXT: see 176c.
176c SAVED: confession (60-66 s) close again (each close shot judged over its own stretch). 37 stories: unchanged >6 s 8%, sliced 8, single 2409, selftest PASS. NEXT: see 176d.
176d SAVED: the same speaker again stays close at another size (no step back to everyone). ds-10 70-80 s bigger, selftest PASS. Full frame-check: unchanged >6 s 8%, >8 s 2->4 times (ds-11 @70, ds-14 @25: the two sizes look alike there), sliced 8, single 2505; ds-12 @16.8 rat speaker slightly cut in a two-shot (looks fine in the still). NEXT: see 176e.
176e SAVED: ds-10 68 s close (bug: stretch() padded its own padding). Full check: unchanged >6 s 7%, single 2567, sliced 9 (new: ds-14 @21.3), selftest PASS. ds-14 @21.3 (empty shot, friends half out) FIXED, SAVED: 37 stories sliced 8, unchanged >6 s 7%, single 2569, selftest PASS. ds-11 @70 (umbrella caps the zoom) and Nora half cut at ds-10 t=66: LEFT, creator 2027-01-01: not important. NEXT: bigger things (first 3 s / hook, story teaching, empty bottom third).

Session 177 STARTED 2027-01-01 (creator chose "1 and 2", away, keep going). (1) First 3 s: open close on a face, less text stacked over it. (2) story.md teaches trouble + stakes early. This CHANGES the old 'no story-craft lessons' rule, for the opening only (creator approved).
(1) SAVED, not fully verified (shots.ts, Episode.tsx): first shot is a close face (up to 2.4x); under the title no name tags or place name; title on one line; thought bubble fits close shots. ds-9..14 first 4 s checked as stills; typecheck + selftest PASS in sandbox. frame-check before/after (7 ds + 30 random): single frames up, no new sliced faces or covered faces; one thing cut at ds-10b @3.3.
(2) DONE, SAVED (story.md src+dist, selftest.ts): line 1 = trouble now (no "Every evening" setup), stake by line 3, CHECK 6 + example say the same. verify in sandbox: PASS except sound files. Example's first 6 s checked as stills: bubble covers the ear tips at 2.4x (face clear; left). NEW PROMPT NOT TRIED with DeepSeek.
NEXT: judge openings of new replies made with this prompt; if the thing in trouble is not in the first picture for long, show it sooner. Do not comb old ds stories for this.
STORY TEST (2027-01-01, waiting for replies in app/out/): ds-15 left out, ds-16 + ds-16b waiting for a reply (same idea twice), ds-17 says fine but is not, ds-18 swapped boxes, ds-19 sold umbrella, ds-20 cat drives to airport. Pass marks, fixed BEFORE seeing replies: (a) line 1 trouble now; (b) stake clear by line 3; (c) the turn comes from the idea and was set up earlier; (d) ending shown, not explained; (e) nothing important from the idea dropped; (f) builds with no dropped SEE that matters. Good = 5 of 6 marks in at least 5 of the 7 replies. Fails repeated across replies -> fix story.md; (f) fails -> fix the app.
STORY TEST RESULT (session 178, one judge, text only): marks a, b, d, e pass in nearly all 7. (c) FAILS in 6 (all but ds-17): the turn is first mentioned when it solves things (phone died x2, favorite food, second ticket, change of heart, 'Pip tells me'). By the rule above -> fix story.md (turn bullet + CHECK 6). Extends the craft-lesson exception to the turn (creator away: 'keep going'). (f) not yet run.
Session 178 DONE, SAVED: (f) run (checker only, no stills): no errors; one command skipped in 7 ('bo laugh out loud', fixed in compile.ts). Score 5/6 for six replies, 6/6 ds-17 = 'Good' by the marks, but (c) repeats, so story.md src+dist now says to PLANT the turn (+ CHECK 6). Sandbox (public repo, same edits): typecheck ok, verify PASS except sound files. Disk copy not run. NEW RULE NOT TRIED with DeepSeek. Left: pick-up-from-far warnings (ds-16b, ds-18).
RERUN JUDGED (ds-15c, 18c, 20c; text + checker, one judge): (c) was 0/3 on these ideas, now 3/3 planted. 15c 5/6 (line 1 is a greeting, not trouble), 18c and 20c 6/6 by the marks BUT the logic is hard to follow (18c: where the fish is; 20c: does Sam leave). One skipped SEE, 'sam covers ears', harmless, left.
Session 179 DONE, SAVED: watched 10 stories as frame sheets. Fixed (Episode.tsx): name tags half under the bubble hidden (frame-check now counts it: 121 -> 2); opening cut to a LISTENER and title vanished (ds-16: close-up on a thing off the stage view); talker never pushed out by the 'second friend' rule; no close-up on a lying thing > 860 px from the talker. Sandbox verify PASS except sound files; disk copy not run; no video/sound watched, stills only. Left: held ticket is tiny and under the watermark (watermark: do not move); cart 'driving' looks like a market stall; no cat; first line from someone not yet in HERE opens on an empty-looking shot (ds-15c).
Session 180 (creator: 'there are more important things, I won't say what'): looked again. FIXED + SAVED shots.ts: friends were almost never in one picture (ds-17: not once in 73 s; one-face frames 66% -> 53%); now a two-shot after 9 s of singles (SHOT.together). Sandbox verify PASS except sounds. Still looking; guesses only.
Session 180 ALSO SAVED (compile.ts, things.ts): an absent holder was fetched into the scene to 'give' (ds-19: Pip appeared inside Bo's house); now whoever reveals it brought it. NOT looked at in full since these fixes: ds-15c, 16b, 18, 20c (and 15, 16, 20 since the two-shot). SEEN, NOT FIXED: the thing a line is about is often off screen (ds-18c crown/fish, ds-19 umbrella for the first 20 s). Likely the most important next.
NEXT: that one; no more prompt change from these. Wait for a real story; if a reply is again hard to follow, add a plain-logic check to story.md.

Session 181 2027-01-02: creator: 'many important things in ALL test videos need fixing, I won't say what'. FIXED + SAVED (phrasing.ts, Episode.tsx): narrator captions were cut every 4 words ('knocked. 2' / 'days early.'); bubble could split a number from its noun. Sandbox typecheck + selftest PASS, ds-19 stills checked; no automated check added; full verify not run.
Creator 2027-01-02: watermark is NOT the problem; washing and floor are low priority; 'other more important things'. FIXED + SAVED (Episode.tsx): a turn squeezed the body to 0.6 (thin face), now 0.88; frames + selftest PASS in sandbox.
Creator 2027-01-02 (later): view jumping is HIGH priority, with more important things above it (unsaid). FIXED + SAVED (shots.ts): longer holds (shortest 2.4, quickest 1.4, react 1.6, look 1.8, hold 2.2). 5 stories (ds-9,12,17,18c,19): view changes within 1.6 s 99 -> 73, speaker out of picture 7 -> 3, sliced faces 1 -> 2. Selftest PASS; motion not watched. 73 left: find their cause (punch-ins? friends walking in?).
Creator hint 2027-01-02: 'something to do with the camera, disorienting'. TOP priority. Traced zoom/offset per 0.1 s (ds-18c, 19, 9): 29-51 view changes per ~78 s, over half within 1.6 s of the last; some are 0.3 s zoom swoops, some jump 900-1700 screen px (other end of the room). Tried removing listener glances: NO change in the numbers, not saved. Waiting: creator picks A calm camera (recommended) / B clean cuts only / C friends stand closer; 'continue' = A.
Creator picked A 2027-01-02. SAVED (shots.ts): calm camera: one view of everyone; close-up only for the first picture and the first words after a pause >= 1 s (SHOT.pause). View changes: ds-18c 44->32, ds-19 29->12, ds-9 51->15. Selftest PASS, ds-18c stills checked; motion not watched; full verify not run. Long unchanged pictures are now INTENDED (frame-check shows 60%): do not add cuts back. Left: the opening zooms out in 0.3 s (~3.5 s); thing close-ups and writer camera moves still swoop (next if the creator still finds it disorienting).
Creator SPELLED OUT 2027-01-02: (1) sudden view switches between characters/things 'competing' for the camera; (2) half-left facing left / half-right facing right is tiring. Zooms, pans, snaps are fine IF done like a pro: study film editing rules. (2) FIXED + SAVED (Episode.tsx, turnIn): outward-facing frames ds-9 9->2%, ds-18c 6->2%, ds-19 5->0%; selftest PASS, stills not checked. (1) only partly (calm camera). NEXT: (1): thing close-ups and pause close-ups; one subject at a time, eased, motivated.
Seen, NOT fixed (ds-18c first 10 s): friends walk through each other (~0.8 s); the thing line 1 names (crown) shows only ~6 s later; framing jumps wide/close/wide. NEXT: walk-through, then thing on screen when named.
Seen in ds-19 / ds-18c stills, NOT fixed: (1) friends face the viewer, hardly look at each other (acting.ts gaze is small, listener only); (2) washing is hard to see (ds-19 ~38 s, low); (4) floor fills the bottom third (low).

## Open, minor (LEFT on purpose; reopen only if a new story shows it)
- A SEE timed on a spoken word uses its FIRST occurrence: with repeated words ("easy does it, easy does it") an action can fire early (compile.ts at()).
- A pair overlaps a little (GAP 320 vs head ~315 + rat ears). ds-5 far give: loaf passes across the middle friend.
- "bun knocks" shows only a lean + sound. park_gate does not swing on "opens the door" (needs new art).
- In a close-up the bubble slides across the face for a split second.
- Three friends together can hold one picture for a long time (needs staging in world.ts or a camera pan).
- Random 7 sliced face; a spare floor cookie half out of wide shots; ds-3 castle at the right edge ~74 s.
- Reading script loses the (how to say it) note on lines with numbers (seen session 126, not re-checked).
- Stills only for recent camera work: motion not watched, sound not heard.

## Sandbox recipes
- Real page: `npx tsx scripts/app.ts` + global playwright, paste into 'Paste the reply...', speed 4x, screenshots.
- Frame faults: scripts/frame-check.ts (random + --file). Stills: `npm run frames -- --file <story>`; scripts/fuzz.ts.
- Stills need: stub src/fonts.ts (or Fredoka from npm @fontsource/fredoka into fontdata.ts, never write to disk), STORYVID_BROWSER=/opt/pw-browsers headless shell, and repair() + validate() before rendering.
- Sounds: apt fluidsynth + fluid-soundfont-gm. Without them verify fails only "every listed sound has its file".

## Queue (top = next)
1. Creator's notes on a watched story (if they volunteer any).
2. First real season / story with DeepSeek (creator-gated), then `npm run wishes`.
3. Voice clips in page renders: run with synthetic audio only; waits for one real clip (realme 10, WAV, quiet room).
4. Checks, looked at 2027-01-01, nothing built: off-screen event warning = 0 hits in ds-9..14 (action/emote/expression >1080 px from speaker), not worth building; 'dots' placeholder never fired in ds-9..14 (check.ts), leave; scenery-word check has no definition in SPEC or STATE: define from a real failing story first.
5. Art: more backdrops only when a story needs them (menus.ts BACKDROPS + strip + index.tsx + spots.ts + implemented.ts).
6. Sound PARKED by the creator: do not reopen unless asked.

## Decided (creator; details in SPEC and the full history)
- NAMING: old demos never block a rename; names the SAVED SEASON uses are never renamed (read season/current/palette.txt first). verify enforces it.
- PROMPT = APP: whatever the app can do or draw, prompts/src/story.md teaches in the SAME change, plus a selftest sentence. story.md has NO story-craft lessons: idea, cast, app limits, format, example.
- NO BUILD LIST for scripts: unknown SEE/things are warnings in the notes pasted back to the writer. Writer = DeepSeek V4.1 Flash.
- Staging never blocks a video: continuity/things/not-on-screen are warnings.
- Style: new backdrops use assets/src/backdrops/style.ts kit(); LOOK at renders before showing. Camera/effects gentle. Keep the current art style.
- TASTE: cute, soft, clean, quiet; no realistic sfx; music not high, not bass-heavy. No big-circle close-up (zoom instead). No time-skip card. No bigger characters.
- Watermark "(c) anonfiniti" (do not move). Pace lives in pace.ts only.
- Art approved, do not redraw: bunny, rat, burrow_village strip.
- One of each item (a second copy is a large change: ask first).
- Only the CURRENT season is kept (season/current). Delete = move to ../trashbin/. Never touch the ICP files in ../.

## Where things live
app/src: compile (SEE words -> events), world (walking, spacing), camera, shots, zoom, effects, Episode.tsx (renderer), things, looks, repair, validate, check, mix, voice, menus, catalog, schema.
assets/src: characters/, backdrops/ (strips, style.ts, spots.ts), items.tsx. assets/audio/tools: make_sfx.py, make_music.py, dsp.py.
app/web: main.tsx (page), Extras, Voice, PreviewSound. app/scripts: app, verify, selftest, report, showcase.txt. Walkthrough: ../GUIDE.md.
Safe zones: text/faces x 120..960, y 240..1260. Components are pure functions of props (no hooks, timers, random).
