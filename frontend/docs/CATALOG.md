# CATALOG: what exists (generic, story-free)

Updated: session 29 (checked against registry.ts, props/index.ts, engine/stage.ts, scenes/stage.ts). BUILT = in `src/library` or `src/engine`. PLANNED = a task in docs/TASKS.md will build it.
The Studio's "Direction words" box is generated from the code and is the truth for words; this file is the human-friendly list. Builders: when you finish something, move it to BUILT here.

## Characters
BUILT: `bun` (white bunny, blue overalls), `rat` (lavender rat, green vest). One rig (`library/characters/critter.ts`).
BUILT (T6, S13, rendered and looked at, NOT yet seen in the real Studio; usable in script rows of scene `stage` (not in `duo`, which only has bun and rat)): `cat` (orange, black variants), `pig` (brown, grey), `fox` (grey, white), `dog` (black, white), `bear` (polar, black), `chick` (pink, blue), `sheep` (grey, pink). Variants are `make({ palette })`; list in each CharacterDef's `palettes`. Helpers: `characters/kit.ts`. Review scenes: `cast-species`, `cast-palettes`.
BUILT (T6, S15, faces and palettes looked at): `frog` (green, teal, yellow), `mouse` (grey, brown, white). Both work in `stage` script rows (`frog:teal@right`, `mouse`).
BUILT (S21: typechecked and rendered in a clone, they look right; the human has not yet seen them in the real Studio): accessories `hat` `crown` `glasses` `sunglasses` `scarf` `bow-tie` `cape` `backpack`, 10 colors (`red blue green yellow purple pink orange black white gold`). Words in `stage`: `pig+hat`, `pig+hat:red`, `pig:grey+crown+glasses@right` (name, :palette, +accessory[:color], @slot). One thing per spot (hat/crown, glasses/sunglasses, scarf/bow-tie, cape/backpack). Code: `library/accessories.ts`, `library/dress.ts`.

## Faces (all characters)
BUILT: neutral happy laughing sad shocked angry smug scared thinking. Plus `talk` (mouth moves; when the row has a voice clip the mouth follows the clip's loudness (T13, S16 checked with a synthetic clip), otherwise a fixed flap).

## Moves (typed in a script row's Direction box after a character name)
BUILT: hop jump wave nod shake-head shrug cheer panic spin fall-over enter-bounce enter-slide-left enter-slide-right exit-slide-left exit-slide-right
BUILT (S26, T2, rendered and looked at, not yet seen in the real Studio): `walk:<slot>` `run:<slot>` `sneak:<slot>` (slot = far-left left center right far-right). The character waddles to that slot (front view), STAYS there, and its next move starts when it arrives. Example: `cat walk:right wave`. It walks through others, not around them.
PLANNED: hold:<prop> give:<char> toss:<char> drop show point:<slot> (T3) | turn:left|right|front|back peek:<slot> (T10)

## Sounds (`sfx:name`, plus automatic move sounds; `silent` mutes them)
BUILT (22): pop boing coin whoosh swoosh thud sparkle ding sad click step grab poof kaching tada wrong scratch drumroll heartbeat rise fall splash
BUILT (T14, 41 more, wired by S15, NOT heard by anyone yet): slide-up slide-down squeak honk rimshot fail win bonk splat smack crash slam knock creak tick tock alarm camera-click zip blip laser power-up power-down typing notify bubble drip gulp pop-high pop-low pop-double magic-up magic-down bell step-soft step-hard step-grass whoosh-low whoosh-fast whoosh-up whoosh-down. Review scene: `sound-sheet`.
BUILT (T14, NOT heard yet) ambience beds: `ambience:rain` `ambience:wind` `ambience:crickets` `ambience:birds`, optional `:60` = percent loudness, `ambience:off` stops. A bed runs until the next ambience word.

## Positions
`far-left` (x 240) `left` (320) `center` (490) `right` (660) `far-right` (740). There are NO `-air` slots: lift a prop with `^<pixels>` (`prop:balloon@center^300`). Characters closer than 200 px overlap and give a warning: two characters = `@left` + `@right`; three = `@far-left` `@center` `@far-right`.

## Props
BUILT (26, `PROP_KIT` in `library/props/index.ts`; words written by T0, NOT yet looked at on screen): coin coin-stack coin-pile sack price-tag jar crate box chest bag gift arrow-up arrow-down question-mark exclamation-mark heart lightbulb sign letter key hat balloon cake clock flag door. Words: `prop:jar@center` (appear; options `^200` lift, `*1.5` size, `#SALE_50` text), then `pop bounce spin shake float fall vanish` (`library/propmotions.ts`). `sign` and `price-tag` take a `label`.

BUILT (T12, S17, stills looked at, NOT yet seen in the real Studio; numbers in the label, see the Studio help): `counter` (`#0>250`), `bar-chart` (`#3/5/2/8`), `gauge` (`#20>85`), `meter` (`#10>90`), `stack` (`#0>6`), `arrow-right`, `arrow-left`.

## Backgrounds
BUILT (T5, stills checked, `library/backgrounds/`, 8 backgrounds x 3 moods, shared parts in `backgrounds/kit.ts`): `meadow` `hilltop` `plain-color` `town-street` `shop-interior` `room` `market` `cave`. Words: `set:<id>` and `set:<id>:day|sunset|night` (e.g. `set:town-street:night`). Review scene: `bg-sheet` (all 22 in one picture). Gentle ambient motion (clouds, stars, flags). Lower 45% kept quiet. Cave has almost no day/night difference (it is indoors).

## Camera, effects, transitions
BUILT: engine has `Camera` and `shake`. Words (T0 wiring, human-confirmed): `fx:<id>[@slot]`, `trans:<name>`, `cam:<move>[:arg]`, `+seconds`; registries in `library/registry.ts`.
BUILT (T8, stills checked): `cam:` push-in pull-out pan-left pan-right follow:<character> reset shake punch (`library/cameras.ts`). BUILT (T9, stills checked): `trans:` fade wipe-left wipe-right slide iris pop-circle curtain (`library/transitions.ts`). BUILT (T7, stills checked, `library/effects.ts`): `fx:` confetti sparkle coin-rain dust-puff impact-lines speed-lines hearts stars smoke-puff shockwave-ring flash vignette rain snow bubbles zzz exclamation-pop question-pop fireworks spotlight.
PLANNED: crowd extras (T11).

## Aliases
(none yet. When a card is SKIPPED-EXISTS, list it here as `new-name = existing-name`.)

## Scenes in the Studio
`stage` (script-driven, ANY character named in a script row: `pig`, `fox:white@right`; first in the list), `duo` (script-driven, bun and rat on the meadow), `sound-sheet` (plays every new sound and bed, turn sound on), `cast-sheet`, `cast-motion`, `demo`, `prop-sheet` (every prop), `bg-sheet` (every background, every mood), `cast-species` (every character, every face), `cast-palettes` (every color variant), `cast-accessories` (every accessory on every character, 2 s per accessory).
