# CATALOG: what exists

Checked against the code in S31 (registry.ts, props/index.ts, effects.ts, transitions.ts, cameras.ts, actions.ts, sfx.ts, sfx2.ts, engine/stage.ts). The Studio's "Direction words" box is generated from the code and is the truth for words. Keep this file short.
Not yet seen/heard by the human: new species/palettes, accessories, walking, backgrounds, effects, cameras, transitions, info props, all sounds.

## Characters (any of them works in scene `stage`; `duo` has only bun and rat)
Word: `name`, `name:palette`, `name+accessory[:color]`, `name:palette+acc+acc@slot`. Example `pig:grey+hat:red+glasses@right`.
- `bun` (white, blue overalls), `rat` (lavender, green vest): no palettes.
- `cat` orange black | `pig` brown grey | `fox` grey white | `dog` black white | `bear` polar black | `chick` pink blue | `sheep` grey pink | `frog` teal yellow | `mouse` brown white. No palette word = the default look (it may equal one of the listed palettes).
- Accessories: `hat` `crown` `glasses` `sunglasses` `scarf` `bow-tie` `cape` `backpack` `apron` `shawl` `flat-cap`. Colors: red blue green yellow purple pink orange black white gold, or #rrggbb (`pig+apron:#2E5FA3@left`). One per spot (hat/crown/flat-cap, glasses/sunglasses, scarf/bow-tie/shawl, cape/backpack; apron has its own spot, the torso).

## Faces
neutral happy laughing sad shocked angry smug scared thinking. `talk` = mouth moves (follows the voice clip's loudness if the row has one, else a fixed flap).

## Moves (after a character name in the Direction box)
hop jump wave nod shake-head shrug cheer panic spin fall-over enter-bounce enter-slide-left enter-slide-right exit-slide-left exit-slide-right
`walk:<slot>` `run:<slot>` `sneak:<slot>`: the character walks to the slot (front view), stays there, next move starts on arrival. It walks THROUGH others. Example `cat walk:right wave`.
`sit-down` (R-004, S61): the character lowers in 0.5 s onto a flat bedding block (#D9C9A8), head at about half height, feet forward, and STAYS. A second `sit-down`, any move or a walk stands it up first (0.5 s). Faces and talk work while sitting. Example `bun@left sit-down`. Rig: `CharState.sit` 0..1 in critter.ts; plan in director.ts (`Plan.sits`).
`turn-around` (R-005, S63): the character spins on the spot in 0.5 s to its back and STAYS: no face (eyes, brows, mouth, cheeks, nose, whiskers, teeth hidden), the back of the head, the ears without their inside color, a plain back panel in the outfit's main color with a seam, and the tail low in the middle in front. A second `turn-around` spins it back to the front (0.5 s). Works on all 11 species and made characters. Hats and head things stay; glasses, the apron bib and the belly are hidden from behind. Example `bun@center turn-around`. Rig: `CharState.back` 0..1 in critter.ts (the body squeezes flat at 0.5, the faces swap there); plan in director.ts (`Plan.turns`).
`hold:<prop>` and `drop` (R-001, S64): the character lifts any prop with both arms and presses it flat to its chest (0.4 s; arms swing in over the prop's sides, the prop pops in with them). The prop is inside the character (`Character.holdSlot`, under the arms), so it follows every hop, walk, run, sit-down and squash by itself, and is hidden in the back view. `drop` (or bare `hold`) lowers the arms in 0.4 s and the prop falls to the floor at the character's feet (prop word `drop`, 150 px, one bounce, thud); from then on it is a normal prop. A second `hold:<other>` drops the first one. Text props work: `hold:year-card#2012`. Looked at only with small props (note-page, paint-pot, year-card, slip, carrot, red-total); big ones (ladder, blue-door, roster-board) are NOT tested and will probably hang off the body. Example `bun@left hold:note-page`, later `bun drop`. Rig: `CharState.hold` 0..1 in critter.ts; plan in director.ts (`Plan.holds`; HOLD_SCALE, HOLD_LIFT, HOLD_TIME at the top).
`tap-twice:<prop>` (R-002, S65): a short pale paw (#E8DCC8) comes in from the character's side toward the named prop and taps it twice (taps at 0.15 s and 0.45 s, paw withdraws by 0.9 s, 0.95 s in all); each tap throws a ring of 10 thin #F4EEDC lines from the touch point, fading over 0.4 s, and plays a `knock` automatically (so do NOT also write `sfx:knock`, or it knocks three times; `silent` mutes it). The prop must already exist: held by ANOTHER character (`hold:<prop>`; if the hold is on the same line the tap waits until the prop is up) or a stage prop (`prop:<id>`, its position at that moment, floats included). Otherwise a plain warning. The paw stretches across the gap, so it is long for far targets. Cream lines stay faint against light backgrounds and light bodies (looked at on a day and a night background; better, never strong). The tapped prop does not react (no wobble). Example `rat-1@right tap-twice:note-page`. Code: src/library/tap.ts + director.ts (`tapRuns`).
`crowd:idle` (or `crowd:6` for six, max 12) (R-003, S62): small dim bunnies (grey, tan, brown) in two loose rows behind the characters; sway and ear twitch. `crowd:cheer` = all bounce once with arms up (0.8 s). `crowd:point@right` = every arm aims at that slot and stays aimed. `crowd` alone = they vanish in 0.5 s. Not characters: about 22 shapes each, built only when a script says `crowd`. Code: src/library/crowd.ts + director.ts. Example `crowd:point@right, fx:confetti`.
NOT built: give/toss/show/point (T3), peek (T10), `@word` timing (T16).

## Positions
`far-left` 240, `left` 320, `center` 490, `right` 660, `far-right` 740. No `-air` slots: lift with `^<pixels>` (`prop:balloon@center^300`). Characters closer than 200 px overlap and warn: two = `@left`+`@right`; three = `@far-left` `@center` `@far-right`.

## Props (`prop:<id>@slot`, options `^200` lift, `*1.5` size, `#text`; then `pop bounce spin shake float fall vanish`)
26: coin coin-stack coin-pile sack price-tag jar crate box chest bag gift arrow-up arrow-down question-mark exclamation-mark heart lightbulb sign letter key hat balloon cake clock flag door. `sign` and `price-tag` take a label.
Info-graphics (7, numbers in `#`): `counter` (`#0>250`), `bar-chart` (`#3/5/2/8`), `gauge` (`#20>85`), `meter` (`#10>90`), `stack` (`#0>6`), `arrow-right`, `arrow-left`.

RQ props (S55, 19; looked at in stills; file props/paperwork.ts and props/yard.ts): note-page red-total paint-pot brush nail hammer year-card blue-door rubber-stamp ladder roster-board bucket purse coin-tin shift-bell iron-bracket pen slip carrot. Text props: `red-total#2` (3 chars) `year-card#2012` (4) `rubber-stamp#PAID` `slip#40`. Self-moving: red-total paints then drips, year-card fades out after 2 s, paint-pot drips, hammer swings twice, pen and slip wobble when they appear, note-page sways. New prop words: `ring` `tilt` `jab` (propmotions.ts). Round 3 prop words: `drive` `pull` (nail), `press` (rubber-stamp), `swing` (blue-door), `slosh` (paint-pot, bucket), `tip-over` (coin-tin), `roll` (carrot), `wobble` (purse, any). Round 6 prop word: `drop` (any prop falls 150 px and bounces once, 0.5 s). NOT wired (card says it, no way yet): the stamp's wet red mark, coins spilling out of the tin, the carrot drifting sideways while floating.

## Backgrounds (`set:<id>` or `set:<id>:day|sunset|night`; the places below also take dawn morning dusk evening dark, only the moods listed)
meadow hilltop plain-color town-street shop-interior room market cave (each has all 3 moods; cave looks the same in all). Review scene `bg-sheet`.
Places (request book RQ): burrow-door [day dusk night], stepping-stones [day dusk night], the-board [night dawn; default night], mill-floor [night only], the-counter [day only]. A place asked for a mood it lacks warns and uses its first mood. Code: backgrounds/place-kit.ts + one file each.
More places (round 2): mill-wall-of-doors [sunset only], flooded-tunnel [dark morning; default dark; ripple line drifts, carrots bob], the-shop [dawn only], mill-gate [dawn morning], burrow-row [evening only].

## Camera, effects, transitions
- `cam:` push-in pull-out pan-left pan-right follow:<character> reset shake punch
- `trans:` fade wipe-left wipe-right slide iris pop-circle curtain (with `set:` on the same row the background swaps at the middle)
- `fx:<id>[@slot]` (20): confetti sparkle coin-rain dust-puff impact-lines speed-lines hearts stars smoke-puff shockwave-ring flash vignette rain snow bubbles zzz exclamation-pop question-pop fireworks spotlight. Option `*1.5` size. Screen-wide: confetti coin-rain speed-lines flash vignette rain snow fireworks. `vignette` has a hard edge.
- `+seconds` delays a word.

## Sounds (`sfx:name`; moves add their own sounds; `silent` mutes them)
63 total. Kit 1 (22): pop boing coin whoosh swoosh thud sparkle ding sad click step grab poof kaching tada wrong scratch drumroll heartbeat rise fall splash.
Kit 2 (41): slide-up slide-down squeak honk rimshot fail win bonk splat smack crash slam knock creak tick tock alarm camera-click zip blip laser power-up power-down typing notify bubble drip gulp pop-high pop-low pop-double magic-up magic-down bell step-soft step-hard step-grass whoosh-low whoosh-fast whoosh-up whoosh-down.
Beds: `ambience:rain` `ambience:wind` `ambience:crickets` `ambience:birds`, `:60` = percent loudness, `ambience:off` stops. A bed runs until the next ambience word.

## Music (`bgm:<name>` a looping bed, `jingle:<name>` a short sting; code: src/engine/audio/music.ts; style numbers: docs/MUSIC_STYLE.md; scene `music-sheet` plays all)
Beds (8, each a loop of 16 to 19 s, C major or C minor, 100 to 117 bpm): `cozy` `curious` `hopeful` `bright` `sneaky` `tense` `sad` `dread`. `bgm:cozy:60` = 60 percent loud. `bgm:off` fades out (1 s). A new bed cross-fades (1 s). The SAME bed again only changes the loudness (the loop does not restart). It stays until `bgm:off` or another bed.
Jingles (8, 1.9 to 4 s): `win` `fail` `reveal` `twist` `question` `sneak` `sad` `cozy`. Plays once. `jingle:win:50` = 50 percent. The bed goes down about 7 dB under it.
Beds go down about 8 dB under the voice. Loudness: the Studio's "Music volume" slider sets the beds (and an uploaded music file); "Effects volume" sets the jingles. A name works only in its own list (`bgm:win` and `jingle:dread` do not exist: the Studio warns).
Add a bed: one entry in `BEDS` in music.ts (chords per bar, a few 16-character patterns); a jingle: one entry in `JINGLES`; the name is then in the Studio's "Direction words" automatically. Also add the name and one plain line to story-prompts/v4/STUDIO.md (Claude C's area).

## Aliases
(none yet; RQ step 0 found no alias: none of the 19 prop ids existed. `door` stays; `blue-door` is a separate prop.)

## Created characters (Studio panel "Create characters (paste text)"; code: src/library/create/ (index.ts routes lines, character.ts, shared.ts); spec: docs/CREATOR.md, CREATOR_V2.md)
The panel has a "Create words" box (with a Copy all button, to paste the list into an outside chat): the list of lines and words that work, generated from the code (S46, S47).
Paste lines like `CHARACTER pig-1 = pig body:#c98b6b belly:#ffe3ec size:small hat:#aa3322`, press Apply. The made id works at once as a script word in scene `stage` (`pig-1@left happy hop`) and shows in "Direction words". A line taken out of the box takes its character away on the next Apply. The text is saved in the browser (key `create-v1`) and restored on reload.
Works now (S45 verified, C1 added in S52): base = any of the 11 species; colors `body belly inner nose cheeks eyes patches outfit-color` (only #rrggbb, color NAMES are for accessories only); `size` small|normal|big or 0.7 to 1.3; accessories `hat crown glasses sunglasses scarf bow-tie cape backpack apron shawl flat-cap` with a color name or #rrggbb (one per slot).
C1 words (S52; code: src/library/characters/parts.ts; looked at on bun, rat, mouse with all 9 faces, and on the other 8 species): numbers 0.7 to 1.4, 1 = the species: `head` (`1.1` or `1.1x0.95` = width x height) `eye-size` `eye-gap` `eye-y` `mouth-y` `ear-size` `ear-gap` `tail-size`; `sleepy:0..1` `blush:0..1` `lashes:yes|no`; kits: `ear:` pointed round long floppy folded tiny bunny big-round tall-pointed bat elf tufted one-up-one-down none; `tail:` none short long fluffy curly bushy thin round puff; `teeth:` none buck fang; `whiskers:` none short long (a whiskers word replaces the rat's and mouse's own); `pupil:` dot big small slit star heart; `eye-style:` round oval wide narrow sleepy sparkle dot sharp. A kit word sets where the ear sits (it follows the head size); `ear-gap` widens or narrows it. `ear:bunny` is the same as `long`. If two words of one key are written, the last wins.
Not built yet (give a warning, are skipped): outfit2-color muzzle pattern outfit horns wings tuft belly-size hair horn-color wing-color tail-color tail-tip, and tail lizard fish spiky lightning; PLACE and PROP lines.
Rules: ids `[a-z0-9-]+`; an id cannot be a built-in character or a script word (face, move, prop, accessory, fx, cam, transition, slot); the same id always draws the same picture (seed comes from the id).

## Scenes in the Studio
`stage` (first; script-driven, any character), `duo` (bun and rat), `sound-sheet`, `cast-sheet`, `cast-motion`, `demo`, `prop-sheet`, `bg-sheet`, `cast-species`, `cast-palettes`, `cast-accessories`.
