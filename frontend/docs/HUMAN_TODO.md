# HUMAN TODO (for the human only; Claudes do not need this)

You can start making videos (part C) NOW, in parallel with the checks (part A). Building is frozen (docs/TASKS.md): from here on Claudes only fix what you report and build what you ask for.

## A. Check what has been built (about 30 minutes)
Do these in order. Write down anything wrong in one list, then give the list to a Claude: "Fix these: ..."
1. `cd /home/t430/Projects/tools/frontend && npm install && npm run typecheck`, then `npm run lint`. Both should print no errors (a Claude checked them on a copy, not on your computer). If either prints errors, paste them to a Claude.
2. `npm run studio`. Flip through these scenes (dropdown) and note anything ugly or broken: `bg-sheet`, `cast-species`, `cast-palettes`, `prop-sheet`, `cast-accessories` (never seen by you; Claudes only checked still pictures: does each hat/glasses/scarf/cape/backpack sit on the character sensibly?).
3. Scene `stage` (first in the list). Click in the first caption box, paste this whole block (several lines paste into several rows), press play:
```
Hello there! // set:meadow, cat:orange@left happy talk wave, fox:white@right smug
Look at this jar. // prop:jar@center pop, cam:push-in
Oh no! // fox:white shocked, fx:stars@right, sfx:wrong
Time passes. // trans:iris, set:town-street:sunset, cat:orange sad
Then it all changed. // cam:reset, fox:white happy hop, fx:confetti, sfx:tada
```
   Look: do the characters appear where named, do the face/move/effect/camera/transition words work, is anything in the red zones (turn the overlay on)? Any yellow warnings under the script? Write them down. Each name should give ONE character for the whole script (cat:orange appears once, not twice). Expected: NO yellow warnings for this block (S24 checked it).
   Then, in a NEW script (clear the box first), test three characters. Expected: no warnings, nobody hidden:
```
One. // set:meadow, cat:orange@far-left happy
Two. // dog@center happy hop
Three. // fox:white@far-right smug wave
```
   Two more tests, one at a time in a new script: `Nice hat! // pig:grey+hat:red+glasses@right happy` (hat and glasses sit right?), then `a // cat@left, dog@center, fox@right` (three too close: you SHOULD see a yellow warning, and the middle one is half hidden).
   3b. WALKING (new, S26, never seen by you yet). New script, paste:
```
Let's go. // set:meadow, cat:orange@far-left happy walk:center
Faster! // cat run:far-right
Shh. // cat sneak:right
Done. // cat walk:far-left wave
```
   Expected: no yellow warnings, safe-zone audit clean. Look: do the feet lift one after the other, does the body rock and bob, do the arms swing, does the cat lean when running and crouch when sneaking, does it stop with both feet on the ground and stay where it stopped? Listen (sound on): footsteps on every step; tell a Claude if they are too loud or too quiet. Write down anything ugly.
   3c. AUDIT SEES PROPS (S30). New script, one row: `a // prop:jar@center pop` then press `Audit safe zones`: expect clean (you saw this). Then change the row to `a // prop:jar@center^-300 pop` (the jar sits low, inside the caption band) and press `Audit safe zones` again: expect a line starting `Caption band`. If it still says clean, the audit cannot see props: tell a Claude. Also try `b // prop:counter@far-right#0>250 pop` (expect clean).
4. Scene `sound-sheet`, sound ON: listen to all sounds. Write down the names of bad, too loud or too quiet ones.
4b. MUSIC (S67, Round 2; nobody has heard it). Scene `music-sheet`, sound ON (about 4 minutes), or play the mp3 files Claude B gave you. For each of the 8 beds and 8 jingles write: good / ok / bad, and WHY in plain words (too sad, too loud, sounds like a phone, boring, harsh, out of tune). Check: (a) at the end of each bed's loop, is there a click or a jump? (b) does `sneaky` feel like C minor or like a happy major tune? (c) ducking demo at the end: does the bed go down under the jingle? (d) in a real script with a voice clip: is the bed too quiet or too loud? Move the Music volume slider and say which number is right.
5. Voice: one row, press "+ voice", pick any recording of you, play. Does the mouth move with your voice?
6. Export: Export MP4 for the stage test. Play the file. Is the sound there? Then test the Cancel button (nobody has tried it): start an export, press `Cancel export` at about 30%; then again, pressing it during 'Finishing file'. Both times expect 'Export cancelled. No file was saved.' and no download.
7. Only if the Studio feels slow: `npm i -D playwright && npx playwright install chromium && node tools/golden.mjs --speed` and give the table to a Claude.

## B. Style references (optional, 2 minutes)
Copy your 3 reference images into `docs/reference/` (create the folder). Claudes compare their art against them.

## C. Make a video
1. Button-by-button steps: docs/MAKE_A_VIDEO.md.
2. Per video: record ONE voice clip per script row (name them 01, 02, 03... so the file order is the row order), paste the script rows into the Studio, add the clips (several at once is fine), add music if you want, check the safe zones, Export MP4, save the cover PNG.
3. Need a character, prop, move, effect or sound that does not exist (docs/CATALOG.md)? Tell a Claude in chat what you need. It checks what exists first (docs/HOW_TO_ADD.md).
4. Post. Check TikTok's analytics after the first videos and tell a Claude where people leave.

## D. When does building stop?
It already has, for generic features (the FREEZE in docs/TASKS.md). Walking (S26) and accessories (S20) are already built. Still to come, only when you ask: holding objects, head turns, a crowd, music, `@word` timing. Tell a Claude in chat which one you need and it builds it.
