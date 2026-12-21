# 05 — Asset contract (art as TSX components)

> STATUS 2026-12-21: decision accepted and built. The folder layout below is the original plan: the real tree is listed in `STATE.md` "Where things live" (props are `items.tsx`, backdrops are `*Strip.tsx` + `style.ts` + `spots.ts`). Backdrops are now horizontal strips (SPEC/03 section E), not 4 layers of 1400 px; the three-tone rule is superseded by SPEC/02 STRUCTURE. "COMMS" no longer exists: names are added straight to `menus.ts` + `implemented.ts`. Character rig, Pose, safe area and slot numbers below are still accurate.

Decision: art is delivered as **React/TSX components with parametric props** (aiai's proposal
accepted). Reason: palette restyling is free, no SVG parsing, Remotion renders React directly.
Tradeoff accepted: art lives in code; swapping to hand-drawn art later means rewriting the
components, but the JSON does not change.

## Layout
```
assets/
  palette.json
  src/
    index.ts            // the only file pipi imports from
    palette.ts          // typed color lookup (reads palette.json)
    shade.ts            // helper: draws a shape with base + shadow + highlight (three-tone rule)
    characters/         // Character component + species heads + accessories + expressions
    backdrops/          // one component per backdrop name
    props/              // one component per prop name
    emotes/             // one component per emote name
  audio/
    sfx/  music/  music.manifest.json  tools/
```
How pipi imports (relative import vs workspace vs path alias) is for pipi + aiai to settle in COMMS.
Audio files are served to Remotion by pipi (public dir / copy step). Keep generated audio small:
mono 16-bit 44.1 kHz for SFX; music as OGG or MP3 if a converter exists, WAV otherwise.
Generated files may be deleted and rebuilt from scripts, so scripts + manifest are the source.

## Coordinate rules (everything is SVG inside the 1080x1920 frame)
- Safe area (adopted from pipi, see SPEC/01): text and key faces in x 120..960, y 240..1260; the right
  button column (x > 780, below y 840) is covered. Slot x centers: far_left 130, left 267, center_left 403,
  center 540, center_right 677, right 813, far_right 950. Prefer the central slots; the app auto-spaces actors.
- Each backdrop declares `groundY` (the pixel row where feet stand). Default 1250 (the safe-area bottom).
- Character drawing box: viewBox `0 0 400 500`, feet contact line at y=480, drawn facing RIGHT.
  The app mirrors for facing left. Default render height ~560 px (back layer smaller, front larger).

## Character component
```ts
type CharacterProps = {
  species: Species;                       // from menus
  colors: { main: ColorName; belly: ColorName; accent: ColorName };
  accessories: Partial<Record<Slot, string>>;
  expression: Expression;                 // the face (eyes + brows + resting mouth)
  mouth: "auto" | "closed" | "open_small" | "open_wide";  // app overrides while speaking
  blink: boolean;                         // true = eyes closed this frame (app drives timing)
  pose: Pose;                             // all optional, default 0 / 1
};
type Pose = {
  bodyRot?: number; headRot?: number; headDx?: number; headDy?: number;   // degrees / px
  armLRot?: number; armRRot?: number; legLRot?: number; legRRot?: number;
  tailRot?: number; earLRot?: number; earRRot?: number;
  squashX?: number; squashY?: number;                                    // scale about the feet
};
```
- aiai defines each part's pivot (shoulder, hip, neck, ear base, tail base) in code and lists
  them, with safe angle ranges, in `assets/README.md`.
- pipi owns the motion: actions (hop, wave, shiver...) and enters are functions
  `frame -> Pose + root transform` in the app. aiai does not animate; aiai only exposes the pose.
- Species differ by head shape, ears, muzzle, tail. Body/limb rig is shared.
- v0 target (creator's choice): **bunny first, then rat**, then a creator look-check before any other
  species. The rig is shared; the other species (cat, bear, fox, dog, pig) come later. Until a species is
  exported, WAM must not be offered it (pipi's prompt builder lists only IMPLEMENTED_SPECIES).

## Other components
```ts
<Backdrop name={BackdropName} />      // returns layers: { sky, far, mid, near } each a component;
                                      // each layer viewBox "0 0 1400 1920" (visible frame is x 160..1240,
                                      // the extra width allows pans). Also exports groundY.
<Prop name={PropName} />              // viewBox "0 0 200 200", origin center-bottom
<Emote name={EmoteName} />            // viewBox "0 0 120 120"
```
Time of day (day/sunset/night/rainy) is a tint overlay applied by pipi. Screen effects, captions,
transitions, camera are all pipi's (code-drawn). aiai may provide art for effects if asked.

## Rules
- Three-tone rule on every filled shape (shade.ts). No SVG blur / drop-shadow filters.
- Names come from `app/src/menus.ts`. If you need a new name, add it via COMMS to kiki first.
- Every component renders with zero props beyond the required ones (sensible defaults).
- Keep each backdrop <= ~150 SVG elements per layer; render speed matters.
- aiai cannot see output. Each art milestone ends with a creator look-check: pipi provides a
  contact-sheet command that renders one PNG per component so the creator can inspect them.
