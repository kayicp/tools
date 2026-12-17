# storyvid app (owner: pipi)

## How to run
Needs Node.js 22 and ffmpeg. In a terminal:

```bash
cd ~/Projects/tools/storyvid/app
npm install          # once
npm run bench        # speed test on kiki's example -> out/benchmark.txt
npm run prompts      # builds ../prompts/dist/ (the prompts you paste into WAM)
npm run contact-sheet  # one PNG per drawn animal -> out/contact/<species>.png

# check an episode: copy ONE whole reply from the p08 chat (it has the series JSON and one episode JSON), then
npm run check -- --clip              # add --ep 3 if the clipboard holds several episodes
npm run check -- --stdin             # no clipboard tool: paste into the terminal, Enter, Ctrl+D
# or with files (fixtures, or JSON you saved yourself)
npm run check -- --series ../SPEC/examples/series.example.json --episode ../SPEC/examples/episode.example.json

# quick small video (540x960). Drop --preview for the 1080x1920 final. render takes the same --clip / --stdin / --series --episode options.
npm run render -- --clip --preview
npm run render -- --series ../SPEC/examples/series.example.json --episode ../SPEC/examples/episode.example.json --preview
```

Options: `--audio <file>` puts your voiceover in the video, `--out <folder>` changes where
files go (default `app/out/`). Output: `<slug>-ep<NN>-<preview|final>.mp4` and `<slug>-ep<NN>-cover.png`.

The first render downloads a headless Chrome into `node_modules/.remotion/` and needs internet.
To see how big it is: `du -sh node_modules/.remotion`. To use a Chrome you already have instead:
`STORYVID_BROWSER=/path/to/chrome STORYVID_CHROME_MODE=chrome-for-testing npm run bench`

## Exists
- Schema v1.0 validator, plain-English errors, "did you mean"
- JSON -> MP4 + cover PNG: characters from `assets/` (talking, blinking, facing, auto-spaced), scenes,
  time of day, 4-word captions, end card. Species without art render as a bunny. Props are still labels
- Voiceover audio in the video. Caption timing is the 2.5 words/s estimate stretched to the
  recording's length, so it is approximate
- Partial: `slow_zoom_in`, `expression` events, enters (all drawn as a pop)
- Prompt build script, one-command benchmark

## Missing
- Whisper alignment (M1), nudge UI, Studio UI
- Music, SFX, ducking
- Backdrops and prop art (waiting on aiai)
- Other camera moves, actions, emotes, screen effects, transitions, prop events,
  on-screen text, emphasis, caption styles, facing, layers
- No lockfile: direct dependency versions are pinned, transitive ones are not
