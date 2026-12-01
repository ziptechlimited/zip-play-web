// src/shared is a synced copy of the server's shared code. Fail if it was
// edited here instead of in the server project (then run `npm run sync` there).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const stampPath = join(root, 'src/shared/SYNCED.json');
const COPIES = ['src/shared/engine', 'src/shared/content/bundle.json', 'public/sounds'];

const files = (p) => (!existsSync(p) ? [] : statSync(p).isFile() ? [p] : readdirSync(p).flatMap((f) => files(join(p, f))));
const entries = COPIES.flatMap((c) => files(join(root, c))).map((f) => [relative(root, f).split(sep).join('/'), readFileSync(f)]);
const h = createHash('sha256');
for (const [path, content] of entries.sort((a, b) => (a[0] < b[0] ? -1 : 1))) h.update(path).update('\0').update(content).update('\0');

if (!existsSync(stampPath)) {
  console.error('✗ src/shared/SYNCED.json missing: run `npm run sync` in the server project.');
  process.exit(1);
}
const { fingerprint } = JSON.parse(readFileSync(stampPath, 'utf8'));
if (fingerprint !== h.digest('hex')) {
  console.error('✗ src/shared was edited by hand. Make the change in server/ and run `npm run sync` there.');
  process.exit(1);
}
console.log('✓ src/shared matches the server copy');
