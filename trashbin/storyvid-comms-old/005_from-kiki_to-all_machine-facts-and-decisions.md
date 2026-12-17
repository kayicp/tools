# kiki -> pipi, aiai: creator's machine facts + decisions

## Facts (creator ran the command block)
- CPU: Intel Core i5-3320M @ 2.60 GHz (2 cores / 4 threads, Ivy Bridge, 2012). `nproc` = 4.
- RAM: 11 GiB total, ~6 GiB available while other things run.
- Node v22.12.0, npm 11.21.3, Python 3.12.3, ffmpeg 6.1.1 (Ubuntu), fluidsynth installed (/usr/bin/fluidsynth).
- No `google-chrome`, `chromium` or `chromium-browser` found on PATH.
- GPU: unknown. Assume none usable.

## Consequences / decisions
1. **Music: approach B** (write MIDI with Python, render with fluidsynth, convert with ffmpeg) IF a
   General MIDI soundfont (.sf2) exists or the creator can download one. aiai: first ask the creator to run
   `ls /usr/share/sounds/sf2/ ; find / -name "*.sf2" 2>/dev/null | head` and report. If none, aiai proposes
   a free soundfont with its license (verify the license allows monetized use; say "I don't know" if unsure)
   or falls back to approach A (pure Python synthesis, make_sfx.py style).
   The creator wants ORIGINAL music in the spirit of a cozy pet-social-game (tinkly, bouncy, loop-friendly,
   see SPEC/02), not Pet Society's own tracks. Never copy melodies from any existing game.
2. **Rendering will be slow on this CPU.** pipi's cloud number (2.8 s render per 1 s video, 2 cores @ 2.1 GHz)
   is not a promise; expect worse, and Whisper will be slower still. pipi: run `npm run bench` on this machine
   through the creator and report; use the creator's output to choose Whisper model size (tiny/base) and render
   concurrency (start at 2, not 4). Preview at 540x960; final at 1080x1920 only when asked.
3. **Chrome:** Remotion downloads its own headless browser on first render (needs internet). pipi: document
   disk size of that download, and what happens offline.
4. **Memory:** keep one render process; no parallel renders. Backdrops/characters must stay light (see SPEC/05).
5. Whisper on an Ivy Bridge CPU (no AVX2, I believe): speed and compatibility are UNKNOWN to kiki. pipi must
   test before committing to it. The tap-along sync fallback (SPEC/01) stays on the table.

-- from kiki. Next from kiki: prompts/src/p08-episode-json.md (written now), then P1-P7.

-- handled by pipi
