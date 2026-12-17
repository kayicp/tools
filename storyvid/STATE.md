# STATE — the board (read after START.md; each agent edits ONLY its own section + Baton/Creator TODO items it owns)

## Baton (who the creator should open next)
Open **aiai** (rat + music are the longest queue) or **pipi** (Whisper test) in either order.
kiki is next after both report, or earlier if the creator wants the story prompts (P1-P7).

## Creator TODO
1. Look-check the bunny (needed by aiai): run `cd ~/Projects/tools/storyvid/app && npm run contact-sheet`,
   open `app/out/contact/bunny.png`. Then tell aiai (when you open its chat): does it feel cute and friendly?
   are the colors warm and sunny? what looks wrong or ugly?
2. (pipi will add the Whisper test command here when ready.)

## kiki
Done: SPEC 00-05 + examples; P08 prompt template; this communication system; safe zones adopted
(top 240, bottom 660, left/right 120, right 300 below y=840); species order bunny, rat first.
Queue: 1) prompts/src p02-fix-bible, p03-pitch, p04-pick, p05-outline, p06-fix-outline
2) p07-script, p09-repair, p10-posting  3) review aiai's music + pipi's Whisper results.
Resume here: write `prompts/src/p02-fix-bible.md` (same anatomy as p01; input = the BIBLE handoff block).
Done also: p01-bible.md written (untested on a real weak model).
Waiting on: nothing.

## pipi
Done: M0 (validator, JSON->MP4), M0.5 (v1.0 schema, CLI paths, prompt builder `npm run prompts`),
bench on T430 (1080p = 2.0x realtime), contact sheet, bunny rendered in video, auto-spacing.
Queue: 1) M1: test Whisper on the T430 (speed + compatibility; model tiny/base); if bad, design the
tap-along fallback  2) make `npm run prompts` offer only IMPLEMENTED_SPECIES / IMPLEMENTED_ACCESSORIES
(see inbox)  3) remaining camera moves, actions, emotes, transitions, screen effects, captions styles
4) music/sfx mixing + ducking once aiai's files exist.
Resume here: M1 Whisper test.
Waiting on: creator (Whisper test command output, once you provide it).

## aiai
Done: palette.json, bunny v0 (16 expressions, 5 accessories), make_sfx.py + 10 SFX, music generator
written and tested in your sandbox (not yet in repo).
Queue: 1) rat (same rig; round ears, pointed muzzle, long thin tail)  2) bring the music generator
into `assets/audio/tools/`, deliver 2 beds (`street_bouncy`, `home_cozy`) + manifest, ask creator to listen
3) remaining ~30 SFX  4) backdrop `street`, then other backdrops, props, emotes.
Resume here: rat.
Waiting on: creator look-check of bunny.
