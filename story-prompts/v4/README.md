# Story pipeline v4 (S55: DeepSeek is taught the Studio inside every step from P6 on)

v1 to v3 were moved to /home/t430/Projects/tools/tobedelete (you delete them). v4 was edited in place: git keeps the old text.

## What changed in S55 (the human's request)
- P6 to P8 used to be wrong: they tried to make DeepSeek work from a word list. DeepSeek is weak at that and invented words. Now ONE manual, `STUDIO.md`, teaches DeepSeek the whole Studio (what stays on screen, who stands where, how a row is read, every word, the tricks, what the Studio cannot do). It is the only source of truth for words.
- If the story needs something the Studio does not have (a place, prop, outfit, animal, move, effect, sound, ability, anything), DeepSeek ASKS for it with a request card (manual section 14). A builder Claude builds it and writes the new word into the NEW THINGS list at the end of `STUDIO.md`. The story never gets smaller.
- `P6.md` = the cast (CHARACTER lines), the stage plan of every episode, the list of new words, and the REQUEST BOOK for builders (no story in it).
- `P7.md` = writes the scripts (parts of 5). It may use the requested words at once, and it may ask for more.
- `P8.md` = checks and polishes the scripts, row by row.
- No more "Direction words" box and no more `CREATE_WORDS.md` paste. The Studio's Direction words box is not needed for stories any more.

## How to run any step (same every time)
1. Open a NEW DeepSeek chat. Turn the Search button OFF. DeepThink: ON for P1, P2, P3 and P6; OFF for P4 and P7. P5 and P8: try ON; if the answer gets cut off a lot, turn it OFF.
2. P1 to P5: copy the WHOLE prompt file and paste it into the message box.
   P6, P7, P8: paste `STUDIO.md` FIRST (the whole file, the CURRENT one: builders add words to it), and right after it paste the whole prompt file (P6.md, P7.md or P8.md). Same message.
3. Do NOT press Enter. Go to the very end of the pasted text and paste (or type) the input from the table below, right under the line INPUT STARTS BELOW THIS LINE.
4. Send once. DeepSeek starts the job at once.
5. If the reply stops before its final marker line, type CONTINUE. Copy every reply with the copy button under the message.

## The steps
| # | Paste (in this order) | Then paste right under the INPUT line | Copy later | Next |
|---|---|---|---|---|
| 1 | P1.md | Your PREMISE. Optional: a new line `OVERRIDES:` and your commands (episodes, genre, characters, narrator, tone). No OVERRIDES line = DeepSeek decides everything else. | the whole reply | P2 |
| 2 | P2.md | P1's whole reply | the whole reply | P3 |
| 3 | P3.md | P2's whole reply | the whole reply | P4 |
| 4 | P4.md | P3's whole reply. Then CONTINUE until "ALL EPISODES WRITTEN" | every reply, in order | P5 |
| 5 | P5.md | P3's reply, then all P4 replies (in order). Then CONTINUE until "ALL FINAL EPISODES PRINTED" | every reply, in order | P6 |
| 6 | STUDIO.md, then P6.md | all P5 replies. Reply 1 = story side. Type CONTINUE = Reply 2 = REQUEST BOOK | Reply 1 for P7 and P8 (and its CREATE BOX for the Studio). Reply 2 for the builders | P7, builders |
| 7 | STUDIO.md, then P7.md | all P5 replies; P6 Reply 1. If builders finished things, also type the line `BUILT LIST:` and paste their list. CONTINUE until "ALL SCRIPTS WRITTEN"; type CONTINUE once more to get the EXTRA REQUEST BOOK | every reply. The EXTRA REQUEST BOOK is for the builders | P8, builders |
| 8 | STUDIO.md, then P8.md | all P5 replies; P6 Reply 1; all P7 replies except the EXTRA REQUEST BOOK; optional `BUILT LIST:` + list. CONTINUE until "ALL FINAL SCRIPTS PRINTED" | each script code block goes into the Studio | Studio |
The only typing you do in steps 6 to 8 is the label `BUILT LIST:` (when you have one).

## In the Studio
1. Paste the CREATE BOX (P6 Reply 1) into the Studio's Create panel and apply it. The characters now work as words (`mouse-1`, `pig-1`).
2. For each episode: type a Video name (it names the files), then paste the final script (P8) into the big Script box. P8's last reply ends with a STUDIO COPY-PASTE LIST that has the CREATE BOX and these steps.
3. Yellow warnings are normal for words a builder has not built yet (the PENDING WORDS list at the end of P8 names them). Music words (`bgm:`, `jingle:`) work only after the music engine is built; if the Studio warns about them, use message S in FOLLOWUPS.md. Other warnings: send them to the P8 chat with message W (FOLLOWUPS.md).
After step 8 the chat stays open: use FOLLOWUPS.md (W = Studio warnings, D = voice length, M = music and comments, U = a builder finished things, S = render now with stand-ins).

## Builders (BUILDERS.md)
Give the Request Book (P6 Reply 2, and the P7 extra book) to the builder Claudes. It has no story. You do NOT have to wait for them: P7 writes the scripts with the requested words, the Studio warns about them until they exist. When builders finish, they add the new words to the NEW THINGS list at the end of `STUDIO.md` and give you a BUILT LIST. Then send message U in the P8 chat (and paste the current STUDIO.md from then on).
Yellow warnings that are expected until builders finish: words of cards that are not built yet.

## Which model
- Writing (P1, P3, P4, P7): DeepSeek is fine.
- Reviewing (P2, P5, P8): a model that did NOT write the thing finds more. Advice: run P5 and P8 on a different model (Gemini, ChatGPT or Grok) and bring its output to the next step. Not tested.
- P6 and P7 need a model that obeys a long manual. If DeepSeek invents words anyway, run P6 or P7 on Gemini with the same message.

## Teaching blocks
- P1: HOW TO FIND A FRESH IDEA. P2: HOW TO DO THIS JOB WELL (stingy scoring, adding, real fixes, the gate). P3: cliffhanger kinds, how a clue works, episode shape. P4: CRAFT LESSONS 1 to 7 plus a full WORKED EXAMPLE episode. P5: CALIBRATION (what a 1, 3, 5 looks like) and 5 tests for hidden problems.
- STUDIO.md: the Studio in 15 sections and a full running example script.
- P6: the law of words (look up, never remember), 6 traps, how to see a gap, a small worked example with cards. P7: 17 row rules, 5 director habits, a short example. P8: how to keep a stage note row by row, 14 checks, and a worked example with 9 planted problems.
- The worked examples use made-up worlds (Dot the mouse and Bo the pig; Waffle the badger in P1 and P5). If DeepSeek copies them into your story, say so in the chat, or delete the example block.

## Not tested (honest)
- Nobody has run this chain on DeepSeek. Try P1 first with a short premise (2 minutes): if DeepSeek answers READY, asks a question or ignores your premise, tell the Claude who maintains this folder.
- STUDIO.md was written from reading the code. Until a Claude with a shell has run every example row and CHARACTER line through the real parser (Claude 3 in HANDOFF_PROMPTS.md), some facts in it may be wrong. The Studio's own warnings are the truth: send them to the P8 chat with message W and tell the maintainer to fix STUDIO.md.
- Run the whole chain once with a 3-episode throwaway premise ("OVERRIDES: 3 episodes") before a real series.
- A P6, P7 or P8 message is big: the manual (about 4.5k tokens) plus the prompt plus the input (P8 gets about 40k tokens). If DeepSeek loses rows, ask for parts of 3 ("use parts of 3") or run P8 on Gemini.
- P5 and P8 reprint EVERY episode or script. If DeepSeek cuts off often, ask for parts of 3.
- Whether DeepSeek writes good request cards (generic, no story) is unknown. Read the REQUEST BOOK once before you give it to a builder: it must contain no names and no plot.
- Whether builders keep the NEW THINGS list in STUDIO.md tidy is unknown. Look at the end of STUDIO.md after a build.
- Music (S67, Claude C): the music names in STUDIO.md section 11 are the starter names of docs/MUSIC_STYLE.md, written BEFORE the engine exists. Nobody has heard them. If the engine's names differ from the manual, the manual is wrong: tell the maintainer. The music rules (one bed per place, silence before a reveal, at most 2 jingles per episode) are my taste, not tested: listen to a real export and say what is too much or too little.
