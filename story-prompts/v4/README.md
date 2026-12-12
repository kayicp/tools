# Story pipeline v4 (v1 to v3 are untouched)

## What changed from v3
- Every prompt file is the WHOLE prompt. No banner to cut off. Select all, copy, paste into a NEW chat. The model answers READY. Then you paste the input and type GO.
- Every reply is clean: you copy the WHOLE reply (the copy button under the message). No selecting parts. Replies that come in parts (CONTINUE) are copied one by one, in order.
- The story is FREE. No limit on characters, places, objects, moves. Things the picture program lacks become REQUEST cards for builder Claudes, or lines of pasted text (CREATE BLOCK).
- All episodes are written in parts inside ONE chat (P4). Then a NEW chat reviews and fixes them (P5). Then a NEW chat plans the cast and the request book (P6). Then scripts for the Studio are written in parts (P7). Then a NEW chat reviews them (P8).

## The steps
| # | New chat. Paste file | Then paste (input) | Copy later | Next |
|---|---|---|---|---|
| 1 | P1.md, then type your PREMISE and OVERRIDES (or NONE) in one message, then GO | | the whole reply | P2 |
| 2 | P2.md | P1's reply, GO | the whole reply | P3 |
| 3 | P3.md | P2's reply, GO | the whole reply | P4 |
| 4 | P4.md | P3's reply, GO. Then CONTINUE until "ALL EPISODES WRITTEN" | every reply, in order | P5 |
| 5 | P5.md | P3's reply AND all P4 replies (one message each), GO. Then CONTINUE until "ALL FINAL EPISODES PRINTED" | every reply, in order | P6 |
| 6 | P6.md | all P5 replies, then the Studio's "Direction words" box, then CREATE_WORDS.md, GO. Reply 1 = story side. CONTINUE = Reply 2 = REQUEST BOOK | Reply 1 for P7. Reply 2 for the builders | P7, builders |
| 7 | P7.md | all P5 replies (the FINAL EPISODES), P6 Reply 1, the Studio's "Direction words" box, GO. CONTINUE until the end. The last CONTINUE gives EXTRA REQUESTS | every reply | P8, builders |
| 8 | P8.md | all P5 replies, P6 Reply 1, "Direction words", all P7 replies, GO. CONTINUE until "ALL FINAL SCRIPTS PRINTED" | each script code block goes into the Studio | Studio |
After step 8, this chat stays open: use FOLLOWUPS.md (W = Studio warnings, D = voice length, M = music and comments, U = a builder finished things).

## Builders (BUILDERS.md)
Give the Request Book (P6 Reply 2, P7 extra requests) to the builder Claudes. It has no story. You do NOT have to wait for them: P7 can write scripts with PENDING words, the Studio will warn about them until they exist. When they finish, send Message U in the P8 chat.
Expected yellow warnings in the Studio until builders finish: "not built yet" for PLANNED Create keys and unknown PENDING words. Do not send those to W.

## Which model
- Writing (P1, P3, P4, P7): DeepSeek is fine. DeepThink OFF for P4 and P7 (long output), ON for P1, P2, P3.
- Reviewing (P2, P5, P8): a model that did NOT write the thing finds more. My advice: run P5 and P8 on a different model (Gemini, ChatGPT or Grok) and bring its output to the next step. Not tested.

## Teaching blocks (added after v4 was first written)
- P1: HOW TO FIND A FRESH IDEA. P3: cliffhanger kinds, how a clue works, episode shape. P4: CRAFT LESSONS 1 to 7 plus a full WORKED EXAMPLE episode. P5: CALIBRATION (what a 1, 3, 5 looks like) and 5 tests for hidden problems. P7: HOW A DIRECTOR THINKS plus a full worked script.
- P2, P6, P8 were left alone: they are checkers or mappers with strict anchors, and examples there would not help.
- The worked examples use a made-up world (Dot the mouse, a ticking umbrella). If DeepSeek copies Dot, the umbrella or the key into your story, say so in the chat, or delete the example block. Each block is self-contained, so you can cut it out.
- Still untested on DeepSeek. Compare: run P4 on a 3-episode throwaway premise, once with the lessons and once without, and ask another model to judge both without knowing which is which.

## What the Studio makes from pasted text TODAY (audit 2026-12-12, read from the code, not run)
- Only CHARACTER lines work: body, belly, inner, nose, outfit-color, size, and 8 accessories. All other character keys warn and are skipped.
- PLACE and PROP lines are skipped with a warning. So Prompt 6 now treats places and props as REQUEST cards with a FALLBACK until CREATE_WORDS.md says `PLACE = BUILT` or `PROP = BUILT`. Before this fix they fell into a hole: not requested, not built.
- Effects, moves, sounds, cameras, transitions, new species and all abilities (hold, turn, crowd) still need a builder Claude with a shell. Not built at all yet: hold/carry, turn/peek, crowd.

## Not tested (honest)
- Nobody has run v4 on DeepSeek, me included. Try the whole chain once with a 3-episode throwaway premise before a real series.
- P5 and P8 reprint EVERY episode or script (so you never merge by hand). That costs output length. If DeepSeek cuts off often, ask for parts of 3 instead of 5.
- The Create words in CREATE_WORDS.md are mostly PLANNED. Today only body, belly, inner, nose, outfit-color, size and 8 accessories work.
- Word grammar in P7 and P8 comes from v3, which came from reading director.ts. The Studio's own warnings are the truth.
