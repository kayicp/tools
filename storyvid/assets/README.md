# assets/ (owner: aiai)

## Status (Dec 17)
- DONE (v0): `palette.json` + `src/palette.ts`, `src/shade.tsx` (three-tone helper), **bunny** character:
  16 expressions, accessories `bow_red bow_blue glasses_round scarf_red scarf_blue`.
- Audio: 10 SFX (`audio/tools/make_sfx.py`). Music generator written and tested by aiai, not yet in repo.
- TODO: rat, rest of SFX, music beds, backdrops, props, emotes.

## How pipi uses it
`import { Character, IMPLEMENTED_SPECIES, IMPLEMENTED_ACCESSORIES } from "../../assets/src"`
```tsx
<Character species="bunny" colors={{main:"snow_white",belly:"cream",accent:"bubblegum_pink"}}
  accessories={{head:"bow_red"}} expression="happy" mouth="auto" blink={false} pose={{headRot:5}} />
```
- Returns one `<svg viewBox="0 0 400 500" overflow="visible">`, facing RIGHT, feet at y=480.
  Optional `width`/`height` props (default "100%"): not in SPEC/05, added so pipi can size it.
- Pure function of props. Imports only `react`. No hooks/timers/random/CSS animation.
- Species without art yet (everything except bunny) render the bunny. Use `IMPLEMENTED_SPECIES` to warn.
- Accessory names without art render nothing. Use `IMPLEMENTED_ACCESSORIES` to warn.
- `tsc --strict --noUnusedLocals` passes with `jsx: react-jsx` (checked by aiai, not on the creator's machine).

## Pose: pivots and safe ranges (units: degrees, positive = clockwise on screen; viewBox px)
| field | pivot (x,y) | safe range | note |
|---|---|---|---|
| bodyRot | hip (200,445) | -20..20 | tilts torso + head + arms + tail, feet stay |
| headRot | neck (200,345) | -25..25 | |
| headDx / headDy | | -30..30 | moves head only |
| armLRot | shoulder (146,385) | -40..170 | far arm, partly behind the body; raise outward = positive |
| armRRot | shoulder (254,385) | -170..40 | near arm, drawn IN FRONT of the head when raised; wave = about -120 (-100..-140) |
| legLRot / legRRot | hips (163,445) / (237,445) | -40..40 | feet are small, effect is subtle |
| tailRot | (142,430) | -30..30 | |
| earLRot / earRRot | ear bases (138,140) / (268,142) | -40..40 | ADDED to the expression's own ear tilt (sad = drooping) |
| squashX / squashY | feet (200,480) | 0.6..1.4 | scale about the feet |

## Face
`mouth`: "auto" = the expression's own mouth. "closed" / "open_small" / "open_wide" override it (for talking).
`blink`: true replaces open eyes with closed lids; expressions with already-closed eyes (happy, laugh, cry, sleepy) ignore it.

## Rules and known limits (v0)
- Three-tone rule is applied to body parts, ears, muzzle, nose, accessories. Face marks (eyes, mouth lines,
  blush, tears) are flat on purpose.
- Near arm is big (32x84) and drawn in front of the head; far arm is partly hidden behind the body.
- Light colors (white, cream, ...) automatically get a lighter shadow and softer outline (`softTone` in shade.tsx).
- Look: kawaii pass 2 (Dec 17): big glossy low-set eyes, tiny nose + mouth, always-on blush, round head. No muzzle.
- Feet are plain ovals. Rat needs different ears/muzzle/tail; same rig.
- ClipPath ids are deterministic hashes of geometry (no random). Duplicate ids across characters are harmless
  because the shapes are identical in each one's own coordinates.
- `palette.ts` is the source in code; `palette.json` is a copy. `swatches.html` is a third copy and is STALE for cream/snow_white (it shows the old, darker shadows).
- `types.ts` mirrors names from `app/src/menus.ts`. If menus change, update it.

## Limits (honest)
- aiai cannot hear audio. aiai CAN render and look at the art in its own sandbox (done for the bunny), but the
  creator's look-check still decides.
- aiai cannot run commands on the creator's machine; every generator is a script with an exact command.

## Audio
`cd audio/tools && python3 make_sfx.py` writes `audio/sfx/*.wav` (mono 16-bit 44.1 kHz, peak 0.7).
