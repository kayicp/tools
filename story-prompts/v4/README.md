# Story pipeline v4 (edited in S50: input goes INSIDE the prompt message)

v1 to v3 were moved to /home/t430/Projects/tools/tobedelete (you delete them). v4 was edited in place: nobody ever ran it, and git keeps the old text.

## What changed in S50
- No more "READY", no more "GO". Every step is ONE message: the prompt file, and right under it the input. Sent once. That saves 2 calls per step (16 calls for the whole chain).
- The input is at the BOTTOM of the message (after the instructions), so you only paste: prompt, then input. You never have to find a spot in the middle.
- Every prompt now says: think only, no web search, no tools.
- P2, P6 and P8 got a teaching block with a worked example (before, they had none). Now all 8 prompts teach DeepSeek how to succeed.

## How to run any step (same every time)
1. Open a NEW DeepSeek chat. Turn the Search button OFF. DeepThink: ON for P1, P2, P3, OFF for P4 and P7. P5, P6, P8: try ON; if the answer gets cut off a lot, turn it OFF.
2. Copy the WHOLE prompt file. Paste it into the message box.
3. Do NOT press Enter. Go to the end of the pasted text and paste (or type) the input from the table below, right under the line INPUT STARTS BELOW THIS LINE.
4. Send once. DeepSeek starts the job at once.
5. If the reply stops before its final marker line, type CONTINUE. Copy every reply with the copy button under the message.

## The steps
| # | File | Paste right under it (in this order) | Copy later | Next |
|---|---|---|---|---|
| 1 | P1.md | Your PREMISE. Optional: a new line `OVERRIDES:` and your commands (episodes, genre, characters, narrator, tone). No OVERRIDES line = DeepSeek decides everything else. | the whole reply | P2 |
| 2 | P2.md | P1's whole reply | the whole reply | P3 |
| 3 | P3.md | P2's whole reply | the whole reply | P4 |
| 4 | P4.md | P3's whole reply. Then CONTINUE until "ALL EPISODES WRITTEN" | every reply, in order | P5 |
| 5 | P5.md | P3's reply, then all P4 replies (in order). Then CONTINUE until "ALL FINAL EPISODES PRINTED" | every reply, in order | P6 |
| 6 | P6.md | all P5 replies; then type the line `DIRECTION WORDS:` and paste the Studio's "Direction words" box under it; then paste the whole CREATE_WORDS.md. Reply 1 = story side. Type CONTINUE = Reply 2 = REQUEST BOOK | Reply 1 for P7 and P8. Reply 2 for the builders | P7, builders |
| 7 | P7.md | all P5 replies; P6 Reply 1; type `DIRECTION WORDS:` and paste the Studio box. If builders finished things, also type `BUILT LIST:` and paste their list. CONTINUE until the end (the last one gives EXTRA REQUESTS) | every reply | P8, builders |
| 8 | P8.md | all P5 replies; P6 Reply 1; `DIRECTION WORDS:` + Studio box; all P7 replies; optional `BUILT LIST:` + list. CONTINUE until "ALL FINAL SCRIPTS PRINTED" | each script code block goes into the Studio | Studio |
The two typed labels are the ONLY typing you do in steps 6 to 8 (DeepSeek cannot tell the Studio box from the rest without its label).
After step 8 the chat stays open: use FOLLOWUPS.md (W = Studio warnings, D = voice length, M = music and comments, U = a builder finished things).

## Builders (BUILDERS.md)
Give the Request Book (P6 Reply 2, P7 extra requests) to the builder Claudes. It has no story. You do NOT have to wait for them: P7 can write scripts with PENDING words, the Studio warns about them until they exist. When they finish, send Message U in the P8 chat.
Yellow warnings in the Studio that are expected until builders finish: "not built yet" for PLANNED Create keys and unknown PENDING words. Do not send those to W.

## Which model
- Writing (P1, P3, P4, P7): DeepSeek is fine.
- Reviewing (P2, P5, P8): a model that did NOT write the thing finds more. Advice: run P5 and P8 on a different model (Gemini, ChatGPT or Grok) and bring its output to the next step. Not tested.

## Teaching blocks (all 8 prompts have one now)
- P1: HOW TO FIND A FRESH IDEA. P2: HOW TO DO THIS JOB WELL (stingy scoring, adding, real fixes, the gate). P3: cliffhanger kinds, how a clue works, episode shape. P4: CRAFT LESSONS 1 to 7 plus a full WORKED EXAMPLE episode. P5: CALIBRATION (what a 1, 3, 5 looks like) and 5 tests for hidden problems. P6: look up, never remember; nearest is not a match; cards have no story. P7: HOW A DIRECTOR THINKS plus a full worked script. P8: a worked example of a script with 5 planted problems and the report that finds them.
- The worked examples use made-up worlds (Dot the mouse, a ticking umbrella; Waffle the badger, a bakery). If DeepSeek copies them into your story, say so in the chat, or delete the example block. Each block is self-contained.

## What the Studio makes from pasted text TODAY (audit 2026-12-12, read from the code, not run)
- Only CHARACTER lines work: body, belly, inner, nose, outfit-color, size, and 8 accessories. All other character keys warn and are skipped.
- PLACE and PROP lines are skipped with a warning. So Prompt 6 treats places and props as REQUEST cards with a FALLBACK until CREATE_WORDS.md says `PLACE = BUILT` or `PROP = BUILT`.
- Effects, moves, sounds, cameras, transitions, new species and all abilities (hold, turn, crowd) still need a builder Claude with a shell. Not built at all yet: hold/carry, turn/peek, crowd.

## Not tested (honest)
- Nobody has run v4 on DeepSeek. Try P1 first with a short premise: this tells you in 2 minutes whether DeepSeek handles "instructions first, input at the bottom". If it answers READY, asks a question, or ignores your premise, tell the Claude that maintains this folder (the fix is to move the input to the top).
- Run the whole chain once with a 3-episode throwaway premise ("OVERRIDES: 3 episodes") before a real series.
- P5 and P8 reprint EVERY episode or script. If DeepSeek cuts off often, ask for parts of 3 instead of 5 (type: "use parts of 3").
- A long chat input (P8 gets about 35k tokens) may be too much for a free web chat. If DeepSeek loses rows, run P8 on Gemini.
- The Create words in CREATE_WORDS.md are mostly PLANNED.
- Word grammar in P7 and P8 comes from reading director.ts. The Studio's own warnings are the truth.
