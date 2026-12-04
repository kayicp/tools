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

## What to look at

- cast-sheet at times 0.7, 1.5, 2.9, 4.3, 5.7, 7.1, 8.5, 9.9, 11.3 = the 9 expressions.
- cast-motion at 1.0, 2.0, 3.35, 3.8, 6.0, 10.0.
- Compare against docs/reference images and docs/STYLE_GUIDE.md checklist.
