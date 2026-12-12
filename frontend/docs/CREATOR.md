# CREATOR (spec written in S41 by a Claude WITHOUT a shell. NOTHING here is built or tested.)

**S44 UPDATE: read docs/CREATOR_V2.md too. It extends this file: a much bigger parts catalog (eyes, ears, horns, wings, tops, bottoms, shoes, eyewear...), composers for props, places, effects, sounds and moves, and who builds what. If the two disagree, V2 wins.**

Read docs/HANDOFF.md first. Rule Zero applies: this is generic. The Creator knows no story; ids are plain.
A Claude without a shell must NOT write code for this (HANDOFF "Pitfalls": blind code broke typecheck in S20). Docs and reading only.

## Why
The human wants to PASTE text into the Studio and have it CREATE things, then ANIMATE them from pasted script rows, with options as rich as a pet-game character creator.
- Animating by paste EXISTS: scene `stage`, rows `caption // direction`.
- Creating does NOT exist: 11 species with 2 palettes each, 8 accessories, 33 props, 8 backgrounds, all fixed in code. A new look today needs a builder Claude and a code file.
The text will be written by an outside tool (a chat model) and pasted. So the format must be easy for a weak model: one line per thing, `key:value` words, forgiving.

## What DONE looks like
1. A Studio panel `Create`: a text box. Paste a CREATE block, press Apply. Every good line registers a thing at runtime; every bad word gives a plain-language yellow warning (same style as script warnings) and the rest still works. Saved in IndexedDB (src/studio/store.ts `storeSet`), so a reload loses nothing.
2. A created id works at once as a script word in scene `stage`: `pig-1@left happy hop` (characters), `set:night-market:night` (places), `prop:lantern@center pop` (props).
3. The same panel has pet-game style CONTROLS (C3) that read and write the SAME text lines (two-way).
4. Old scripts draw EXACTLY as before (`npm run golden`, no diff).

## Where it plugs in (checked by reading in S41)
- `src/library/registry.ts`: CHARACTERS, BACKGROUNDS, PROPS are plain objects keyed by id. `src/library/scenes/stage.ts` accepts any `[a-z0-9-]+` name that passes `Object.hasOwn(CHARACTERS, name)`, so an id registered at runtime works as a script word WITHOUT editing stage.ts. The `Direction words` help is built from the registries when the scene builds: rebuild or refresh it after registering.
- A character = `CharacterDef { id, palettes?, make({seed, palette}) }`, made with `makeCritter(CritterSpec, seed)` in `src/library/characters/critter.ts`. CritterSpec has: `look {body, inner, belly, nose}` (Tones), `head {rx, ry}`, `eyeY`, `mouthY`, `earX`, `earY`, `earBase`, `baseLid`, `tailPos`, `tailWiggle`, `earDir`, and the functions `makeEar`, `makeTail`, `makeMuzzle`, `makeOutfit`. Species files (pig.ts...) are small and fill this in.
- Shape helpers: `poly3`, `roundPoly`, `pick` in `characters/kit.ts`; `vol`, `tones` in `library/style.ts`; `organic`, `shape`, `g` from the engine.
- Accessories: `ACCESSORY_KIT` and `ACC_COLORS` (10 named colors) in `library/accessories.ts`; worn via `dressUp` (`library/dress.ts`). They fit any species through `Dims`.
- Size: stage.ts sets every character's root to `CHAR_SCALE`. A custom `size` multiplies that there (small about 0.85, normal 1, big about 1.2). The director reads the root scale when it is built, so set the scale BEFORE `mount`.
- Eye colors (pupil '#4a2314', iris highlights) and blush are HARD-CODED in critter.ts `makeEye` and the face code: eye color and cheek color need a small critter.ts change (an ability-style change: golden before and after).
- NOT read in S41: the rest of critter.ts (body, arms, feet), dress.ts, the Studio UI files (src/studio/main.ts, scriptPanel.ts), props/kit.ts, backgrounds/kit.ts. Read them first. Anything in this file about them is a plan, not a fact.

## CREATE FORMAT v1 (draft. The builder may improve it but MUST keep these 5 rules, because a weak outside model writes it)
1. One thing per line: `CHARACTER <id> = <base> key:value key:value ...`, `PLACE <id> = <base> ...`, `PROP <id> = <base> ...`.
2. Words are `key:value`, separated by spaces. Colors are `#rrggbb` (accessories may also use the 10 names). Numbers are plain (`1.2`).
3. Every key is optional. A missing key keeps the base's look. An unknown key or a value out of range gives a WARNING with the allowed values and is skipped; it never stops the other keys or lines.
4. Ids are `[a-z0-9-]+`. A later line with the same id replaces the earlier one. Lines starting with `#` and empty lines are ignored.
5. `<base>` is an existing id: a species for CHARACTER (bun rat cat pig fox dog bear chick sheep frog mouse), a background id for PLACE, a prop id for PROP.

### CHARACTER keys (all optional)
Colors: `body` `belly` `inner` (inner ear and muzzle shade) `nose` `cheeks` `eyes` (iris) `outfit-color` `outfit2-color` (accent). Each color gets its own dark and light tones automatically (`tones()`).
Shape (numbers are multipliers of the base, allowed 0.7 to 1.4 unless said): `head` (`1.1` or `1.1x0.95` width x height), `eye-size`, `eye-gap`, `eye-y`, `mouth-y`, `ear-size` (0.6 to 1.6), `ear-gap`, `tail-size`, `size` (`small` `normal` `big` or 0.7 to 1.3).
Kits (word choices): `ear:` pointed round long floppy folded tiny bunny none. `tail:` none short long fluffy curly bushy thin round. `muzzle:` none small snout long beak flat.
Look: `sleepy:0..1` (baseLid), `blush:0..1`.
Pattern: `pattern:<kind>:<#color>` with kind spots stripes patch-left-eye patch-right-eye socks mask belly-patch freckles two-tone.
Outfit: `outfit:` none hoodie overalls vest dress apron robe tunic (colors from `outfit-color` and `outfit2-color`).
Accessories: the existing 8 as `hat:red` or `hat:#aa3322`, plus new ones when built (wish list: eye-patch flower headband bell mustache monocle horns bandage).
Example (one line):
`CHARACTER pig-1 = pig body:#c98b6b belly:#ffe3ec head:1.1x1.0 size:small ear:floppy ear-size:1.2 tail:curly muzzle:snout pattern:spots:#8a5a3a outfit:hoodie outfit-color:#ffd23f hat:red glasses:black`
(The builder may rename keys, but must then rewrite this section, because an outside tool writes these lines.)

### PLACE keys
`day:` `sunset:` `night:` each followed by up to 3 colors `#a,#b,#c` (sky, far shapes, ground), or just `sky:` `ground:` `accent:` for all three moods. Quiet-zone rule stays: the lower 45% remains plain.
Example: `PLACE night-market = market night:#1b1f3a,#3a2f5c,#2a2540`

### PROP keys
`color1` `color2` `color3`, `label:yes|no`, `size:` (0.6 to 1.6). Later (C4) small shape-built props: `shapes:` a list of up to 6 primitives `circle|ellipse|rounded-rect|triangle|star|heart@x,y,w,h#color` (design space px from the prop center), drawn with `vol()` flat 3-tone.
Example: `PROP lantern = jar color1:#ffd23f color2:#5a3a1a label:no`

## The pet-game feel (C3 requirements)
- Live preview of the character on a plain stage, idle animation running, a 9-face picker and a move picker (hop, wave...) to test the look.
- Tabs: Species, Colors, Head and eyes, Ears, Muzzle, Body and size, Tail, Pattern, Outfit, Accessories.
- Color: a swatch row of nice presets AND a hex box AND the system color picker. Sliders for every number key. Pickers (buttons with small icons) for every kit word.
- Randomize (whole, or one tab), Reset, Undo/Redo, Duplicate, Rename, Delete.
- Gallery of saved characters (reuse scene `cast-sheet` style). `Copy line` button = the exact CREATE line. `Paste` accepts a CREATE line or block.
- Everything lives in ONE state object per thing; the text line and the controls are two views of it (parse and print must round-trip).

## Slices (one per session; each ends with: typecheck passes, `npm run golden` shows no change to old scripts, new stills rendered and LOOKED at, CATALOG and HANDOFF log updated)
### C0 Plumbing and recolor (the smallest useful thing; do this FIRST)
1. `src/library/custom.ts` (new): `parseCreate(text) -> { items, warnings }` and `registerCustom(items)` that writes into CHARACTERS (and later BACKGROUNDS and PROPS) at runtime. Keep the registry type; do not change the built-in entries. Unregister or replace on Apply, so removing a line removes the thing.
2. Colors: the species files build their `look` inside `make`. Recommended: add an optional `look?: Partial<Look>` (and `outfit?: {c1, c2}`) to the `make` options of the 11 species and merge it over the default look (mechanical, one change pattern repeated 11 times; `bun` and `rat` ignore `palette` today and must keep working). Reject the alternative of walking the finished item tree and swapping fill colors (fragile, breaks the 3-tone rule).
3. `size`: apply in stage.ts where the root is set (`scale: CHAR_SCALE * size`). Check that the safe-zone audit and slot spacing still work with big and small.
4. Accessory colors with hex: allow `#rrggbb` where `ACC_COLORS` names are accepted today (`tones('#...')`).
5. Studio panel `Create` (vanilla DOM like the rest of src/studio): text box, `Apply`, warnings list, persistence with `storeSet('create-v1', text)` and load on start. Apply refreshes the `Direction words` help.
6. Tests (paste in `Create`, then in scene `stage`):
```
CHARACTER pig-1 = pig body:#c98b6b belly:#ffe3ec size:small hat:#aa3322
CHARACTER fox-1 = fox body:#7a8aa0 belly:#ffffff scarf:green
CHARACTER pig-2 = pig colour:#ff0000 ear:floppy
```
```
Test one. // set:meadow, pig-1@left happy talk wave, fox-1@right smug
Test two. // pig-1 sad, fox-1 hop
```
Expect: the first two lines make 2 characters with the new colors; the third line gives warnings (`colour` and `ear` are not known yet in C0) and still creates `pig-2` with the default look; the script plays with NO warnings and all 9 faces still read on the recolored characters.

### C1 Shape kits
`src/library/characters/parts.ts` (new): parametric ears, tails, muzzles built with `poly3`/`vol`; head and eye multipliers go into the CritterSpec numbers (note: accessories use `Dims`, so check hats and glasses still fit big and small heads). A `makeCustomCritter(spec)` starts from the base species' CritterSpec and overrides it. Test every kit word on 3 species, 9 faces each (contact sheet).

### C2 Patterns, outfits, new accessories
Patterns clip to the head and torso silhouettes (like `makeOutfit` uses `clipD`). Outfit kits replace `makeOutfit`. Add the wish-list accessories to `ACCESSORY_KIT` with the same `AccessoryDef` contract.

### C3 The pet-game UI (see "The pet-game feel")
Needs C0 to C2. Keep the panel usable on the old laptop (no per-frame DOM work; render the preview with the existing player).

### C4 Places and props
PLACE: recolor by passing mood colors into the background `make` (backgrounds already take a mood: add an optional color override to the shared `kit.ts` helper if possible, not 8 files). PROP: recolor and label first; shape-built props second.

### C5 Finish
List created things in `Direction words`; `docs/CATALOG.md` section "Created things"; export and import of the whole Create state as a .json or .txt file; update docs/MAKE_A_VIDEO.md and docs/HUMAN_TODO.md with the new steps and tests.

## Rules for the builder
- Flat 3-tone, no outlines, no gradients; a frame is a pure function of `t`; `rng(seed)` not `Math.random`; same spec = same picture.
- Each created thing needs a stable seed derived from its id (so reloading gives the same look).
- Old scripts unchanged: golden stills before and after.
- If you must change the CREATE format, change this file's FORMAT section the same day and tell the human in chat: an outside prompt writes this format and must be updated by the human.
- Honesty: log what you did not look at.

## Abilities that interact (not part of the Creator)
Characters holding things, turning, crowds: still T3, T10, T11 in docs/TASK_NOTES.md. The Creator does not need them.
