# NEXT CLAUDES (written S67 in case Claude A is cut off). Read this, then docs/HANDOFF.md (short), then docs/ROUNDS.md. Take ONLY your letter.

The human: not a programmer, wants honesty, no wasted words, plain language. Say your role first and why. Say "I don't know" when you don't. You cannot listen to audio: say so, and ask the human to listen.
The human git-pushes. You edit the files on the disk (/home/t430/Projects/tools, via the file tools) or in a clone, then copy to the disk. Never `git reset --hard`. Move files to delete into /home/t430/Projects/tools/tobedelete. Rule Zero: NO story text anywhere in the project or tests. Done = `npm run typecheck` + `npm run lint` clean, you LOOKED at renders, one log line in HANDOFF.md.
Headless testing works in the cloud shell: clone, `npm ci`, `npx vite --config vite.studio.config.ts --port 5199`, Playwright at /opt/npm-tools/node_modules/playwright (Chromium in /opt/pw-browsers/chromium-1243/chrome-linux*/chrome, launch with executablePath and --no-sandbox).

## State at the end of S67 turn 1-2 (ON THE DISK)
- DONE: paste a whole block anywhere, "Script as text" box, video name for file names, wider panels. FIRST_AT = 0 (the first row now starts at 0.0 s). docs/MUSIC_STYLE.md written (measured numbers from the human's 5 reference mp3; the music word contract is at its end).
- The human's complaints still open: (1) "the animations look so bad / too low quality, like made by someone who does not want to make them" (they ran a 11-row script with 4 bun and 3 rat custom characters from a CREATE BOX); (2) they do not want the per-row direction box (see A2); (3) music cue words + prompts (B, C); (4) P8 must print the final CREATE BOX and everything to paste (A3); (5) watermark (low priority, Round 4).

## CLAUDE A (the one who wrote this): A2 UI, A3 P8 text, A4 animation quality diagnosis.
If you are a new A (A was cut off): check HANDOFF.md log and `git diff` first for what A already finished.
- A2: remove the per-row direction box (the yellow second input under each caption). The direction is the part after `//` in a line; it stays in the script TEXT. New UI: one big script text box is the main editor (paste the block there, the rows are parsed from it), under it a compact list of rows showing time, caption, voice button, go and set-now. Files: src/studio/scriptPanel.ts, main.ts, studio.css only.
- A3: story-prompts/v4/P8.md: besides every FINAL SCRIPT, the last reply prints a section `COPY-PASTE LIST FOR THE STUDIO` with: the final CREATE BOX (one code block, updated if P8 changed any CHARACTER line or a word), then each script in order, the music/other files to add, and what to do first. Also README step 8 and FOLLOWUPS.
- A4: render the human's kind of script (generic test, no story) and find the SPECIFIC reasons it looks cheap; propose fixes with cost.

## CLAUDE B: music engine (needs only docs/MUSIC_STYLE.md)
Build `src/engine/audio/music.ts` (new): procedural synth (use synth.ts / envelope.ts helpers) for the starter `bgm:` and `jingle:` names in MUSIC_STYLE.md, in C major / C minor, 100 to 117 bpm, warm and soft (centre 500 to 1000 Hz), loops that repeat cleanly. Wire like `ambience:` (see engine/audio/ambience.ts, mix.ts, and where `ambience:` is parsed in src/library/director.ts and registered in the scenes). Words must show up in the Studio's "Direction words" box automatically. Add a `music-sheet` scene like `sound-sheet`. You cannot hear: render each track to a WAV, check loudness, clipping, loop seam, then tell the human to listen and list which names are bad.
Files you own: src/engine/audio/music.ts, mix.ts, index.ts export, the `bgm:`/`jingle:` parsing in director.ts, scenes/music-sheet.ts, docs/CATALOG.md. Do not touch scriptPanel.ts / main.ts layout (A) or story-prompts (C).

## CLAUDE C: story prompts teach the music words (can start now; names are fixed in MUSIC_STYLE.md)
Files you own: story-prompts/v4/STUDIO.md, P6.md, P7.md, P8.md (rules only; A3 owns the P8 output section, coordinate by reading its current text first), FOLLOWUPS.md (message M), CREATE_WORDS.md, README.md.
- STUDIO.md: new section for `bgm:` and `jingle:` placed next to the sfx/ambience section: what stays (bgm persists until `bgm:off`, a jingle plays once), how loud, how often (a bed per scene, a jingle only on a real turn: reveal, win, fail, twist), what silence does, one worked example row set. Add the starter names. In section 14 (request cards) allow `TYPE: music` with LOOK = mood, tempo (slow/medium/fast), instruments in plain words, length, loop or one-shot.
- P6 (stage plan) decides one bgm per scene and the stings; P7 writes the cue words in the rows; P8 checks: a bgm that never turns off, two beds at once, a jingle during a voice line without need, a name that is not in the manual. Weak models invent words: the law is "look up, never remember", same as for every other word.
- Keep every new sentence short and plain; the reader is a weak model (DeepSeek class). No story names.

## After A, B, C
Round 4 watermark (docs/ROUNDS.md), then Round 5 projects. Ask the human before starting those.
