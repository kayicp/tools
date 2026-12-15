CREATE WORDS (BUILDERS' TRACKER since S55. It is NOT pasted into any prompt any more: the story prompts read story-prompts/v4/STUDIO.md. When you move a key or a kind from PLANNED to BUILT here, ALSO add one line for it under NEW THINGS at the end of STUDIO.md.)
Last checked against src/library/create/character.ts and characters/parts.ts in S52 by a Claude WITH a shell: every BUILT key below was run and its stills were looked at (bun, rat and mouse with all 9 faces; the other 8 species with the kit words, no crash). Names of colors (red, blue...) work ONLY on accessories; body, belly, inner, nose and outfit-color need #rrggbb. The Studio now HAS a "Create words" box (generated from the code), but it lists only key NAMES, not the PLANNED word kits below. (Not pasted any more; STUDIO.md section 6 lists the BUILT character keys for the story writers.) Where they differ, the box is the truth for what works today.

KIND STATUS (a builder changes PLANNED to BUILT only when that kind really works in the Studio, and then teaches it to the story writers under NEW THINGS in STUDIO.md):
  CHARACTER = works today (keys marked PLANNED light up later). PLACE = PLANNED. PROP = PLANNED.

HOW A CREATE BLOCK LOOKS
One thing per line. Words are `key:value` separated by spaces. Colors are `#rrggbb`. Numbers are plain (`1.2`). Every key is optional. Lines starting with `#` are comments. A later line with the same id replaces the earlier one.
  CHARACTER <id> = <species> key:value key:value ...
  PLACE <id> = <place> key:value ...
  PROP <id> = <prop> key:value ...
IDs: lowercase letters, digits, hyphens (`pig-1`, `night-market`, `lantern`). NEVER story names. An id must not be a built-in character name and must not be a script word (a face, move, prop, accessory, effect, camera, transition, slot).
Unknown or not-built-yet keys give a yellow warning in the Studio and are skipped. The rest of the line still works. So: write the IDEAL character; keys marked PLANNED will light up when a builder finishes them.

STATUS WORDS: BUILT = works today. PLANNED = specified, a builder is working on it; the Studio says "not built yet" and skips it for now.

--------------------------------------------------------------
CHARACTER
--------------------------------------------------------------
SPECIES (BUILT): bun rat cat pig fox dog bear chick sheep frog mouse. (A different animal = a REQUEST card TYPE character. First check if a species + parts can make it: a duck = chick with `muzzle:beak`; a lion = cat with `tuft:mane`.)
COLORS, #hex:  BUILT: body belly inner nose cheeks eyes outfit-color.  PLANNED: hair horn-color wing-color tail-color tail-tip.
SIZE: BUILT: `size:small|normal|big` or a number 0.7 to 1.3.
NUMBERS 0.7 to 1.4 (BUILT): head (`1.1` or `1.1x0.95` = width x height) eye-size eye-gap eye-y mouth-y ear-size ear-gap tail-size.  PLANNED: belly-size.
WORD KITS (BUILT unless marked PLANNED; a word that is not built gives a yellow warning and is skipped; if one key is written twice the last one wins):
  ear: pointed round long floppy folded tiny bunny big-round tall-pointed bat elf tufted one-up-one-down none   (BUILT, all of them; bunny = long)
  eye-style: round oval wide narrow sleepy sparkle dot sharp   (BUILT)
  pupil: dot big small slit star heart   (BUILT)
  lashes: yes | no   (BUILT)
  teeth: none buck fang   (BUILT)
  muzzle: none small snout long beak flat duck-bill   (PLANNED)
  whiskers: none short long   (BUILT; replaces the whiskers a rat or mouse already has)
  tail: none short long fluffy curly bushy thin round puff   (BUILT)   PLANNED: lizard fish spiky lightning
  horns: none small curved antlers unicorn devil   (PLANNED)
  wings: none small-bird bat fairy angel   (PLANNED)
  tuft: none single three curl mohawk bangs ponytail mane   (PLANNED)
  pattern:<kind>:<#color>  (PLANNED) kinds: spots stripes patch-left-eye patch-right-eye socks mask belly-patch freckles two-tone tail-rings ear-tips tabby
  sleepy:0..1   blush:0..1   (BUILT; blush 1 = the normal cheeks, 0 = none)
EQUIPPABLES. Written `item` or `item:color` or `item:color/accent`. Color = a name (red blue green yellow purple pink orange black white gold) or #hex. ONE item per slot (a second one in the same slot is skipped with a warning).
  head:   BUILT: hat crown.  PLANNED: cap beanie top-hat party-hat chef-hat wizard-hat cowboy-hat helmet hood headband bow flower antenna halo straw-hat beret pirate-hat hard-hat santa-hat
  eyes:   BUILT: glasses sunglasses.  PLANNED: monocle goggles eye-patch domino-mask 3d-glasses
  face:   PLANNED: mustache beard bandage bandaid mask clown-nose
  neck:   BUILT: scarf bow-tie.  PLANNED: tie necklace bandana collar bell-collar medal
  top:    PLANNED: tshirt hoodie sweater vest jacket dress apron robe tunic tanktop lab-coat suit-jacket poncho raincoat armor jersey stripe-shirt
  bottom: PLANNED: shorts pants skirt tutu kilt
  feet:   PLANNED: boots sneakers sandals wellies slippers
  hands:  PLANNED: gloves mittens wristband watch bracelet
  back:   BUILT: cape backpack.  PLANNED: quiver satchel jetpack
  waist:  PLANNED: belt sash tool-belt fanny-pack
EXAMPLE (one line): CHARACTER pig-1 = pig body:#c98b6b belly:#ffe3ec size:small ear:floppy tail:curly muzzle:snout pattern:spots:#8a5a3a hoodie:#ffd23f glasses:black hat:red

--------------------------------------------------------------
PLACE (all PLANNED; today a PLACE line is skipped with a warning)
--------------------------------------------------------------
PLACE <id> = <place> day:#a,#b,#c sunset:#a,#b,#c night:#a,#b,#c   (up to 3 colors: sky, far shapes, ground)
 places: meadow hilltop plain-color town-street shop-interior room market cave
 add:<piece>@x,size#color   pieces: hill mountain building house tree bush cloud sun moon stars fence lamp tent door window   (x is 0 to 1080 across; pieces sit above the quiet lower part of the screen)
Example: PLACE night-market = market night:#1b1f3a,#3a2f5c,#2a2540 add:moon@850,300#fff2b0 add:building@120,320#6a4a7a

--------------------------------------------------------------
PROP (all PLANNED; today a PROP line is skipped with a warning)
--------------------------------------------------------------
PROP <id> = <prop> color1:#a color2:#b color3:#c label:yes|no size:0.6..1.6
or built from shapes (up to 6): PROP <id> = shapes:<kind>@x,y,w,h#color;<kind>@x,y,w,h#color
 kinds: circle ellipse rounded-rect triangle star heart. x,y = pixels from the prop's center, w,h = size in pixels (the whole prop is about 100 to 160 pixels across).
Example: PROP lantern = shapes:rounded-rect@0,10,70,100#ffd23f;rounded-rect@0,-50,50,16#5a3a1a;circle@0,-70,24,24#5a3a1a

--------------------------------------------------------------
NOT IN THE CREATE BLOCK (use a REQUEST card): a new species, new faces, moves, effects, sounds, music (TYPE music), cameras, transitions, abilities (holding, carrying, turning around, crowds, riding), and any trait that no word above covers.
