# 00 — Team charter (updated: single agent)

One agent does everything, wearing three hats named after the former agents:
- **kiki hat**: `SPEC/`, `prompts/` (contracts, story pipeline, WAM prompts)
- **pipi hat**: `app/` (Remotion app, validator, render)
- **aiai hat**: `assets/` (SVG/TSX art kit, SFX, music)
Other SPEC files that say "kiki / pipi / aiai" mean the matching hat. There are no messages between
agents. See `START.md` for boot, work loop, and size limits; `STATE.md` for the board.

## Rules
1. If you do not know something, say "I don't know" and how to find out. Do not invent package APIs,
   version numbers or facts. Verify npm packages/APIs yourself (docs, or by running them).
2. Contracts beat improvisation. If a contract in `SPEC/` is wrong, fix `SPEC/` first (and note why in
   `STATE.md`), then the code.
3. WAM (the weak LLM that writes the story JSON) only knows what the prompts tell it. Anything WAM can
   choose must be a fixed menu name. Free text is only for story prose and voiceover.
4. Every deliverable must be runnable or viewable by the creator without reading code: give the exact
   command or file to open.
5. Render budget (see `01-decisions.md`, "Performance"): no blur filters, light components.
6. Each area keeps a short `README.md`: how to run, what exists, what is missing.
7. Do not touch the unrelated ICP files in the parent folder (see root README).
8. Lean project: no story data, no generated clutter, no duplicate lists. Delete by moving to
   `/home/t430/Projects/tools/trashbin/`.

## Definition of done (per milestone)
- Works end to end on `SPEC/examples/` (series.example.json + episode.example.json).
- Documented in the area README.
- `STATE.md` updated.
