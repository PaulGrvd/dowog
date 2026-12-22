// Range-of-motion measures taken elsewhere (another app, a physio), in % of the full range.
import { MEASURES } from './data.js';
import { scoreOf } from './engine.js';

export const PARTS = MEASURES.flatMap((g) => g.parts);
const isPct = (v) => Number.isFinite(v) && v >= 0 && v <= 100;
const mean = (list) => list.reduce((sum, x) => sum + x, 0) / list.length;

/** Keep only well-formed values: a number, or [left, right] for a two-sided measure. */
export function cleanValues(raw) {
  const out = {};
  for (const part of PARTS) {
    const v = raw?.[part.id];
    if (part.sides) {
      if (Array.isArray(v) && v.length === 2 && v.every(isPct)) out[part.id] = [v[0], v[1]];
    } else if (isPct(v)) out[part.id] = v;
  }
  return out;
}

const partValues = (values, part) => (Object.hasOwn(values, part.id) ? [].concat(values[part.id]) : []);

/** Score of a group: plain average of its measures (sides averaged first). Null when nothing is measured. */
export function groupScore(group, values) {
  const parts = group.parts.filter((p) => Object.hasOwn(values, p.id));
  return parts.length ? Math.round(mean(parts.map((p) => mean(partValues(values, p))))) : null;
}

export function globalScore(values) {
  const groups = MEASURES.map((g) => groupScore(g, values)).filter((x) => x !== null);
  return groups.length ? Math.round(mean(groups)) : null;
}

/** Per zone: its weakest measure (what limits it) and the average of its measures. */
export function zoneRange(values) {
  const by = {};
  for (const part of PARTS) {
    const list = partValues(values, part);
    if (part.zone && list.length) (by[part.zone] ||= []).push(...list);
  }
  return Object.fromEntries(Object.entries(by).map(([zone, list]) => [zone, { min: Math.min(...list), mean: mean(list) }]));
}

/** 0 (very stiff) … 3 (supple), the scale of the self-assessment. */
export const scoreFromPct = (pct) => (pct < 40 ? 0 : pct < 65 ? 1 : pct < 85 ? 2 : 3);

/** Zone scores given by the measures: a zone is as stiff as its weakest measure. */
export function scoresFromMeasures(values) {
  return Object.fromEntries(Object.entries(zoneRange(values)).map(([zone, r]) => [zone, scoreFromPct(r.min)]));
}

const PCT_BY_SCORE = [25, 50, 75, 100];

/** A zone in %: from the measures when there are some, else from the self-assessment. */
export function zonePct(profile, zoneId, values, kind = 'mean') {
  const range = zoneRange(values ?? {})[zoneId];
  return range ? range[kind] : PCT_BY_SCORE[scoreOf(profile, zoneId)];
}

/** Mobility level for a sport, out of 10: zones weighted by what the sport asks of them. */
export function sportLevel(sport, profile, values) {
  let total = 0;
  let weights = 0;
  for (const [zone, w] of Object.entries(sport.zones)) {
    total += w * zonePct(profile, zone, values);
    weights += w;
  }
  return Math.round(total / weights) / 10;
}

/** Measures carried by a link: #mesures=2025-03-10;sh-int:60,80;oh-squat:50 */
export function parseLink(hash) {
  const m = /^#mesures=(.+)$/.exec(hash ?? '');
  if (!m) return null;
  let text;
  try {
    text = decodeURIComponent(m[1]);
  } catch {
    return null;
  }
  const raw = {};
  let ts = null;
  for (const item of text.split(';')) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(item)) {
      const t = Date.parse(`${item}T12:00:00`);
      if (Number.isFinite(t)) ts = t;
      continue;
    }
    const [id, list] = item.split(':');
    const nums = (list ?? '').split(',').map(Number);
    raw[id] = nums.length === 2 ? nums : nums[0];
  }
  const values = cleanValues(raw);
  return Object.keys(values).length ? { ts, values } : null;
}
