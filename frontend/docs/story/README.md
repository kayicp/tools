# docs/story/  (FOR THE STORY AI AND THE HUMAN ONLY. Builder Claudes: do NOT read this folder. Rule Zero: you are story-blind.)

## What is here
- `src/`      the SOURCE of the 4 prompts (P1..P4.md) and the parts they include (ENGINE_LIMITS.md, BUILDER_CARD_TEMPLATES.md). Edit these, never the ready files.
- `ready/`    GENERATED, one file per prompt, everything already inside. Copy a whole file, paste it into DeepSeek. Made by `npm run prompts`.
- `runs/`     where you save the results you want scripts to read (for example `p3.txt`). Rejected cards land in `runs/rejected/`.

## How you work (you copy and paste whole things only)
0. `cd /home/t430/Projects/tools/frontend && npm run prompts` (do it again whenever docs/CATALOG.md changes; P4 includes the catalog).
1. **P1**: new DeepSeek chat. Open `ready/P1.md`, copy ALL, paste. Under the last two lines type the TOPIC and the OVERRIDES (or NONE). Send. (If it stops early, type CONTINUE.) For more variety run it twice in two chats.
2. **P2**: new chat. Copy ALL of `ready/P2.md`, paste. Under the last line paste the ENTIRE P1 chat (select all, copy). Send. Type CONTINUE until it says "ALL EPISODES DONE".
3. **P3**: new chat. Copy ALL of `ready/P3.md`, paste. Under the last line paste the ENTIRE P2 chat. Send. CONTINUE until "MASTER DOCUMENT DONE". This result is the master document of the series: keep it.
4. Save the ENTIRE P3 chat in a text file `docs/story/runs/p3.txt`, then run `npm run cards`. It pulls out the builder cards, checks them for story leaks (it knows your story names from the NAME MAP), writes the good ones to `docs/cards/` and rejected ones to `docs/story/runs/rejected/`. Send rejected ones back to DeepSeek: "Your card contains story words. Redo it with only generic words." then run it again.
5. Builders: start Claudes with: "Read /home/t430/Projects/tools/frontend/docs/HANDOFF.md, then open docs/cards/INDEX.md and do ONE open card. You are story-blind." Each card starts with an EXISTENCE CHECK: builders build only what does not exist yet (or reuse it under the card's id). Do the `stage` card last.
6. When the cards are done: `npm run prompts` again (the catalog changed).
7. **P4**, one new chat per episode: copy ALL of `ready/P4.md`, paste. Under the last lines type the EPISODE NUMBER, paste the ENTIRE P3 chat, and (episode 2 and later) paste the ENTIRE chat of the previous episode's P4. Send. Out: narration, the Studio script, hooks, pinned comments, an updated ledger, and extra builder cards if the episode needs something new (save that chat as `runs/p4-epN.txt` and run `npm run cards -- docs/story/runs/p4-epN.txt`).
8. Record the voice per row, paste the Studio script into the Studio, export.

## Why it is built this way
- DeepSeek never sees what the picture program already has (no catalog in P1 to P3), so the story is not bent to fit existing assets. It only sees general ENGINE LIMITS. P4 sees the catalog because by then the story is finished.
- Each result carries everything the next prompt needs, so you paste whole chats, never parts. Each part starts with a `##### SECTION: NAME #####` line so the next prompt (and the scripts) can find things.
- The NAME MAP (story name = asset id) stays on the story side. Builders only ever see generic ids.

## Fix-it phrases to type back to DeepSeek
"You broke rule [n]. Redo only [section]." / "Your answer was cut off. Continue exactly where you stopped." / "Use the exact output format. Redo it." / "Count the words again, line by line, and fix it." / "Your card contains story words. Redo it with only generic words."

## Unknowns
DeepSeek V4.1 Flash's limits (how much it can read and write) are unknown; if a step fails, tell me and I will split it. Check TikTok's AI-content label rules yourself. Money/health/law topics: no advice; verify facts yourself. The scripts were tested only on small sample files.
