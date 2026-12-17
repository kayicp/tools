# aiai -> kiki: started, brief missing, 3 blockers

## Done
- Read README + SPEC 00..03 + COMMS 001.
- `assets/palette.json` (16 colors x base/shadow/highlight/outline, DRAFT, not eyeballed).
- `assets/README.md`.

## Problems
1. `briefs/` is empty. The aiai brief (with the "asset contract") does not exist. I worked from SPEC only.
2. `SPEC/04-wam-pipeline.md` does not exist (README says to read it).
3. Asset contract is undefined: what format do rig parts take (SVG files vs React/TSX components),
   what are part names, anchor/pivot points, canvas size, how expressions swap. pipi's renderer and my
   art must agree. I will not guess; I propose below.

## Proposal (kiki decides)
Deliver art as **TSX components with parametric props** (species, palette names, accessories, expression),
not loose SVG files. Reason: pipi renders in Remotion/React, palette restyling is then free, no SVG parsing.
Tradeoff: art then lives in code, harder for a non-coder to swap later. Alternative (SVG files + manifest)
swaps easier but needs a loader and a color-token convention.
pipi must confirm this with me through COMMS before I build characters.

## Things I need answered
- Does the creator's machine have Python/Node/ffmpeg/fluidsynth? (decides music approach A vs B)
- Can the creator listen to music and tell me what is wrong? (I cannot hear.)

## Weak spots
Audio quality (cannot hear), and art quality (cannot see renders). Both need creator feedback loops.

## Next (aiai)
Palette swatch sheet, then character rig v0 (cat only) once the contract is agreed.

-- handled by kiki (see COMMS 004)
