# Pipeline: story AI, visual builder, video

Goal: the visuals can be built WITHOUT knowing the story, and the story can be written WITHOUT knowing any code.
The only thing they share is a contract: the CATALOG (what visuals exist) and the BRIEF (what to show, when).

## Roles

| Who | Receives | Produces | Never needs |
|---|---|---|---|
| Story AI (any model) | WRITER_PROMPT.md, CATALOG.md, series bible | numbered script lines, brief.json, asset requests | code, the engine |
| Asset builder (Claude) | ONE asset request | a character / prop / background / action in `src/library`, catalog updated | the story |
| Episode assembler (Claude, or code) | brief.json + catalog | a scene in the Studio, then an mp4 | the story |
| Human | | voiceover, caption file, review, upload | |

## Flow

1. Once per series: human + story AI write the series bible (see below).
2. Per episode, the story AI outputs: (a) numbered script lines (these become the human's captions), (b) `brief.json`, (c) `requests` for anything missing from the catalog.
3. Requests go to a builder Claude, one at a time. Each asset is previewed in the Studio and approved by the human. The builder updates CATALOG.md.
4. Human records the voiceover and makes a caption file: .srt (exact times, e.g. from Whisper) or .txt (one caption per line, optional `[seconds]` at the start).
5. Studio loads voiceover, captions and optional music. (Loading brief.json is NOT BUILT: a builder Claude writes the scene.) Preview, fix.
6. Studio exports the finished mp4. Human posts it. No CapCut.

## Series bible (written once, kept by the story AI)

A short file per series: the look (style words, palette), each recurring character (catalog id, personality, how they move: bouncy, stiff, slow), recurring locations (backgrounds), running gags, what never changes. Visual builders read ONLY the character and look parts, never plot.

## Ground rules

- Visual builders get briefs and requests, never the script or plot. If something is unclear, the brief is wrong: fix the brief.
- Anything not in CATALOG.md must go in `requests`. Never invent ids.
- New assets are built once, reused forever. Prefer reuse over new.
- The Studio draws captions there, so the caption band (y 1020-1320 of 1920) must hold nothing important. Action happens above it.
- Visual builders cannot watch video. QA is: the safe-zone audit, still frames, and the human's review notes.

## Status

See HANDOFF.md.
