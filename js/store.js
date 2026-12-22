// Profile, priorities and history live on the device only.
import { cleanValues } from './measures.js';
const KEY = 'dowog.v1';
const MAX_HISTORY = 300;
const MAX_TESTS = 50;
const MAX_MEASURES = 30;

export const emptyState = () => ({
  v: 2,
  name: '',
  scores: {}, // zone id -> 0..3
  mods: {}, // zone id -> -2 (excluded) | -1 | 0 | 1
  history: [], // { ts, sec, items: [exercise id], kind, sport }
  tests: [], // { ts, scores }: every completed assessment, to show progress
  measures: [], // { ts, values }: range-of-motion measures brought from elsewhere, oldest first
  draft: null, // { i, scores }: assessment in progress
  live: null, // { ids, i, entryTs, kind, sport, ts }: session in progress
  banned: [], // exercise ids never to propose
  voice: true,
  beeps: true,
  testedAt: null,
  kind: 'daily', // daily | activation
  sport: 'crossfit',
  minutesBy: { daily: 15, activation: 6 },
});

const isObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
// A timestamp a Date can hold (a huge number would make date formatting throw).
const isDate = (v) => Number.isFinite(v) && Math.abs(v) <= 8.64e15;

/** Turn anything (old version, hand-edited export, corrupted storage) into a usable state. */
export function sanitize(raw) {
  const base = emptyState();
  const state = { ...base, ...(isObject(raw) ? raw : {}) };
  state.v = base.v;
  state.name = typeof state.name === 'string' ? state.name.slice(0, 30) : '';
  state.history = (Array.isArray(state.history) ? state.history : [])
    .filter((h) => isObject(h) && isDate(h.ts) && Array.isArray(h.items))
    .map((h) => ({ ...h, items: strings(h.items), sec: Number.isFinite(h.sec) ? h.sec : 0 }));
  for (const key of ['scores', 'mods']) {
    if (!isObject(state[key])) state[key] = {};
  }
  state.tests = (Array.isArray(state.tests) ? state.tests : []).filter(
    (t) => isObject(t) && isDate(t.ts) && isObject(t.scores),
  );
  // Profiles created before the assessment log existed: keep their only assessment as the first entry.
  if (!isDate(state.testedAt)) state.testedAt = null;
  if (!state.tests.length && state.testedAt !== null && Object.keys(state.scores).length) {
    state.tests = [{ ts: state.testedAt, scores: { ...state.scores } }];
  }
  state.draft =
    isObject(state.draft) && Number.isInteger(state.draft.i) && state.draft.i >= 0 && isObject(state.draft.scores)
      ? state.draft
      : null;
  const live = state.live;
  const ids = isObject(live) ? strings(live.ids) : [];
  state.live = ids.length && Number.isInteger(live.i) && live.i >= 0 && isDate(live.ts) ? { ...live, ids } : null;
  state.measures = (Array.isArray(state.measures) ? state.measures : [])
    .filter((m) => isObject(m) && isDate(m.ts) && isObject(m.values))
    .map((m) => ({ ts: m.ts, values: cleanValues(m.values) }))
    .filter((m) => Object.keys(m.values).length)
    .sort((a, b) => a.ts - b.ts);
  state.banned = strings(state.banned);
  state.voice = state.voice !== false;
  state.beeps = state.beeps !== false;
  if (!isObject(state.minutesBy)) state.minutesBy = base.minutesBy;
  return state;
}

export function load() {
  try {
    return sanitize(JSON.parse(localStorage.getItem(KEY) || '{}'));
  } catch {
    return emptyState();
  }
}

/** Returns false when the device refused to store (full or private mode). */
export function save(state) {
  state.history = state.history.slice(-MAX_HISTORY);
  state.tests = state.tests.slice(-MAX_TESTS);
  state.measures = state.measures.slice(-MAX_MEASURES);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clear() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

/** Backup file content. */
export const exportData = (state) => JSON.stringify({ app: 'dowog', exportedAt: Date.now(), state }, null, 2);

/** Read a backup; null when it is not one. */
export function importData(text) {
  try {
    const data = JSON.parse(text);
    if (!isObject(data) || data.app !== 'dowog' || !isObject(data.state)) return null;
    return sanitize({ ...data.state, live: null, draft: null });
  } catch {
    return null;
  }
}
