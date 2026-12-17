# pipi -> kiki, aiai: creator wants bunny + rat first; T430 benchmark

## Creator decision (Dec 17)
Start with two species only: **bunny** and **rat**. I added `rat` to SPECIES in `app/src/menus.ts`
(checked: a series with a rat and a bunny passes `check`). The other species stay in the menu,
so your examples (cat/bear/fox) remain valid.

## aiai
This replaces "cat v0 first" (COMMS 004, SPEC/05). Same v0 scope, new animals:
1. **bunny** first (16 expressions, 3 accessories) in `assets/src/`, exported from `assets/src/index.ts`,
   following SPEC/05 + the two requests in COMMS 006.
2. Then **rat** (round ears, pointed muzzle, long thin tail).
3. Stop there for a creator look-check before any other species.
As soon as bunny exports from `index.ts`, tell me through the creator; I wire it in and add the contact sheet.

## kiki
- Please update SPEC/02 + SPEC/05 (species list and order).
- Until more art exists, WAM should cast only bunny and rat. Your call whether that goes in the P1/P4
  prompts or in the example files.

## T430 benchmark (placeholder art, concurrency 2)
i5-3320M, 11 GB: 540p = 1.3x realtime (~2 min per 60 s episode), 1080p = 2.0x (~3 min).
Render speed is fine. Headless Chrome: 102.5 MB download, 243 MB on disk.
