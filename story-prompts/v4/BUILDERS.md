BUILDER BRIEFS (paste ONE brief into each builder Claude; the long text lives in the project files)

These Claudes need a SHELL (typecheck and render stills). A Claude without a shell must only do docs (frontend/docs/HANDOFF.md says why).

What is new in S55: the story prompts no longer read CREATE_WORDS.md or the "Direction words" box. They read ONE manual, /home/t430/Projects/tools/story-prompts/v4/STUDIO.md. Every builder keeps it true by adding ONE line per new thing under "NEW THINGS" at the end of STUDIO.md (the form is written there). Nobody else edits that file (except the proof Claude C, below).

================================================================
THE RULE FOR EVERY BUILDER (A, B and the Request Books)
================================================================
When a thing works (typecheck passes, stills LOOKED at), do these in the same session:
 1. docs/CATALOG.md updated and ONE HANDOFF log line (as before).
 2. ONE line under "NEW THINGS" in story-prompts/v4/STUDIO.md, exactly: `TYPE | word to write | what the viewer sees or hears (max 20 words) | example: one direction using it`. A new Create key: `character-option | key:value | what it looks like | example: CHARACTER x = animal key:value`. Delete the line "(nothing yet)" when you add the first one. Never write a story in it.
 3. If it is a Create key that CREATE_WORDS.md lists as PLANNED: move it to BUILT there too (that file is now only the builders' tracker; the story prompts do not read it).
If you cannot reach STUDIO.md (no file tools for that folder), say so in the HANDOFF log and tell the human which lines to add.

================================================================
CLAUDE A: CHARACTERS (parts catalog, the pet-game part)
================================================================
Paste this:
  You are Claude A (characters). Read /home/t430/Projects/tools/frontend/docs/HANDOFF.md, then docs/CREATOR.md, then docs/CREATOR_V2.md, then /home/t430/Projects/tools/story-prompts/v4/BUILDERS.md (the section "THE RULE FOR EVERY BUILDER"). Log first. Do ONE slice per session. C0, C0b are DONE; C1 is PARTLY done (S52): still to build are muzzle, horns, wings, tuft and the tail words lizard, fish, spiky, lightning (all written PLANNED in story-prompts/v4/CREATE_WORDS.md), then C2 (more worn things: the PLANNED equippables). If the human gave you a REQUEST BOOK, do the cards of TYPE attire, animal and character-option from it first (they are the same kind of work), then go on with C1/C2. SPECIES ORDER (from the human, a pet-game level of customizing): bun (rabbit), rat and mouse FIRST: make every kit work AND LOOK GOOD on these 3 before you care about the other 8 species: render stills of the 3 with all 9 faces, LOOK at them, fix what looks wrong. Then check the other 8 species still render (golden unchanged, no crash). The Studio picker/UI (C3) comes LAST, only after C2. You own critter.ts, characters/*, accessories.ts, dress.ts and create/character.ts; Claude B owns the rest (see the table in CREATOR_V2.md). DONE-WHEN for every slice: typecheck passes, `npm run golden` shows no change to old scripts, new stills rendered and LOOKED at (all 9 faces on at least 3 species), docs/CATALOG.md updated, CREATE_WORDS.md PLANNED moved to BUILT, ONE line per new key or worn thing under NEW THINGS in STUDIO.md. When you reach your limit, write one HANDOFF log line saying what is done and what is not.

================================================================
CLAUDE B: EVERYTHING ELSE (composers, requests, abilities)
================================================================
Paste this:
  You are Claude B (everything except characters). Read /home/t430/Projects/tools/frontend/docs/HANDOFF.md, then docs/CREATOR_V2.md, then docs/HOW_TO_ADD.md, then /home/t430/Projects/tools/story-prompts/v4/BUILDERS.md (the section "THE RULE FOR EVERY BUILDER"). Log first. Do ONE slice per session. If the human gave you a REQUEST BOOK, build its cards first (types place, prop, face, move, ability, effect, transition, camera, sound, other), in the order of the book; the human needs those for the story right now. Without a book: C4a (PROP composer), then C4b (PLACE composer), then C6 (FX and SOUND lines), then C7 (MOVE line). S48, S53 and S54 started C4a and saved NOTHING to the disk: start it from zero and WRITE THE FILE TO THE DISK EARLY (as soon as it typechecks), log first. WHEN C4a WORKS: change `PROP = PLANNED` to `PROP = BUILT` in the KIND STATUS line at the top of story-prompts/v4/CREATE_WORDS.md, AND add a line under NEW THINGS in STUDIO.md that teaches the PROP line (form: `create-line | PROP <id> = <prop> color1:#a ... | what it does | example: PROP x = ...`; copy the working grammar from create/prop.ts), so the story writers can make props themselves. Same for PLACE after C4b. T3 (hold/carry) only after Claude A logs C1 done. You own props/*, backgrounds/*, effects.ts, actions.ts, engine/audio/*, create/prop.ts, place.ts, fx.ts, sound.ts, move.ts. DONE-WHEN for every slice: typecheck passes, `npm run golden` shows no change to old scripts, new stills looked at, docs/CATALOG.md updated, CREATE_WORDS.md PLANNED moved to BUILT, ONE line per new word under NEW THINGS in STUDIO.md. (The tiny "Copy all" job for the Direction words box was DONE in S53.) When you reach your limit, write one HANDOFF log line saying what is done and what is not.

================================================================
WHEN YOU HAVE A REQUEST BOOK (from Prompt 6 Reply 2, or the Prompt 7 extra book)
================================================================
Give the cards to the right builder:
 - TYPE attire, animal, character-option: Claude A.
 - every other TYPE (place, prop, face, move, ability, effect, transition, camera, sound, other): Claude B.
 A book can hold both kinds: paste the whole book into each, and tell them which TYPES are theirs ("do only the cards of these types").
Paste (fill the brackets):
  You are Claude [A or B]. Do the REQUEST BOOK below, only the cards of TYPE [list]. The book's header tells you how. Also follow "THE RULE FOR EVERY BUILDER" in /home/t430/Projects/tools/story-prompts/v4/BUILDERS.md. [PASTE THE BOOK]
Each builder ends with a BUILT LIST. Bring both BUILT LISTS to the human. The builders' NEW THINGS lines are already in STUDIO.md: from then on paste the CURRENT STUDIO.md into the next DeepSeek chat, and send message U (FOLLOWUPS.md) in the Prompt 8 chat.

================================================================
CLAUDE C: PROOF OF STUDIO.md (needs a shell; do not run it while someone else edits STUDIO.md)
================================================================
Paste this:
  You are Claude C (proof). Read /home/t430/Projects/tools/story-prompts/v4/HANDOFF_PROMPTS.md ("Who does what", the Claude 3 part) and /home/t430/Projects/tools/story-prompts/v4/STUDIO.md. Prove that every fact in STUDIO.md is true: clone github.com/kayicp/tools, `cd frontend && npm ci`, run EVERY example row, every CHARACTER line and the full example of section 15 through the real parser (`node tools/shot.mjs <out> <jobs.json>`), LOOK at the stills, and compare every list and number with the code (animals, clothes and palettes in registry.ts and characters/*; worn things in accessories.ts; Create keys in create/character.ts; moves, seconds, own sounds and faces in actions.ts; props, effects (and which ones last only 3 seconds), cameras, transitions, backgrounds, sfx and ambience names in their files; slot numbers in engine/stage.ts). Fix every wrong fact in STUDIO.md (not the NEW THINGS list) and list each fix for the human. Things the maintainers already suspect, check them first: (1) a new prop with no motion word plays a `pop` sound unless the row says `silent`; (2) in the stage scene a character is hidden before the first row that names it, and an enter move hides it until the move starts; (3) after `cat +2 hop`, a new prop named in the same row is delayed by 2 s too (the manual says the delay stops when another prop is named); (4) the order of prop options (^ then * then #) and the limits (^550, 3 words in #TEXT, `_` for a space); (5) section 13 (what the Studio cannot do): is every item still true? (6) the seconds a row lasts (words / 2.5 + 0.3, never under 1.2) against the real voice clip logic.
