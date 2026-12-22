// Stamps sw.js with a cache name derived from the content of the cached files,
// so that a release can never ship with a stale cache name. Run: npm run stamp
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root));

export function assets() {
  const sw = read('sw.js').toString();
  return [...sw.match(/const ASSETS = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

export function computeStamp() {
  const hash = createHash('sha1');
  for (const path of assets()) hash.update(path).update(read(path === './' ? 'index.html' : path));
  return `dowog-${hash.digest('hex').slice(0, 10)}`;
}

export const currentStamp = () => read('sw.js').toString().match(/const CACHE = '([^']+)';/)[1];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const stamp = computeStamp();
  writeFileSync(new URL('sw.js', root), read('sw.js').toString().replace(/const CACHE = '[^']+';/, `const CACHE = '${stamp}';`));
  console.log(stamp);
}
