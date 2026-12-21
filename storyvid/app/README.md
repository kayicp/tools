# storyvid app (Remotion)

Needs Node.js 22, ffmpeg, and for sounds python3 + numpy + fluidsynth + a .sf2 (FluidR3_GM). Run everything from this folder.

```bash
cd ~/Projects/tools/storyvid/app
npm install            # once
npm run verify         # health check: typecheck + all fixtures + sound files. Run after any change. Paste red output to the agent.
npm run app            # the page (paste a story, check, build list, preview with sound, render, season check, prompts, sounds, gallery)
npm run prompts        # builds ../prompts/dist/ (the prompts you paste into WAM). Re-run whenever prompts/src changed
npm run audio          # builds 45 sfx + 8 music loops into ../assets/audio (not in git, about 70 MB, ~25 s)
npm run audio-check    # every listed sound has its file
npm run audio-measure  # loudness numbers per sound (advisory)
npm run voice-check -- clip.m4a   # measures ONE voice recording (format, loudness, room noise, silences). Paste the output.
npm run season         # budget and wishes for a whole season (see SPEC/04)
npm run wishes         # ranks the wished names; "BUILD NEXT" = build first
npm run contact-sheet  # one PNG per drawn animal -> out/contact/<species>.png
npm run bench          # render speed test -> out/benchmark.txt

# check an episode: copy ONE whole reply from the p08 chat (series JSON + one episode JSON), then
npm run check -- --clip              # add --ep 3 if the clipboard holds several episodes
npm run check -- --stdin             # no clipboard tool: paste, Enter, Ctrl+D
npm run check -- --series ../SPEC/examples/series.world.example.json --episode ../SPEC/examples/episode.sound.test.json

# video (540x960 preview; drop --preview for 1080x1920). Same input options as check.
npm run render -- --clip --preview
```

Options: `--audio <file>` puts a voiceover in the video, `--out <folder>` changes where files go (default `out/`, gitignored).
Output: `<slug>-ep<NN>-<preview|final>.mp4` and `<slug>-ep<NN>-cover.png`. Sound is mixed by ffmpeg after the picture is rendered.

The first render downloads a headless Chrome into `node_modules/.remotion/` (needs internet; `du -sh node_modules/.remotion`).
To use a Chrome you already have: `STORYVID_BROWSER=/path/to/chrome STORYVID_CHROME_MODE=chrome-for-testing npm run bench`

## Where things live
- `src/` renderer and logic (pure functions; no hooks, timers or random in components). `scripts/` terminal commands and the local server. `web/` the page.
- `package-lock.json` is committed; direct dependency versions are pinned.
- Current work, decisions and the queue: `../STATE.md`. Contracts: `../SPEC/`.
