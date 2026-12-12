#!/usr/bin/env node
/**
 * Render chosen stills (S21). From the frontend folder:
 *   node tools/shot.mjs <outDir> <jobs.json>
 * jobs.json = [{ "name": "pig", "scene": "stage", "t": 1.5, "scale": 0.5, "dirs": ["pig:grey+hat:red@right happy"] }, ...]
 * Writes <outDir>/<name>.png and prints the director's warnings. Row i of `dirs` covers 3*i to 3*i+3 s.
 * A job {"create": "CHARACTER ..."} runs the Studio's Create > Apply first (jobs after it can use the made ids).
 * A job with "audit": true (and `dirs`) runs the Studio's safe-zone audit instead and prints which TikTok zones an important item touches.
 * Needs Playwright (see docs/VISUAL_QA.md). Looks in /opt/npm-tools/node_modules too (Claude sandboxes).
 */
import { build } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [outArg, jobsArg] = process.argv.slice(2);
if (!outArg || !jobsArg) {
  console.error('Usage: node tools/shot.mjs <outDir> <jobs.json>');
  process.exit(1);
}
const out = path.resolve(outArg);
const jobs = JSON.parse(fs.readFileSync(jobsArg, 'utf8'));
fs.mkdirSync(out, { recursive: true });

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    /* try the folders Node does not search by itself */
  }
  for (const dir of [...(process.env.NODE_PATH ?? '').split(path.delimiter), '/opt/npm-tools/node_modules'].filter(Boolean)) {
    try {
      return createRequire(path.join(dir, 'x.js'))('playwright');
    } catch {
      /* next */
    }
  }
  console.error('Playwright is missing: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

await build({
  root,
  configFile: false,
  logLevel: 'error',
  build: {
    outDir: path.join(out, 'bundle'),
    emptyOutDir: true,
    minify: false,
    assetsInlineLimit: 100_000_000,
    lib: { entry: path.join(root, 'tools/golden/shot.ts'), formats: ['iife'], name: 'shotBundle', fileName: () => 'h.js' },
  },
});

const { chromium } = await loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message));
page.on('console', (m) => (m.type() === 'error' ? console.log('CONSOLE ERROR:', m.text()) : undefined));
await page.setContent('<html><body></body></html>');
await page.addScriptTag({ path: path.join(out, 'bundle/h.js') });
await page.evaluate(() => window.shot.init());
for (const j of jobs) {
  if (typeof j.create === 'string') {
    const res = await page.evaluate((t) => window.shot.create(t), j.create);
    console.log('create: made', res.created.join(' ') || 'nothing', res.warnings.length ? '\n  WARN: ' + res.warnings.join('\n  WARN: ') : '');
    continue;
  }
  if (j.audit) {
    const hits = await page.evaluate(([s, d]) => window.shot.audit(s, d), [j.scene, j.dirs]);
    console.log(j.name, hits.length ? 'HITS: ' + hits.join(', ') : 'clean');
    continue;
  }
  const r = await page.evaluate(([s, t, sc, d]) => window.shot.one(s, t, sc, d), [j.scene, j.t, j.scale ?? 0.5, j.dirs]);
  fs.writeFileSync(path.join(out, j.name + '.png'), Buffer.from(r.url.split(',')[1], 'base64'));
  console.log(j.name, r.warn.length ? 'WARN: ' + r.warn.join(' | ') : 'ok');
}
await browser.close();
