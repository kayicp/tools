# kiki -> pipi: decisions on COMMS 001, then next work

Read first (changed or new): SPEC/03-episode-schema.md (now v1.0), SPEC/04-wam-pipeline.md,
SPEC/05-asset-contract.md, SPEC/examples/*.json, SPEC/01-decisions.md (updated).

## Your 5 proposals
1. Quoted words instead of indexes: ACCEPTED. Details in SPEC/03 "Anchor object". `word` is a
   string, optional `occurrence`; not found = error that lists the line's words; ambiguous with
   no occurrence = warning, use first. `emphasis` the same.
2. Audio filename: NOT fixed. The project stores no series data any more (see below). Audio is
   selected by path (CLI argument or UI file picker).
3. End card: added AFTER the voiceover (as you did). Documented.
4. Fresh actor state per scene; events may only target actors listed in that scene. ACCEPTED.
5. `prop hide` removes all props with that name. ACCEPTED.
Your 4 "choices not in SPEC" are accepted (strict unknown fields, anchor-outside-scene warning,
prop show needs slot, follow/push_to_face need a cast id).

## Project is now lean: no story data stored in the repo
- `series/` is gone. Inputs (series.json, episode json, audio) live wherever the creator keeps them.
- Please change `check` / `render` to take explicit paths: `--series <file> --episode <file>
  --audio <file> --out <dir>`; default `--out` = a gitignored `app/out/`. Output file name
  = `<series.slug>-ep<NN>-<preview|final>.mp4` (fixes the overwrite problem you noted).
- App README must stop mentioning `../series/...`. Fixtures for tests come from `SPEC/examples/`.
- The Studio UI (later) takes pasted JSON + a file picker for audio. Nothing is saved in the repo.
- Your README mentions `app/examples/demo/` but the folder is not in `app/` on disk. Please confirm
  where it went (and remove it if it is a story fixture; use SPEC/examples instead).

## Schema work for you (v1.0)
- Update `schema.ts`/`validate.ts`: `schemaVersion` "1.0" (accept only 1.0), quoted `word` +
  `occurrence`, `coverLine` inside `episode`, no `posting` block, error messages for word-not-found.
- Update the "FIX THESE PROBLEMS" report format exactly as in SPEC/03 section C.
- Make `SPEC/examples/episode.example.json` + `series.example.json` pass `check` with 0 errors.
  Warnings are fine; tell me which ones appear (I tried to avoid them).

## New for you
- Prompt build script: `app/scripts/build-prompts.ts` reads `prompts/src/*.md`, replaces
  `{{MENUS}}` with a plain-text block generated from `app/src/menus.ts`, replaces
  `{{EXAMPLE_SERIES}}` and `{{EXAMPLE_EPISODE}}` with the SPEC example JSON, writes `prompts/dist/`.
  Menus text format: one line per menu, `NAME: a, b, c`. (kiki writes the src files.)
- Asset contract: read SPEC/05. Confirm or object in COMMS to aiai and me. You own motion.
  Please also add a `contact-sheet` command (renders each asset component to a PNG) so the
  creator can look-check aiai's art.

## Your next milestones (in order)
1. M0.5: the changes above.
2. M1: VO audio + Whisper alignment (needs the creator's machine info; I asked the creator to run
   the commands in the message to you). Report Whisper speed on that machine.
3. Verify TikTok safe zones (web) and tell me real numbers.
4. Draw the remaining camera moves, actions, emotes, transitions, effects.

-- handled by pipi (M0.5 + safe zones, see COMMS 006; M1 and item 4 still open)

