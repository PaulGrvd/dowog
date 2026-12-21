// Profile, priorities and history live on the device only.
const KEY = 'dowog.v1';
const MAX_HISTORY = 300;

export const emptyState = () => ({
  name: '',
  scores: {}, // zone id -> 0..3
  mods: {}, // zone id -> -1 | 0 | 1
  history: [], // { ts, sec, items: [exercise id] }
  testedAt: null,
  kind: 'daily', // daily | activation
  sport: 'crossfit',
  minutesBy: { daily: 15, activation: 6 },
});

export function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    const state = { ...emptyState(), ...(raw && typeof raw === 'object' ? raw : {}) };
    state.history = (Array.isArray(state.history) ? state.history : []).filter(
      (h) => h && Number.isFinite(h.ts) && Array.isArray(h.items),
    );
    for (const key of ['scores', 'mods']) {
      if (!state[key] || typeof state[key] !== 'object') state[key] = {};
    }
    if (!state.minutesBy || typeof state.minutesBy !== 'object') state.minutesBy = emptyState().minutesBy;
    return state;
  } catch {
    return emptyState();
  }
}

export function save(state) {
  state.history = state.history.slice(-MAX_HISTORY);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or unavailable: the app keeps working for this visit.
  }
}

export function clear() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
