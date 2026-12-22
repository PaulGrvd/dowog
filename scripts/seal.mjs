// Adds one person's measures to js/sealed.js, encrypted with a code.
// Usage: npm run seal -- "2025-03-10;sh-int:60,80;oh-squat:50" [CODE]
// Without CODE, a random one is generated and printed once: it is stored nowhere.
import { readFileSync, writeFileSync } from 'node:fs';
import { seal, normalizeCode } from '../js/vault.js';
import { parseLink } from '../js/measures.js';
import { SEALED } from '../js/sealed.js';

const [text, given] = process.argv.slice(2);
if (!text || !parseLink(`#mesures=${text}`)) {
  console.error('Give the measures as "YYYY-MM-DD;id:left,right;id:value".');
  process.exit(1);
}
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I
const random = () => [...crypto.getRandomValues(new Uint8Array(10))].map((b) => ALPHABET[b % 32]).join('');
const code = normalizeCode(given ?? random());
if (code.length < 8) {
  console.error('The code needs at least 8 letters or digits: the encrypted data is public.');
  process.exit(1);
}
const entries = [...SEALED, await seal(text, code)];
const file = new URL('../js/sealed.js', import.meta.url);
const head = readFileSync(file, 'utf8').split('\n')[0];
writeFileSync(file, `${head}\nexport const SEALED = ${JSON.stringify(entries, null, 2)};\n`);
console.log(`Code: ${code.replace(/(.{5})(?=.)/g, '$1-')}`);
