# CREATOR V2 (spec written in S44 by a Claude WITHOUT a shell: reading and writing files only. NOTHING here is built or tested.)

Extends docs/CREATOR.md (read it first, with docs/HANDOFF.md). Rule Zero applies: generic, plain ids, no story.
A Claude without a shell must NOT write code for this (HANDOFF "Pitfalls"). Builders need a shell that can typecheck and render stills.

## Why v2
The human wants a pet-game level of customizing (ears, eyes, tops, bottoms, eyewear, ...) so that an outside chat model (DeepSeek) can WRITE characters, places and props as text, instead of waiting for a builder for every new look. A builder should only be needed for real new abilities (holding things, turning around, crowds, riding...) and brand-new species.
Principle: **composers**. Every kind of thing gets a text line the Studio can read, with many parts to choose from. The outside model writes the lines. Builders grow the parts catalog.

## What exists (read in S44, not run)
- `src/library/custom.ts` exists (8 KB, S43). It has `parseCreate`, `registerCustom`, `customVersion`. Works in code: CHARACTER lines with keys body belly inner nose outfit-color size and accessories (hat crown glasses sunglasses scarf bow-tie cape backpack, color name or #hex). PLACE and PROP lines warn "not built yet". The LATER_KEYS list there already names cheeks eyes outfit2-color head eye-size eye-gap eye-y mouth-y ear-size ear-gap tail-size ear tail muzzle sleepy blush pattern outfit.
- NOT checked in S44: whether a Studio `Create` panel exists (grep "Create" in src/studio), whether typecheck passes with custom.ts, whether HANDOFF log says C0 is DONE (the last line said "S43 started").
- The outside prompts (story-prompts/v4/) give the model `story-prompts/v4/CREATE_WORDS.md`. KEEP THAT FILE IN SYNC with the keys below. Better: C0b adds a "Create words" help box generated from the code (like "Direction words"), and the human pastes that instead.

## CREATE FORMAT v2 (keeps the 5 rules of CREATOR.md: one thing per line, key:value words, every key optional, warn and skip never stop, ids [a-z0-9-]+)
A key the Studio does not know yet gives a warning "not built yet" and is skipped. The outside model writes the ideal line anyway; keys light up as slices are built. Do NOT remove keys from LATER_KEYS-style lists when building: move them to "works now".

### CHARACTER keys
Colors (#rrggbb): body belly inner nose cheeks eyes hair horn-color wing-color tail-color tail-tip outfit-color.
Numbers (0.7 to 1.4): head (`1.1` or `1.1x0.95`) eye-size eye-gap eye-y mouth-y ear-size ear-gap tail-size belly-size; `size` small|normal|big or 0.7 to 1.3.
Word kits:
- ear: pointed round long floppy folded tiny bunny big-round tall-pointed bat elf tufted one-up-one-down none
- eye-style: round oval wide narrow sleepy sparkle dot sharp. pupil: dot big small slit star heart. lashes: yes|no. teeth: none buck fang.
- muzzle: none small snout long beak flat duck-bill. whiskers: none short long.
- tail: none short long fluffy curly bushy thin round puff lizard fish spiky lightning
- horns: none small curved antlers unicorn devil. wings: none small-bird bat fairy angel.
- tuft (head fur): none single three curl mohawk bangs ponytail mane
- pattern:<kind>:<#color>: spots stripes patch-left-eye patch-right-eye socks mask belly-patch freckles two-tone tail-rings ear-tips tabby
- sleepy:0..1 blush:0..1
Equippables = ACCESSORY_KIT items, `item` or `item:color` or `item:color/accent`. ONE per slot (existing clash rule). Each item is an `AccessoryDef` that fits every species through `Dims`:
- head: hat crown cap beanie top-hat party-hat chef-hat wizard-hat cowboy-hat helmet hood headband bow flower antenna halo straw-hat beret pirate-hat hard-hat santa-hat
- eyes: glasses sunglasses monocle goggles eye-patch domino-mask 3d-glasses
- face: mustache beard bandage bandaid mask clown-nose
- neck: scarf bow-tie tie necklace bandana collar bell-collar medal
- top: tshirt hoodie sweater vest jacket dress apron robe tunic tanktop lab-coat suit-jacket poncho raincoat armor jersey stripe-shirt
- bottom: shorts pants skirt tutu kilt
- feet: boots sneakers sandals wellies slippers
- hands: gloves mittens wristband watch bracelet
- back: cape backpack quiver satchel jetpack
- waist: belt sash tool-belt fanny-pack
Layer order (back to front) must be fixed and documented: back, tail parts, body, bottom, top, feet, hands, neck, face, eyes, head. A `dress` or `robe` (top) hides `bottom`: say so in the warning, do not crash.
Species: the 11 stay. A NEW species is an ability-level request (REQUEST card TYPE character). Check first whether parts can do it (duck = chick + muzzle:beak, lion = cat + tuft:mane, deer = ... + horns:antlers).
Priority inside C2 (most useful for stories first): eyes, head, top, bottom, feet, neck, hands, back, face, waist.

### PLACE (C4b)
`PLACE <id> = <place> day:#a,#b,#c sunset:#a,#b,#c night:#a,#b,#c add:<piece>@x,size#color ...`
Pieces (flat, 3-tone, drawn with the background kit): hill mountain building house tree bush cloud sun moon stars fence lamp tent door window. Each piece picks its own y (sky, horizon or ground) and stays in the upper 55% of the frame; the lower 45% stays quiet. x is 0 to 1080.

### PROP (C4a)
`PROP <id> = <prop> color1:#a color2:#b color3:#c label:yes|no size:0.6..1.6`
or `PROP <id> = shapes:<kind>@x,y,w,h#color;...` up to 6 shapes, kinds circle ellipse rounded-rect triangle star heart, px from the prop center, drawn with `vol()` (flat 3-tone). Give each prop a `grip` default (center) so T3 can hold it later.

### Later composers (sketches; the builder decides the exact words, but must keep the 5 rules)
- FX (C6): `FX <id> = emit shape:star|circle|heart|square|triangle color:#a,#b count:30 size:12..24 speed:200..400 dir:up|down|out|left|right|random life:1.2 area:local|screen gravity:0 spin:0` (one generic particle emitter covers confetti, sparkles, hearts, bubbles, rain, snow). At most about 80 shapes (old laptop).
- SOUND (C6): `SOUND <id> = tone:sine|square|saw|triangle freq:600>900 dur:0.15 vol:0.6 [noise:white dur:0.1 vol:0.2 at:0]` (a short list of layers; deterministic; peak below 0.9). A Claude cannot listen: the human listens.
- MOVE (C7): `MOVE <id> = dur:0.8 lean:0>6>-6>0 hop:0>40>0 squash:... dx:... rot:...` keyframes over the pose fields that `actions.ts` really has (list them from the code). Must start and end at the neutral pose, finite, hop at most 230, inside x 60..1020.
- Faces beyond the 9, holding/carrying (T3), turning (T10), crowds (T11), riding/sitting: abilities, not composers.

## Slices, owners and order (each: typecheck passes, `npm run golden` shows NO change to old scripts, new stills rendered and LOOKED at, CATALOG + CREATE_WORDS + HANDOFF log updated)
Two builders can work at once if they split the files. **Claude A = characters. Claude B = everything else.**
| ID | Slice | Owner | Needs |
|---|---|---|---|
| C0 | Verify what S43 left (typecheck, Create panel, stills). Finish CREATOR.md C0 if open. | A | |
| C0b | Split `custom.ts` into `src/library/create/` (`index.ts` reads lines and routes by the first word; `character.ts` = today's code moved unchanged). Add a "Create words" help box generated from the code. NO behavior change. Whoever starts first does this and logs `SPLIT DONE`; the other waits for that log line. | A (or B if first) | C0 |
| C1 | Shape kits and numbers (ear eye-style pupil lashes teeth muzzle whiskers tail horns wings tuft, head/eye/ear numbers). | A | C0b |
| C2 | Patterns and equippables (priority list above). | A | C1 |
| C4a | PROP composer (recolor, label, size, shapes). | B | C0b |
| C4b | PLACE composer (mood colors, add: pieces). | B | C0b |
| C6 | FX emitter line and SOUND layer line. | B | C0b |
| C7 | MOVE keyframe line. | B | C6, read actions.ts |
| T3 | hold/carry/give/toss/drop (docs/TASK_NOTES.md T3). Touches critter.ts, so only after A finished C1 and logged it. | B | C1 |
| RQ | Request books: cards from the outside model (story-prompts/v4 Prompt 6 and 7). Do MUST cards first. Cards that need critter.ts or species files go to A. | B | |
| C3 | The pet-game UI (tabs, swatches, sliders, randomize, gallery, two-way with the text). LAST: DeepSeek does not need it, only the human does. | A or B | C2, C4 |
| C5 | Export/import of the whole Create state, CATALOG "Created things", MAKE_A_VIDEO update. | B | C4 |
File ownership while both work: A owns `critter.ts`, `characters/*`, `accessories.ts`, `dress.ts`, `create/character.ts`. B owns `create/prop.ts`, `create/place.ts`, `create/fx.ts`, `create/sound.ts`, `create/move.ts`, `props/*`, `backgrounds/*`, `effects.ts`, `actions.ts`, `engine/audio/*`. Shared: `registry.ts` (one line each, at `// ADD HERE`), `create/index.ts` (A first, then B adds its routes), `docs/*` (append only, one log line each).

## Rules for builders
- Flat 3-tone, no outlines, no gradients; a frame is a pure function of `t`; `rng(seed)` never `Math.random`; same text = same picture; each created thing has a seed from its id.
- Old scripts unchanged: golden stills before and after.
- If you change a key name, change this file, `story-prompts/v4/CREATE_WORDS.md` and tell the human the same day: the outside prompt writes these words.
- Warnings are plain language and name the allowed values.
- Honesty: log what you did not look at.
