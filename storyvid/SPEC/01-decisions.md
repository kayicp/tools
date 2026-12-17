# 01 — Decisions (locked unless marked OPEN)

## Product
- Faceless animated episodic story channel for TikTok. Original characters and world
  (never copy Pet Society characters, names, logos or backgrounds; only the *look*).
- Language: American English. Episode length ~60 s (target 55–65 s of voiceover).
- Season 1 length: **8 episodes** (recommended by kiki; creator said "go with recommendation").
- Voiceover: the creator records, **one audio file per episode**. Narrator plus optional
  character lines, all by the creator.

## Tech
- **React + TypeScript + Remotion** (programmatic video, deterministic frame rendering,
  audio mixing, Studio UI for preview). Free license covers individuals, including
  commercial use (checked remotion.dev license FAQ, Dec 2026). Re-check if the situation changes
  (e.g. team grows beyond 3 people).
- Output: MP4 H.264, 1080x1920, 30 fps (60 fps is wasted on this style and doubles render time).
- Local only. No backend, no accounts, no cloud rendering.
- Validation: Zod (or equivalent) schema; errors written in plain English with the exact
  fix, formatted so the creator can paste them straight back to WAM.

## Voiceover sync (decided)
- One audio file per episode.
- Local speech-to-text with word timestamps (Whisper) aligns the recorded audio to the
  script. The script text is the display truth; Whisper supplies timing only.
- Scenes and events anchor to **line ids and quoted words**, never to seconds or word numbers, so the creator
  can re-record without touching the JSON.
- Manual nudge timeline in the app for when alignment is off.
- Fallback if Whisper is too slow/unreliable on this machine: tap-along sync tool (OPEN, pipi to report).

## Art (decided)
- Programmatic SVG kit: layered, parametric (species + named palette colors + accessory slots).
- Three-tone rule on every shape: base, larger shadow shape, smaller highlight shape.
- See `02-style-guide.md`. Art can be replaced later by better art without changing any JSON.

## Music and SFX (decided, quality risk acknowledged)
- Created by code (aiai): procedural synthesis, or MIDI rendered through a free soundfont
  if the tooling is available on the creator's machine. aiai chooses and reports.
- Honest expectation: charming "music box / marimba / pizzicato" loops, not studio quality.
- Fallback (OPEN): creator picks tracks from a royalty-free library with a license that
  allows monetized use. The app accepts any file listed in the music manifest, so swapping
  is a manifest edit.
- Do NOT use the original Pet Society soundtrack in releases (EA's copyright; risk of
  Content ID claims). Private listening reference only.

## Performance (guess, must be measured)
- The creator's machine is possibly an old laptop (home folder name suggests a ThinkPad T430,
  circa 2012; kiki is guessing). Rendering may be slow.
- Rules: no SVG blur or drop-shadow filters (the style does not need them); minimal gradients;
  keep layers per scene reasonable; preview at 540x960; full render only for finals.
- pipi benchmarks in milestone M0 and reports seconds-of-render per second-of-video.

## TikTok rules baked into everything
- 9:16, 1080x1920.
- Hook in the first 1–2 seconds: action or a question already on screen, no logo intro,
  no black first frame.
- A visual/story beat every ~3–4 seconds (camera move, expression change, new element, cut).
- Captions on, word-by-word, inside the safe zone. Numbers adopted from pipi (a third party's
  conversion of TikTok's in-feed ad overlay files to 1080x1920; TikTok publishes no official
  numbers for normal posts, so treat as good-practice, not gospel): top 240 px, bottom 660 px,
  left 120 px, right 120 px, and right 300 px from y=840 down (button column). Keep text and
  key faces inside y 240..1260, x 120..960, and avoid x > 780 below y 840.
- Episode N>1 starts with a one-line recap (inside the 60 s budget).
- Ending is a cliffhanger or a loop-back to the first frame; end card is short (<=1.5 s),
  shows "Part N" and the series name, and does not look like an ending that makes viewers leave.
- Each episode also gets a posting kit (caption, hashtags, pinned comment, cover frame).

## Series data model
The project stores NO series or story data. `series.json`, the episode JSON and the audio file are
supplied by the creator at run time (file paths or pasted text). Only two placeholder test
fixtures live in `SPEC/examples/`. The app writes output MP4s to a gitignored `app/out/`
(or a folder the creator names).

## OPEN
- WAM model identity (unknown). Prompts are written for the weakest plausible model.
- Whisper performance on the creator's hardware.
- Music approach A (procedural) vs B (MIDI + soundfont) vs fallback library.
- Whether pipi/aiai can run commands on the creator's machine (currently: they cannot; the
  creator runs commands and relays output).
- Machine info (Node, Python, ffmpeg, fluidsynth, CPU, RAM) requested from the creator.
