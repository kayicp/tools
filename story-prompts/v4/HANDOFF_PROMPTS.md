# HANDOFF: rewrite of Prompt 6 onward (session S55, started 2026-12-14)

## S56 (newest; read this first). If Claude S56 stopped, you continue here.
Job: the human asked if P1-P8 match their 7 steps, to fix/improve them ("make no mistake"), and to leave this handoff.
Answer so far: YES, P1-P8 already cover the 7 steps. Do NOT redesign. The gap = nothing was proven against the real code.
Steps (tick when done):
- [x] 1. Read all v4 files.
- [ ] 2. Prove STUDIO.md against the code (= "CLAUDE C" brief in BUILDERS.md). Code: github.com/kayicp/tools, frontend/.
- [ ] 3. Fix STUDIO.md + P6/P7/P8 where wrong. Check this suspect first: P7 rule 2 forces an enter move in row 1, so frame 1 of each video may be an EMPTY background (bad TikTok hook).
- [ ] 4. Check TikTok facts that affect the prompts (video length for payout, safe zones) by web search.
- [ ] 5. Final check + short report to the human (role, what changed, what is NOT tested: nobody has run the chain on DeepSeek).
Rules from the human: honest, short, simple words; say your role and why (S56 role: prompt pipeline engineer for a weak model); questions = options + tradeoffs + recommendation; say "I don't know"; end with ideas outside the box.

The human's request (their words, short): P1 to P5 are used and fine. From P6 on, the prompts were wrong.
They want prompts where DeepSeek KNOWS HOW TO USE THE STUDIO (taught inside the prompts, DeepSeek is weak).
If the Studio cannot do what DeepSeek's story needs, DeepSeek REQUESTS it, and a Claude builds it
(features, backgrounds, transitions, props, vfx, sfx, characters, attires, customizables, anything).

Human style: honest, short, simple words. Say your role and why. Questions = options + tradeoffs + recommendation.
"I don't know" when you don't. No story in frontend/ (the studio knows no story).

## The design (decided, do not redesign)
- `STUDIO.md` = ONE manual that teaches DeepSeek the Studio (single source of truth; builders add new words there).
- `P6.md` = plan: learn, cast (CHARACTER lines), stage plan per episode, REQUEST BOOK (no story) for builders.
- `P7.md` = write the scripts (parts of 5), may request more.
- `P8.md` = check and polish the scripts.
- Each step = ONE message in a new DeepSeek chat: STUDIO.md, then Pn.md, then the input. No "Direction words" paste any more.
- Old `CREATE_WORDS.md` is no longer pasted (its content moves into STUDIO.md). Builders still keep it or point it to STUDIO.md.

## Who does what if the first Claude stops early
- Claude 2: finish the missing files among STUDIO.md, P6.md, P7.md, P8.md, README.md, FOLLOWUPS.md, BUILDERS.md (see State).
- Claude 3 (needs a shell): do NOT edit while Claude 2 writes the same file. Prove STUDIO.md is true: run every example
  row and CHARACTER line through the real parser (clone github.com/kayicp/tools, `cd frontend && npm ci`,
  `node tools/shot.mjs <out> <jobs.json>`), LOOK at the stills, fix wrong facts in STUDIO.md, list them for the human.

## State (update after each step)
- Read and understood: director.ts, stage.ts, create/*, actions, cameras, transitions, propmotions, effects, critter.ts.
- GitHub clone 0dfc58e matches the disk (no PLACE/PROP composer on disk).
- STUDIO.md: WRITTEN by Claude 1 (15955 bytes, 16:40). It looked complete (ends with END OF STUDIO MANUAL + NEW THINGS). NOT yet proven by Claude 3 (no shell test). Claude 2 did not edit it except where listed below.
- Claude 2 (S55, no shell): wrote P6, P7, P8, README, FOLLOWUPS, BUILDERS and small edits to STUDIO.md and CREATE_WORDS.md (all listed below).
- P6.md: DONE by Claude 2 (S55). Reply 1 = CAST MAP, CREATE BOX, STAGE PLAN EPISODE n, NEW WORDS. Reply 2 = REQUEST BOOK (card form = STUDIO.md section 14). Claude 2 also EDITED STUDIO.md twice: (a) section 14 got a HOW TO WRITE A GOOD CARD block, (b) NEW THINGS got a one-line format help for builders.
- P7.md: DONE by Claude 2 (S55). Output: SCRIPT EPISODE n (parts of 5), EXTRA NEW WORDS, then (after CONTINUE) EXTRA REQUEST BOOK. Words allowed = manual + CAST MAP ids + NEW WORDS (pending words are WRITTEN directly; the Studio warns until built).
- P8.md: DONE by Claude 2 (S55). Output: SCRIPT REPORT, IMPROVEMENTS, FINAL SCRIPT EPISODE n (parts of 5), PENDING WORDS. Claude 2 also added ONE line to STUDIO.md section 9: option order is ^ then * then # (from director.ts PROP_RE).
- README.md, FOLLOWUPS.md, BUILDERS.md: DONE by Claude 2 (S55). README = new run table (paste STUDIO.md, then Pn.md, then the input; no Direction words, no CREATE_WORDS paste). FOLLOWUPS = W, D, M, U, and a new S (render now with stand-ins). BUILDERS = rule for every builder (add ONE line under NEW THINGS in STUDIO.md), briefs A and B updated, Request Book routing by TYPE, and a new brief for Claude C (proof of STUDIO.md). CREATE_WORDS.md header edited: it is now only the builders' tracker.
- CLAUDE 2 IS FINISHED (S55). Nothing is half written. NOT DONE by anyone yet: Claude 3 (the proof of STUDIO.md with a shell; brief = Claude C in BUILDERS.md), and a real run of the chain on DeepSeek.
- Facts Claude 2 saw in the code that STUDIO.md may state wrongly or leave out (Claude 3: check these first): (1) a new prop with no motion word also plays sfx `pop` unless the row says `silent` (director.ts); (2) in scene stage a character is hidden before the first row that names it, and an enter move hides it until the move starts; (3) a new prop named after `cat +2 ...` in the same row is delayed 2 s too (tOf of the previous name); the manual says the delay ends when another prop is named; (4) prop options order is ^ then * then # (Claude 2 added this to STUDIO.md section 9); (5) the claims that rain, snow and vignette last 3 s, the move seconds in section 8, the 63 sounds, and the 11 clothes/palettes were NOT checked by Claude 2.
- Not verified by Claude 2: the exact button name in the Studio for the Create box (README says "Create panel ... apply it").
