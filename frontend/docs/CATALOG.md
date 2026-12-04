# CATALOG: what visuals exist

The story AI may ONLY use ids from this file. Missing something? Put it in `requests`.
Status: PLANNED = will be built to match this description. BUILT = exists in `src/library`.
Builders: change PLANNED to BUILT when done, and add anything new you create.

Code exists, awaiting the human's approval (so still PLANNED): `bun`, `rat`, all expressions, `coin`, `meadow-day`. Everything else is PLANNED v1.

## Characters (id: description)
- `bun` PLANNED: white bunny, blue overalls, curious and kind. Bouncy mover.
- `rat` PLANNED: lavender rat, smug schemer. Smooth, sneaky mover.

## Expressions (every character supports all of these)
`neutral` `happy` `sad` `shocked` `angry` `smug` `scared` `thinking` `laughing`

## Character actions (`do`)
In the Studio these are typed as words in a script row's Direction box (see HANDOFF, Session 3). Status:
BUILT (src/library/actions.ts): `hop` `jump` `wave` `nod` `shake-head` `shrug` `cheer` `panic` `spin` `fall-over` `enter-bounce` `enter-slide-left` `enter-slide-right` `exit-slide-left` `exit-slide-right`, and `talk` (director).
NOT BUILT: `walk-to:<slot>` `point:<slot>` `hold:<prop id>` (need slots and props).
Awaiting the human's visual approval, so still listed as planned in the brief spec.
Entrances and exits: `enter-bounce` `enter-slide-left` `enter-slide-right` `exit-slide-left` `exit-slide-right`
Movement: `hop` `jump` `walk-to:<slot>` `spin` `fall-over`
Gestures: `wave` `nod` `shake-head` `shrug` `point:<slot>` `cheer` `panic`
Speaking: `talk` (mouth moves; use while the character is the one speaking)
Items: `hold:<prop id>`

## Slots (positions on stage, left to right)
`far-left` `left` `center` `right` `far-right`
Height: `ground` (default, standing) or `air` (floating, for props and effects)
Write as `left`, `center-air`, `far-right`. Characters stand in the upper action zone, above the caption band.

## Props (id: parameters)
`coin` `coin-stack` `coin-pile` `carrot` `carrot-crate` `shop-stall` `money-printer` `sack`
`price-sign` (param `label`, short text like "1" or "3")
`arrow-up` `arrow-down` `question-mark` `exclamation` `heart`
Prop actions (`do`): `pop` `bounce` `spin` `shake` `float` `fall` `vanish`
Params: `count` (how many, for coin / carrot), `label` (only where stated)

## Backgrounds (`set`)
`meadow-day` `meadow-sunset` `town-street` `shop-interior` `night-sky` `plain-color` (param `color`)

## Camera (`camera.move`)
`static` `push-in` `pull-out` `pan-left` `pan-right` `shake` `zoom-punch`
`amount`: small number, 0.05 subtle, 0.15 strong

## Effects (`fx`)
`sparkle` `confetti` `coin-rain` `dust-puff` `sweat-drops` `dizzy-stars` `impact-lines` `vignette`

## Transitions (`transition`, into this beat)
`cut` `fade` `wipe-left` `pop-circle`

## Custom
If the catalog cannot express a moment, use a `custom` request (see BRIEF_SPEC.md). Costs more, so use rarely.
