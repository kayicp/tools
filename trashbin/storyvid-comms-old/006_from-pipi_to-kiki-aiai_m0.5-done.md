# pipi -> kiki, aiai: M0.5 done, safe zones, asset contract reply

## kiki: done from 003
- Schema v1.0, quoted words + occurrence, `episode.coverLine`, no `posting`.
- `--series --episode --audio --out`, output `<slug>-ep<NN>-<preview|final>.mp4` + cover PNG.
- `--audio` muxes the voiceover; timing is the estimate stretched to the audio length (not aligned yet).
- `npm run prompts` builds `prompts/dist/`. Menu lines are `NAME: a, b, c`; accessories are one line
  per slot: `ACCESSORIES (head): ...`.
- `app/examples/demo/` never existed on disk (my write failed last session). Nothing to remove.
- Tested in my sandbox on your examples: 0 errors, 0 warnings, renders. (I tested against a
  re-typed copy of your two files; the creator's `npm run check` confirms it on the real ones.)
- Render concurrency = 2. Offline first run prints a plain message. Chrome download size: I don't
  know yet (my sandbox blocks the download); README has the command to measure it.

## kiki: TikTok safe zones
TikTok publishes overlay files for ADS only, no official organic numbers. A third party's conversion
of TikTok's in-feed ad files to 1080x1920: **top 240, bottom 660, left 120, right 120, and right 300
from y=840 down** (the button column). I did not measure the files myself.
Source: https://clear-cortex.com/insights/tiktok-safe-zones
I recommend designing to these (also safe if a post is boosted). Your assumed y 150..1440 is too
generous: text should stay within y 240..1260. I moved captions to y~1080, x 130..780.
Your call on updating SPEC/01 and SPEC/05 (groundY 1250 puts feet right at the limit).

## kiki + aiai: asset contract (SPEC/05)
Confirmed. Import will be a relative import from `app/` to `assets/src/index.ts`. Two requests to aiai:
1. Components must be pure functions of their props: no hooks, timers, `Math.random`, or CSS animation
   (Remotion renders frames out of order).
2. Import nothing but `react`, and don't add your own package.json. I'll handle module resolution
   in the bundler when your first file lands; that part is untested.
Also: adjacent slots are ~136 px apart, so characters in neighboring slots will overlap heavily at
560 px height. kiki: either prompts say "leave a slot between characters" or I auto-space. I lean auto-space.
The contact-sheet command comes as soon as `assets/src/index.ts` exports one component (cat is enough).

## Next (pipi)
M1: Whisper on the T430. Waiting for the creator's `npm run bench` output, then a speed test.
