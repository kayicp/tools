# 02 — Style guide (art + music)

> STATUS 2026-12-21: where this file conflicts with "STRUCTURE (2026-12-20)" at the bottom, STRUCTURE wins (no outlines, offset shadow copy + base + light strip via `style.ts` kit(); the "three tones clipped" rule and the 16-name palette below are the OLD plan). Lists of names are snapshots: `app/src/menus.ts` is the truth.

Source: one reference screenshot from the creator (Pet Society promo art) plus web research.
Goal is "same feel", not a copy. Everything must be original.

## Art — what the reference shows (kiki's reading of the screenshot)
- Warm, saturated, sunny palette. Sky blue with soft cloud blobs; leafy greens;
  buildings in orange, purple, red, cream.
- Chunky rounded shapes. Almost everything is a soft rounded rectangle, circle or blob.
- Outlines look like a darker tone of each shape's own color, not pure black. (kiki's
  reading; aiai: verify by eye and adjust.)
- Characters: animals with a very big head and a tiny body, short simple limbs, small
  nose, big expressive faces (dot eyes, happy closed "^ ^" eyes, wide open laughing mouth),
  pink cheek blush, small chunky accessories (hats, aprons, scarves).
- Backgrounds: slightly top-down 3/4 street view, buildings with awnings, signs,
  windows; foliage drawn as clustered blobs with lighter highlight blobs.
- Gloss look = three tones per shape: base, a larger darker shadow shape on the
  lower/right side, a smaller lighter highlight shape on the upper/left side.

## Art rules for aiai
1. Every filled shape gets: base fill + shadow overlay (clipped to the shape, covers ~35-45%
   of it, lower-right) + highlight (small, ~10-15% of it, upper-left). Build a helper that
   derives shadow and highlight from the base color so changing a palette color restyles everything.
2. Palette = named colors (menu names used by WAM), each with `base/shadow/highlight` hex.
   Proposed 16 names: cream, snow_white, sunset_orange, honey_yellow, leaf_green, mint,
   sky_blue, ocean_blue, lavender, grape_purple, bubblegum_pink, rose_red, cocoa_brown,
   caramel, charcoal, silver.
3. NO blur / feGaussianBlur / drop-shadow filters. Flat shapes and plain linear gradients only.
4. Characters are rigs with separately transformable parts (see asset contract in the aiai brief).
5. Species order (creator's choice): **bunny, then rat**, then a creator look-check. Later: cat, bear, fox,
   dog, pig. Same rig, different head/ears/tail/muzzle.
6. Backdrops built in 3+ layers (sky / far / mid / near) for parallax. Time-of-day
   (day, sunset, night) is a color overlay applied by the app, not separate art.
7. Do not copy anything recognizable from the reference (no copied faces, shop names, logos).

## Music — what research found (text only; kiki cannot hear audio, so confidence is LOW)
- A 2010 review describes the Pet Society background music as tinkly, ambient, almost
  soporific, noodling along, never in a rush, looping seamlessly.
- TV Tropes mentions the music as music-box-like (a creepier variant appeared for Halloween 2012).
- The soundtrack exists as per-location tracks: Cafe, Fishing Pond, Home, Map, Shop
  (an Internet Archive listing). This suggests one calm looping track per place.
- Kiki's INFERENCE, not verified: celesta/glockenspiel/music box, marimba, soft pizzicato,
  acoustic bass, light shaker, major keys, relaxed tempo.
- For TikTok we need more energy than the game's calm loops: keep the same instruments and
  harmony but use brisker tempo (100–126 BPM) and clear 4/8-bar phrases.

## Sound design (decided 2026-12-19; supersedes the old procedural sound plan)
- HOW IT IS MADE: every tune and most effects are ORIGINAL notes (written in `assets/audio/tools/make_music.py` / `make_sfx.py`) played by real instruments of a General MIDI soundfont through fluidsynth (`midi.py`). Only noise-like effects (whooshes, splash, wind, rain, sizzle, crunch, munch, gasp, record scratch) are made from filtered noise. NO saturation or echo tricks (they made a "buzz"). Needs `fluidsynth` + a `.sf2` (FluidR3_GM). Wavs are rebuilt with `npm run audio`, never committed.
- NAMING RULE: a sound name says HOW IT SOUNDS or FEELS, never where it belongs (`bell_double_bright`, not `bell_shop`; `cozy_slow`, not `home_cozy`). WAM reads only the names, so a place-name makes it use the sound only there; a sound-name lets it pick by the feeling of the moment in any scene. When adding a sound: name its sound (instrument + shape: `trombone_wah_down`, `ding_rising_pair`) and for tracks its feeling (`tender_sad`). Never name a story event, place or character.

## Music (8 loops, `assets/audio/music/`)
`cozy_slow` (music box, nylon guitar), `bouncy_happy` (marimba), `quirky_playful` (xylophone, glockenspiel), `hopeful_march` (flute, harp), `sneaky_creeping` (pizzicato, clarinet), `tender_sad` (music box, harp, cello), `triumphant_bright` (glockenspiel, flute, timpani), `uneasy_drone` (tremolo strings, celesta), plus `silence` (no file).

## SFX (snapshot of 2026-12-19; the live list is `app/src/menus.ts` SFX, 45+ names; these are the names WAM may use)
pop, boing, ding, sparkle, shimmer_chime, thud, squeak, tada, ding_rising_pair (right answer), dull_low_pair (wrong answer), trombone_wah_down (funny fail), giggle_tinkle, tiptoe_steps, door_knock, door_open, bell_double_bright, cash_register, bubble, footstep_soft, blip_up, slide_and_thud, crash_small, crash_big, drum_roll, cymbal_hit, heartbeat, phone_ring, click_snap, zip, plop, boom_soft, whoosh_short, whoosh_long, gasp, record_scratch, crunch, munch, splash, sizzle, wind, rain_loop.
Stings (1-3 s): `sting_rising_bright` (reveal, win), `sting_sliding_down` (funny fail), `sting_dark_hit` (cliffhanger, every episode's last line), `sting_cheerful_close` (end card).
Adding a sound: write it in make_sfx.py, then add its name to `menus.ts` SFX and `implemented.ts` IMPLEMENTED_SFX, run `npm run audio` and `npm run audio-check`.

## Environment art rules (from creator's Pet Society reference images, 2026-12-17; study only, never copy their art)
Creator rejected backdrop v0 (burrow_village): "too plain", houses read as background mountains, "ugly and lazy". Every backdrop must pass these:
- DEPTH: 4+ layers that overlap (sky, far skyline, mid buildings, near ground) PLUS a foreground framing element at an edge (big round tree, building corner, fence).
- READABLE ARCHITECTURE: a building is a box + roof + door + windows + sign, in a color that CONTRASTS with hills and sky (warm walls vs green/blue). Never a blob in the same color as the terrain.
- ROOFS: thick overhang, visible tile rows (scalloped lines), a darker underside. WINDOWS: cream thick frames, arched tops, round windows with cross bars, curtains or shutters. Awnings with stripes. Signs on rounded shapes with a simple icon.
- FOLIAGE: clusters of circles, mid green, with lighter dots/dabs (polka-dot highlight). Treelines = rows of round trees, darker behind, lighter in front.
- GROUND: rounded cobblestones or planks, soft light patches, flowers, crates, lamp posts, signposts, water with ripple highlights. Small props everywhere: the place looks lived in.
- SKY: vertical gradient (lighter at the horizon) with soft clouds. COLOR: saturated, warm vs cool contrast, 3-4 accent colors per scene (burgundy, purple-blue, orange, green).
- Lighting: darker same-hue edges and soft top-light, not flat fills. Interiors: striped wallpaper, furniture, window with a view.
- Inhabited: characters appear in windows, doorways, balconies, boats. Good for story beats.
- Vertical frame (1080x1920): feet at y=1250, characters ~560 px tall, so tall buildings/trees fill the area above and the path/foreground fills the area below.
- Process: aiai/Claude renders each backdrop in its own sandbox and LOOKS at it before the creator does; creator sends a screenshot PNG for feedback.
- STRUCTURE (2026-12-20, corrected same day): every NEW backdrop is built with `assets/src/backdrops/style.ts` `kit()`, which is the HOUSE RECIPE read from the approved VillageStrip/BakeryStrip code: NO outlines; each shape = offset darker copy (down-right) + base + light top strip (round shapes: a lighter offset blob); warm 4-tone RAMPS (wood, leaf, orange, purple, red, teal, pink...); thick cream arched frames, scalloped roofs, striped awnings, flower boxes, bunting, cobble ellipses, perspective floors, dense small props. The first kit (dark outline on every shape, named 16-colour palette) was WRONG: it made a different style, which is why market/tower looked off. VillageStrip and BakeryStrip stay as they are. Before showing new art: render it AND compare with the code/renders of the approved strips, not only by eye. A new strip that does not use kit() is a style bug.
