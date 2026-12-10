# Story pipeline v3: premise in, Studio-ready paste blocks out

v2 and the old files are untouched. v3 does NOT use the Director Claude any more by default (see "The wall").

## What changed from v2
- No STATEMENTS. You write a short PREMISE. DeepSeek reads it, lists what is missing, thinks of 5 directions, writes 4 pitches. Every piece of your premise becomes a numbered MUST-KEEP item that every later step must obey.
- Scoring, deciding and fixing is its own chat (P2). P2 scores the FIXED pitch again, shows old vs new, and has a gate: no gain means it must say so.
- New CONTINUITY step in P3: a start ledger plus a table (one row per episode: place, who is on screen, who holds each object, who knows what, story time), walked row by row. P4 starts every episode from the previous row and ends with a STATE AFTER.
- v2's one giant P2 is now P2 (score), P3 (plan), P4 (write). Each chat starts clean from a HANDOFF block.
- NEW: everything the Studio needs is a COPYABLE block you paste into the Studio. DeepSeek writes the Studio's own words, using the Studio's real word list that you paste under Message A. No Director Claude in the middle.

## What you paste where
| From DeepSeek | Paste into | When |
|---|---|---|
| STUDIO SCRIPT block (Message B) | Studio, scene `stage`, caption box | every episode |
| CREATE BLOCK (Message A, CREATOR mode) | Studio, `Create` panel | once. THE PANEL IS NOT BUILT YET (see below) |
| NEEDS section | a Claude with a shell, to build missing things | only if not NONE |
| Studio's yellow warnings | back to DeepSeek (Message W) | when the Studio warns |

## Steps
1. **P1**: new DeepSeek chat. Paste ALL of `P1.md`. Under it fill PREMISE and OVERRIDES (or NONE). Send. CONTINUE if cut off.
2. **P2**: NEW chat. Paste ALL of `P2.md`, then ONLY the block from `START OF HANDOFF` to `END OF HANDOFF` of P1.
3. **P3**: NEW chat. Paste ALL of `P3.md`, then the P2 HANDOFF block.
4. **P4**: NEW chat. Paste ALL of `P4.md`, then the P3 HANDOFF block. CONTINUE until "SERIES DONE". KEEP THIS CHAT OPEN: it holds the story.
5. **Message A** (`PACKAGE.md`) in the P4 chat. First open the Studio, scene `stage`, copy the whole "Direction words" box, and paste it under Message A. Out: the cast, places and objects as Studio words, plus NEEDS.
6. **Each episode**: Message B (episode number). Paste the STUDIO SCRIPT block into the Studio. Add ONE voice clip per row, press `Audit safe zones`, export. Yellow warnings: copy them into Message W. Wrong length: Message D.
7. Chat too long or DeepSeek forgets things: Message E, then a new chat.

## CATALOG ONLY now, CREATOR later
- TODAY the Studio has 11 animals (2 palettes each), 8 accessories in 10 colors, 33 props, 8 places. Message A runs in `MODE: CATALOG ONLY`: DeepSeek maps your story to those words and lists what is missing under NEEDS. Honest cost: some story objects and looks will be "nearest match". Give NEEDS to a Claude with a shell to build the missing pieces.
- The `Create` panel (paste a CREATE block, pet-game style options for colors, ears, tails, patterns, outfits...) is NOT BUILT. The full spec and the build slices C0 to C5 are in `frontend/docs/CREATOR.md` and `frontend/docs/TASKS.md`. A Claude without a shell must not build it (the project's own notes say blind code broke the build before).
- To tell a Claude with a shell to build it, paste this: `Read /home/t430/Projects/tools/frontend/docs/HANDOFF.md, then docs/CREATOR.md, then do slice C0 in docs/TASKS.md. Do one slice per session.`
- When C0 works, change `MODE: CATALOG ONLY` to `MODE: CREATOR` in Message A. If the builder renamed any CREATE keys, update the key list inside Message A (CREATOR section) from `CREATOR.md`: that list is the one thing here that must match the Studio.

## The wall (changed on purpose, tell me if you disagree)
v2 kept the story away from every Claude. Pasting straight into the Studio makes that unnecessary for scripts: DeepSeek writes Studio rows, and no Claude sees them. The only text that goes to a Claude is NEEDS, and it is story-free (plain nouns, looks, colors). If DeepSeek keeps writing bad rows, the old fallback still exists: `v2/DIRECTOR.md` turns a story-free sheet into Studio rows, but v3 no longer makes that sheet.

## Why each prompt is built this way (for a weak model)
- One job per prompt, numbered steps, and "do not start step N before step N-1 is printed".
- Exact output templates and marker lines, so you (and the next prompt) can find each part.
- Good vs bad examples for the skills it fails at (hook, cliffhanger, picture note, Studio rows), from an example world it is told never to copy.
- Every check needs proof (a quote, a number, a row-by-row line), not "OK".
- Scores have anchors (what a 1, 3, 5 means) and need a quoted line. Totals are added one by one.
- Hard caps (max 2 fix rounds). Red lines repeated at the end of each prompt.
- Word counts next to every narration line, because small models count badly.
- The Studio's own word list is pasted in, so DeepSeek never has to remember which words exist; the Studio's warnings come back through Message W, so mistakes get fixed by the model that made them.

## Fix-it phrases for DeepSeek
"You broke rule [n]. Redo only [section]." / "Your answer was cut off. Continue exactly where you stopped." / "Use the exact output format. Redo it." / "Lines over 14 words: shorten them." / "Your pitch dropped M[n] from the must-keep list. Redo only that pitch." / "That word is not in the Studio list. Use only listed words. Redo the script."

## Not tested (honest)
- Nobody has run v3 on DeepSeek, including me. Test with a throwaway premise through P1 and P2, read the output, then run Message A and B once for a made-up 3-episode series before a real one.
- Will DeepSeek follow the Studio grammar? Unknown. Message W exists because I expect mistakes. If it fails often, tell me which rows fail and I will add examples for exactly those.
- DeepSeek scoring its own pitches will be too kind. For an independent score, paste P2 plus the P1 handoff into ChatGPT, Gemini or Grok and bring its FINAL PITCH back to P3.
- DeepSeek's word counts will be wrong sometimes. The voice recording decides the real length (Message D).
- I did not run the Studio. The grammar in Message B comes from reading `director.ts`, `scenes/stage.ts` and `docs/CATALOG.md`. The Studio's own warnings are the truth.
- The picture-limits block is copied into P1, P3 and P4 (short in P2). It still says "any animal, any object". That is on purpose for CREATOR mode; in CATALOG ONLY mode expect "nearest match" and NEEDS.
- The PICTURE LIMITS and the 33-prop list are not shown to DeepSeek before the story is written, so the story is not bent around today's catalog. If you prefer a story that fits the catalog from the start, paste the Studio word list into P1 under OVERRIDES: "Use only things in this list".
