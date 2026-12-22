// Pure logic: priorities and session generation. No DOM, no storage.

export const NEUTRAL_SCORE = 2;
// Share of session time a zone attracts, by test score (0 = stiff … 3 = mobile).
export const WEIGHT_BY_SCORE = [6, 3.5, 2, 1];
// Manual adjustment: -1 "moins", 0 "auto", 1 "plus".
export const MOD_FACTOR = { '-1': 0.4, 0: 1, 1: 2 };

// Time to get into position / to change side. Dynamic moves need less.
export const prepSeconds = (ex) => (ex.dyn ? 5 : 10);
export const switchSeconds = (ex) => (ex.dyn ? 3 : 5);
// Activation: how much a stiff zone is favoured among the zones of the sport.
const STIFF_BOOST = [1.75, 1.5, 1.25, 1];
// Zones the sport does not list still get a little time.
const OTHER_ZONE_WEIGHT = 0.3;

const POS_ORDER = ['debout', 'genoux', 'assis', 'sol'];
const DAY_MS = 86400000;
// Time already spent on a zone over this window counts against it, so that
// low-priority zones still come back from time to time.
const BALANCE_WINDOW_MS = 7 * DAY_MS;

// Protocol, from the dose-response literature on static stretching (see the profile page for sources):
// flexibility gains level off beyond about 4 min per muscle in one session and 10 min per week,
// and about 5 min per week is the low end of what works.
export const SESSION_ZONE_CAP = 240;
export const WEEKLY_DOSE = { min: 300, max: 600 };
export const WEEKLY_DAYS_GOAL = 5;

/**
 * Seconds of held stretching per zone (per side) over the last 7 days.
 * Dynamic moves are left out: the weekly dose is about static stretching.
 */
export function weeklyDose(history, exercises, now = Date.now()) {
  const byId = new Map(exercises.map((ex) => [ex.id, ex]));
  const dose = {};
  for (const h of validHistory(history)) {
    if (h.ts > now || now - h.ts > BALANCE_WINDOW_MS) continue;
    for (const id of h.items) {
      const ex = byId.get(id);
      if (ex && !ex.dyn) dose[ex.zone] = (dose[ex.zone] ?? 0) + ex.sec;
    }
  }
  return dose;
}

/** History entries that can be trusted (storage may hold anything). */
function validHistory(history) {
  return (Array.isArray(history) ? history : []).filter(
    (h) => h && Number.isFinite(h.ts) && Array.isArray(h.items),
  );
}

export function scoreOf(profile, zoneId) {
  const s = profile?.scores?.[zoneId];
  return Number.isInteger(s) && s >= 0 && s <= 3 ? s : NEUTRAL_SCORE;
}

export function zoneWeight(profile, zoneId) {
  const mod = profile?.mods?.[zoneId];
  return WEIGHT_BY_SCORE[scoreOf(profile, zoneId)] * (Object.hasOwn(MOD_FACTOR, mod) ? MOD_FACTOR[mod] : 1);
}

/** Zones sorted from highest to lowest priority. */
export function priorities(profile, zones) {
  return zones
    .map((z) => ({ ...z, score: scoreOf(profile, z.id), weight: zoneWeight(profile, z.id) }))
    .sort((a, b) => b.weight - a.weight);
}

export function holdSeconds(ex) {
  return ex.sec * (ex.sides ? 2 : 1);
}

/** Full time an exercise takes in a session, transitions included. */
export function exerciseCost(ex) {
  return holdSeconds(ex) + prepSeconds(ex) + (ex.sides ? switchSeconds(ex) : 0);
}

export function sessionSeconds(session) {
  return session.reduce((sum, ex) => sum + exerciseCost(ex), 0);
}

/** Highest exercise level offered to a zone: the most demanding ones wait until it loosens up. */
export function maxLevel(profile, zoneId) {
  return scoreOf(profile, zoneId) <= 1 ? 2 : 3;
}

/** Map exercise id -> timestamp of the last time it was done. */
export function lastDoneMap(history) {
  const map = {};
  for (const h of validHistory(history)) {
    for (const id of h.items) {
      if (!(id in map) || h.ts > map[id]) map[id] = h.ts;
    }
  }
  return map;
}

/**
 * Build a session that fits in `minutes`.
 * Without `focus`: a daily session of static stretches, driven by the profile.
 * With `focus` (zone id -> weight for a sport): an activation of dynamic moves
 * on the zones of that sport, the stiff ones a little more.
 * Time is shared between zones in proportion to their weight, counting what was
 * done over the last 7 days; inside a zone, the exercises done least recently
 * come first; stiff zones do not get the most demanding exercises.
 */
export function generateSession({
  profile,
  minutes,
  history = [],
  exercises,
  zones,
  focus = null,
  rng = Math.random,
  now = Date.now(),
}) {
  const budget = minutes * 60;
  const lastDone = lastDoneMap(history);
  const weight = {};
  const alloc = {};
  for (const z of zones) {
    weight[z.id] = focus
      ? (focus[z.id] > 0 ? focus[z.id] : OTHER_ZONE_WEIGHT) *
        STIFF_BOOST[scoreOf(profile, z.id)] *
        (zoneWeight(profile, z.id) / WEIGHT_BY_SCORE[scoreOf(profile, z.id)])
      : zoneWeight(profile, z.id);
    alloc[z.id] = 0;
  }
  const credit = (ex) => {
    alloc[ex.zone] += holdSeconds(ex);
    for (const id of ex.also ?? []) {
      if (Object.hasOwn(alloc, id)) alloc[id] += holdSeconds(ex) / 2;
    }
  };
  const known = new Map(
    exercises
      .filter((ex) => Object.hasOwn(weight, ex.zone) && Boolean(ex.dyn) === Boolean(focus))
      .map((ex) => [ex.id, ex]),
  );
  for (const h of validHistory(history)) {
    if (focus || h.ts > now || now - h.ts > BALANCE_WINDOW_MS) continue;
    for (const id of h.items) {
      if (known.has(id)) credit(known.get(id));
    }
  }
  const eligible = [...known.values()].filter((ex) => ex.level <= maxLevel(profile, ex.zone));

  const picked = [];
  const held = {};
  let used = 0;
  for (;;) {
    const remaining = budget - used;
    const candidates = eligible.filter(
      (ex) =>
        !picked.includes(ex) &&
        exerciseCost(ex) <= remaining &&
        (focus || (held[ex.zone] ?? 0) + ex.sec <= SESSION_ZONE_CAP),
    );
    if (!candidates.length) break;

    // Zone most behind its share of time (small jitter breaks ties differently each day).
    let zone = null;
    let best = -Infinity;
    for (const id of new Set(candidates.map((ex) => ex.zone))) {
      const need = (weight[id] / (alloc[id] + 60)) * (1 + rng() * 0.1);
      if (need > best) {
        best = need;
        zone = id;
      }
    }

    // In that zone: least recently done first, with some randomness.
    let choice = null;
    let bestFresh = -Infinity;
    for (const ex of candidates) {
      if (ex.zone !== zone) continue;
      const days = ex.id in lastDone ? Math.min(30, (now - lastDone[ex.id]) / DAY_MS) : 30;
      const fresh = days + rng() * 5;
      if (fresh > bestFresh) {
        bestFresh = fresh;
        choice = ex;
      }
    }

    picked.push(choice);
    held[choice.zone] = (held[choice.zone] ?? 0) + choice.sec;
    used += exerciseCost(choice);
    credit(choice);
  }

  const zoneIndex = Object.fromEntries(zones.map((z, i) => [z.id, i]));
  return picked.sort(
    (a, b) =>
      POS_ORDER.indexOf(a.pos) - POS_ORDER.indexOf(b.pos) || zoneIndex[a.zone] - zoneIndex[b.zone],
  );
}

/** Flatten a session into timed steps for the player. */
export function buildSteps(session) {
  const steps = [];
  session.forEach((ex, exIndex) => {
    const sides = ex.sides ? ['Côté gauche', 'Côté droit'] : [null];
    sides.forEach((side, i) => {
      steps.push({ type: 'prep', sec: i === 0 ? prepSeconds(ex) : switchSeconds(ex), ex, exIndex, side });
      steps.push({ type: 'hold', sec: ex.sec, ex, exIndex, side, last: i === sides.length - 1 });
    });
  });
  return steps;
}
