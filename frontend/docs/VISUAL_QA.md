# VISUAL QA: look at your own output

Claude cannot watch video, but CAN look at PNG images. Always render stills and view them before telling the human a visual is done. A previous session skipped this and shipped art in the wrong style.

## Method A: Claude in claude.ai / any sandbox with Chromium + esbuild (worked in session 1)

The sandbox had Playwright's Chromium at /opt/pw-browsers and esbuild at /opt/npm-tools/node_modules/.bin/esbuild. No network.
1. Copy `src/engine` (all but safe.ts, captions.ts, player.ts, exporter.ts, fonts.ts: they need nothing here) and `src/library` into a scratch folder, e.g. /home/claude/p/src. Add a tsconfig (strict, noUnusedLocals, erasableSyntaxOnly, verbatimModuleSyntax, lib DOM) and run `tsc -p .` to typecheck.
2. Create `harness.ts` next to `src`:
```ts
import { Renderer } from './src/engine';
import { scenes } from './src/library/scenes';
(window as unknown as { shot: (id: string, t: number, s: number) => string }).shot = (id, t, s) => {
  const def = scenes.find((x) => x.id === id);
  if (!def) throw new Error('no scene ' + id);
  const r = new Renderer(s);
  r.draw(def.build(), t);
  return r.canvas.toDataURL('image/png');
};
```
(The scenes list imports demo.ts which imports captions? No. cast.ts and demo.ts only need engine core. If a scene imports something else from the engine index, copy it too.)
3. Create `render.cjs`:
```js
const { chromium } = require('playwright');
const fs = require('fs');
const [,, id, scale, ...times] = process.argv;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await p.setContent('<html><body></body></html>');
  await p.addScriptTag({ path: '/home/claude/p/out/h.js' });
  for (const t of times) {
    const url = await p.evaluate(([i, tt, s]) => window.shot(i, tt, s), [id, parseFloat(t), parseFloat(scale)]);
    fs.writeFileSync(`/home/claude/p/out/${id}_${t}.png`, Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close();
})();
```
4. Build and render:
`esbuild harness.ts --bundle --format=iife --outfile=out/h.js` then `NODE_PATH=/opt/npm-tools/node_modules node render.cjs cast-sheet 0.5 0.7 1.5 2.9`
5. View the PNGs with the image viewer tool. Use PIL to tile several frames into one contact sheet to save effort.
Gotchas: `/bin/sh` does NOT expand `{a,b}` in mkdir. Edits to files in the human's project must be copied back (the sandbox filesystem resets between tasks).

Note (session 2): `scene.ts` now imports a type from `audio/sfx.ts`, so copy `src/engine/audio/` too. If your session reaches the project only through file read/write tools, you have no shell on the human's machine: test in your sandbox, then ask the human to run typecheck.

## Method B: Claude Code on the human's machine

`npm run studio`, open http://localhost:5174/studio.html, scrub, press "Save cover PNG" for any frame, and look at the downloaded PNG. If Playwright is installed (`npm i -D playwright`, `npx playwright install chromium`) a script can open the Studio, seek, and screenshot the canvas.

## Method C: ask the human

The Studio's "Save cover PNG" button saves the current frame at 1080x1920. Ask the human to upload frames. Claude can read images.

## Method D: only file tools on the human's machine, sandbox with Chromium (worked in session 7)

You cannot run anything on the human's machine, but your sandbox can render. Cost: reading and re-writing about 55 KB of source. Worth it for any visual change.
1. Read the files you need with the file tools, write them into /home/claude/p/src with bash heredocs. Skip what a render does not need: `safe.ts captions.ts player.ts exporter.ts fonts.ts captionfile.ts camera.ts`, `audio/*`, `scenes/demo.ts`, `scenes/cast.ts`. `script.ts` only needs the `Beat` type.
2. Replace what you skipped with tiny stubs so imports resolve: `engine/captions.ts` = `export interface Cue { start: number; end: number; text: string }`; `engine/audio/sfx.ts` = the `SFX_NAMES` list (copy it from the real file), `SfxName`, `SfxCue`. Trim `engine/index.ts` to export only what exists. Use a `scenes/index.ts` that lists only `duo`.
3. tsconfig as in method A. `tsc -p .` must pass. Remember this typechecks YOUR COPY: tell the human to run `npm run typecheck` on the real project.
4. Harness that takes a direction string, so one scene shows any move or face:
```ts
import { Renderer } from './src/engine';
import { duo } from './src/library/scenes/duo';
const w = window as unknown as { shot: (dir: string, t: number, s: number) => string };
w.shot = (dir, t, s) => {
  const inst = duo.build();
  inst.setBeats?.(dir ? [{ line: 1, start: 0, end: 1.5, dir }] : []);
  const r = new Renderer(s);
  r.draw(inst, t);
  return r.canvas.toDataURL('image/png');
};
```
5. Bundle: `/opt/npm-tools/node_modules/.bin/esbuild harness.ts --bundle --format=iife --outfile=out/h.js`. Render with Playwright from node: `export NODE_PATH=/opt/npm-tools/node_modules PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`, launch chromium, `setContent`, `addScriptTag({path:'out/h.js'})`, then `page.evaluate(([d,t,s]) => window.shot(d,t,s), [dir, t, scale])` per frame and write the PNG from the data URL.
6. Tile with PIL (installed). Crop each frame to the characters (at scale 0.35: x 0..378, y 95..385) and paste 3 columns (3 moments) by N rows (one move per row). Look at it with the image viewer. Zoom in (scale 0.8, crop one character) for anything that looks off.
Times to use for a move of length `dur`: 0.2, 0.5, 0.8 times `dur`. Move lengths are in `library/actions.ts`.
Gotchas: `mkdir -p a/{b,c}` makes a folder literally named `{b,c}` in /bin/sh. Check `ls` after writing; a failed write only shows up as a later typecheck error. The leftover folder from an older session may contain stale files: delete them.

## Method E: new standalone art with only file tools (worked in session 8)

Cheaper than D when your new code only needs `g`, `shape`, `text`, `organic` and `style.ts` (props, backgrounds, effects).
1. In the sandbox, write a SHORT engine stand-in (same public types as `item.ts`, only the drawing you need), plus real copies of `math.ts` `rng`, `shapes.ts` `organic`/`smooth`, and `library/style.ts`.
2. Develop and render your new files there (`tsc`, `esbuild`, Playwright are on the PATH or in /opt/npm-tools). Fredoka: `npm i @fontsource/fredoka`, embed the woff2 as a data URL.
3. Write the finished files to the project, then compare byte sizes: `get_file_info` on the project file vs `stat -c %s` on yours. A mismatch means a copying error.
4. Tell the human to run `npm run typecheck`: the stand-in is not the real engine.

## Method F: GitHub clone + only the newer files (worked in session 11; cheapest)

The project is on GitHub (kayicp/tools, folder `frontend`). The pushed copy may be OLDER than the human's disk, so never write from it blindly.
1. Clone it read-only into the sandbox, copy `frontend/` to a scratch folder, `npm ci`.
2. Find what changed: compare `list_directory_with_sizes` on the human's folders with local sizes (1 KB = 1024 bytes). In S11 the engine was identical.
3. Read only the changed files you need, write them into the scratch copy, and check byte sizes with `get_file_info`. Stub what you do not need (e.g. `props/index.ts` with an empty `PROP_KIT`).
4. `npx tsc -p tsconfig.studio.json`, then bundle a small harness (`npx esbuild`) and render with Playwright. Say what you stubbed.
Tip: use a magenta `background` and count magenta pixels to catch empty edges.

## Method G: `node tools/shot.mjs` (S21; best when you have a shell and Playwright)

Clone (or use the project), `npm ci`, write a jobs file `[{"name":"x","scene":"stage","t":1.5,"scale":0.5,"dirs":["cat:orange@left happy, dog@center happy"]}]`, run `node tools/shot.mjs ../out jobs.json`. Row i of `dirs` covers 3*i to 3*i+3 s. It prints the director's warnings and writes PNGs. Tile with PIL, then look. Works in Claude sandboxes (finds /opt/npm-tools Playwright).

## What to look at

- cast-sheet at times 0.7, 1.5, 2.9, 4.3, 5.7, 7.1, 8.5, 9.9, 11.3 = the 9 expressions.
- cast-motion at 1.0, 2.0, 3.35, 3.8, 6.0, 10.0.
- Compare against docs/reference images and docs/STYLE_GUIDE.md checklist.
