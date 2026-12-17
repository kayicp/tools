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
| P1 | Bible (1) | creator's premise. Thinking only, NO web search | series bible: logline, tone, audience, world rules, 3-4 cast (wants / flaw / catchphrase / running gag, species+colors+accessories chosen from menus), 2-4 locations (from backdrop menu), relationships, season arc over 8 episodes, episode formula (hook, escalate, twist, cliffhanger), title ideas | BIBLE |
| P2 | Fix bible (1) | BIBLE | checklist-driven review: fixes weak hooks, flat characters, menu violations, unclear arc; outputs improved bible | BIBLE-2 |
| P3 | Pitch (1) | BIBLE-2 | 3-4 different season pitches (different central mystery/engine, same cast), each: one-paragraph pitch, ep1 hook, finale twist, why it keeps viewers | PITCHES |
| P4 | Pick (2) | P3 reply | turn 1: scores each pitch with a fixed rubric, picks/mixes/rewrites, fixes the winner. Turn 2 ("continue"): writes `series.json` (schema in SPEC/03) | SEASON (turn 1), SERIES JSON (turn 2) |
| P5 | Outline (2) | all P4 replies | 8 episode beat sheets: hook (first 2 s), 4-6 beats with one visual action each, twist, cliffhanger line, recap line for N>1. Turn 1 = EP1-4, turn 2 = EP5-8 | OUTLINES PART 1 OF 2, PART 2 OF 2 |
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

## When the story needs something the app lacks (creator decision, 2026-12-17)
The story never bends to the app, and story prompts are never rerun for app reasons. We build it.
- Reason: the app and the agent never know the whole series, so "is it worth building?" cannot be judged; rerunning story chats costs more than building.
- Story prompts (P1-P7) do not limit props, actions or places to what is drawable.
- Look/JSON choices (P1, P2, P4, P8) use a menu name when it fits, otherwise `new:snake_case_name`.
- The app (`app/src/needs.ts`) validates with placeholders, prints a BUILD LIST (new names + menu names not built yet),
  allows `--preview`, and refuses the final render until the list is empty.
- To build an item: add the name to `menus.ts` if new, implement it, mark it built in `needs.ts` / `implemented.ts`.
  The creator's existing JSON then renders unchanged (`new:x` resolves to `x`).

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
