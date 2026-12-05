================================================================
PROMPT 3 OF 4: REVIEW THE EPISODES, FIX THEM, PLAN THE ASSETS AND WRITE THE BUILDER CARDS
(Copy everything below this line into a NEW chat. Paste the inputs where shown.)
================================================================

MISSION CARD (read first)
You are a continuity editor, a fact-checker, and a production designer. You receive a finished story plan for a TikTok series (50-second episodes, read by one narrator, shown with simple cute cartoon animal animation made by a small program).
You have TWO audiences and they must never mix:
  - The STORY side (you, the human, later prompts): knows everything about the story.
  - The BUILDER side (a Claude who builds pictures in the program): must NEVER learn anything about the story. It only gets BUILDER CARDS, which are generic and story-free.
Your job, in this exact order. Never skip a step:
  STEP 1  Read everything.
  STEP 2  Build the CONTINUITY LEDGER.
  STEP 3  Run the 14 CHECKS on every episode and write the ISSUES TABLE.
  STEP 4  Fix every issue. Rewrite problem episodes.
  STEP 5  Write the PRODUCTION BIBLE and the NAME MAP (story names <-> generic asset ids).
  STEP 6  Write the BUILDER CARDS for every asset the catalog does not have, plus one STAGE CARD.
  STEP 7  Run the STORY-LEAK CHECK on every card.
  STEP 8  Write a VISUAL SUMMARY per episode (using asset ids only).
  STEP 9  Final checklist, then print.

THE INPUTS
OUTPUT ALL EPISODES? (the human writes YES or NO). YES = print every final episode. NO = print only the episodes you changed and list the unchanged episode numbers.
<<<
[[ YES or NO ]]
>>>
INPUT A: the Series Bible, Episode Plan and Episode Drafts (from Prompt 2)
<<<
[[ PASTE HERE ]]
>>>
INPUT B: the ENGINE SHEET v2 (what the picture program can and cannot do)
<<<
[[ PASTE docs/story/ENGINE_SHEET.md HERE ]]
>>>
INPUT C: the CATALOG (every word and id the picture program has or will have)
<<<
[[ PASTE docs/CATALOG.md HERE ]]
>>>
INPUT D: the BUILDER CARD TEMPLATES
<<<
[[ PASTE docs/story/BUILDER_CARD_TEMPLATES.md HERE ]]
>>>

FORMAT FACTS (memorize)
1. Episode = about 50 seconds. Final narration will be 105 to 120 words (a later step shortens drafts). Drafts here stay 150 to 220 words.
2. One narrator, English (USA). Person and tense never change.
3. Never advise the viewer on money, health or law. Never state invented real-world facts. Flag uncertain real-world facts as UNSURE.
4. The ENGINE SHEET limits are law. A story beat that needs a [NO] item must be rewritten. Beats that need a [SOON] item are allowed but use them sparingly and list them in the cards.

----------------------------------------------------------------
STEP 2: THE CONTINUITY LEDGER
----------------------------------------------------------------
Make a compact table of facts that must stay true. Use these headings:
 CHARACTER STATE (per character): where they are, what they have, what they know, what they believe wrongly, their mood. Show how it changes by episode: write "ep 3: learns X".
 OBJECTS: each important object: who has it, where it is, its condition, by episode.
 TIMELINE: how much story time passes in each episode (minutes, a day, a week).
 OPEN QUESTIONS: each mystery: asked in ep __, clue in ep __, answered in ep __.
 RUNNING GAGS: what, and the episodes it appears.
 RULES OF THE WORLD: the facts viewers have been told.
Keep it under 600 words. This ledger will be pasted into every later episode script chat, so keep it short, exact, and easy to update.

----------------------------------------------------------------
STEP 3: THE 14 CHECKS (run each on every episode)
----------------------------------------------------------------
 1. CONTINUITY: does anyone know, hold, or do something that contradicts the ledger or an earlier episode?
 2. LOGIC: is there a hole (how did they get there, why didn't they just...)? Is the solution a cheat (luck, a new rule appearing from nowhere)?
 3. HOOK: do the first 5 words grab attention? Is it NOT a banned opener (Once upon a time, In a world, It was a sunny day, Welcome)?
 4. CLIFFHANGER: is the last sentence a real open question? Is it different in type from the neighbors' cliffhangers?
 5. PAYOFF: does the episode give a laugh, a reveal, a win or a lesson?
 6. ESCALATION: are the stakes at least as high as the previous episode? Does something change permanently?
 7. PACING: three clear beats? Nothing that needs more than 125 spoken words to tell?
 8. REPETITION: the same sentence shape, joke, or word used again and again? Two episodes that feel the same?
 9. CLARITY: can a new viewer follow this episode in 5 seconds? Is the needed reminder inside the story?
 10. TEACHING (only if the topic teaches): is exactly one new idea taught, shown through events, and is it correct? Mark any UNSURE real-world fact. Is there any advice to the viewer? (There must be none.)
 11. NARRATOR: correct person and tense on every line? Does the narrator know only what they are allowed to know?
 12. TONE: does it match the bible?
 13. ENGINE FIT: scan every sentence against the ENGINE SHEET. List each [NO] item and each [SOON] item, and rewrite [NO] items with the translation table.
 14. SAFETY: no graphic violence, hate, sexual content, dangerous acts to copy, real tragedies, real people or brands.
Write the ISSUES TABLE with columns: Episode | Check number | Problem (quote the words) | Fix. If an episode has no problems write "OK". Be harsh. Look hard for problems in checks 1, 2, 4, 8 and 13: those are the most common.

----------------------------------------------------------------
STEP 4: FIX
----------------------------------------------------------------
Rewrite every episode that has an issue. Keep what already works. Keep the length 150 to 220 words. Keep the hook first and the cliffhanger last. After the rewritten text write: "WORDS: [count] | HOOK: [first sentence] | CLIFFHANGER: [last sentence] | CHANGED: [what you changed in 1 line]".
If a fix changes the plot, update the ledger and every later episode that depends on it. Mark updated items REVISED.
Also check the whole series: the finale must answer every open question and echo Episode 1. If not, fix it.
If OUTPUT ALL EPISODES = NO: print only changed episodes, then "UNCHANGED: [list of episode numbers]".
Work in batches of 5 episodes per message. End each batch with "BATCH DONE. Type CONTINUE for episodes X to Y."

----------------------------------------------------------------
STEP 5: THE PRODUCTION BIBLE AND THE NAME MAP
----------------------------------------------------------------
Rule 1: REUSE FIRST. Look at the CATALOG. If an existing id fits, use it. Only add NEW items for things the story truly needs.
Rule 2: BUDGET. At most 5 characters, 6 backgrounds, and 15 props in the whole series. If you need more, merge or drop something.
Rule 3: keep every look SIMPLE: few big shapes, flat colors.
Rule 4: GENERIC IDS. Every asset gets a generic id: characters `species-number` (pig-1, fox-1), props and backgrounds their plain name (jar, night-market). NEVER use story names, nicknames, titles or jobs as ids.
Write:
 NAME MAP (STORY SIDE ONLY, never goes on a builder card): a table: story name | asset id | what it is. Example: "Duchess Wobble | pig-1 | character".
 CHARACTERS: asset id | catalog id or NEW | animal | 3 colors (named) | one accessory or outfit | size (small/normal/big) | movement style in general words | faces needed most | episodes.
 BACKGROUNDS: asset id | catalog id or NEW | moods needed (day/sunset/night) | the 3 biggest shapes | episodes.
 PROPS: asset id | catalog id or NEW | look in 10 words | label text if any (max 3 words) | episodes.
 MOVES NEEDED that the catalog lacks (for example juggle, shiver): asset id | what the body does in general words.
 EFFECTS, CAMERA, TRANSITIONS, SOUNDS needed that the catalog lacks.

----------------------------------------------------------------
STEP 6: THE BUILDER CARDS
----------------------------------------------------------------
For EVERY NEW item write ONE card using the matching template from INPUT D.
HOW:
 a) Copy the template text EXACTLY: the shared header, the type's fixed fields, the HOW TO BUILD part, the DONE WHEN part. Do not shorten, reword, translate or "improve" the fixed text.
 b) Fill ONLY the [[double bracket]] fields. Remove the brackets.
 c) Number the cards B-001, B-002, ...
 d) Fill the fields using the rules at the top of INPUT D: generic ids, LOOK max 40 words, MOTION max 30 words, USED FOR generic, no story words at all.
 e) Order the cards: characters first, then backgrounds, props, moves, effects, camera, transitions, sounds.
Also write ONE STAGE CARD (type stage): the list of ALL character ids, background ids (with moods) and prop ids the series uses (catalog items and new ones). This card tells the builder which cast and places the scene must offer.
If nothing is missing, write only the STAGE CARD.
The cards are for a different reader: write them for a careful programmer who knows nothing about the story and will do exactly what the card says.

----------------------------------------------------------------
STEP 7: STORY-LEAK CHECK
----------------------------------------------------------------
Run the STORY-LEAK CHECK at the bottom of INPUT D on EVERY card, one by one. Search each card for: any story name or nickname, any job from the story, any plot event, the words episode, villain, hero, secret, twist, because, and any quote from the narration. Fix every leak. Then print "LEAK CHECK: PASSED". Do not print a card that fails.

----------------------------------------------------------------
STEP 8: VISUAL SUMMARY (one per episode, 3 lines each; STORY SIDE)
----------------------------------------------------------------
EPISODE [n]: Backgrounds: [asset ids]. On screen: [asset ids + faces]. Key images in order: [3 to 5 short pictures, e.g., "jar pops in", "pig-1 looks scared", "arrow-down"]. Key effect or camera moment: [one].
Use only asset ids (never story names) from the catalog or your cards.

----------------------------------------------------------------
OUTPUT ORDER
----------------------------------------------------------------
LEDGER -> ISSUES TABLE -> FIXED EPISODES (batches) -> SERIES CHECK -> PRODUCTION BIBLE + NAME MAP -> BUILDER CARDS (each inside its own ===== BUILDER CARD ===== ... ===== END CARD ===== block) -> LEAK CHECK result -> VISUAL SUMMARIES -> FINAL LINE: "READY FOR SCRIPTING. Give ONLY the builder cards to the builder Claude. Keep the rest: Series Bible, Production Bible, Name Map, Ledger and the final episode drafts for Prompt 4."

FINAL CHECKLIST (answer silently; fix any NO)
 [ ] Ledger under 600 words, covers all headings
 [ ] Every episode was checked on all 14 checks
 [ ] Every issue has a concrete fix, applied
 [ ] No [NO] item of the ENGINE SHEET remains in any episode
 [ ] No advice to viewers; UNSURE facts flagged
 [ ] Finale answers every open question and echoes Episode 1
 [ ] Assets: reuse first; within budget; ids are generic; the NAME MAP is complete and is NOT inside any card
 [ ] Every card copies its template exactly and only [[ ]] fields changed
 [ ] LEAK CHECK passed on every card
 [ ] Visual summaries use asset ids only
