# Motion Engine (for AI agents and humans)

Makes vertical (9:16, 1080x1920) animated explainer videos for TikTok, drawn in code.
Browser only. No backend. No image generators. Output is a real mp4, rendered frame by frame.

The rest of `frontend/` (App.tsx, vite.config.ts, ../backend) is an unrelated ICP template. Do not touch it.

## STATUS (read first)

Current state, next steps and history live in `docs/HANDOFF.md` only. Look there.

## Run

- `npm run studio` opens http://localhost:5174/studio.html (needs desktop Chrome: WebCodecs).
- `npm run typecheck` type-checks engine, studio and library only (the ICP template files are excluded on purpose).
- tsconfig has `erasableSyntaxOnly`, `verbatimModuleSyntax`, `noUnusedLocals`: no enums, no constructor parameter properties, use `import type`, no unused imports.

## Map

```
src/engine/    the engine. Generic. No story content here.
  item.ts        scene graph: Item (group), Shape (SVG path), TextItem, gradients, shadows, layers
  shapes.ts      path builders: rect roundRect ellipse circle polygon star smooth blob
  timeline.ts    seek-safe tweens: tl.to / tl.set / tl.pop / tl.fade
  ease.ts        easing curves (outBack = pop, outBounce, outElastic ...)
  scene.ts       defineScene, SceneInstance, Renderer (Canvas2D, scale 1 = 1080x1920)
  stage.ts       W, H, TikTok zones, SAFE, CAPTION_BAND  <- the ONLY place for layout numbers
  safe.ts        preview overlay + auditSafeZones()
  captions.ts    Captions item (pop, wrap, word highlight) + parseSrt()
  script.ts      script lines -> times, captions and Beats (directions). Pure.
  player.ts      preview player (play/seek, voiceover as master clock)
  exporter.ts    exportMp4 (mediabunny + WebCodecs), exportCover, downloadBlob
  fonts.ts       loadFonts
src/studio/    the Studio UI (plain TypeScript, no React)
src/library/   CONTENT: everything reusable that is not engine
  director.ts    script direction words -> character animation (who talks, face, moves, sounds)
  actions.ts     named character moves (hop, wave, fall-over ...). Add new moves here.
  scenes/        one file per video. Register it in scenes/index.ts
  characters/    (to create) one file per character: makeBun(), makeRat() ...
  props/         (to create) coin, carrot, shop stand ...
  backgrounds/   (to create) meadow, town street, room ...
```

## Story-agnostic pipeline (read docs/PIPELINE.md)

Builders never see the story. Another AI writes a script and a `brief.json` that uses only ids from `docs/CATALOG.md`.
- Building an asset (character, prop, background, action): build it generically, so it works in any story. Then change its status to BUILT in CATALOG.md and note its rig and parameters.
- Assembling an episode: read only the brief. Never ask for the plot.
- Docs: `docs/PIPELINE.md`, `docs/BRIEF_SPEC.md`, `docs/CATALOG.md`, `docs/WRITER_PROMPT.md`.

## Hard rules

1. **A frame is a pure function of time t.** `update(t)` and timeline tweens must set values from t. Never accumulate (`x += 1`), never `Math.random()` (use `rng(seed)`), never `Date.now()`, never read the DOM. This is what makes scrubbing and export correct.
2. **Design space is 1080x1920.** Never use real pixels or window size.
3. **Layout numbers live in `stage.ts`.** Do not hardcode safe margins elsewhere.
4. **Mark what matters with `important: true`** (characters, key props, captions). Do NOT mark backgrounds or decoration. Then run "Audit safe zones" in the Studio. It only checks marked items.
5. **No CapCut. The Studio burns in captions** from the human's .srt/.json/.txt file, in `CAPTION_BAND` (y 1020-1320). Keep faces and key action in `ACTION_ZONE` (y 260-1000). Scenery may continue behind the band. Scenes never include `Captions` themselves.
6. Fonts: `import '@fontsource/<font>/<weight>.css'`, then `await loadFonts([...])`. Canvas silently falls back to a default font otherwise.
7. Scene state lives inside `build()`. No module-level mutable state.
8. Export never includes the overlay. Keep it that way.
9. `layer: true` is needed when an item is a group of overlapping parts and you fade, blur, shadow or blend it as one. Without it each child gets the effect separately. Layers cost performance: use sparingly.

## TikTok layout

TikTok publishes no official numbers for normal posts, and the UI moves with caption length and app updates. Third-party guides disagree (top 108-260px, bottom 320-672px, right rail 120-185px). `stage.ts` uses conservative values:
- top 260px, bottom 520px (y 1400+), right rail x 920+ for y 880-1400, 60px side margins.
- `SAFE` (860x1140) is safe everywhere. `SAFE_WIDE` is full width but only above y 880.
- Captions sit just below the middle (`CAPTION_BAND`, y 1020-1320).
- Verify on a real phone (private draft) and adjust `stage.ts` only.

## Writing a scene

```ts
export const myScene = defineScene({
  id: 'my-scene', title: 'My scene', duration: 20,
  build() {
    const tl = new Timeline();
    const root = g({ name: 'root' });
    // 1. background items (not important)
    // 2. characters/props (important: true), built from src/library
    // 3. tl.pop(item, 1.0); tl.to(item, 'x', { from: -200, to: 400, start: 2, dur: 0.8, ease: 'outBack' })
    // 4. root.add(new Captions(cues))
    return { root, timeline: tl, background: '#bfeaff', update(t) { /* pure function of t */ } };
  },
});
```
Register in `src/library/scenes/index.ts`. Use `src/library/scenes/demo.ts` as the reference.

Timing: voiceover comes first. Cue times = scene times. Sound effects: return `sfx: [{ t, name }]` from build() (names in `engine/audio/sfx.ts`). The human loads voice, captions and music in the Studio.

## Visual style

`docs/STYLE_GUIDE.md` is the only authority: flat 3-tone, NO gradients, NO outlines, NO blur. (demo.ts predates it. Do not copy its look.)

Motion rules:
- Everything appearing uses `pop` (outBack). Nothing just appears.
- Idle life: breathing (scaleY +-2%), blink every 3-4s (eyes scaleY to 0.1 for 0.12s), small bob.
- Squash and stretch: when something lands, scaleY down and scaleX up for ~0.1s, then settle.
- Anticipation: dip before a jump (inBack). Follow-through: ears and tails lag the body by 0.05-0.1s.
- Stagger groups of things by 0.05-0.15s. Nothing important moves in perfect sync.
Rigging convention: a character is a tree of named Items with pivots (`originX/Y`): `body`, `head`, `earL`, `earR`, `armL`, `armR`, `eyes`, `mouth`. Expose `makeX(opts)` returning the root Item. Expressions = alternate eye/mouth Items toggled with `visible` from `update(t)`.

## Conventions

- One character per file in `src/library/characters/`, exports `makeName(opts?: {...}): Item`.
- Keep a short note at the top of each library file: what it is, rig names, how to pose it.
- Prefer small, composable functions over big scene files.
- Update STATUS and Known issues in this file when you learn something.

## Directing (script lines drive characters)

A scene opts in with `makeDirector({ ...characters })` (see `library/scenes/duo.ts`). The Studio then passes each script row's Direction words to `inst.setBeats(beats)`; the scene's `sfx` must be a getter so it follows the beats. Rule 1 still holds: the beats are fixed input, `apply(t)` is a pure function of t and the beats. Details: HANDOFF.md, Session 3.

## Export

Studio, Export MP4: renders every frame at an exact time at 1080x1920, H.264 via WebCodecs, 14 Mbps, with captions and the audio mix (voice + ducked music + effects, `engine/audio/mix.ts`) as AAC. Falls back to VP9 if H.264 is unavailable. If the browser has no AAC encoder, `@mediabunny/aac-encoder` (WASM) is used. Length = scene duration; longer voiceover is cut.

## Known issues / unverified

- Newer mediabunny docs use `quality: new Quality('high')`; this code uses numeric `bitrate`.
- Linux Chrome may lack H.264 encoding. (AAC is covered by the WASM add-on.)
- Old hardware: preview and export may be slow. Use Draft preview.
- Audit marks only what is flagged important and checks at 0.2s steps.

## Roadmap

1. Verify v0.1 (see STATUS).
2. Character kit: Bun the bunny, Rat, with the quality bar above.
3. Props: coin, carrot, stall. Backgrounds: meadow, town street.
4. Particles helper (seeded), text effects, screen shake, camera (pan/zoom wrapper).
5. Studio: SRT import button, cue editor, scene list from URL.
6. Optional: headless batch export with Playwright.
