# CATALOG: what exists (generic, story-free)

Checked against the code in S31 (registry.ts, props/index.ts, effects.ts, transitions.ts, cameras.ts, actions.ts, sfx.ts, sfx2.ts, engine/stage.ts). The Studio's "Direction words" box is generated from the code and is the truth for words. After any change here the human reruns `npm run prompts` (P4 pastes this whole file; keep it short).
Not yet seen/heard by the human: new species/palettes, accessories, walking, backgrounds, effects, cameras, transitions, info props, all sounds.

## Characters (any of them works in scene `stage`; `duo` has only bun and rat)
Word: `name`, `name:palette`, `name+accessory[:color]`, `name:palette+acc+acc@slot`. Example `pig:grey+hat:red+glasses@right`.
- `bun` (white, blue overalls), `rat` (lavender, green vest): no palettes.
- `cat` orange black | `pig` brown grey | `fox` grey white | `dog` black white | `bear` polar black | `chick` pink blue | `sheep` grey pink | `frog` teal yellow | `mouse` brown white. No palette word = the default look (it may equal one of the listed palettes).
- Accessories: `hat` `crown` `glasses` `sunglasses` `scarf` `bow-tie` `cape` `backpack`. Colors: red blue green yellow purple pink orange black white gold. One per spot (hat/crown, glasses/sunglasses, scarf/bow-tie, cape/backpack).

## Faces
neutral happy laughing sad shocked angry smug scared thinking. `talk` = mouth moves (follows the voice clip's loudness if the row has one, else a fixed flap).

## Moves (after a character name in the Direction box)
hop jump wave nod shake-head shrug cheer panic spin fall-over enter-bounce enter-slide-left enter-slide-right exit-slide-left exit-slide-right
`walk:<slot>` `run:<slot>` `sneak:<slot>`: the character walks to the slot (front view), stays there, next move starts on arrival. It walks THROUGH others. Example `cat walk:right wave`.
NOT built: hold/give/toss/drop/show/point (T3), turn/peek/back view (T10), crowd (T11), `@word` timing (T16).

## Positions
`far-left` 240, `left` 320, `center` 490, `right` 660, `far-right` 740. No `-air` slots: lift with `^<pixels>` (`prop:balloon@center^300`). Characters closer than 200 px overlap and warn: two = `@left`+`@right`; three = `@far-left` `@center` `@far-right`.

## Props (`prop:<id>@slot`, options `^200` lift, `*1.5` size, `#text`; then `pop bounce spin shake float fall vanish`)
26: coin coin-stack coin-pile sack price-tag jar crate box chest bag gift arrow-up arrow-down question-mark exclamation-mark heart lightbulb sign letter key hat balloon cake clock flag door. `sign` and `price-tag` take a label.
Info-graphics (7, numbers in `#`): `counter` (`#0>250`), `bar-chart` (`#3/5/2/8`), `gauge` (`#20>85`), `meter` (`#10>90`), `stack` (`#0>6`), `arrow-right`, `arrow-left`.

## Backgrounds (`set:<id>` or `set:<id>:day|sunset|night`)
meadow hilltop plain-color town-street shop-interior room market cave (each has all 3 moods; cave looks the same in all). Review scene `bg-sheet`.

## Camera, effects, transitions
- `cam:` push-in pull-out pan-left pan-right follow:<character> reset shake punch
- `trans:` fade wipe-left wipe-right slide iris pop-circle curtain (with `set:` on the same row the background swaps at the middle)
- `fx:<id>[@slot]` (20): confetti sparkle coin-rain dust-puff impact-lines speed-lines hearts stars smoke-puff shockwave-ring flash vignette rain snow bubbles zzz exclamation-pop question-pop fireworks spotlight. Option `*1.5` size. Screen-wide: confetti coin-rain speed-lines flash vignette rain snow fireworks. `vignette` has a hard edge.
- `+seconds` delays a word.

## Sounds (`sfx:name`; moves add their own sounds; `silent` mutes them)
63 total. Kit 1 (22): pop boing coin whoosh swoosh thud sparkle ding sad click step grab poof kaching tada wrong scratch drumroll heartbeat rise fall splash.
Kit 2 (41): slide-up slide-down squeak honk rimshot fail win bonk splat smack crash slam knock creak tick tock alarm camera-click zip blip laser power-up power-down typing notify bubble drip gulp pop-high pop-low pop-double magic-up magic-down bell step-soft step-hard step-grass whoosh-low whoosh-fast whoosh-up whoosh-down.
Beds: `ambience:rain` `ambience:wind` `ambience:crickets` `ambience:birds`, `:60` = percent loudness, `ambience:off` stops. A bed runs until the next ambience word.

## Aliases
(none yet. When a card is SKIPPED-EXISTS, list it here as `new-name = existing-name`.)

## Scenes in the Studio
`stage` (first; script-driven, any character), `duo` (bun and rat), `sound-sheet`, `cast-sheet`, `cast-motion`, `demo`, `prop-sheet`, `bg-sheet`, `cast-species`, `cast-palettes`, `cast-accessories`.
