import test from 'node:test';
import assert from 'node:assert/strict';
import { MEASURES, SPORTS, ZONES } from '../js/data.js';
import { cleanValues, groupScore, globalScore, scoresFromMeasures, sportLevel, parseLink, zonePct, PARTS } from '../js/measures.js';
import { sanitize } from '../js/store.js';

const LINK = '#mesures=2026-01-07;sh-int:67,73;sh-ext:100,100;oh-flex:100,100;oh-squat:42;th-rot:94,94;hp-ext:0,0;hp-flex:100,100;hp-abd:71;post:100,100;an-flex:100,100';

test('measures: every measure informs a known zone, every sport has notes', () => {
  const zones = new Set(ZONES.map((z) => z.id));
  for (const part of PARTS) assert.ok(zones.has(part.zone), part.id);
  assert.equal(new Set(PARTS.map((p) => p.id)).size, PARTS.length);
  for (const sport of SPORTS) {
    assert.ok(sport.info.length >= 2, sport.id);
    for (const id of Object.keys(sport.zones)) assert.ok(zones.has(id), `${sport.id}: ${id}`);
  }
});

test('measures: a link gives the values, the scores and the weak zones', () => {
  const { ts, values } = parseLink(LINK);
  assert.equal(new Date(ts).getFullYear(), 2026);
  assert.equal(Object.keys(values).length, PARTS.length);
  const group = (id) => groupScore(MEASURES.find((g) => g.id === id), values);
  assert.equal(group('shoulders'), 85);
  assert.equal(group('thorax'), 94);
  assert.equal(group('ankles'), 100);
  assert.ok(globalScore(values) > 70 && globalScore(values) < 95);
  // The weakest measure decides: hip external rotation at 0 makes the glutes a priority.
  assert.deepEqual(scoresFromMeasures(values), { shoulders: 2, thoracic: 1, glutes: 0, adductors: 2, hamstrings: 3, ankles: 3 });
});

test('measures: junk is dropped', () => {
  assert.deepEqual(cleanValues({ 'sh-int': [50, 120], 'oh-squat': -1, 'hp-abd': '71', nope: 3, 'th-rot': [10, 20] }), { 'th-rot': [10, 20] });
  assert.equal(parseLink('#other'), null);
  assert.equal(parseLink('#mesures=%E0%A4%A'), null);
  assert.equal(parseLink('#mesures=sh-int:abc'), null);
  assert.deepEqual(sanitize({ measures: [{ ts: 2, values: { 'oh-squat': 40 } }, { ts: 1, values: { 'oh-squat': 30 } }, { ts: 3, values: {} }, 'x'] }).measures.map((m) => m.ts), [1, 2]);
});

test('measures: sport level stays within 0-10 and follows the measures', () => {
  const golf = SPORTS.find((s) => s.id === 'golf');
  const profile = { scores: {} };
  const stiff = Object.fromEntries(PARTS.map((p) => [p.id, p.sides ? [0, 0] : 0]));
  const supple = Object.fromEntries(PARTS.map((p) => [p.id, p.sides ? [100, 100] : 100]));
  const low = sportLevel(golf, profile, stiff);
  const high = sportLevel(golf, profile, supple);
  assert.ok(low >= 0 && high <= 10 && high > low + 3);
  assert.equal(zonePct(profile, 'neck', supple), 75); // unmeasured zone: neutral self-assessment
});
