// Builds the ready-to-copy prompts: docs/story/src/P1..P4.md -> docs/story/ready/P1..P4.md
// Run: npm run prompts   (re-run any time docs/CATALOG.md or a source file changes)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'docs/story/src');
const outDir = path.join(root, 'docs/story/ready');
fs.mkdirSync(outDir, { recursive: true });

function include(name) {
  const p = name.startsWith('docs/') ? path.join(root, name) : path.join(srcDir, name);
  if (!fs.existsSync(p)) throw new Error(`include not found: ${name}`);
  return fs.readFileSync(p, 'utf8').trimEnd();
}

const files = fs.readdirSync(srcDir).filter((n) => /^P\d\.md$/.test(n)).sort();
if (files.length === 0) throw new Error('no P*.md in docs/story/src');
for (const f of files) {
  const text = fs.readFileSync(path.join(srcDir, f), 'utf8').replace(/\{\{include:([^}]+)\}\}/g, (_m, n) => include(n.trim()));
  fs.writeFileSync(path.join(outDir, f), text);
  console.log(`wrote docs/story/ready/${f}  (${text.split(/\s+/).length} words)`);
}
console.log('Copy a whole ready file, paste it into a new DeepSeek chat, then paste the input under the last line.');
