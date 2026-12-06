# CATALOG: what exists (generic, story-free)

Updated: session 13. BUILT = in `src/library` or `src/engine`. PLANNED = a task in docs/TASKS.md will build it.
The Studio's "Direction words" box is generated from the code and is the truth for words; this file is the human-friendly list. Builders: when you finish something, move it to BUILT here.

## Characters
BUILT: `bun` (white bunny, blue overalls), `rat` (lavender rat, green vest). One rig (`library/characters/critter.ts`).
BUILT (T6, S13, rendered and looked at, NOT yet seen in the real Studio; CANNOT be used in script rows yet, `duo` only has bun and rat, see TASKS "T6 notes"): `cat` (orange, black variants), `pig` (brown, grey), `fox` (grey, white), `dog` (black, white), `bear` (polar, black), `chick` (pink, blue), `sheep` (grey, pink). Variants are `make({ palette })`; list in each CharacterDef's `palettes`. Helpers: `characters/kit.ts`. Review scenes: `cast-species`, `cast-palettes`.
PLANNED (T6 rest): frog, mouse, accessories (hat glasses scarf bow-tie crown cape backpack).

## Faces (all characters)
BUILT: neutral happy laughing sad shocked angry smug scared thinking. Plus `talk` (mouth flaps).

## Moves (typed in a script row's Direction box after a character name)
BUILT: hop jump wave nod shake-head shrug cheer panic spin fall-over enter-bounce enter-slide-left enter-slide-right exit-slide-left exit-slide-right
PLANNED: walk:<slot> run:<slot> sneak:<slot> (T2) | hold:<prop> give:<char> toss:<char> drop show point:<slot> (T3) | turn:left|right|front|back peek:<slot> (T10)

## Sounds (`sfx:name`, plus automatic move sounds; `silent` mutes them)
BUILT (22): pop boing coin whoosh swoosh thud sparkle ding sad click step grab poof kaching tada wrong scratch drumroll heartbeat rise fall splash
PLANNED (T14): 40 more + ambience beds (rain wind crickets birds).

## Positions
`far-left` `left` `center` `right` `far-right`; add `-air` for floating things (`center-air`).

## Props
BUILT (26, `PROP_KIT` in `library/props/index.ts`; words written by T0, NOT yet looked at on screen): coin coin-stack coin-pile sack price-tag jar crate box chest bag gift arrow-up arrow-down question-mark exclamation-mark heart lightbulb sign letter key hat balloon cake clock flag door. Words: `prop:jar@center` (appear; options `^200` lift, `*1.5` size, `#SALE_50` text), then `pop bounce spin shake float fall vanish` (`library/propmotions.ts`). `sign` and `price-tag` take a `label`. PLANNED (T12): counter bar-chart gauge meter stack.

## Backgrounds
BUILT (T5, stills checked, `library/backgrounds/`, 8 backgrounds x 3 moods, shared parts in `backgrounds/kit.ts`): `meadow` `hilltop` `plain-color` `town-street` `shop-interior` `room` `market` `cave`. Words: `set:<id>` and `set:<id>:day|sunset|night` (e.g. `set:town-street:night`). Review scene: `bg-sheet` (all 22 in one picture). Gentle ambient motion (clouds, stars, flags). Lower 45% kept quiet. Cave has almost no day/night difference (it is indoors).

## Camera, effects, transitions
BUILT: engine has `Camera` and `shake`. Words (T0 wiring, human-confirmed): `fx:<id>[@slot]`, `trans:<name>`, `cam:<move>[:arg]`, `+seconds`; registries in `library/registry.ts`.
BUILT (T8, stills checked): `cam:` push-in pull-out pan-left pan-right follow:<character> reset shake punch (`library/cameras.ts`). BUILT (T9, stills checked): `trans:` fade wipe-left wipe-right slide iris pop-circle curtain (`library/transitions.ts`). BUILT (T7, stills checked, `library/effects.ts`): `fx:` confetti sparkle coin-rain dust-puff impact-lines speed-lines hearts stars smoke-puff shockwave-ring flash vignette rain snow bubbles zzz exclamation-pop question-pop fireworks spotlight.
PLANNED: crowd extras (T11).

## Scenes in the Studio
`duo` (script-driven, bun and rat on the meadow), `cast-sheet`, `cast-motion`, `demo`, `prop-sheet` (every prop), `bg-sheet` (every background, every mood), `cast-species` (every character, every face), `cast-palettes` (every color variant).
