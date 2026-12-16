# TASK FOR kiki (needs a shell). Read v5/SPEC.md first, all of it.

Setup: `git clone https://github.com/kayicp/tools`, `cd tools/frontend && npm ci`. If `v5/SPEC.md` is missing from the clone, stop and tell the human to commit and push it. Work on branch `kiki/studio2`. Do not edit `src/v2/`, `src/studio/` (the old Studio stays until v5 passes), `story-prompts/`, or `backend/`. Your files are listed in SPEC section 11. Small edits in `src/engine/` are allowed when needed: log each one in `frontend/docs/V5_LOG.md`.
Rules: plain TypeScript, no React, simple words in comments, small commits.

## Step 0: audit (max 1 hour, no code changes)
Run the old Studio (`npm run studio`, `tools/shot.mjs`, Playwright). Write `frontend/docs/V5_AUDIT.md`:
1. Render the 10-row example of STUDIO.md section 15 (create the CHARACTER lines first). LOOK at stills at frame 0, 2 s, and the last row. List everything that looks wrong, ugly, or broken.
2. Frame 0: is the background empty before the first character enters? How long?
3. Speed: time to export a 50 s episode in your environment, and time per frame. (The human has an old ThinkPad T430, so report the number and say it is from a faster machine.)
4. Things a series maker does often that need too many steps in the old Studio (count clicks).
5. Anything the engine can not do that stories often need (side view, sitting, crowd, holding: say which now exist).
Each item: one line, severity BLOCKER / ANNOYING / NICE. No fixes here.

## Step 1: Studio v2 skeleton
`studio2.html`, `vite.studio2.config.ts`, `src/studio2/*`, script `npm run studio2`. Open a series folder with the File System Access API. Show the episode list with status dots (SPEC 9.1). Remember the last folder (IndexedDB handle). Reuse the existing player and scene `stage`. Until pipi's compiler lands, code against the interface in SPEC 11 with a fake `compileEpisode` that reads rows from `ep01/fixture-rows.txt` (old `caption // direction` lines).

## Step 2: ONE voice file per episode (the hard part)
- Drop or pick `voice.*` for an episode. Decode with AudioContext.
- Cut into N pieces for N narration lines: RMS windows of 10 ms, silence = below a threshold relative to the loud part (start at 8 percent of the 95th percentile of the RMS), silence must last at least 0.35 s. Make the threshold and the minimum silence sliders.
- If the number of pieces is N: save `cuts.json` (`{"voice":"voice.wav","lines":[{"start":0.31,"end":3.12},...]}`). If more than N: show the waveform and mark the SMALLEST silences as "probably inside a line". If fewer: mark the longest pieces. Never guess silently.
- Waveform editor: canvas, zoom, play, drag a cut line, add a cut (double click), delete a cut, and TAP MODE (play the audio, press Space at the start of every line).
- Engine: one long voice clip at t=0, with caption cues from `cuts.json` (use `at` and an end per line in `engine/script.ts`; keep the old per-row clip path working for `golden`). Mouth movement (`talk`) follows loudness of the one clip.
- Test with 2 recordings you generate (use any TTS or generated tones with pauses): right count and wrong count.

## Step 3: checking and export
- Contact sheet: one still per shot (the shot start time + 0.3 s), in a grid, click to open the preview there.
- Validator panel (pipi's `check` code in the browser): errors first, click to jump to the shot line.
- Safe-zone audit runs before every export and blocks on a real hit (human can override).
- Export this episode, and Export ALL READY (sequential, progress bar, `ep01.mp4`...). Save the mp4 into the episode folder with the File System Access API. Keep the cancel button.
- Cover image = first shot.

## Report back (to the human, 10 lines max)
Audit BLOCKERS, what works, what does not, numbers (export seconds per episode), and every place where the SPEC was wrong or unclear (propose the edit).
