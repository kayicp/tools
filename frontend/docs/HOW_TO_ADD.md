# HOW TO ADD A THING (for Claudes; steps checked against the real code in S34)

Read first: docs/HANDOFF.md, docs/STYLE_GUIDE.md, ENGINE.md, docs/CATALOG.md. Contract types and alias recipes: docs/TASK_NOTES.md ("HOW TO ADD YOUR THING", "Aliases"). Ids are plain and generic: lowercase letters, digits, hyphens (`pig-2`, `jar`, `night-market`, `juggle`).

## Step 0: does it already exist?
Read docs/CATALOG.md and look in src/library/ (characters/, props/, backgrounds/, registry.ts, actions.ts, effects.ts, cameras.ts, transitions.ts) and src/engine/audio/ (sfx.ts, sfx2.ts).
- Same TYPE and same kind of thing (character: same species + body-color family + outfit idea; prop: same object; background: same kind of place; move: same body action; effect, camera, transition, sound: same behavior) = it exists. Small differences in size, color or detail do not make it new.
- Exists and you only need another name: add ONE alias line (TASK_NOTES "Aliases"), list it under "Aliases" in docs/CATALOG.md.
- Close (same kind, other color or accessory): add a variant or palette instead of copying files.
- Nothing close: build it with the steps below.

## Rules for everything
Flat colors, 3 tones per volume (dark silhouette, inset base, small light patch), hand-cut lumpy shapes, NO outlines, NO gradients, NO blur. Use `vol()` and `tones()` from src/library/style.ts and `organic()` from the engine. A frame is a pure function of time `t` (no `Math.random`, use `rng(seed)`; no state between frames). Design space 1080x1920. Important things above y=1000 (captions live below). Register with ONE line at the `// ADD HERE` marker of the right list in src/library/registry.ts (exceptions: props, moves, sounds, said below). Do not edit director.ts or critter.ts unless you are building an ability (docs/TASK_NOTES.md "How to add an ability safely"). Do not touch the ICP template files (App.tsx, vite.config.ts, backend).
When done: `npm run typecheck` passes, stills rendered and LOOKED at (docs/VISUAL_QA.md), docs/CATALOG.md updated, one HANDOFF log line.

## character
1. Copy the most similar file in src/library/characters/. The shared rig is critter.ts: do NOT change it (need a rig change? write it in the HANDOFF log as a request).
2. Write `src/library/characters/<id>.ts` exporting `make<PascalId>(opts: { seed?: number; palette?: string } = {}): Character`, built with `makeCritter({ id, look, head, eyeY, mouthY, earX, earY, earBase, baseLid, tailPos, tailWiggle, makeEar, makeTail, makeMuzzle, makeOutfit })`.
3. Every volume uses `vol()` with `tones()`, a different seed per shape. The rig has no size option and every character is drawn at the same scale: for small (x0.85) or big (x1.2) multiply the shape numbers (head, ears, eye and mouth positions). An accessory that already exists (CATALOG) is not drawn again: put it on in `make` with `dressUp` (TASK_NOTES "Aliases").
4. Register at the characters `// ADD HERE`: `{ id: '<id>', palettes: [...], make: (o) => make<PascalId>(o) }`.
5. All 9 faces (neutral happy laughing sad shocked angry smug scared thinking) must read. Render a contact sheet and look at it next to an existing character.
Test: `Test line. // <id> happy talk wave`

## prop
1. File `src/library/props/<id>.ts` exporting a `PropDef` made with `prop('<id>', (seed, label) => ({ parts, grip }))` from props/kit.ts (it also has `cut`, `cutPath`, `slab`, `patch`, `tube` for non-round shapes). `grip` = where a hand holds it, px from the center.
2. Centered on (0,0), about 100-160 px across. If it has a label, draw `label` with `text()` the way the labeled props do; keep a default text.
3. Add it to `PROP_KIT` in props/index.ts (an import line and one list entry; props have no marker in registry.ts).
4. Render at scale 1 and at 25% size; it must still read at phone size.
Test: `Test line. // prop:<id>@center pop`

## background
1. File `src/library/backgrounds/<id>.ts` exporting a `BackgroundDef` (types in registry.ts): `make(o?: { mood?, seed? })` returns a Component `{ root, update?(t) }`. Copy an existing background's structure.
2. Fill the full 1080x1920 frame. Flat colors, 3 tones per big shape, lumpy edges. The lower 45% (y > 1050) is plain ground or floor: no detail, no high contrast. A mood changes colors only; list the real moods in `moods`.
3. Register at the backgrounds `// ADD HERE`.
Test: `Test line. // set:<id>` and `set:<id>:night`

## move
0. If it cannot be made with the existing pose fields (hop, squash, lean, arm angles, offsets, face hints), it is an ability, not a move: see TASK_NOTES "How to add an ability safely". Do not change critter.ts for a move.
1. Add a key to `ACTIONS` in src/library/actions.ts like the others: `'<id>': { dur, pose: (p, c) => ({ state: {...}, dx, dy, rot }), sfx: [{ at, name }], face }` (p = seconds since the move started; sfx and face optional).
2. Finite and smooth over its whole duration, starts and ends at the neutral pose, `hop` 230 or less (head stays below the TikTok top bar), never pushes the character outside x 60..1020.
3. Check it on at least two different characters.
Test: `Test line. // <character> <id>`. Look at 4 stills (0%, 33%, 66%, 100%).

## effect
1. Add an `FxDef` (types in registry.ts) to `FX_KIT` in src/library/effects.ts with its `local(id, dur, build)` or `screen(id, dur, build)` helper. `make({ seed, scale })` returns `{ root, update(s) }`, s = seconds since the effect started. local = around a character, screen = covers the whole picture.
2. Flat shapes, seeded with `rng(seed)`, at most about 80 shapes (old laptop), every shape a pure function of s. Do not cover the caption band with bright or dense shapes.
Test: `Test line. // <character> happy, fx:<id>`. Look at stills at 3 times.

## camera
Add a `CamDef` to `CAM_MOVES` in src/library/cameras.ts (contract in TASK_NOTES). `pose(s, from, o)` is a pure function of time; for s >= dur it returns the pose the camera STAYS in (`from`, unless it is a lasting move like a zoom-in).
Test: `Test line. // <character> happy, cam:<id>`. Look at 3 stills.

## transition
Add a `TransDef` to `TRANS_KIT` in src/library/transitions.ts (contract in TASK_NOTES). Its `def()` helper uses the shared duration; for another duration write `{ id, dur, make }` yourself. Pure function of time. The `set:` swap happens at the midpoint.
Test: `Test line. // set:<background>, trans:<id>`. Look at stills at 0%, 50%, 100%.

## sound
Add the name to `SFX2_NAMES` and a recipe to `RECIPES2` in src/engine/audio/sfx2.ts (SFX_NAMES in sfx.ts is built from both lists; do not edit it). Synthesized and deterministic, no audio files: `P(peak, (r) => render(r, seconds, (t) => ...))` like the others (render fades 3 ms in and 10 ms out; keep peak below 0.9). Check with a small node script (bundle with esbuild) that `synthSfx('<id>', 48000)` is finite and not silent. A Claude cannot listen: say so in the HANDOFF log and ask the human to listen.
Test: `Test line. // <character> happy, sfx:<id>`

## ability (changes the engine itself; rare)
Read the design notes of the matching task in docs/TASK_NOTES.md (T3 hold/give/toss/drop, T10 turn/peek/back, T11 crowd) and "How to add an ability safely". You MAY change critter.ts and director.ts, but every old script must draw exactly as before: `npm run golden` stills before and after, compare. New words must appear in the Studio "Direction words" help automatically. Test with at least two species.
