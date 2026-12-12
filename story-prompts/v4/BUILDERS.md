BUILDER BRIEFS (paste ONE line into each builder Claude; the long text lives in the project files)

These Claudes need a SHELL (typecheck and render stills). A Claude without a shell must only do docs (frontend/docs/HANDOFF.md says why).

================================================================
CLAUDE A: CHARACTERS (parts catalog, the pet-game part)
================================================================
Paste this:
  You are Claude A (characters). Read /home/t430/Projects/tools/frontend/docs/HANDOFF.md, then docs/CREATOR.md, then docs/CREATOR_V2.md. Log first. Do ONE slice per session, in this order: C1, then C2. (C0 and C0b are DONE: S45, S46. Do not redo them.) You own critter.ts, characters/*, accessories.ts, dress.ts and create/character.ts; Claude B owns the rest (see the table in CREATOR_V2.md). DONE-WHEN for every slice: typecheck passes, `npm run golden` shows no change to old scripts, new stills rendered and LOOKED at (all 9 faces on at least 3 species), docs/CATALOG.md updated, and in /home/t430/Projects/tools/story-prompts/v4/CREATE_WORDS.md move the keys you built from PLANNED to BUILT. When you reach your limit, write one HANDOFF log line saying what is done and what is not.

================================================================
CLAUDE B: EVERYTHING ELSE (composers, requests, abilities)
================================================================
Paste this:
  You are Claude B (everything except characters). Read /home/t430/Projects/tools/frontend/docs/HANDOFF.md, then docs/CREATOR_V2.md, then docs/HOW_TO_ADD.md. Log first. Do ONE slice per session. C0b is DONE (S46). Start with C4a (PROP composer), then C4b (PLACE composer), then C6 (FX and SOUND lines), then C7 (MOVE line). C4a and C4b come first because without them every new place and prop needs a builder by hand, and the story prompts cannot use PLACE or PROP lines. WHEN C4a WORKS (typecheck, stills looked at), change `PROP = PLANNED` to `PROP = BUILT` in the KIND STATUS line at the top of story-prompts/v4/CREATE_WORDS.md. Same for PLACE after C4b. That edit is what makes Prompt 6 start using PROP and PLACE lines. T3 (hold/carry) only after Claude A logs C1 done. You own props/*, backgrounds/*, effects.ts, actions.ts, engine/audio/*, create/prop.ts, place.ts, fx.ts, sound.ts, move.ts. DONE-WHEN for every slice: typecheck passes, `npm run golden` shows no change to old scripts, new stills looked at, docs/CATALOG.md updated, and in /home/t430/Projects/tools/story-prompts/v4/CREATE_WORDS.md move what you built from PLANNED to BUILT. When you reach your limit, write one HANDOFF log line saying what is done and what is not.

================================================================
WHEN YOU HAVE A REQUEST BOOK (from Prompt 6 or Prompt 7, Reply 2)
================================================================
Paste the whole book into Claude B (cards about character parts: into Claude A). Until C4a and C4b are built, cards of TYPE prop and place are built by hand (HOW_TO_ADD.md). It has no story. Each Claude ends with a BUILT LIST. Bring the BUILT LIST and the Studio's new "Direction words" box back to the Prompt 8 chat as Message U (FOLLOWUPS.md).
