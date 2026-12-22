import test from 'node:test';
import assert from 'node:assert/strict';
import { ZONES, TESTS, EXERCISES, ACTIVATIONS, ALL_EXERCISES, SPORTS } from '../js/data.js';
import {
  generateSession,
  weeklyDose,
  focusZones,
  WEEKLY_DOSE,
  SESSION_ZONE_CAP,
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
  generateSession({ profile, minutes, exercises: ALL_EXERCISES, zones: ZONES, rng: seeded(1), ...extra });

function timeByZone(session) {
  const t = {};
  for (const ex of session) t[ex.zone] = (t[ex.zone] ?? 0) + holdSeconds(ex);
  return t;
}

test('data: ids are unique and reference known zones', () => {
  const zoneIds = new Set(ZONES.map((z) => z.id));
  assert.equal(new Set(ALL_EXERCISES.map((e) => e.id)).size, ALL_EXERCISES.length);
  for (const ex of ALL_EXERCISES) {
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
    for (const [score, max] of [[0, 1], [1, 2], [2, 2]]) {
      const s = gen({ scores: allScores(score) }, 30, { rng: seeded(seed) });
      assert.ok(s.every((e) => e.level <= max), `score ${score}`);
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
  // Every zone has at least 5 exercises open at score 2. The only accepted repeat is the last pick,
  // when a single exercise is short enough to fill what is left of the time budget.
  const profile = { scores: allScores(2) };
  let repeats = 0;
  let count = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const first = gen(profile, 10, { rng: seeded(seed), now });
    const history = [{ ts: now - 86400000, sec: 600, items: first.map((e) => e.id) }];
    const second = gen(profile, 10, { rng: seeded(seed), now, history });
    const repeated = second.filter((e) => first.includes(e));
    assert.ok(repeated.length <= 1, `seed ${seed}: ${repeated.map((e) => e.id)}`);
    repeats += repeated.length;
    count += second.length;
  }
  assert.ok(repeats / count < 0.05, `repeat rate ${repeats / count}`);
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
  assert.equal(own.reduce((sum, st) => sum + st.sec, 0), exerciseCost(twoSided, s[s.indexOf(twoSided) - 1]));
});

test('data: every zone has a dynamic move and sports reference known zones', () => {
  const zoneIds = new Set(ZONES.map((z) => z.id));
  for (const z of ZONES) assert.ok(ACTIVATIONS.some((e) => e.zone === z.id), z.id);
  assert.ok(ACTIVATIONS.every((e) => e.dyn) && EXERCISES.every((e) => !e.dyn));
  for (const sport of SPORTS) {
    for (const id of Object.keys(sport.zones)) assert.ok(zoneIds.has(id), `${sport.id}: ${id}`);
  }
});

test('daily sessions hold static stretches only, activations dynamic moves only', () => {
  for (let seed = 1; seed <= 10; seed++) {
    assert.ok(gen({ scores: allScores(2) }, 15, { rng: seeded(seed) }).every((e) => !e.dyn));
    for (const sport of SPORTS) {
      for (const minutes of [3, 6, 12]) {
        const s = gen({ scores: allScores(2) }, minutes, { rng: seeded(seed), focus: sport.zones });
        const total = sessionSeconds(s);
        assert.ok(s.length > 0 && s.every((e) => e.dyn));
        assert.ok(total <= minutes * 60 && total >= minutes * 60 - 60, `${sport.id} ${minutes}: ${total}s`);
        assert.equal(new Set(s).size, s.length);
        assert.equal(buildSteps(s).reduce((sum, st) => sum + st.sec, 0), total);
      }
    }
  }
});

test('activation: the zones of the sport dominate, stiff ones a little more', () => {
  const sum = (focus, profile, ids) => {
    let t = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const by = timeByZone(gen(profile, 6, { rng: seeded(seed), focus }));
      for (const id of ids) t += by[id] ?? 0;
    }
    return t;
  };
  const neutral = { scores: allScores(2) };
  const golf = SPORTS.find((s) => s.id === 'golf').zones;
  const running = SPORTS.find((s) => s.id === 'running').zones;
  assert.ok(sum(golf, neutral, ['thoracic', 'shoulders']) > 2 * sum(golf, neutral, ['ankles', 'quads']));
  assert.ok(sum(running, neutral, ['ankles', 'hamstrings']) > 2 * sum(running, neutral, ['shoulders', 'wrists']));
  const stiffWrists = { scores: { ...allScores(3), wrists: 0 } };
  assert.ok(sum(golf, stiffWrists, ['wrists']) > sum(golf, { scores: allScores(3) }, ['wrists']));
});

test('motion: every exercise has an animated figure that renders', async () => {
  const { POSES } = await import('../js/poses.js');
  const { figureSvg } = await import('../js/figure.js');
  for (const ex of ALL_EXERCISES) {
    assert.ok(POSES[ex.id], `no pose for ${ex.id}`);
    const svg = figureSvg(POSES[ex.id]);
    assert.ok(svg.startsWith('<svg') && svg.includes('attributeName="points"'), ex.id);
    for (const [, keyTimes, values] of svg.matchAll(/keyTimes="([^"]+)" values="([^"]+)"/g)) {
      const times = keyTimes.split(';').map(Number);
      assert.equal(times[0], 0, ex.id);
      assert.equal(times.at(-1), 1, ex.id);
      assert.ok(times.every((t, i) => i === 0 || t > times[i - 1]), `${ex.id}: keyTimes must increase`);
      assert.equal(values.split(';').length, times.length, ex.id);
    }
    assert.ok(!svg.includes('NaN'), ex.id);
  }
  for (const id of Object.keys(POSES)) assert.ok(ALL_EXERCISES.some((e) => e.id === id), `unknown ${id}`);
  assert.ok(!figureSvg(POSES['hip-lunge'], { animate: false }).includes('<animate'));
});

test('protocol: no zone is held more than 4 minutes per side in one session', () => {
  const profile = { scores: { ...allScores(3), hips: 0 }, mods: { hips: 1 } };
  for (let seed = 1; seed <= 20; seed++) {
    const held = {};
    for (const ex of gen(profile, 20, { rng: seeded(seed) })) held[ex.zone] = (held[ex.zone] ?? 0) + ex.sec;
    assert.ok(Math.max(...Object.values(held)) <= SESSION_ZONE_CAP, `seed ${seed}: ${JSON.stringify(held)}`);
    assert.ok(held.hips >= 120, `seed ${seed}: the stiff zone still leads`);
  }
});

test('protocol: weekly dose counts held stretches of the last 7 days, per zone', () => {
  const now = Date.UTC(2026, 0, 10);
  const day = 86400000;
  const exercises = [
    { id: 'a', zone: 'hips', sec: 60, sides: true },
    { id: 'b', zone: 'hips', sec: 45 },
    { id: 'c', zone: 'neck', sec: 30, dyn: true },
  ];
  const history = [
    { ts: now - day, items: ['a', 'b', 'c', 'unknown'] },
    { ts: now - 2 * day, items: ['a'] },
    { ts: now - 8 * day, items: ['a'] },
    { ts: 'broken' },
  ];
  assert.deepEqual(weeklyDose(history, exercises, now), { hips: 165 });
  const lizard = [{ id: 'l', zone: 'hips', sec: 60, sides: true, also: ['adductors'] }];
  assert.deepEqual(weeklyDose([{ ts: now, items: ['l'] }], lizard, now), { hips: 60, adductors: 30 });
  assert.deepEqual(weeklyDose(null, exercises, now), {});
});

test('protocol: over 4 weeks at 15 min x 5 days, the zones in work reach the useful weekly dose', () => {
  const day = 86400000;
  const start = Date.UTC(2026, 0, 5);
  const profiles = [
    { scores: { ...allScores(2), hips: 0, hamstrings: 0, shoulders: 1 } },
    { scores: allScores(0) },
    { scores: allScores(3) },
  ];
  for (const profile of profiles) {
    const history = [];
    for (let d = 0; d < 28; d++) {
      if (d % 7 > 4) continue;
      const now = start + d * day;
      const s = gen(profile, 15, { rng: seeded(d + 1), now, history, exercises: EXERCISES });
      history.push({ ts: now, items: s.map((e) => e.id) });
    }
    const dose = weeklyDose(history, EXERCISES, start + 27 * day);
    const inWork = focusZones(profile, ZONES);
    assert.equal(inWork.length, 3);
    for (const id of inWork) assert.ok(dose[id] >= WEEKLY_DOSE.min, `${id}: ${dose[id]} s`);
    // The stiffest zones are the ones in work, and they get more than any other zone.
    const others = ZONES.filter((z) => !inWork.includes(z.id)).map((z) => dose[z.id] ?? 0);
    assert.ok(Math.min(...inWork.map((id) => dose[id])) > Math.max(...others));
  }
});

test('session: an excluded zone and banned exercises never appear', () => {
  const profile = { scores: allScores(1), mods: { hips: -2 } };
  for (let seed = 1; seed <= 20; seed++) {
    const daily = gen(profile, 20, { rng: seeded(seed), banned: ['neck-tilt', 'hs-supine'] });
    assert.ok(daily.every((e) => e.zone !== 'hips' && !e.also.includes('hips')), `seed ${seed}`);
    assert.ok(daily.every((e) => !['neck-tilt', 'hs-supine'].includes(e.id)));
    const act = gen(profile, 12, { rng: seeded(seed), focus: SPORTS[0].zones });
    assert.ok(act.every((e) => e.zone !== 'hips' && !e.also.includes('hips')));
  }
  assert.ok(!focusZones(profile, ZONES).includes('hips'));
});

test('activation ends standing', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const act = gen({ scores: allScores(2) }, 12, { rng: seeded(seed), focus: SPORTS[1].zones });
    const order = ['sol', 'assis', 'genoux', 'debout'];
    assert.ok(act.every((e, i) => i === 0 || order.indexOf(e.pos) >= order.indexOf(act[i - 1].pos)));
    assert.equal(act.at(-1).pos, 'debout');
  }
});
