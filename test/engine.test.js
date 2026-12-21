import test from 'node:test';
import assert from 'node:assert/strict';
import { ZONES, TESTS, EXERCISES } from '../js/data.js';
import {
  generateSession,
  sessionSeconds,
  exerciseCost,
  holdSeconds,
  priorities,
  zoneWeight,
  buildSteps,
  lastDoneMap,
} from '../js/engine.js';

// Deterministic pseudo-random generator.
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const allScores = (v) => Object.fromEntries(ZONES.map((z) => [z.id, v]));
const gen = (profile, minutes, extra = {}) =>
  generateSession({ profile, minutes, exercises: EXERCISES, zones: ZONES, rng: seeded(1), ...extra });

function timeByZone(session) {
  const t = {};
  for (const ex of session) t[ex.zone] = (t[ex.zone] ?? 0) + holdSeconds(ex);
  return t;
}

test('data: ids are unique and reference known zones', () => {
  const zoneIds = new Set(ZONES.map((z) => z.id));
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
  for (const ex of EXERCISES) {
    assert.ok(zoneIds.has(ex.zone), ex.id);
    for (const a of ex.also) assert.ok(zoneIds.has(a), ex.id);
    assert.ok([1, 2, 3].includes(ex.level), ex.id);
    assert.ok(['debout', 'genoux', 'assis', 'sol'].includes(ex.pos), ex.id);
    assert.ok(ex.sec > 0 && ex.cues.length > 0, ex.id);
  }
});

test('data: every zone has one test with 4 levels and at least 2 easy exercises', () => {
  for (const z of ZONES) {
    const tests = TESTS.filter((t) => t.zone === z.id);
    assert.equal(tests.length, 1, z.id);
    assert.equal(tests[0].levels.length, 4, z.id);
    const easy = EXERCISES.filter((e) => e.zone === z.id && e.level === 1);
    assert.ok(easy.length >= 2, z.id);
  }
});

test('weights: stiffer zones and "plus" weigh more', () => {
  const p = { scores: { hips: 0, neck: 3 }, mods: { neck: 1, quads: -1 } };
  assert.ok(zoneWeight(p, 'hips') > zoneWeight(p, 'ankles'));
  assert.ok(zoneWeight(p, 'neck') > zoneWeight({ scores: { neck: 3 } }, 'neck'));
  assert.ok(zoneWeight(p, 'quads') < zoneWeight(p, 'ankles'));
  assert.equal(priorities(p, ZONES)[0].id, 'hips');
});

test('session: fits the budget, no duplicate, nearly fills the time', () => {
  for (const minutes of [10, 15, 20, 30]) {
    for (let seed = 1; seed <= 20; seed++) {
      const s = gen({ scores: allScores(2) }, minutes, { rng: seeded(seed) });
      const total = sessionSeconds(s);
      assert.ok(total <= minutes * 60, `${minutes} min, seed ${seed}`);
      assert.ok(total >= minutes * 60 - 120, `${minutes} min, seed ${seed}: ${total}s`);
      assert.equal(new Set(s.map((e) => e.id)).size, s.length);
    }
  }
});

test('session: two different profiles get different sessions', () => {
  const stiffHips = { scores: { ...allScores(3), hips: 0, hamstrings: 0 } };
  const stiffShoulders = { scores: { ...allScores(3), shoulders: 0, thoracic: 0 } };
  const a = timeByZone(gen(stiffHips, 15));
  const b = timeByZone(gen(stiffShoulders, 15));
  assert.ok((a.hips ?? 0) + (a.hamstrings ?? 0) > (a.shoulders ?? 0) + (a.thoracic ?? 0));
  assert.ok((b.shoulders ?? 0) + (b.thoracic ?? 0) > (b.hips ?? 0) + (b.hamstrings ?? 0));
});

test('session: a priority zone gets more time than a mobile one', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const t = timeByZone(
      gen({ scores: { ...allScores(3), ankles: 0 } }, 20, { rng: seeded(seed) }),
    );
    const others = ZONES.filter((z) => z.id !== 'ankles').map((z) => t[z.id] ?? 0);
    assert.ok(t.ankles > Math.max(...others), `seed ${seed}`);
  }
});

test('session: "moins" pushes a zone down, "plus" pulls it up', () => {
  let plus = 0;
  let minus = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const t = timeByZone(
      gen({ scores: allScores(2), mods: { neck: 1, wrists: -1 } }, 20, { rng: seeded(seed) }),
    );
    plus += t.neck ?? 0;
    minus += t.wrists ?? 0;
  }
  assert.ok(plus > minus * 2, `${plus} vs ${minus}`);
});

test('session: stiff zones never get the most demanding exercises', () => {
  for (let seed = 1; seed <= 20; seed++) {
    for (const score of [0, 1]) {
      const s = gen({ scores: allScores(score) }, 30, { rng: seeded(seed) });
      assert.ok(s.every((e) => e.level <= 2));
    }
    const mobile = gen({ scores: allScores(3) }, 30, { rng: seeded(seed) });
    assert.ok(mobile.length > 0);
  }
  const all = new Set();
  for (let seed = 1; seed <= 50; seed++) {
    for (const e of gen({ scores: allScores(3) }, 30, { rng: seeded(seed) })) all.add(e.level);
  }
  assert.ok(all.has(3));
});

test('session: malformed history and settings are ignored', () => {
  const profile = { scores: allScores(2) };
  const ids = EXERCISES.map((e) => e.id);
  const bad = [
    [null],
    [{ items: ids }],
    [{ ts: NaN, items: ids }],
    [{ ts: '2026-12-20T10:00:00Z', items: ids }],
    [{ ts: 1, items: 5 }],
    [{ ts: 1, items: ['__proto__', 'nope'] }],
    { a: 1 },
    null,
  ];
  for (const history of bad) {
    const s = gen(profile, 15, { history });
    assert.ok(s.length >= 4 && sessionSeconds(s) <= 900);
  }
  for (const mod of ['toString', 'constructor', '__proto__', 5, null]) {
    assert.equal(zoneWeight({ mods: { neck: mod } }, 'neck'), 2);
  }
  assert.equal(zoneWeight(null, 'neck'), 2);
  assert.deepEqual(buildSteps([]), []);
});

test('over many sessions: time follows priorities, no zone is forgotten, exercises rotate', () => {
  const profile = {
    scores: { neck: 2, shoulders: 0, thoracic: 1, wrists: 3, lowback: 2, hips: 0, glutes: 2, hamstrings: 1, quads: 3, adductors: 2, ankles: 1 },
    mods: { neck: 1, wrists: -1, glutes: -1 },
  };
  const rng = seeded(7);
  const history = [];
  const time = {};
  const seen = {};
  let now = Date.UTC(2026, 0, 1);
  let repeats = 0;
  let count = 0;
  let previous = [];
  for (let i = 0; i < 50; i++) {
    const s = gen(profile, 15, { rng, now, history });
    for (const ex of s) {
      time[ex.zone] = (time[ex.zone] ?? 0) + holdSeconds(ex);
      seen[ex.id] = (seen[ex.id] ?? 0) + 1;
      if (previous.includes(ex)) repeats++;
      count++;
    }
    previous = s;
    history.push({ ts: now, sec: sessionSeconds(s), items: s.map((e) => e.id) });
    now += 86400000;
  }
  for (const z of ZONES) assert.ok(time[z.id] > 0, `${z.id} never worked`);
  assert.ok(time.hips > time.lowback && time.shoulders > time.quads);
  assert.ok(time.lowback > time.wrists);
  assert.ok(repeats / count < 0.25, `repeat rate ${repeats / count}`);
  assert.ok(Math.max(...Object.values(seen)) <= 30, `max ${Math.max(...Object.values(seen))}`);
});

test('session: exercises done yesterday are avoided when alternatives exist', () => {
  const now = Date.UTC(2026, 0, 10);
  // Every zone has at least 5 exercises open at score 2: no need to repeat any.
  const profile = { scores: allScores(2) };
  for (let seed = 1; seed <= 20; seed++) {
    const first = gen(profile, 10, { rng: seeded(seed), now });
    const history = [{ ts: now - 86400000, sec: 600, items: first.map((e) => e.id) }];
    const second = gen(profile, 10, { rng: seeded(seed), now, history });
    const repeated = second.filter((e) => first.includes(e));
    assert.deepEqual(repeated.map((e) => e.id), [], `seed ${seed}`);
  }
});

test('session: empty profile still produces a session', () => {
  const s = gen({}, 15);
  assert.ok(s.length >= 4);
});

test('lastDoneMap keeps the most recent date', () => {
  const m = lastDoneMap([
    { ts: 5, items: ['a', 'b'] },
    { ts: 9, items: ['a'] },
    { ts: 2, items: ['b'] },
  ]);
  assert.deepEqual(m, { a: 9, b: 5 });
});

test('steps: durations match the session cost', () => {
  const s = gen({ scores: allScores(2) }, 15);
  const steps = buildSteps(s);
  assert.equal(
    steps.reduce((sum, st) => sum + st.sec, 0),
    sessionSeconds(s),
  );
  const twoSided = s.find((e) => e.sides);
  const own = steps.filter((st) => st.ex === twoSided);
  assert.deepEqual(own.map((st) => st.type), ['prep', 'hold', 'prep', 'hold']);
  assert.deepEqual(own.map((st) => st.side), ['Côté gauche', 'Côté gauche', 'Côté droit', 'Côté droit']);
  assert.equal(own[1].last, false);
  assert.equal(own[3].last, true);
  assert.equal(own.reduce((sum, st) => sum + st.sec, 0), exerciseCost(twoSided));
});
