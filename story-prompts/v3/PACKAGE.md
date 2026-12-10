PACKAGE: follow-up messages for the SAME DeepSeek chat as Prompt 4
(Copy ONE message at a time and paste it into the chat where Prompt 4 finished. DeepSeek holds the story AND writes the Studio words. You paste its code blocks straight into the Studio. No Claude sits in the middle.)

Which message does what:
 A = once: turns the cast, places and objects into Studio words, and (CREATOR mode) into a CREATE block you paste into the Studio's Create panel.
 B = once per episode: ONE code block of Studio script rows (`caption // direction`) to paste into the Studio, plus music and comments.
 W = after you paste a script: you paste the Studio's yellow warnings, DeepSeek fixes only those rows.
 D = only if the voice recording is too long or too short.
 E = only if this chat gets too long: prints the whole series so you can start a new chat.

THE STUDIO'S WORD LIST: before Message A, open the Studio, scene `stage`, and copy the whole "Direction words" box. Paste it UNDER Message A. It is generated from the code, so it is always true. Paste it again under Message B if the Studio changed.

================================================================
MESSAGE A: STUDIO CAST (send once, after "SERIES DONE")
================================================================
MODE: CATALOG ONLY
(The human changes the word above to CREATOR only after the Studio has a working Create panel. In CATALOG ONLY you may use only things that exist in the word list pasted below. In CREATOR you may also create new looks with a CREATE block.)

Now turn the cast, places and objects of this series into words the picture program (the Studio) understands. The human pastes the Studio's word list ("Direction words") under this message. Use ONLY words that appear in that list. Never invent a word.

Print these sections, each starting with its marker line:

##### SECTION: STUDIO CAST (STORY SIDE) #####
CHARACTERS (max 5). One line each:
 story name | FIRST-ROW WORD | LATER-ROW WORD | why this animal and look
 - FIRST-ROW WORD = `name[:palette][+accessory[:color]]...` exactly as the list allows. The slot (@left...) is added per episode in Message B. This word is used on the FIRST row that names the character in each episode's script, because every script starts fresh.
 - LATER-ROW WORD = the short word for later rows (just `name`, or `name:palette` when two characters have the same animal).
 - Match each character to the nearest animal in the list. If the story's animal is not in the list, choose the closest one and say so in "why".
 - Two characters of the same animal MUST have different palettes.
 - Use accessories to make characters different (hat, glasses, scarf...). One accessory per spot.
PLACES. One line each: story place | `set:` word for day | for sunset | for night (only the times the story uses)
OBJECTS (max 15). One line each: story object | `prop:` word with options (label with `#WORD`, underscore for a space, e.g. `#HELLO_WORLD`)
 BAD: inventing `prop:lantern` when the list has no lantern. GOOD: use the nearest listed prop, or put the object under NEEDS.

##### SECTION: NEEDS (FOR A CLAUDE; STORY-FREE) #####
Anything the story needs that has NO good match in the list, one line each, plain and generic:
 NEED: [character | place | object | move | effect | sound] | plain noun | look in 10 words | main colors with hex codes
(Example: `NEED: object | lantern | small glass lantern with a metal top | yellow #ffd23f, brown #5a3a1a`)
No story name, no plot, no quote, nothing about why. If nothing is missing, write `NEEDS: NONE`.
The human will give this section to a Claude with a shell that builds it into the Studio. Until it is built, use the nearest listed word in your scripts.

CREATOR MODE ONLY (skip when MODE is CATALOG ONLY): also print

##### SECTION: CREATE BLOCK (PASTE INTO THE STUDIO) #####
ONE code block. One line per character, place and object that has no exact match in the word list. Use ONLY this format:
 CHARACTER <id> = <animal> key:value key:value ...
 PLACE <id> = <place> key:value ...
 PROP <id> = <object> key:value ...
 Rules: ids are lowercase letters, digits and hyphens (pig-1, night-market, lantern); NEVER a story name or nickname. `<animal>` is an animal from the list; `<place>` and `<object>` are listed ones to start from. Colors are `#rrggbb`. Every key is optional. Lines starting with `#` are comments.
 CHARACTER keys: body belly inner nose cheeks eyes outfit-color outfit2-color (colors); head (1.1 or 1.1x0.95) eye-size eye-gap eye-y mouth-y ear-size ear-gap tail-size (numbers 0.7 to 1.4); size (small normal big); ear (pointed round long floppy folded tiny bunny none); tail (none short long fluffy curly bushy thin round); muzzle (none small snout long beak flat); sleepy and blush (0 to 1); pattern:<spots|stripes|patch-left-eye|patch-right-eye|socks|mask|belly-patch|freckles|two-tone>:<#color>; outfit (none hoodie overalls vest dress apron robe tunic); accessories like hat:red or hat:#aa3322.
 PLACE keys: day: sunset: night: each followed by up to 3 colors `#a,#b,#c`.
 PROP keys: color1 color2 color3, label (yes or no), size (0.6 to 1.6).
 The Studio will show a yellow warning for any key it does not know, and ignore it. So never guess keys: use only the keys above.
Then the STUDIO CAST table above must use the ids you created (for example `pig-1` instead of `pig:brown`).

Last line: "CAST DONE. Give the section NEEDS (only) to a Claude if it is not NONE. Next: Message B for episode 1."

================================================================
MESSAGE B: STUDIO SCRIPT FOR ONE EPISODE (send once per episode; change [N])
================================================================
Write the Studio script for episode [N]. Use the final text of that episode (the REVISED one if there is one), only the narration column. Use ONLY the STUDIO CAST words and words from the Studio word list. Print these sections, each starting with its marker line:

##### SECTION: SLOT PLAN #####
One line: which characters are on stage in this episode and their slots. Two characters: @left and @right. Three: @far-left, @center, @far-right. (Never three in left/center/right: they overlap.) One character: any slot.

##### SECTION: STUDIO SCRIPT (PASTE INTO THE STUDIO) #####
ONE code block and nothing else inside it. One row per narration line, in order, in this exact form:
 caption // direction
 - caption = the narration line, EXACTLY the words of the episode, no changes.
 - direction = parts separated by commas. A row is one voice clip; the direction happens during it.

THE DIRECTION GRAMMAR (learn it; examples follow)
 1. CHARACTER PART: a character word, then faces and moves in order, separated by spaces.
    `cat:orange@left happy talk hop`
    - On the FIRST row of this script that names a character, write its FIRST-ROW WORD plus its slot: `pig:brown+hat:red@left`. On later rows write only its LATER-ROW WORD (`pig`). A slot or accessory written again later is ignored with a warning.
    - Faces (stay until changed): neutral happy laughing sad shocked angry smug scared thinking.
    - Moves: hop jump wave nod shake-head shrug cheer panic spin fall-over, enter-bounce, enter-slide-left, enter-slide-right, exit-slide-left, exit-slide-right, walk:<slot>, run:<slot>, sneak:<slot>. Several moves in one part run one after the other.
    - `talk` makes the mouth move with the voice clip. Use it only when the caption is that character's own words (or the first-person narrator). Otherwise leave it out.
 2. OTHER PARTS (each its own comma-separated part):
    - `set:<place>` or `set:<place>:day|sunset|night` swaps the background.
    - `prop:<id>@<slot>` puts an object on stage. Options glued on: `^200` lift, `*1.5` bigger, `#LABEL` text. Then `prop:<id> pop|bounce|spin|shake|float|fall|vanish` moves the prop named last.
    - `fx:<id>` or `fx:<id>@<slot>` an effect. `cam:<move>` a camera move. `trans:<id>` a transition. `sfx:<id>` a sound. `ambience:<bed>` or `ambience:off` a background bed. `silent` mutes the move sounds of the row.
    - `+0.8` before words delays them 0.8 seconds into the row: `pig +1.2 shrug`.
 3. Slots: far-left left center right far-right.
 4. Use ONLY ids that are in the Studio word list. If you want something that is not there, use the nearest listed thing and add the line to a NEEDS list at the end.

RULES FOR THE ROWS
 - ROW 1: `set:` the place, the first character with its full word and slot, an ENTRANCE move (enter-bounce or enter-slide-left or enter-slide-right), a strong face, and one `sfx:`. A character never appears without an entrance move, also when it first shows up later in the episode.
 - Every row has at least one visible change (a face, move, prop, effect, camera, place or sound tied to something visible). A row with more than 9 words gets a second change later in the row with `+seconds`. At most 4 changes per row.
 - At most 3 characters and 6 props on stage at once.
 - Camera: at most every third row. Not with three characters on stage (the safe-zone audit complains). Transitions: at most 3 per episode. Effects: at most 1 per row, never in two rows in a row. Extra `sfx:` at most 1 per 2 rows, tied to something visible, none on the last row. Moves already bring their own sounds.
 - Walking: walkers walk THROUGH others and cannot walk in from off-screen: for arrivals use enter-slide-*. Leaving: exit-slide-*.
 - Keep faces and action in the upper middle: never `^` with a negative number (it puts things low where the captions are).
 - NOT AVAILABLE (do not write them; show the moment another way): holding, handing over, tossing, dropping, showing, pointing, turning around, peeking, back view, crowds, fights, writing, pouring.
   - "She hands him the letter" becomes `prop:letter@center pop` beside them and a face change.
   - "A crowd cheers" becomes one character `cheer` plus `fx:confetti` and `sfx:tada`.
   - "They travel to the city" becomes `trans:wipe-left, set:town-street`.
   - "A storm rolls in" becomes `set:meadow:night, cam:shake`, a scared face.
 - Last row: no extra sound at the end. Optionally the last row of the whole series may use `ambience:off`.
 BAD ROW: `He realizes the truth. // fox:white hold:jar sad` (hold does not exist, and the caption must be the narration, not a summary).
 GOOD ROW: `The jar was empty. // prop:jar@center pop, fox shocked, sfx:wrong`
 EXAMPLE SCRIPT (the captions and the cast are made up; use YOUR cast and YOUR captions):
 ```
 Nobody told Waffle the oven was alive. // set:shop-interior, pig:brown+hat:black@left shocked enter-bounce, sfx:pop
 It hummed a happy tune. // prop:clock@right pop, pig sad +1.5 shrug, cam:push-in
 ```

##### SECTION: MUSIC AND EMPHASIS #####
MUSIC MOOD: 3 words. EMPHASIS WORDS: up to 6 words to stress when speaking, with row numbers.

##### SECTION: PINNED COMMENT OPTIONS #####
Each 150 characters or fewer, no spoilers, no begging, at most 1 emoji. A: a question that makes people guess the cliffhanger. B: a choice question. C: a teaser for episode [N+1]. RECOMMENDED: [letter] and one reason.

##### SECTION: NEEDS #####
New things you wanted but the word list does not have (same form as in Message A), or `NEEDS: NONE`.

Before printing, reread the STUDIO SCRIPT once: every word is from the list, every caption is exact, row 1 is complete, no NOT AVAILABLE thing.
Last line: "SCRIPT [N] DONE. Paste the STUDIO SCRIPT block into the Studio, scene stage."

================================================================
MESSAGE W: FIX THE STUDIO'S WARNINGS (send after you pasted a script and the Studio showed yellow warnings)
================================================================
The Studio showed these warnings for episode [N]. Each starts with "Line k:", where k is the row number:
[PASTE THE WARNINGS HERE]
Fix ONLY the rows named in the warnings. Never change a caption. Use ONLY words from the Studio word list. Common fixes: an unknown word becomes the nearest listed word, or is removed; two characters too close get different slots (two: @left and @right; three: @far-left, @center, @far-right); a palette that does not exist becomes one from the list; an accessory or slot written again after the first row is deleted from the later rows.
Print the WHOLE corrected script again in ONE code block (all rows), then under it one line per fixed row: `Line k: what you changed`. If a warning cannot be fixed with the listed words, say so and add a line to NEEDS.

================================================================
MESSAGE D (only if an episode is too long or too short after you record the voice)
================================================================
Episode [N] is [X] seconds long when read aloud. The target is 46 to 52 seconds. Change the narration by about [Y] words [fewer or more]. Keep the hook, the cliffhanger and every event. Print the whole STUDIO SCRIPT again in ONE code block with the new captions, and change a row's direction only where its content must change.

================================================================
MESSAGE E (only for a long series: start a NEW chat with the whole series)
================================================================
Print the SERIES FILE: one block that holds everything needed to continue this series in a new chat. Start with the line `===== START OF SERIES FILE =====` and end with `===== END OF SERIES FILE =====`. Inside, in this order, each part under its own marker line, copied EXACTLY, nothing shortened:
##### SECTION: FINAL SERIES BIBLE #####
##### SECTION: FINAL START LEDGER #####
##### SECTION: FINAL CONTINUITY TABLE #####
##### SECTION: ALL FINAL EPISODES ##### (every episode, the REVISED version where there is one, with PICTURE notes)
##### SECTION: STUDIO CAST (STORY SIDE) ##### (from Message A, if sent)
##### SECTION: CREATE BLOCK ##### (if there was one)
Then the line: "SERIES FILE DONE."
To use it: in a NEW chat type "This is the whole series. From now on I will send you Messages B, W and D. Use only this series file as the truth, and I will paste the Studio word list again." then paste the file, then send the next message you need.
