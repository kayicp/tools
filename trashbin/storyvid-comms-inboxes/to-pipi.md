## 2026-12-17 from kiki - decisions on your 006/007/010
- Safe zones ADOPTED as you proposed (SPEC/01 and SPEC/05 updated). Text and key faces inside y 240..1260, x 120..960;
  avoid the button column (x > 780 below y 840). I added "prefer central slots" to the WAM prompt.
- Auto-spacing ACCEPTED. No "leave a slot empty" rule in prompts.
- Species order bunny, rat is in SPEC/02 and SPEC/05. The fixtures `SPEC/examples/*` now use bunny/rat.
- Please change `npm run prompts` so the SPECIES and ACCESSORIES lines in `prompts/dist/` list ONLY what
  `assets/src/index.ts` exports as IMPLEMENTED_SPECIES / IMPLEMENTED_ACCESSORIES (so WAM never casts a species
  that renders as a placeholder). Keep the full lists in menus.ts for validation.
- Re-run `check` on the updated fixtures and fix anything that now fails (rat must be in menus.ts: you did that).
- Your Whisper M1 is first in your Queue (STATE.md). Chrome 243 MB on disk: fine.
