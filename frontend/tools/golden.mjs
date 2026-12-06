#!/usr/bin/env node
/**
 * Golden stills + speed test (T17).
 *   node tools/golden.mjs            render ~130 fixed stills into golden-out/now/, compare with golden-out/baseline/, time frames
 *   node tools/golden.mjs --accept   after you LOOKED at the stills and they are right: make them the new baseline
 *   node tools/golden.mjs --speed    only the speed test        node tools/golden.mjs --stills   only the stills
 * Needs Playwright (not part of the project): npm i -D playwright && npx playwright install chromium
 * Run it from the frontend folder. Same machine + same browser = same pixels, so compare only with runs from the same computer.
 */
import { build } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const outRoot = path.join(root, 'golden-out');
const nowDir = path.join(outRoot, 'now');
const baseDir = path.join(outRoot, 'baseline');
const bundleDir = path.join(outRoot, 'bundle');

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
  console.error('Playwright is missing. Run in the frontend folder:\n  npm i -D playwright\n  npx playwright install chromium\n(It is a dev tool only; the Studio does not need it.)');
  process.exit(1);
}

if (has('--accept')) {
  if (!fs.existsSync(nowDir)) {
    console.error('Nothing to accept: run `node tools/golden.mjs` first and look at golden-out/now/.');
    process.exit(1);
  }
  fs.rmSync(baseDir, { recursive: true, force: true });
  fs.cpSync(nowDir, baseDir, { recursive: true });
  console.log(`Baseline updated from golden-out/now (${fs.readdirSync(nowDir).length} files).`);
  process.exit(0);
}

// 1) Bundle the harness with Vite (same tool as the Studio, so fonts and imports behave the same).
await build({
  root,
  configFile: false,
  logLevel: 'error',
  build: {
    outDir: bundleDir,
    emptyOutDir: true,
    minify: false,
    assetsInlineLimit: 100_000_000,
    lib: { entry: path.join(root, 'tools/golden/harness.ts'), formats: ['iife'], name: 'goldenBundle', fileName: () => 'h.js' },
  },
});

const { chromium } = await loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message));
page.on('console', (m) => (m.type() === 'error' ? console.log('CONSOLE ERROR:', m.text()) : undefined));
await page.setContent('<html><body></body></html>');
await page.addScriptTag({ path: path.join(bundleDir, 'h.js') });
await page.evaluate(() => window.golden.init());
const cat = await page.evaluate(() => window.golden.catalog());

// 2) The list of stills. Built from the registries, so new faces, moves, backgrounds, fx, cameras and transitions are covered by themselves.
const S = 0.5;
const stills = [];
const add = (name, scene, t, dirs) => stills.push({ name, spec: { scene, t, scale: S, dirs } });
for (const t of [0.7, 1.5, 2.9, 4.3, 5.7, 7.1, 8.5, 9.9, 11.3]) add(`cast-sheet_${t}`, 'cast-sheet', t);
for (const t of [1.0, 2.0, 3.35, 3.8, 6.0, 10.0]) add(`cast-motion_${t}`, 'cast-motion', t);
for (const t of [0.5, 3]) add(`bg-sheet_${t}`, 'bg-sheet', t);
add('prop-sheet_1', 'prop-sheet', 1);
for (const t of [0.7, 4.3]) add(`cast-species_${t}`, 'cast-species', t);
add('cast-palettes_1', 'cast-palettes', 1);
cat.faces.forEach((f, i) => add(`face_${f}`, 'duo', 1, [`bun ${f}, rat ${cat.faces[(i + 4) % cat.faces.length]}`]));
for (const a of cat.actions) for (const t of [0.3, 0.7]) add(`move_${a}_${t}`, 'duo', t, [`bun ${a}, rat ${a === 'hop' ? 'nod' : 'hop'}`]);
for (const b of cat.backgrounds) for (const m of b.moods) add(`bg_${b.id}_${m}`, 'duo', 0.5, [`set:${b.id}:${m}, bun happy, rat smug`]);
// An effect is photographed at 40% of its own length (some last only 0.5 s).
for (const f of cat.fx) add(`fx_${f.id}`, 'duo', Math.min(1.2, Math.round(f.dur * 40) / 100), [`fx:${f.id}, bun cheer`]);
for (const c of cat.cams) add(`cam_${c}`, 'duo', 0.6, [`cam:${c}${c === 'follow' ? ':bun' : ''}, bun happy, rat smug`]);
for (const tr of cat.trans) add(`trans_${tr}`, 'duo', 0.4, [`trans:${tr}, bun happy`]);
add('stage_cast', 'stage', 1, ['pig happy, cat:orange@right smug, fox:white@left shocked']);

// 3) Render and compare.
const doStills = !has('--speed');
const doSpeed = !has('--stills');
if (doStills) {
  fs.rmSync(nowDir, { recursive: true, force: true });
  fs.mkdirSync(nowDir, { recursive: true });
  const hashes = {};
  const oldHashes = fs.existsSync(path.join(baseDir, 'hashes.json')) ? JSON.parse(fs.readFileSync(path.join(baseDir, 'hashes.json'), 'utf8')) : null;
  const changed = [];
  const fresh = [];
  for (const { name, spec } of stills) {
    let r;
    try {
      r = await page.evaluate((s) => window.golden.still(s), spec);
    } catch (e) {
      console.log(`FAILED ${name}: ${e.message.split('\n')[0]}`);
      changed.push({ name, why: 'error' });
      continue;
    }
    hashes[name] = r.hash;
    fs.writeFileSync(path.join(nowDir, `${name}.png`), Buffer.from(r.png.split(',')[1], 'base64'));
    if (!oldHashes) continue;
    if (!(name in oldHashes)) fresh.push(name);
    else if (oldHashes[name] !== r.hash) {
      const basePng = path.join(baseDir, `${name}.png`);
      const share = fs.existsSync(basePng)
        ? await page.evaluate(([a, b]) => window.golden.diff(a, b), [r.png, `data:image/png;base64,${fs.readFileSync(basePng).toString('base64')}`])
        : 1;
      changed.push({ name, why: `${(share * 100).toFixed(2)}% of pixels differ` });
    }
  }
  fs.writeFileSync(path.join(nowDir, 'hashes.json'), JSON.stringify(hashes, null, 1));
  console.log(`\nSTILLS: ${stills.length} rendered into golden-out/now/`);
  if (!oldHashes) console.log('No baseline yet. LOOK at the stills, and if they are right: node tools/golden.mjs --accept');
  else {
    const gone = Object.keys(oldHashes).filter((n) => !(n in hashes));
    console.log(`vs baseline: ${stills.length - changed.length - fresh.length} same, ${changed.length} changed, ${fresh.length} new, ${gone.length} gone`);
    for (const c of changed) console.log(`  CHANGED ${c.name}: ${c.why}`);
    for (const n of fresh) console.log(`  NEW     ${n}`);
    for (const n of gone) console.log(`  GONE    ${n}`);
    if (changed.length || fresh.length) console.log('Look at the changed stills. If the change is wanted: node tools/golden.mjs --accept');
  }
}

// 4) Speed: milliseconds per frame. 33 ms = 30 fps in a live preview. Export is not real time, so slow only means a longer wait.
if (doSpeed) {
  const busy = ['set:town-street, fx:confetti, bun cheer talk, rat smug', 'prop:jar@center bounce, cam:push-in'];
  const cases = [
    ['duo (bun + rat, meadow)', { scene: 'duo' }],
    ['duo busy (street, confetti, prop, camera)', { scene: 'duo', dirs: busy }],
    ['stage (3 characters)', { scene: 'stage', dirs: ['pig happy talk, cat:orange@right smug, fox:white@left shocked'] }],
    ['bg-sheet (22 backgrounds)', { scene: 'bg-sheet' }],
    ['prop-sheet (26 props)', { scene: 'prop-sheet' }],
    ['cast-species (9 characters)', { scene: 'cast-species' }],
  ];
  console.log('\nSPEED (ms per frame, lower is better; 33 ms = 30 fps live):');
  console.log('scene'.padEnd(44) + 'size'.padEnd(10) + 'avg'.padStart(8) + 'p95'.padStart(8) + 'max'.padStart(8) + '  items layers filters clips');
  const rows = [];
  for (const [label, base] of cases) {
    for (const [scale, size] of [[0.5, '540p'], [1, '1080p']]) {
      const r = await page.evaluate(([s, n]) => window.golden.timing(s, n), [{ ...base, scale }, 90]);
      rows.push({ label, size, ...r });
      console.log(label.padEnd(44) + size.padEnd(10) + r.avg.toFixed(1).padStart(8) + r.p95.toFixed(1).padStart(8) + r.max.toFixed(1).padStart(8) + `  ${String(r.items).padStart(5)} ${String(r.layers).padStart(6)} ${String(r.filters).padStart(7)} ${String(r.clips).padStart(5)}`);
    }
  }
  fs.writeFileSync(path.join(outRoot, 'speed.json'), JSON.stringify(rows, null, 1));
  console.log('(also saved to golden-out/speed.json. Headless Chromium on this computer; the Studio on the t430 uses its real GPU/CPU path.)');
}

await browser.close();
