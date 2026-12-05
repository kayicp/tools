# docs/story/  (FOR THE STORY AI AND THE HUMAN ONLY. Builder Claudes: do NOT read this folder. Rule Zero: you are story-blind.)

Files here: P1_PITCHES.md, P2_JUDGE_AND_WRITE.md, P3_REVIEW_AND_ASSETS.md, P4_EPISODE_SCRIPT.md (the 4 prompts for DeepSeek), ENGINE_SHEET.md (what the engine can and cannot do), BUILDER_CARD_TEMPLATES.md (how the story AI writes story-free tasks for Claude).

## The two sides (they never mix)
- STORY SIDE: DeepSeek and the human. Knows the story, names, plot, captions.
- BUILDER SIDE: Claude. Gets ONLY BUILDER CARDS: generic, complete, story-free tasks that say how to build something in the motion engine (character, prop, background, move, effect, camera, transition, sound, stage). Cards use generic asset ids (pig-1, jar). The NAME MAP (story name = asset id) stays on the story side.
The story AI does not need to understand the engine: the card templates contain the engine instructions as fixed text, and the story AI only fills the creative fields (look, colors, size, motion, generic use).

## Order (each prompt in a NEW chat)
1. P1: topic in, 3+ pitches out. Run twice in 2 chats for variety.
2. P2: paste the pitches. Out: scores, decision, Series Bible, episode plan, episode drafts (150-220 words each).
3. P3: paste ENGINE_SHEET + docs/CATALOG.md + BUILDER_CARD_TEMPLATES + P2 output. Out: fixed episodes, Continuity Ledger, Production Bible, NAME MAP, BUILDER CARDS, a STAGE CARD, visual summaries.
4. Give ONLY the builder cards (and the stage card) to builder Claudes, one card per Claude session or one after another. Kickoff line for each: "Read /home/t430/Projects/tools/frontend/docs/HANDOFF.md, then do exactly this card. You are story-blind." Builders update docs/CATALOG.md when done.
5. P4: ONE NEW CHAT PER EPISODE. Paste ENGINE_SHEET + docs/CATALOG.md (updated) + NAME MAP + BUILDER_CARD_TEMPLATES + Series Bible + Production Bible + latest Ledger + that episode's draft. Out: narration, a ready-to-paste STUDIO SCRIPT (`caption // direction` rows using asset ids), hooks, any extra builder cards, pinned comments, ledger update.
6. Human: record the voice per row, paste the Studio script into the Studio, add voice clips, export. (The row text is the narration: use it as your captions or replace it; builders never see it.)

## Notes
- Words marked PLANNED in the catalog are allowed in scripts. The Studio warns about unbuilt words until they exist; that is normal.
- Rows carry no times: the Studio times them from the voice clips.
- Fix-it phrases to type back to DeepSeek: "You broke rule [n]. Redo only [section]." / "Your answer was cut off. Continue exactly where you stopped." / "Use the exact output format. Redo it." / "Count the words again, line by line, and fix it." / "Your card contains story words. Redo it with only generic words."
- Check each builder card yourself before handing it over: any story name or plot in it? If yes, send it back to DeepSeek.
- Unknowns: DeepSeek V4.1 Flash's limits are unknown; split a step if it fails. Check TikTok's AI-content label rules yourself. Money/health/law topics: no advice; verify facts yourself.
- Old docs (JSON brief, old writer prompt) are in docs/legacy/ and are not used.
