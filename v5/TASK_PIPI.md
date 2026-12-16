# TASK FOR pipi (needs a shell). Read v5/SPEC.md first, all of it.

Setup: `git clone https://github.com/kayicp/tools`, `cd tools/frontend && npm ci`, `npm i -D tsx`. If `v5/SPEC.md` is missing from the clone, stop and tell the human to commit and push it. Work on branch `pipi/v2`. Do not edit `src/studio/`, `src/studio2/`, `story-prompts/`, or `backend/`. Your files are listed in SPEC section 11.
Rules: simple words in comments. Every function has a test. Small commits. Log what you did in `frontend/docs/V5_LOG.md` (one line per step).

## Step 1: words.json (do this first, it unblocks everyone)
Write `frontend/tools/export-words.ts` (run with `npx tsx`). It imports the real registries and writes `frontend/src/v2/words.json`:
animals, createKeys (with allowed values), wornThings, faces, moves (with seconds, sound yes/no, face it brings), walkWords, props (with option notes and which ones take TEXT or numbers), propMotions, places (with moods each has), effects (with seconds and whole-screen or at-a-place), cams, camHits, transitions, sfx, ambience, beds, jingles, holdable props (small vs big), abilities (hold, lift, sit-down, turn-around, crowd, tap-twice).
Find faces, moves, sfx, music names in their own files (actions.ts, characters/critter.ts, engine/audio/*). aiai already checked that `registry.ts` loads in Node.
Then write `frontend/docs/V5_WORDS_DIFF.md`: everything that the code accepts and `story-prompts/v4/STUDIO.md` does not say, and everything STUDIO.md says that the code does not accept (it is known to be wrong in places, for example sections 13 and the NEW THINGS list). Short list, one line each.
DONE-WHEN: `words.json` exists, has every kind above, a test checks that each list is non-empty.

## Step 2: the parser (lenient on form, strict on meaning)
`src/v2/parse.ts`: parse cast.txt and shots.txt into data. Accept sam's sloppy form and say what you fixed in `notes`: keys in any case, extra spaces, `ON :`, a markdown code fence around the whole file, bullets or numbering before a key, `Shot 1:` or `SHOT 1`, a missing blank line between blocks, curly quotes. Never guess a MEANING (a wrong word stays an error).

## Step 3: the validator
`src/v2/validate.ts` and `tools/check.ts` (`npx tsx tools/check.ts <series-folder> [ep]`). Rules: SPEC 5.5, 5.6 and 8. Message form is exact (episode, shot, key, valid list or closest 3, never "invalid" alone). End with the `FIX THESE (paste to sam):` block (errors only) and then `LOOK AT THESE (optional):`. Exit code 1 on errors. "Closest" = edit distance on the word list.

## Step 4: the compiler
`src/v2/compile.ts` implementing `compileEpisode` (SPEC 6 and the interface in 11). Output rows in the OLD syntax so the existing director plays them. Details to get right:
- Frame 0 is populated (no empty background): shot 1 characters are already there. If the old director hides a character until its first row, find the way (an enter move that takes 0 s, or a small director option). Tell the human what you chose.
- Free-spot picker for props; `above`, `in-hands` (uses hold:), `overhead` (uses lift:).
- cam:reset, ambience off, vanish, face every shot, +seconds from `durations`, delayed words last.
- Moves too long for the line are dropped with a warning.
VERIFY: write the SPEC 5.2 example as a fixture with 8 narration lines. Compile it, render stills with `tools/shot.mjs` (look at them), and compare with a hand-written old-syntax version of the same episode. Fix the compiler until they match.

## Step 5: requests and tests
`tools/requests.ts`: collect NEEDS of every episode into `requests.md` (cards in the old section-14 form, no story; warn when looks contain a cast or place name).
`tools/v2-tests/`: the 20 broken files of SPEC test 3, a compile golden test, a parser tolerance test. `npm run v2test` runs them all.

## Report back (to the human, 10 lines max)
What works, what does not, every place where the SPEC was wrong or unclear (propose the edit), and anything you had to change in `src/library` or `src/engine` (avoid it; if you must, make it tiny and log it).
