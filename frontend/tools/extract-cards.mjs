// Pulls the BUILDER CARDS out of a pasted Prompt-3 (or Prompt-4) result and checks each for story leaks.
// Run: npm run cards                      (reads docs/story/runs/p3.txt)
//      npm run cards -- docs/story/runs/p4-ep3.txt
// Good cards go to docs/cards/<ID>.md and docs/cards/INDEX.md. Cards that leak go to docs/story/runs/rejected/ (never to docs/cards/).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2] ?? 'docs/story/runs/p3.txt';
const file = path.isAbsolute(arg) ? arg : path.resolve(root, arg);
if (!fs.existsSync(file)) {
  console.error(`File not found: ${file}\nSave the whole Prompt 3 result there first.`);
  process.exit(1);
}
const text = fs.readFileSync(file, 'utf8');
const cardsDir = path.join(root, 'docs/cards');
const rejDir = path.join(root, 'docs/story/runs/rejected'); // story side only: rejected cards still contain story words
fs.mkdirSync(rejDir, { recursive: true });
fs.mkdirSync(cardsDir, { recursive: true }); // git does not keep empty folders, so a fresh clone has no docs/cards

// 1. story names from the NAME MAP section (last one wins)
function lastSection(name) {
  const re = new RegExp(`#####\\s*SECTION:\\s*${name}\\s*#####([\\s\\S]*?)(?=#####\\s*SECTION:|$)`, 'gi');
  let m, last = '';
  while ((m = re.exec(text)) !== null) last = m[1];
  return last;
}
const names = new Set();
for (const line of lastSection('NAME MAP').split('\n')) {
  if (!line.includes('|') || /^[\s|:-]+$/.test(line) || /story name/i.test(line)) continue;
  const first = line.split('|').map((c) => c.trim()).find((c) => c.length > 0) ?? '';
  const name = first.replace(/[*_`"“”']/g, '').replace(/^[-\d.\s]+/, '').trim();
  if (name.length < 3) continue;
  names.add(name);
  for (const w of name.split(/\s+/)) if (/^[A-Za-z]{4,}$/.test(w)) names.add(w);
}
const BANNED = ['episode', 'chapter', 'cliffhanger', 'villain', 'hero', 'secret', 'twist', 'because'];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 2. cards (a later copy of the same id wins)
const found = new Map();
for (const m of text.matchAll(/===== BUILDER CARD =====[\s\S]*?===== END CARD =====/g)) {
  const body = m[0];
  const id = /CARD ID:\s*([^\s|]+)/.exec(body)?.[1];
  if (!id || id.includes('[[')) continue; // an echoed template, not a real card
  found.set(id, body);
}

// 3. check and write
const old = new Map();
const indexPath = path.join(cardsDir, 'INDEX.md');
if (fs.existsSync(indexPath)) {
  for (const line of fs.readFileSync(indexPath, 'utf8').split('\n')) {
    const c = line.split('|').map((x) => x.trim());
    if (c.length >= 6 && /^[A-Z]-/.test(c[1])) old.set(c[1], c[4]);
  }
}
const rows = [];
let rejected = 0;
for (const [id, body] of found) {
  const type = /TYPE:\s*([a-z]+)/.exec(body)?.[1] ?? '?';
  const asset = /^(?:STAGE )?ID:\s*(.+)$/m.exec(body)?.[1]?.trim() ?? '-';
  const problems = [];
  for (const n of names) if (new RegExp(`\\b${esc(n)}\\b`, 'i').test(body)) problems.push(`story name "${n}"`);
  for (const w of BANNED) if (new RegExp(`\\b${w}\\b`, 'i').test(body)) problems.push(`word "${w}"`);
  if (/\[\[|\]\]/.test(body)) problems.push('unfilled [[ ]] field');
  if (problems.length) {
    rejected++;
    fs.writeFileSync(path.join(rejDir, `${id}.md`), `<!-- REJECTED: ${problems.join('; ')} -->\n${body}\n`);
    console.log(`REJECTED ${id} (${type}): ${problems.join('; ')}`);
  } else {
    fs.writeFileSync(path.join(cardsDir, `${id}.md`), body + '\n');
    rows.push(`| ${id} | ${type} | ${asset} | ${old.get(id) ?? 'OPEN'} |`);
  }
}
const header = [
  '# CARDS (story-free build tasks for builder Claudes)',
  '',
  'Builder: pick an OPEN card, read ONLY that card file, follow it (its STEP 0 existence check first), then set the status here to BUILT or SKIPPED-EXISTS (alias of x). Do the `stage` card last.',
  '',
  '| Card | Type | Asset id | Status |',
  '|---|---|---|---|',
];
fs.writeFileSync(indexPath, [...header, ...rows, ''].join('\n'));
console.log(`\n${rows.length} cards written to docs/cards/ (index: docs/cards/INDEX.md), ${rejected} rejected.`);
console.log(`Story names checked against: ${names.size ? [...names].join(', ') : '(NAME MAP section not found!)'}`);
if (rejected) console.log('Rejected cards are in docs/story/runs/rejected/ (NOT in docs/cards/). Send them back to DeepSeek: "Your card contains story words. Redo it with only generic words."');
if (names.size === 0) console.log('WARNING: no NAME MAP found, so story names could not be checked. Check the cards by eye.');
