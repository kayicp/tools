##### STUDIO MANUAL #####
Read ALL of this before you do your task. It is the only truth about the Studio.
If a word is not written in this manual, it DOES NOT EXIST. Never guess a word. Never invent one.
If you need something that is not here, you ASK for it (section 14).

## 1. WHAT THE STUDIO IS
A program that draws a vertical TikTok video (1080 x 1920) in flat, cute cartoon style.
You control it with plain text. A video = a SCRIPT = a list of rows. Each row is:
   caption // direction
- caption = the words the narrator says. The Studio shows them on screen by itself, below the middle.
- direction = what the viewer SEES and HEARS while those words are said.
Each row is one voice clip. Rows play one after another, 0.25 seconds apart. A row lasts as long as its voice clip. To plan, guess (words / 2.5 + 0.3) seconds, never under 1.2. A 10-word row is about 4 seconds.
Characters are seen from the FRONT only. There is one narrator voice. There are no speech bubbles.

## 2. THE STAGE
Five places to stand, left to right (the numbers are pixels across):
   far-left 240 | left 320 | center 490 | right 660 | far-right 740
- One character: use center or left.
- Two characters: left and right.
- Three characters: far-left, center, far-right. Never put two closer than these (they cover each other).
- A character is about 320 to 480 pixels tall (bun is the tallest because of its ears, dog the shortest) and 230 to 330 wide (mouse and sheep are the widest; their ears may touch a neighbor, that is fine). Feet stand on the floor line.

## 3. MEMORY: WHAT STAYS (read twice; most mistakes are here)
The Studio remembers things from row to row:
- A FACE stays until you change it.
- A BACKGROUND stays until the next set:. Before the first set: you see meadow (day).
- A PROP stays on screen FOREVER until you write `vanish`. Old props pile up. Remove them.
- A CHARACTER is not on stage before the first row that names it. From that row it stays until an exit move. After it left, bring it back with an enter move.
- An enter move keeps the character HIDDEN until the move starts, even if an earlier row already named it. So use an enter move only in the row that first names the character, or after an exit move. Never on a character who is already standing there. Without an enter move, the character is simply there from its first row.
- A CAMERA zoom or pan stays until `cam:reset`.
- An AMBIENCE sound stays until `ambience:off`.
- MUSIC NEVER STOPS. A MUSIC BED (`bgm:`) stays until a later `bgm:` replaces it (there is no `bgm:off`). A JINGLE (`jingle:`) does not stay: it plays once.
- A character keeps its place. Say the place (@left) only the FIRST time.
- An EFFECT does NOT stay: it plays once and disappears.
These do not carry from one script to another: each episode starts empty.

## 4. HOW A DIRECTION IS READ (word by word, left to right)
- Words after a character name belong to that character: `cat@left happy hop`
- Words after a prop belong to that prop: `prop:jar@right pop shake`
- So after a prop, NAME THE CHARACTER AGAIN before giving it a face or a move.
- Commas are only to help your eyes. They do not reset anything.
- `+2` means "2 seconds into the row". It delays EVERY word after it (also sfx, fx, cam) until you name another character or a prop that is already on stage. A NEW prop (`prop:x@place`) written after a delayed word is delayed too. So write delayed things LAST, and write new props BEFORE them. BAD: `cat +2 hop, prop:key@right pop` (the key also appears at 2 s).
      GOOD: `cat smug, sfx:ding, cat +2 hop`
      To show a prop later in the row: `prop:key@right +2 pop`
- Several moves after one name happen one after another: `cat enter-bounce wave`

## 5. CHARACTERS YOU CAN USE
Eleven animals. Each has its own clothes (you can change the clothes COLOR, not the clothes).
| word | default look | clothes | other color words |
| bun | white rabbit, long ears | blue overalls | (none) |
| rat | lavender, whiskers, long pink tail, eyes a little sleepy | green vest | (none) |
| cat | blue, whiskers, long tail | orange sweater | orange black |
| pig | pink, snout | yellow hoodie | brown grey |
| fox | orange, tall ears | teal vest | grey white |
| dog | tan, floppy ears | purple t-shirt | black white |
| bear | brown, round ears | red and white striped t-shirt | polar black |
| chick | round yellow, orange beak | red bib | pink blue |
| sheep | peach face, wool | white wool coat, mint scarf | grey pink |
| frog | green, eyes on top | yellow raincoat | teal yellow |
| mouse | grey, very big round ears | red sweater | brown white |
Another color without making a character: `cat:black@left`. No humans. No other animals.

WORN THINGS (only these 8, one per body spot):
   head: hat (top hat), crown | eyes: glasses, sunglasses | neck: scarf, bow-tie | back: cape, backpack
Colors: red blue green yellow purple pink orange black white gold. Write: `pig+hat:red+glasses@right`

## 6. MAKING YOUR OWN CHARACTER (a CHARACTER line)
The human pastes these lines into the Studio's "Create characters (paste text)" box and presses Apply, before the script. Then your id works like any character word.
   CHARACTER <id> = <animal> key:value key:value ...
id = small letters, numbers, hyphens (pig-1, mouse-2). Never a story name. An id that is an animal name or any word of this manual (hop, happy, coin, red, left...) is refused: add a number, like pig-1. The animal after = must be one of the 11 animals, never another made id.
Example: CHARACTER mouse-1 = mouse body:#c99a72 outfit-color:#3f8fe8 size:small glasses:black
Keys that work:
- colors, written as #rrggbb ONLY: body belly inner nose cheeks eyes outfit-color
  (inner = inside of the ears; eyes = eye color; outfit-color = main piece of clothing)
- size: small, normal, big, or a number 0.7 to 1.3
- numbers 0.7 to 1.4 (1 = normal): head (1.1, or 1.1x0.95 = wide x tall) eye-size eye-gap eye-y mouth-y ear-size ear-gap tail-size
- sleepy:0 to 1 (half-closed eyelids) | blush:0 to 1 | lashes:yes or no
- ear: pointed round long floppy folded tiny bunny big-round tall-pointed bat elf tufted one-up-one-down none
- tail: none short long fluffy curly bushy thin round puff
- teeth: none buck fang
- whiskers: none short long
- pupil: dot big small slit star heart
- eye-style: round oval wide narrow sleepy sparkle dot sharp
- worn things as keys: hat:red  crown:gold  glasses  cape:#223355  (same 8 and same spots as above)
Every character should be easy to tell apart: different color AND one memorable thing.
A new outfit later in the series = a second id (pig-2) with other colors or worn things.

## 7. FACES (9; a face stays until you change it)
neutral = calm | happy = open smile | laughing = eyes closed with joy, big mouth | sad = frown, tears, ears droop |
shocked = tiny pupils, round open mouth | angry = brows down, gritted teeth, red cheeks | smug = half-closed eyes, side smile |
scared = small pupils, wobbly mouth, sweat drop | thinking = looks up to one side, one brow raised
`talk` = the mouth moves for the whole row. Use it ONLY when the words of the row are that character's own words (or the narrator IS that character). Others turn their eyes to the talker by themselves.

## 8. MOVES (after a character name)
| word | what you see | seconds | own sound | face it brings |
| hop | small jump | 1.2 | yes | |
| jump | big jump, arms up | 1.5 | yes | happy |
| wave | one arm waves | 1.8 | | happy |
| nod | head and body bob (yes) | 0.9 | | |
| shake-head | sways side to side (no) | 1.1 | | |
| shrug | both arms lift a little | 1.2 | | thinking |
| cheer | both arms up, bouncing | 1.8 | yes | laughing |
| panic | arms flail, shaking | 1.6 | | scared |
| spin | turns around like a coin flip | 0.8 | yes | |
| fall-over | falls flat, then gets up | 2.0 | yes | shocked |
| enter-bounce | pops into place | 0.9 | yes | |
| enter-slide-left | slides in from the left edge | 0.9 | yes | |
| enter-slide-right | slides in from the right edge | 0.9 | yes | |
| exit-slide-left | slides off to the left | 0.9 | yes | |
| exit-slide-right | slides off to the right | 0.9 | yes | |
| walk:<place> | walks there and stays | by distance (below) | soft steps | |
| run:<place> | runs there | by distance (below) | soft steps, louder | |
| sneak:<place> | creeps there, crouched | by distance (below) | soft steps, quiet | |
<place> = far-left left center right far-right. Example: `cat walk:right`. A walker passes IN FRONT OF or THROUGH others, so walk to an empty place. Walk time = distance / speed + 0.2 to 0.3 s. Speeds: walk 260 pixels per second, run 560, sneak 120. Left to right: walk 1.6 s, run 0.8 s, sneak 3.1 s. Far-left to far-right: walk 2.2 s, run 1.1 s, sneak 4.5 s. The next move of that character starts when it arrives.
A face that a move brings also STAYS. Name the face you want.
`silent` anywhere in a row = the moves, steps and prop motions in that row make no sound (sfx: words still play).

## 9. PROPS (objects)
`prop:<name>@<place>` puts one on stage, standing on the floor (about half as tall as a character).
Names:
   coin | coin-stack | coin-pile | sack (brown money bag) | price-tag (paper tag with text) |
   jar (empty glass, red lid) | crate (wooden) | box (cardboard) | chest (locked treasure chest) | bag (teal shopping bag) | gift (purple, gold ribbon) |
   arrow-up (green) | arrow-down (red) | arrow-left | arrow-right | question-mark (big blue ?) | exclamation-mark (big orange !) |
   heart (pink) | lightbulb (glowing) | sign (wooden board on a post, with text) | letter (envelope, red seal) | key (gold) |
   hat (dark top hat) | balloon (red) | cake (pink, one candle) | clock (red alarm clock) | flag (red) | door (a SMALL wooden door)
Number boards (the numbers move by themselves):
   prop:counter@right#0>250 (number counts up) | prop:bar-chart@right#3/5/2/8 (up to 6 bars) |
   prop:gauge@right#20>85 (dial) | prop:meter@right#10>90 (percent bar) | prop:stack@right#0>6 (blocks pile up)
Options, glued on with no spaces: ^300 (lift up 300) | *1.5 (bigger) or *0.6 (smaller) | #TEXT (text for sign and price-tag, _ means space, only the first 3 words show). Example: prop:sign@right^0#NO_ENTRY
Write the options in this order only: ^ first, then *, then #. Example with all three: prop:sign@right^200*1.2#NO_ENTRY
Motions after a prop: pop (appear) bounce spin shake float (rises and keeps floating) fall (drops from the sky) vanish (disappear)
A new prop with no motion word pops in by itself (with a pop sound).
Motions bring a sound: pop = pop, bounce = boing, spin = swoosh, fall = thud, vanish = pop. shake and float are silent. A prop first shows when its first motion starts, so `prop:x@right fall` starts high and drops. `silent` in the row mutes these sounds.
PROP RULES:
- Give @place ONCE. Later write only `prop:key shake`. Writing @place again makes a SECOND copy. A prop that is not on stage yet and has no @place appears at center.
- Never have two of the same prop on stage: the first copy can no longer be removed.
- A prop is drawn IN FRONT of characters. A floor prop at a character's place or next to it covers them.
  Character at left -> floor prop at right or far-right. Character at right -> prop at left or far-left.
  Character at center -> prop at far-left or far-right. NEVER lift an ordinary thing into the air just to avoid a character: use the free place or the other side.
- ORDINARY THINGS STAND ON THE FLOOR (no ^, or ^0): crate, bucket, jar, book, chest, table, pot, sign, key, hammer, nail, pen. A crate or a bucket floating in the air is WRONG.
- A CHARACTER CARRIES THINGS WITH WORDS, NOT WITH ^: `hold:<prop>` = a SMALL thing pressed to the chest (pen, key, jar, letter, page, coin-tin, purse). `lift:<prop>` = a BIG thing raised overhead with both arms (crate, bucket, chest, box, sign, ladder, table). Both follow the character when it walks. `drop` puts it down on the floor. Example: `bun@left lift:crate, bun walk:center`, then later `bun drop`. Honest note: a lifted thing looks like it rides on the head with the arms up. Never leave a prop floating over a head to mean "carrying". Only ONE thing held at a time per character. Only things that fly, float, hang or fall (balloon, bird, lamp, magic item, a falling object), or a THOUGHT, MEMORY or WISH above a head, get ^200 or more.
- Heights: ^0 floor, ^200 head height (a prop here covers the face of a character at the same place), ^400 above the head. Never more than ^450, or the prop touches TikTok's top bar. A bigger prop reaches it sooner: with *1.2 never more than ^400, with *1.5 never more than ^350. Never a negative number.
- Number boards and signs are wide: at most two, one at left and one at right.

## 10. PLACES (backgrounds)
`set:<name>` or `set:<name>:day` / `:sunset` / `:night`
| name | what is there |
| meadow | green field, small far trees, daisies, butterflies, sun |
| hilltop | grass, far mountains, one big tree on the left, birds |
| plain-color | one warm flat color, nothing else (good for a close moment or a number) |
| town-street | colorful shop houses, lamp posts, sidewalk, road |
| shop-interior | indoor shop: window, shelves with jars, hanging lamps, wooden wall and floor |
| room | home: window with curtains, pictures, bookshelf left, plant right, rug |
| market | two outdoor stalls with fruit (left and right), flag strings, houses |
| cave | dark rock, glowing crystals, a beam of light (always dark: a bit warmer at sunset, bluer at night) |
There is no other place. night = dark blue mood. sunset = orange mood. Before the first set: the place is meadow (day).

## 11. CAMERA, EFFECTS, TRANSITIONS, SOUNDS, MUSIC
CAMERA: cam:push-in (zoom closer; twice = closer) | cam:pull-out | cam:pan-left | cam:pan-right (both also zoom in a little) | cam:follow:<character id> | cam:reset | cam:shake (quick rattle) | cam:punch (fast zoom hit, then back)
   push-in, pull-out, pan and follow STAY: use cam:reset after. Do not zoom with three characters.
EFFECTS: fx:<name> or fx:<name>@<place>. Whole screen: confetti, coin-rain, speed-lines, flash (white), vignette (dark edges), rain, snow, fireworks. At one place (head height): sparkle, hearts, stars (dizzy circle), dust-puff (at the feet), smoke-puff (big cloud), impact-lines, shockwave-ring, bubbles, zzz (sleep), exclamation-pop (!), question-pop (?), spotlight (all dark except one round spot).
   Effects play once and then disappear. Lengths: confetti, vignette, rain, snow 3 s | coin-rain, fireworks, spotlight 2.5 | zzz 2.4 | bubbles 2.2 | stars 2 | hearts 1.8 | sparkle, exclamation-pop, question-pop 1.2 | speed-lines, smoke-puff 1 | dust-puff 0.7 | shockwave-ring 0.6 | flash, impact-lines 0.5.
   A row is often longer than 3 s, so rain stops partway. To keep rain going, write `fx:rain, +3 fx:rain` (as the LAST words of the row) and add ambience:rain once.
TRANSITIONS (0.8 s, covers the screen): trans:fade trans:wipe-left trans:wipe-right trans:slide trans:iris trans:pop-circle trans:curtain. Put set: in the SAME row: the place changes while covered.
SOUNDS: sfx:<name>
   reveal/idea: ding sparkle bell magic-up magic-down notify
   surprise/danger: drumroll heartbeat crash slam smack bonk zip alarm
   comedy/fail: boing squeak honk rimshot fail wrong sad splat
   win/money: tada win coin kaching
   movement: whoosh swoosh whoosh-low whoosh-fast whoosh-up whoosh-down slide-up slide-down rise fall step step-soft step-hard step-grass
   things: click grab pop poof thud knock creak scratch tick tock camera-click typing blip laser power-up power-down
   water: splash bubble drip gulp
   other: pop-high pop-low pop-double
AMBIENCE (keeps playing; a new one replaces the old one): ambience:rain ambience:wind ambience:crickets ambience:birds | quieter: ambience:wind:50 | stop: ambience:off
MUSIC (the Studio makes it by itself. It sits under the voice and goes down by itself while someone speaks.)
Two kinds:
- `bgm:<name>` = a music BED. It loops. It STAYS until a later `bgm:` replaces it (it fades from one to the other), so there are never two beds at once. MUSIC NEVER STOPS: there is no `bgm:off`, and with no `bgm:` word the Studio plays `cozy`. `bgm:<name>:60` = 60 percent loud. No number = the normal level. Write numbers from 20 to 100 only.
- `jingle:<name>` = a short sound of 1 to 4 seconds. It plays ONCE and does not stay. The bed goes down under it by itself.
Names (LOOK UP, never remember; any other name does not exist):
   beds: cozy (warm, safe, home) | curious (light, wondering, looking around) | hopeful (warm, going up) | bright (happy, quick) | sneaky (soft, tiptoe) | tense (waiting, danger is near) | sad (slow, low) | dread (almost no tune, one held low note: something is wrong)
   jingles: win (a good thing happens) | fail (a plan goes wrong) | reveal (a secret shows) | twist (the story turns) | question (a puzzle appears) | sneak (someone creeps) | sad (a loss) | cozy (a warm ending)
PICK TABLE for beds (what is the scene about? take the FIRST line that fits): safe, home, kind, quiet -> cozy | looking around, finding something, asking -> curious | a plan, a hope, things get better -> hopeful | party, win, fun, fast -> bright | sneaking, a secret, a trick -> sneaky | waiting, a threat is near -> tense | a loss, goodbye, alone -> sad | something is wrong, scary -> dread | nothing fits -> cozy
   A name works only in its own list. `cozy` and `sad` are in both: `bgm:sad` is a bed, `jingle:sad` is a short sound. `bgm:win` and `jingle:dread` do not exist.
HOW TO USE MUSIC:
- Music never stops, so every episode has a bed from its first row: write ONE `bgm:` in row 1. Music does not carry from one script to another.
- Pick the bed with the PICK TABLE. One bed for each place or mood. Change it in the row where the mood really changes, and not more than once in 3 rows. A calm scene still gets a bed: `cozy`, or `bgm:cozy:30` for very quiet.
- For a big moment, change to `dread` or `tense` in the row BEFORE it, then play a `jingle:` on the moment itself.
- A jingle only on a real turn: a reveal, a win, a fail, a twist, the last row. At most 2 per episode. Never in two rows in a row. Never in the same row as an `sfx:`. No turn = no jingle.
- A jingle plays UNDER the voice of its row. Put it on a row where the picture does the work.
- A `+seconds` before a music word delays it, like a sound (`+2 jingle:reveal` lands 2 seconds into the row). Without it, music starts with the row. The same bed again does not restart it: it only changes the loudness. `jingle:<name>:60` is a quieter jingle.
- A mood that is not in the lists (playful, sleepy...) is a gap: use the nearest name and ask for the new one with a card, TYPE: music (section 14).
Example rows (only the music is the point):
```
Dot found a letter that was not there yesterday. // set:room, bgm:cozy, mouse-1@left shocked enter-bounce, prop:letter@right pop, sfx:ding
Dot knew every single thing in her house. // mouse-1 smug nod
This one was new, and it had her name on it. // bgm:curious, mouse-1 thinking, prop:question-mark@left^400 pop
Her paws shook as she picked it up. // bgm:dread, prop:question-mark vanish, mouse-1 scared, sfx:heartbeat
Inside was a small key that seemed to glow. // jingle:reveal, prop:key@right pop spin, fx:sparkle@right, mouse-1 shocked
Bo burst in and grabbed for it. // bgm:tense, pig-1@right angry enter-slide-right, cam:shake
```
Row 1 starts a bed with the place. Row 3 changes the mood. Row 4 goes dark before the reveal. Row 5 plays the jingle on the reveal (the bed keeps playing under it). Row 6 changes the bed.

## 12. TRICKS (use these to show what the Studio has no word for)
- Holding something small: `bun@left hold:letter`. Carrying something big: `bun@left lift:crate`. Put it down: `bun drop`. (Old trick `prop:letter@left^30*0.6` does not follow moves: use hold: instead.)
- A thought, memory or wish: a prop above the head: `prop:coin@left^400`, then `prop:coin vanish`.
- "He gave it to her": `bun drop` (it falls at his feet), then `prop:gift vanish`, and the other one `rat hold:gift`.
- Time passes: `trans:fade, set:room:night`.
- A flashback or a dream: `trans:iris, set:plain-color:sunset`, and later `trans:iris, set:...` back.
- Sleeping: `fx:zzz@left, cat neutral`.
- A crowd cheering: one character `cheer`, plus fx:confetti and sfx:tada.
- Something appears by magic: `fx:smoke-puff@right, prop:chest@right +0.3 pop`.
- A hit that lands hard: `bgm:dread` or `bgm:tense` in the row before, then `jingle:reveal` or `cam:punch` in the next row.

## 13. THE STUDIO CANNOT DO THESE (today)
Turn around or show a side or back view. Sit, lie down, sleep in a bed. Throw or push things (holding is possible: hold: and lift:, section 9). Touch or hug. A crowd. More than 3 characters side by side. Humans. Vehicles. New places or new objects. New clothes. Text on screen except captions, sign, price-tag and number boards. Speech bubbles. Split screen. Songs with singing or words. Music that is not in the lists of section 11.
If the story needs one of these, use a trick, and ASK for it (section 14).

## 14. HOW TO ASK FOR SOMETHING NEW
A builder (another AI that writes the Studio's code) can add ALMOST ANYTHING: places, objects, clothes, animals, character options, faces, moves, abilities, effects, transitions, camera moves, sounds, music, text styles, new script words.
So do not shrink the story. Ask. The builder knows NOTHING about your story and must not learn it. So a card never has names, plot, episode numbers or the word "because".
Card form, exactly:
REQUEST R-001
TYPE: [place | prop | attire | animal | character-option | face | move | ability | effect | transition | camera | sound | music | other]
ID: [new word, small letters and hyphens, plain: lantern, sit-down, night-train]
NEED: [MUST = the moment cannot be understood without it | WANT = it would look much better]
LOOKS: [what the viewer sees: shapes, colors with #rrggbb, size compared with a character. At most 50 words]
MOVES: [how it moves and for how long, or NONE]
I WOULD WRITE: [one example direction using it, for example `cat@left sit-down`]
UNTIL THEN: [the stand-in using ONLY words from this manual]
Ask once for each thing, even if the story needs it many times. Number cards R-001, R-002 and so on.
HOW TO WRITE A GOOD CARD (the builder cannot ask you questions, so the card must be complete):
- ID: plain and generic, small letters and hyphens. Good: lantern, sit-down, night-market, shiver. Bad: a story name, or an id that names its use in the story.
- LOOKS, for any type: shapes, colors as #rrggbb, size compared with a character (a character is about 400 pixels tall, a prop about half of that). Flat cartoon style: flat colors, no outlines.
- place: what is in the upper half (sky, far shapes, things), the ground color, and which moods you need (day, sunset, night). The lower part of the screen stays plain, because captions sit there.
- prop: shapes, colors, size, and the text or numbers it shows, if any.
- attire: the body spot (head, eyes, face, neck, top, bottom, feet, hands, back, waist), the look, and that it must fit every animal.
- animal: body shape, ears, tail, default colors, default clothes. It must be able to show all 9 faces.
- character-option: the key and its values (for example `horns: small curved antlers`) and what each value looks like.
- face: what the eyes, brows and mouth do.
- move: what the body does, in order, and how long. Name the face it should bring, if any.
- ability: what the viewer sees, which parts of the character or prop move, how it starts and stops. An ability changes the Studio's engine itself.
- effect: where (whole screen or one place), shapes and colors, how long it lasts.
- camera and transition: what the frame does or what covers the screen, how long, and whether it stays or goes back.
- sound: say it in plain words (for example: two short rising beeps, then a soft pop) and how long.
- music: ID = a plain mood word (lullaby, chase). LOOKS = the mood, the tempo (slow, medium or fast), the instruments in plain words (soft bells, low hum), the length in seconds, and bed (loops) or jingle (plays once). Never ask for a song with words or for the name of a real song.

## 15. A FULL EXAMPLE THAT RUNS (made-up world; copy the METHOD, never the names or the story)
Create box:
```
CHARACTER mouse-1 = mouse body:#c99a72 outfit-color:#3f8fe8 size:small glasses:black
CHARACTER pig-1 = pig body:#b4b0c4 hat:red
```
Script:
```
Dot found a letter that was not there yesterday. // set:room, mouse-1@left shocked enter-bounce, prop:letter@right pop, sfx:ding
Dot knew every single thing in her house. // mouse-1 smug nod, cam:push-in
This one was new, and it had her name on it. // cam:reset, mouse-1 thinking, prop:question-mark@left^400 pop
Her paws shook as she picked it up. // prop:question-mark vanish, prop:letter vanish, prop:letter@left^30*0.6, mouse-1 scared, sfx:heartbeat
Inside was a small key that seemed to glow. // prop:letter vanish, prop:key@right pop spin, fx:sparkle@right, mouse-1 shocked +2 hop
Her neighbor Bo burst in and grabbed for it. // prop:key vanish, pig-1@right angry enter-slide-right, cam:shake
Bo said the key was his, and he wanted it now. // pig-1 angry talk, mouse-1 scared, sfx:wrong
Dot shook her head and hid behind her best lie. // mouse-1 smug shake-head, pig-1 thinking
That night, she heard the lock turn by itself. // trans:fade, set:room:night, pig-1 exit-slide-right, mouse-1 scared, prop:door@far-right pop, sfx:creak
Something on the other side knocked three times. // mouse-1 shocked, prop:door shake, sfx:knock, cam:punch
```
##### END OF STUDIO MANUAL #####

## NEW THINGS (builders add here; these words exist too)
(Builders: add ONE line per new thing, exactly in this form, and delete the line "(nothing yet)": `TYPE | word to write | what the viewer sees or hears, max 20 words | example: one direction using it`)
prop | note-page | Cream folded paper page, six ruled lines, a thick red bar, a nail hole; sways gently. | example: prop:note-page@far-right float
prop | red-total | A thick brush-painted red number that paints itself left to right, then drips. #TEXT, up to 3 characters. | example: prop:red-total@far-right#2
prop | paint-pot | Dented tin pot full of red paint with smears down the side; a drip runs every 2 seconds. | example: prop:paint-pot@far-right float
prop | brush | Wooden brush hovering tip down, its fat pointed tip loaded with red. | example: prop:brush@far-left spin
prop | nail | One iron nail with a flat round head and a slightly bent point. | example: prop:nail@far-right
prop | hammer | Small iron hammer held end up; it swings down twice after it appears. | example: prop:hammer@left bounce
prop | year-card | Small cream card with a heavy four-digit number (#TEXT); holds 2 seconds, then fades out. | example: prop:year-card@far-left^400#2012
prop | blue-door | Small blue plank door with iron hinges, a brass hook and three chalk marks. | example: prop:blue-door@far-right
prop | rubber-stamp | Wooden stamp with a red inked face and one short word (#TEXT, default PAID). | example: prop:rubber-stamp@right^400
prop | ladder | Tall wooden step ladder with six rungs, leaning slightly, dark foot caps. | example: prop:ladder@far-left
prop | roster-board | Dark board on a post with chalk names in two columns, tally marks, one name struck out. | example: prop:roster-board@far-right
prop | bucket | Dented tin bucket with thick mud over the rim and down the side; use tilt to pour. | example: prop:bucket@far-left tilt
prop | purse | Fat brown cloth purse with a gathered neck and a drawstring. | example: prop:purse@far-right fall
prop | coin-tin | Small dented open tin with three gold coins at the bottom. | example: prop:coin-tin@left^30*0.6 shake
prop | shift-bell | Small dark iron bell on a beam with a pull rope; ring makes it swing and chime. | example: prop:shift-bell@far-right^400 ring
prop | iron-bracket | Bare iron angle bracket on the wall with a pale dust ring around it and nothing on it. | example: prop:iron-bracket@far-right
prop | pen | Short dark pen with a silver nib, point down; wobbles when it appears. | example: prop:pen@left^30*0.6
prop | slip | Small torn cream paper slip with two ruled lines and one red figure (#TEXT); flutters when it appears. | example: prop:slip@left^200
prop | carrot | Orange carrot with three green tops and two ridge lines. | example: prop:carrot@far-right float
prop-word | ring | The prop swings and chimes like a bell, then slows to still over 2 seconds. | example: prop:shift-bell@far-right^400 ring
prop-word | tilt | The prop tips forward as if pouring, then rights itself. | example: prop:bucket@far-left tilt
prop-word | jab | The prop pokes forward and back once, quickly. | example: prop:brush@left^400 jab
prop-word | drive | The prop is knocked in with two knocks, ends a little lower (use on nail). | example: prop:nail@far-right^400 drive
prop-word | pull | The prop slides up and out in 0.4 seconds and stays out (use on nail). | example: prop:nail@far-right^400 pull
prop-word | press | The prop drops, presses, and lifts again, 0.5 seconds (use on rubber-stamp). | example: prop:rubber-stamp@right^400 press
prop-word | swing | The prop swings on its top hinges for half a second, then hangs still (use on blue-door). | example: prop:blue-door@far-right swing
prop-word | slosh | The prop sloshes side to side for 0.3 seconds (use on paint-pot, bucket). | example: prop:paint-pot@far-right slosh
prop-word | tip-over | The prop tips onto its side in 0.4 seconds and stays tipped; coins clink (use on coin-tin). | example: prop:coin-tin@left^30*0.6 tip-over
prop-word | roll | The prop rolls over once and ends a bit to the right (use on carrot). | example: prop:carrot@center roll
prop-word | wobble | One small wobble, like a heavy thing settling (use on purse, any prop). | example: prop:purse@far-right wobble
place | burrow-door | Earth bank with a low arch, blue plank door with one nail, mud step, carrot crate. Moods day, dusk, night. | example: set:burrow-door:dusk
place | stepping-stones | Wide flat stream with five grey stones crossing it, reeds on both banks, dark hedge far away. Moods day, dusk, night. | example: set:stepping-stones:dusk
place | the-board | Big cork sheet nailed to a warren wall under one warm hanging lamp. Moods night, dawn. | example: set:the-board:dawn
place | mill-floor | Long dim grey shed with two running belts, three lamps, a roster board and drifting flour dust. Night only. | example: set:mill-floor:night
place | the-counter | Thick plank counter with a dented red tin and brush on it, a small stool behind, shelves of tins. Day only. | example: set:the-counter:day
place | mill-wall-of-doors | Long grey mill wall covered in small blue doors, each hung on one red nail, one bare nail high up. Sunset only. | example: set:mill-wall-of-doors:sunset
place | flooded-tunnel | Low stone arch over black-green water with floating carrots and a bright ripple line drifting sideways. Moods dark, morning. | example: set:flooded-tunnel:morning
place | the-shop | Grey slatted roller shutter over a window, a counter lip with a red coin slot, bare plank wall. Dawn only. | example: set:the-shop:dawn
place | mill-gate | Tall iron gate with vertical bars, a small gate hut, a chalk board, a long lane running away. Moods dawn, morning. | example: set:mill-gate:dawn
place | burrow-row | Four low doorways in a long earthen bank, a note on a nail over each, cold stoves outside. Evening only. | example: set:burrow-row:evening
attire | apron | Square bib apron from chest to knees, two shoulder straps, small front pocket; any color name or #rrggbb. | example: pig+apron:#2E5FA3@left
attire | shawl | Thick folded cloth band across the shoulders with a short fringe at the front; any color name or #rrggbb. | example: sheep+shawl:#8A8A82@right
attire | flat-cap | Soft round flat-topped cap with a short stiff brim, sits low over the brow; any color name or #rrggbb. | example: rat+flat-cap:#4A4237@right
character-option | patches | In a CHARACTER line: patches:#rrggbb adds flat irregular blobs of that color on arms, shoulder, flank and foot, never the face. | example: CHARACTER bun-3 = bun body:#F4EEDC patches:#8A5A2B
ability | sit-down | Character lowers onto a flat bedding block, head at half height, and stays until a move, walk or second sit-down. | example: bun@left sit-down
ability | crowd | Up to 12 small dim bunnies behind everyone: crowd:idle, crowd:cheer, crowd:point@slot; the word crowd alone sends them away. | example: crowd:point@right, fx:confetti
ability | turn-around | Character spins in 0.5 s to show only its back (no face; back of head, ears, clothes, tail) and stays; a second turn-around spins it back to the front. | example: bun@center turn-around
ability | hold | Character lifts a small prop with both arms and presses it to its chest (0.4 s); it travels with the body through walk, hop and sit-down. hold:<prop> starts it (text props: hold:year-card#2012); drop (or bare hold) lowers the arms and the prop falls to the floor at its feet. | example: bun-1@left hold:note-page, bun-1 drop
ability | lift | Character raises a BIG prop overhead with both arms stretched up (0.5 s); it rides above the head and follows walk, hop. lift:<prop> starts it; drop lowers it and it falls about 330 px to the floor, thud. Small things use hold:. | example: bun@left lift:crate, bun drop
prop-word | drop | The prop falls about 150 px to where it stands, one bounce, thud (works on any prop; a held prop uses it when let go). | example: prop:jar@center drop
ability | tap-twice | A short pale paw comes in from the character's side and taps the named prop twice (0.9 s), each tap throwing a ring of thin lines and a knock sound (do not also write sfx:knock). The prop must already be on stage: held by another character or placed with prop:<id>. | example: rat-1@right tap-twice:note-page
