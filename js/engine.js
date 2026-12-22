// Pure logic: priorities and session generation. No DOM, no storage.

export const NEUTRAL_SCORE = 2;
// Share of session time a zone attracts, by test score (0 = stiff … 3 = mobile).
export const WEIGHT_BY_SCORE = [6, 3.5, 2, 1];
// Manual adjustment: -2 "exclure" (pain, injury), -1 "moins", 0 "auto", 1 "plus".
export const MOD_FACTOR = { '-2': 0, '-1': 0.4, 0: 1, 1: 2 };

// Time to get into position: longer when the position changes (standing to floor…) or at the start.
// Dynamic moves need less.
export const prepSeconds = (ex, prev = null) => (ex.dyn ? 5 : !prev || prev.pos !== ex.pos ? 15 : 10);
export const switchSeconds = (ex) => (ex.dyn ? 3 : 8);
// Activation: how much a stiff zone is favoured among the zones of the sport.
const STIFF_BOOST = [1.75, 1.5, 1.25, 1];
// Zones the sport does not list still get a little time.
const OTHER_ZONE_WEIGHT = 0.3;

const POS_ORDER = ['debout', 'genoux', 'assis', 'sol'];
// A warm-up ends on its feet, ready to go.
const ACTIVATION_ORDER = ['sol', 'assis', 'genoux', 'debout'];
const DAY_MS = 86400000;
// Time already spent on a zone over this window counts against it, so that
// low-priority zones still come back from time to time.
const BALANCE_WINDOW_MS = 7 * DAY_MS;

// Protocol. All times are seconds of held stretching per side.
// From the literature (see the profile page): range of motion follows the weekly volume, about 5 min
// per muscle per week is the low end of what works and gains level off around 10 min.
export const WEEKLY_DOSE = { min: 300, max: 600 };
// Choices of this app, not taken from studies: a few zones "in work" get most of the time so that their
// weekly dose is reachable, no zone takes more than 4 min of one session, and 4 active days is the habit goal.
export const FOCUS_ZONES = 3;
const FOCUS_BOOST = 2.5;
export const SESSION_ZONE_CAP = 240;
export const WEEKLY_DAYS_GOAL = 4;

/** Held time an exercise gives to each zone: its own zone in full, secondary zones for half. */
function shares(ex) {
  return [[ex.zone, ex.sec], ...(ex.also ?? []).map((id) => [id, ex.sec / 2])];
}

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
      if (!ex || ex.dyn) continue;
      for (const [zone, sec] of shares(ex)) dose[zone] = (dose[zone] ?? 0) + sec;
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
export function exerciseCost(ex, prev = null) {
  return holdSeconds(ex) + prepSeconds(ex, prev) + (ex.sides ? switchSeconds(ex) : 0);
}

export function sessionSeconds(session) {
  return session.reduce((sum, ex, i) => sum + exerciseCost(ex, session[i - 1]), 0);
}

/** Highest exercise level offered to a zone: very stiff = easy only, the hardest wait for a supple zone. */
export function maxLevel(profile, zoneId) {
  return [1, 2, 2, 3][scoreOf(profile, zoneId)];
}

/** The zones "in work": the few with the highest priority, which the weekly dose targets. */
export function focusZones(profile, zones) {
  return priorities(profile, zones)
    .filter((z) => z.weight > 0)
    .slice(0, FOCUS_ZONES)
    .map((z) => z.id);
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
 * `banned`: exercise ids never to propose.
 */
export function generateSession({
  profile,
  minutes,
  history = [],
  exercises,
  zones,
  focus = null,
  banned = [],
  rng = Math.random,
  now = Date.now(),
}) {
  const budget = minutes * 60;
  const inWork = focus ? [] : focusZones(profile, zones);
  const lastDone = lastDoneMap(history);
  const weight = {};
  const alloc = {};
  for (const z of zones) {
    weight[z.id] = focus
      ? (focus[z.id] > 0 ? focus[z.id] : OTHER_ZONE_WEIGHT) *
        STIFF_BOOST[scoreOf(profile, z.id)] *
        (zoneWeight(profile, z.id) / WEIGHT_BY_SCORE[scoreOf(profile, z.id)])
      : zoneWeight(profile, z.id) * (inWork.includes(z.id) ? FOCUS_BOOST : 1);
    alloc[z.id] = 0;
  }
  const credit = (ex) => {
    for (const [zone, sec] of shares(ex)) {
      if (Object.hasOwn(alloc, zone)) alloc[zone] += sec;
    }
  };
  // An excluded zone (weight 0) removes every exercise that touches it, even as a secondary zone.
  const allowed = (ex) => [ex.zone, ...(ex.also ?? [])].every((id) => !Object.hasOwn(weight, id) || weight[id] > 0);
  const known = new Map(
    exercises
      .filter(
        (ex) =>
          Object.hasOwn(weight, ex.zone) && Boolean(ex.dyn) === Boolean(focus) && allowed(ex) && !banned.includes(ex.id),
      )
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
    const fitting = eligible.filter(
      (ex) =>
        !picked.includes(ex) &&
        exerciseCost(ex) <= remaining &&
        (focus || (held[ex.zone] ?? 0) + ex.sec <= SESSION_ZONE_CAP),
    );
    if (!fitting.length) break;
    // A zone that already has its full weekly dose steps aside, unless nothing else fits.
    const open = focus ? fitting : fitting.filter((ex) => alloc[ex.zone] < WEEKLY_DOSE.max);
    const candidates = open.length ? open : fitting;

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
  const order = focus ? ACTIVATION_ORDER : POS_ORDER;
  return picked.sort(
    (a, b) => order.indexOf(a.pos) - order.indexOf(b.pos) || zoneIndex[a.zone] - zoneIndex[b.zone],
  );
}

/** Flatten a session into timed steps for the player. */
export function buildSteps(session) {
  const steps = [];
  session.forEach((ex, exIndex) => {
    const sides = ex.sides ? ['Côté gauche', 'Côté droit'] : [null];
    sides.forEach((side, i) => {
      steps.push({ type: 'prep', sec: i === 0 ? prepSeconds(ex, session[exIndex - 1]) : switchSeconds(ex), ex, exIndex, side });
      steps.push({ type: 'hold', sec: ex.sec, ex, exIndex, side, last: i === sides.length - 1 });
    });
  });
  return steps;
}
