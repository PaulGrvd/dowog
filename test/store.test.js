import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { sanitize, exportData, importData, emptyState } from '../js/store.js';
import { assets, computeStamp, currentStamp } from '../scripts/stamp.mjs';

test('store: anything becomes a usable state', () => {
  for (const raw of [null, 'x', 42, [], { history: 'no', scores: 3, mods: null, tests: {}, banned: [1, 'a'], live: { ids: [] } }]) {
    const s = sanitize(raw);
    assert.deepEqual(Object.keys(s).sort(), Object.keys(emptyState()).sort());
    assert.ok(Array.isArray(s.history) && Array.isArray(s.tests) && Array.isArray(s.banned));
    assert.equal(s.live, null);
    assert.equal(s.draft, null);
  }
  assert.deepEqual(sanitize({ banned: [1, 'a'] }).banned, ['a']);
  const s = sanitize({ history: [{ ts: 1, items: ['a', 2] }, { ts: 'x', items: [] }, null], voice: false });
  assert.deepEqual(s.history, [{ ts: 1, items: ['a'], sec: 0 }]);
  assert.equal(s.voice, false);
  assert.equal(s.beeps, true);
});

test('store: a profile from before the assessment log keeps its first assessment', () => {
  const s = sanitize({ testedAt: 1000, scores: { hips: 1 } });
  assert.deepEqual(s.tests, [{ ts: 1000, scores: { hips: 1 } }]);
  assert.deepEqual(sanitize({ tests: [{ ts: 5, scores: { hips: 0 } }], testedAt: 9, scores: { hips: 2 } }).tests, [
    { ts: 5, scores: { hips: 0 } },
  ]);
});

test('store: a session in progress survives, a broken one is dropped', () => {
  const live = { ids: ['a', 'b'], i: 3, entryTs: null, kind: 'daily', sport: 'golf', ts: 10 };
  assert.deepEqual(sanitize({ live }).live, live);
  assert.equal(sanitize({ live: { ids: ['a'], i: 'x', ts: 1 } }).live, null);
  assert.equal(sanitize({ live: { ids: [1, 2], i: 0, ts: 1 } }).live, null);
  assert.equal(sanitize({ draft: { i: -1, scores: {} } }).draft, null);
  assert.deepEqual(sanitize({ history: [{ ts: 1e300, items: [] }], testedAt: 1e300 }).history, []);
  assert.equal(sanitize({ testedAt: 1e300 }).testedAt, null);
});

test('store: export then import gives the same profile, and rejects other files', () => {
  const state = sanitize({ name: 'Paul', scores: { hips: 0 }, history: [{ ts: 1, sec: 60, items: ['a'] }], live: { ids: ['a'], i: 0, ts: 1 } });
  const back = importData(exportData(state));
  assert.deepEqual(back, { ...state, live: null });
  assert.equal(importData('not json'), null);
  assert.equal(importData('{"state":{}}'), null);
  assert.equal(importData('[]'), null);
});

test('release: the service worker caches every script and its stamp matches the files', () => {
  const list = assets();
  for (const file of readdirSync(new URL('../js/', import.meta.url))) assert.ok(list.includes(`js/${file}`), `js/${file} not cached`);
  for (const file of ['./', 'styles.css', 'manifest.webmanifest']) assert.ok(list.includes(file));
  assert.equal(currentStamp(), computeStamp(), 'run `npm run stamp` before publishing');
});
