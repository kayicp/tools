PACKAGE: follow-up messages for the SAME DeepSeek chat as Prompt 2
(Copy ONE message at a time and paste it into the chat where Prompt 2 finished. The story never leaves that chat. Only the parts marked FOR THE DIRECTOR ever go to a Claude, and they contain no story.)

================================================================
MESSAGE A: ASSETS (send once, after "SERIES DONE")
================================================================
Now list everything a picture program must have to draw this whole series. A different team will read ONLY the section ASSETS FOR THE DIRECTOR. That team must never learn the story: they will not see names, plot, captions or this chat.

Print two sections:

##### SECTION: HANDLE KEY (STORY SIDE: never show this to anyone) #####
One line per character, place and important object: story name = handle.

##### SECTION: ASSETS FOR THE DIRECTOR #####
HANDLE RULES: characters are `animal-number` (pig-1, fox-1, rabbit-1). Places and objects are their plain noun (market, jar, key). A handle is NEVER a story name, nickname, job, title, or a word made from the plot (not "stolen-jar", not "traitor-fox").
Ask for EVERYTHING the series needs. Do not skip an item because you think it exists. Budget: at most 5 characters, 6 places, 15 objects, 3 costly skills. Describe only LOOK and MOVEMENT, never a plot reason. One line each:
 CHARACTERS: handle | animal | 3 named colors with hex codes | one accessory (hat, scarf, glasses, crown, cape, bow tie, backpack, or none) | size (small, normal, big) | how it moves in general words (max 15 words) | faces it uses most
 PLACES: handle | the 3 biggest shapes | times needed (day, sunset, night)
 OBJECTS: handle | look in 10 words | label (a number or up to 3 words, or none)
 GESTURES beyond hop, jump, wave, nod, shake head, shrug, cheer, panic, spin, fall over, slide, walk, run, sneak: handle | what the body does (max 20 words)
 EFFECTS, CAMERA MOVES, TRANSITIONS, SOUNDS: plain words, one per line, what the viewer sees or hears ("a short rising two-note chime")
 COSTLY SKILLS (max 3, or NONE): handle | what the viewer sees | how often
No sentence in this section may contain a story name, a quote from the narration, or the words episode, because, villain, hero, secret, twist.
Then reread every line of ASSETS FOR THE DIRECTOR, remove every leak, and print: LEAK CHECK: PASSED.
Last line: "ASSETS DONE. Give ONLY the section ASSETS FOR THE DIRECTOR to the Director."

================================================================
MESSAGE B: PACKAGE FOR ONE EPISODE (send once per episode; change [N])
================================================================
Write the package for episode [N]. Use the final text of that episode (the REVISED one if there is one). Print these sections, each starting with its marker line:

##### SECTION: CAPTIONS #####
The narration of the episode, numbered, exactly one line per row, with exactly the words of the episode. Max 14 words per line.

##### SECTION: DIRECTION SHEET (FOR THE DIRECTOR, STORY-FREE) #####
The Director draws the episode from this sheet and must never learn the story. Use only handles from the ASSETS section. One block per row, same numbers as CAPTIONS:
 ROW [n] | about [x.x] s | place: [handle] [day, sunset or night]
 on screen: [handle at far-left, left, center, right or far-right] ...
 [seconds from the start of the row] s: what the viewer sees and hears at that moment
Example:
 ROW 3 | about 3.6 s | place: market night
 on screen: pig-1 left, fox-1 right
 0.0 s: pig-1 bounces in from the left with a shocked face. Sound: a pop.
 1.8 s: a jar appears at center and bounces. Sound: a thud. The camera pushes in slowly.
Row length: about (words x 0.4 + 0.3) seconds. It is an estimate; the voice recording decides later.
What a row may say: faces (neutral, happy, laughing, sad, shocked, angry, smug, scared, thinking); body moves and gestures; an object appears, changes or disappears; the place changes (with a transition: fade, wipe, circle); an effect (confetti, sparkles, coins, dust, impact lines, hearts, stars, rain, snow...); a camera move (push in, pull out, pan, shake, punch-in); a sound and WHEN it plays; who is "talking" (the character the narration is about, or nobody).
Rules for the sheet:
 - Every row has at least one visible change. A row longer than 3.5 s gets a second change later in the row. At most 4 changes per row.
 - First row: the place is set, the first character enters, with a strong face and a sound. A character never appears without an entrance.
 - At most 3 characters and 6 objects on screen. Two characters stand left and right; three stand far-left, center, far-right.
 - Camera moves at most every third row. At most 3 place changes with transitions. At most 1 effect per row, never in two rows in a row. Sounds tie to something visible; at most 1 extra sound per 2 rows; none at the very end of the last row.
 - Nothing important low on the screen (captions cover the lower part).
 - Walking across the stage is allowed. Holding, handing over, tossing, turning around, crowds and fights are NOT: show them another way (an object appears beside a character; one character cheers and confetti falls).
 - FORBIDDEN in the sheet: story names, nicknames, quotes from the narration, reasons or plot ("because...", "he realizes the traitor"), and the words episode, villain, hero, secret, twist. Write only what is SEEN and HEARD.
 - Last line of the sheet: `AMBIENCE: none` or one of rain, wind, crickets, birds.
Before printing the sheet, reread it and remove every leak.

##### SECTION: MUSIC AND EMPHASIS #####
MUSIC MOOD: 3 words. EMPHASIS WORDS: up to 6 words to stress when speaking, with row numbers.

##### SECTION: PINNED COMMENT OPTIONS #####
Each 150 characters or fewer, no spoilers, no begging, at most 1 emoji. A: a question that makes people guess the cliffhanger. B: a choice question. C: a teaser for episode [N+1]. RECOMMENDED: [letter] and one reason.

Last line: "PACKAGE [N] DONE. Give ONLY the DIRECTION SHEET to the Director."

================================================================
MESSAGE C: BUILD THE STUDIO SCRIPT (send after the Director answers; paste his lines under it)
================================================================
Make the Studio script for the episode you just packaged. Use the Director's lines below, each of the form `N // direction`. For every CAPTIONS line N write one row: `caption // direction`. Copy the caption EXACTLY as in CAPTIONS and the direction EXACTLY as the Director wrote it: do not fix, shorten, reorder or translate anything. If a number has no Director line, write the caption alone. Print the rows in ONE code block and nothing else.
THE DIRECTOR'S LINES:

================================================================
MESSAGE D (only if an episode is too long or too short after you record the voice)
================================================================
Episode [N] is [X] seconds long when read aloud. The target is 46 to 52 seconds. Change the narration by about [Y] words [fewer or more]. Keep the hook, the cliffhanger and every event. Print the new CAPTIONS, and print again ONLY the DIRECTION SHEET rows whose length or content changed.
