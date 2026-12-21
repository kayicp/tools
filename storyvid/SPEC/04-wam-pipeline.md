# 04 — WAM pipeline (story creation by the weak model)

WAM = the weak LLM the creator uses. Every step is ONE chat. When a step's reply is long, the prompt makes
the WAM answer in parts: it does one part per reply and ends with `NEXT: reply "continue" ...`. The creator says
"continue" until the last reply says `DONE`, then copies ALL replies of that chat (whole, never selections) and
pastes them into the next prompt. Prompts find their HANDOFF blocks inside the pasted text.

## Relay rule (creator decision, 2026-12-17)
Every prompt has ONE paste slot, `MY PASTE`: all replies of the chat just before it. The creator never goes back two chats.
So the LAST reply of a chat carries (CARRY section, exact copies, same block names) every block that a LATER chat
needs and that this chat did not itself produce. Nothing is carried inside one chat: its own replies already hold its own output.
- P3 carries BIBLE-2. P4 carries nothing. P5 carries SEASON + SERIES JSON. P6 carries SEASON + SERIES JSON.
  P7 carries OUTLINES-2 (both parts) + SERIES JSON. P8 carries nothing (every reply repeats the series JSON itself).
  P10 carries nothing (its output is plain text for the creator, no later chat).
- Cost: the WAM re-types some blocks, so a copy can drift. The app catches a drifted series JSON; a drifted SEASON or
  outline is small. Each carried block says "exact copy", and the checklists make the WAM verify it.
- Every last reply ends with `DONE. Next: copy ALL replies of this chat and paste them into prompt pNN.`

The project stores none of the story. It lives only in the WAM chats. The app reads ONE p08 reply from the clipboard
(`npm run check -- --clip`) or from the terminal (`--stdin`); nothing is saved (creator decision, 2026-12-17).

## Why handoff blocks instead of pasting whole replies
A weak model gets confused by long, messy input. Each step ends with a short, complete, labeled
block, so the next prompt can point at it even when whole replies are pasted. A step with parts gives each
part its own block: `=== HANDOFF START: OUTLINES PART 1 OF 2 ===` ... `=== HANDOFF END ===`. A prompt that
needs a step's output uses every block with that name; if the same block appears twice, the last copy wins.

```
=== HANDOFF START: <NAME> ===
...
=== HANDOFF END ===
```

## Steps
| # | Chat (turns) | Input (paste) | Output | Handoff name(s) |
|---|------|---------------|--------|--------------|
| P1 | Bible (1) | creator's premise. Thinking only, NO web search | series bible: logline, tone, audience, world rules, 3-4 cast (wants / flaw / catchphrase / running gag, species+colors+accessories chosen from menus), 1-3 locations (from backdrop menu), relationships, season arc over 8 episodes, episode formula (hook, want, escalate, twist, reaction + cliffhanger; 90 s), title ideas | BIBLE |
| P2 | Fix bible (1) | BIBLE | checklist-driven review: fixes weak hooks, flat characters, menu violations, unclear arc; outputs improved bible | BIBLE-2 |
| P3 | Pitch (1) | BIBLE-2 | 3-4 different season pitches (different central mystery/engine, same cast), each: one-paragraph pitch, ep1 hook, finale twist, why it keeps viewers | PITCHES |
| P4 | Pick (2) | P3 reply | turn 1: scores each pitch with a fixed rubric, picks/mixes/rewrites, fixes the winner. Turn 2 ("continue"): writes `series.json` (schema in SPEC/03) | SEASON (turn 1), SERIES JSON (turn 2) |
| P5 | Outline (2) | all P4 replies | 8 episode beat sheets: hook (first 3 s), 4-6 beats with one visual action each, twist, cliffhanger line, recap line for N>1. Turn 1 = EP1-4, turn 2 = EP5-8 | OUTLINES PART 1 OF 2, PART 2 OF 2 |
| P6 | Fix outlines (2) | all P5 replies | continuity, pacing, hook strength, cliffhanger checks; checks all 8 in turn 1, outputs EP1-4, then EP5-8 + CHANGES. Fixes between two episodes change the LATER one | OUTLINES-2 PART 1 OF 2, PART 2 OF 2 |
| P7 | Scripts (2) | all P6 replies | turn 1: scripts EP1-4, turn 2: EP5-8 (12-22 lines, 105-140 words each). Creator edits/records afterwards | SCRIPTS PART 1 OF 2, PART 2 OF 2 |
| P8 | Episode JSON (8) | all P7 replies (edited scripts are fine) | one episode JSON per reply, EP1 to EP8. Every reply also repeats the series JSON, so ONE reply is enough for the app. Pasting the app's "FIX THESE PROBLEMS" text into this chat gives the corrected episode (P9 is not a prompt) | (series JSON + episode JSON per reply) |
| P10 | Posting kit (8 turns, one per episode) | all P7 replies (same paste as P8; edited scripts are fine) | per episode: caption (max 12 words, "Part N" from EP2), 5-8 hashtags (first = series tag), pinned comment (a guess-the-cliffhanger question), cover text (1-4 words). Plain text, no HANDOFF block | `=== POSTING KIT EP<n> ===` (nobody consumes it) |

Why P8 also gets the outlines: the script has only the spoken words; the outline says what we SEE (places, props, actions).
Why every P8 reply repeats the series JSON: the app needs series + episode together, and the project stores neither.
The app validates, so a mis-copied series JSON is caught.

Changes vs the creator's original list: handoff blocks (not whole replies), the script is written and recorded BEFORE the
JSON (so the JSON matches what was really said), long steps run as "continue" parts, and the repair loop goes through the app's error text.
Step 4's "score then select or mix" uses a fixed rubric (hook, character appeal, episode
engine/repeatability, cliffhanger power, visual with sound off, finale surprise). Drawing cost is deliberately not scored.

## When the story needs something the app lacks (REVISED 2026-12-21, creator: "the WAM must have full knowledge of the app so it knows what it really wants to create")
The 2026-12-17 rule ("the story never bends to the app, we build everything") is REVERSED in part. It produced stories the app could not tell (forty counted jars, a prop that flips by itself, a broken awning that is only a background), and a WAM that wished for things the app already had (`tiptoe=walk`).
- **The WAM is told what the app really is.** `app/src/catalog.ts` holds one plain line for every menu name (what the viewer SEES or HEARS), the app's real LIMITS (what it cannot show: crowds, counted piles, props that change, reading, scenery as a plot point) and PLACES (what each backdrop really draws; scenery is background only). `npm run prompts` pastes them into p01-p08 as `{{LIMITS}}`, `{{PLACES}}`, `{{CATALOG_*}}`. `npm run catalog-check` (inside `verify`) fails if a menu name has no line, so the catalog cannot rot.
- **Showability.** p01/p02 (engine, rules, gags, finale), p03/p04 (every pitch has a WE SEE line; p04 scores TELLABLE, and a pitch with TELLABLE 2 or less cannot win), p05/p06 (every beat must be drawable with listed props, actions, emotes; counts are SAID never shown; at most two props at one spot) all test what the viewer actually sees.
- **`new:` still exists but is rare.** Only a CRITICAL thing (twist, finale, cliffhanger, visual signature) passes, per the budget below. The app (`app/src/needs.ts`) still validates with placeholders, prints a BUILD LIST and refuses the final render until it is empty. To build an item: add the name to `menus.ts` if new, implement it, mark it built in `needs.ts` / `implemented.ts`, and give it a line in `catalog.ts`.
- **ART BRIEF scope.** p07 may write an ART BRIEF line only for a thing that is in the series JSON or the palette (the shawl bug: a line for something that was never in the BUILD LIST).

### Auto-repair instead of paste-backs (creator, 2026-12-20/21)
`app/src/repair.ts` runs before validation and fixes only MECHANICAL slips with one right answer: unknown fields, near-miss menu names (case, spaces, one typo, `tiptoe` -> `sneak`), ids in the wrong case, a word not quite in its line (nearest word, else the start of the line), scene gaps/overlaps, numbers out of range, a reaction past its pause, an empty silence (placeholder `dots`). The page shows an "Auto-fixed" list; `load.ts` prints it. Anything else stays an error; errors and warnings go to the WAM in ONE paste (`fixAllText`). Zero errors is impossible (some problems are creative), but the common ones never reach the WAM.

### Older text (2026-12-17) kept for history: the budget and palette below are still in force
- Look/JSON choices (P1, P2, P4, P8) use a menu name when it fits, otherwise `new:snake_case_name` (refined 2026-12-19: only a CRITICAL thing, see "Critical only" below; the rest become wishes).
- The app (`app/src/needs.ts`) validates with placeholders, prints a BUILD LIST (new names + menu names not built yet),
  allows `--preview`, and refuses the final render until the list is empty.
- To build an item: add the name to `menus.ts` if new, implement it, mark it built in `needs.ts` / `implemented.ts`.
  The creator's existing JSON then renders unchanged (`new:x` resolves to `x`).

### Season palette + adaptive new-thing budget (creator idea, 2026-12-19; refines the decision above, does not reverse it)
Problem: a new thing only showed up when ONE episode JSON was checked (p08), so the BUILD LIST grew episode by episode and the creator went back and forth.
- **Palette first.** p07 turn 2 ends with a `PALETTE` block (props, emotes, actions, sfx, music, camera_moves, screen_effects, transitions, over_budget): the whole season's shopping list, written when all 8 scripts exist and before any p08 episode. Series-level needs (species, accessories, held items, backdrops) are already known from the series JSON (p04).
- `npm run season -- --clip` (or the page's "Season check") turns series JSON + PALETTE (+ any episode JSON in the same paste) into ONE BUILD LIST for the season. Build while recording voice; p08 then rarely finds anything new.
- p08 receives the palette in its paste: it copies palette names exactly, and may add at most ONE new: name per episode that the palette lacks. The season check lists such strays as "NOT IN THE PALETTE".
- **Budget.** `app/src/budget.ts` gives the max number of `new:` names per season in 6 groups (places, cast looks, props, motions, faces/effects, sounds). The caps depend on a stage (open / growing / mature) computed from how much is already built (library score), so they shrink by themselves as the library grows. The numbers are written into p01 (places, cast) and p07 (the rest) by `npm run prompts` (`{{NEW_BUDGET_CAST}}`, `{{NEW_BUDGET_PALETTE}}`): re-run it before each season.
- The budget never blocks the story: the WAM may exceed it if it says why (`OVER BUDGET:` in ASSUMPTIONS, `over_budget:` in the palette). The app only reports OVER BUDGET and gives a paste to ask the WAM to swap some for menu names. The creator decides.
- Menu names that are not drawn yet are NOT budgeted (they are on the BUILD LIST as backlog); only `new:` names make the menu bigger.
- **Critical only, the rest are wishes (creator idea 2026-12-19).** The budget text lists REASONS that let a `new:` name through, and the list shrinks with the stage (`WHEN` in budget.ts): open = A twist/finale/cliffhanger needs it, B visual signature, C used in 3+ episodes, D a joke or clue is clearly weaker; growing = A, B, C; mature = A, B. A passes always (over the cap needs a reason). Anything else is a **WISH**: the WAM draws the closest menu name (written in its normal palette line, so it is built and counted) and records `wanted_name=menu_name` on the bible's `WISHES:` line (places, cast looks; p01, kept by p02) or the palette's `wishes:` line (p07). Nothing is lost and nothing is blocked.
- **What happens to wishes.** The season check lists them (and flags: stand-in missing from the palette, a wish that is also `new:`, a wish name already in a menu, unreadable pairs). Creator options: (1) accept the stand-in (edit any script line that names the wished thing: the creator records the voice anyway), (2) grant it this season (palette: `new:name` instead of the stand-in, delete the wish), (3) `--save-wishes` keeps it in `app/wishlist.json` (names only, no story text; set STORYVID_WISHLIST=<file> for tests). `npm run wishes` ranks them: a thing wished in 2+ lists is built next, in the idle time of the art queue; when it enters a menu the library score rises, the caps shrink and that wish is gone for good. So the library grows in the order of real demand, and the budget stays honest.
- p08 follows the palette: copy its names; for `wanted=stand_in` use the stand-in and never write `new:wanted`; a `new:` outside the palette only if THIS episode's twist or cliffhanger breaks without it (max 1).

## Continuity between episodes
P5-P7 each keep all 8 episodes in one chat, so the WAM sees the earlier episode when it writes the next one.

## Prompt anatomy (how kiki writes every WAM prompt; the model is assumed weak)
1. ROLE: one sentence, one job.
2. GOAL: one sentence, what the output is for.
3. INPUT: tells exactly where the pasted material is and what it contains.
4. STEPS: numbered, tiny, in order. "Do step 1. Then step 2."
5. MENUS: allowed names pasted inline (generated from `app/src/menus.ts`, never typed by hand).
6. RULES: short do/don't lines. Hard limits stated as numbers.
7. CHECKLIST: "Before answering, check each item" (the model silently verifies).
8. OUTPUT FORMAT: exact template to fill in. Sentinel lines. "Output only this. No intro, no outro."
9. EXAMPLE: one small filled example (the SPEC examples are reused).
10. IF UNSURE: a default choice ("if unsure pick X") so it never stalls.
11. PARTS (long outputs): "Do ONE turn per reply", what each turn holds, a `NEXT:` last line, `DONE` at the end.
Also: no vague adjectives; no "be creative" without a constraint; no long paragraphs.
Weak-model traps handled explicitly: invented menu names, miscounted numbers, markdown fences
around JSON, trailing commentary, forgetting characters between scenes, copying the example's
story. The prompts forbid all of these.

## Files (prompts/)
- `prompts/src/pNN-name.md`: templates containing `{{MENUS}}` and `{{EXAMPLE_*}}` markers.
- `prompts/dist/pNN-name.md`: generated by `npm run prompts` from `src/` + `app/src/menus.ts` +
  `SPEC/examples/`. The creator pastes from `dist/`. `dist/` is generated (not hand-edited). The script does not delete
  `dist/` files whose source was removed.
- p10-posting.md written 2026-12-17 (untested in a WAM). Its limits (12 words, 15 words, 5-8 hashtags) are our own choices, not TikTok rules; I do not know TikTok's current caption limit.
