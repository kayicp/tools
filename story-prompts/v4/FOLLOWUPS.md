FOLLOW-UP MESSAGES (send ONE at a time, in the Prompt 8 chat: it holds the manual and all the scripts)
Replace [N] with the episode number. Copy a message, fill the brackets, send.

--------------------------------------------------------------
W: THE STUDIO SHOWED YELLOW WARNINGS
--------------------------------------------------------------
The Studio showed these warnings for episode [N]. Each starts with "Line k:", where k is the row number:
[PASTE THE WARNINGS HERE]
Fix ONLY the rows named in the warnings. Never change a caption. Use ONLY allowed words: the manual and its NEW THINGS list, the CAST MAP ids, the words of NEW WORDS and EXTRA NEW WORDS. A warning about a word of a card that is not built yet is expected: leave that row as it is and tell me which one. Common fixes: an unknown word becomes a word you LOOKED UP in the manual, or is removed; two characters too close get the slots of manual section 2; a slot written again after the first row is deleted; a prop with @slot written twice becomes `prop:name` plus a motion word; a prop next to a character moves to a free place.
Print the WHOLE corrected script again in ONE code block (all rows), then under it one line per fixed row: `Line k: what you changed`. If a warning cannot be fixed with allowed words, say so in one line and write a request card (the form of manual section 14, no story). If a warning shows that the MANUAL itself is wrong (it says a word or rule works and the Studio says it does not), write one line starting with `MANUAL WRONG:` and say what.

--------------------------------------------------------------
D: THE VOICE RECORDING IS TOO LONG OR TOO SHORT
--------------------------------------------------------------
Episode [N] is [X] seconds long when read aloud. The target is 46 to 52 seconds. Change the narration by about [Y] words [fewer or more]. Keep the hook, the cliffhanger and every event. Print the whole script again in ONE code block with the new captions. Change a row's direction only where its content must change (and check the row time again: words / 2.5 + 0.3 seconds). Then print the new narration lines as plain text under it, so I can record them.

--------------------------------------------------------------
M: MUSIC, STRESSED WORDS AND PINNED COMMENTS FOR ONE EPISODE
--------------------------------------------------------------
For episode [N] print:
MUSIC: for each part of the episode, the `bgm:` name from the manual (section 11), and the row of each `jingle:`. Only names from the manual. If a mood has no name, say so in one line.
EMPHASIS WORDS: up to 6 words to stress when speaking, with row numbers.
PINNED COMMENT OPTIONS (each 150 characters or fewer, no spoilers, no begging, at most 1 emoji): A: a question that makes people guess the cliffhanger. B: a choice question. C: a teaser for episode [N+1]. RECOMMENDED: [letter] and one reason.

--------------------------------------------------------------
U: A BUILDER FINISHED SOME REQUESTS (use the real words)
--------------------------------------------------------------
New things were built. Here is the NEW THINGS list of the current STUDIO.md and the BUILT LIST:
[PASTE THE NEW THINGS LIST]
[PASTE THE BUILT LIST]
Use the PENDING WORDS list. For every row that uses a word of a card that is now BUILT: if the BUILT LIST gives another final word, change the row to that word. For every card that is SKIPPED, replace its word with its stand-in (UNTIL THEN). Where a trick of manual section 12 was used and a built word now does the same thing better, use the built word. Never change a caption. Check each changed row again (props, slots, time). Print ONLY the episodes that changed, each whole, in one code block each, then one line per changed row. Then list the words that are still pending.

--------------------------------------------------------------
S: I WANT TO RENDER NOW, BEFORE THE BUILDERS FINISH
--------------------------------------------------------------
For every word of NEW WORDS and EXTRA NEW WORDS that is not in the NEW THINGS list of the manual (or in a BUILT LIST) yet, replace it with its stand-in (UNTIL THEN), in every episode. Never change a caption. Check each changed row again (props, slots, time, at most 3 props on stage). Print ONLY the episodes that changed, each whole, in one code block each, then one line per changed row that also names the real word, so I can swap back later. If the Studio warns that it does not know `bgm:` or `jingle:`, delete those words from every row and list the rows.
