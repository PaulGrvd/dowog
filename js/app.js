import { ZONES, TESTS, ALL_EXERCISES, SPORTS, GEAR, MEASURES } from './data.js';
import { PARTS, cleanValues, groupScore, globalScore, zoneRange, scoreFromPct, scoresFromMeasures, zonePct, sportLevel, parseLink } from './measures.js';
import { VIDEOS } from './videos.js';
import { POSES } from './poses.js';
import { figureSvg } from './figure.js';
import {
  generateSession, sessionSeconds, exerciseCost, scoreOf, buildSteps, maxLevel, focusZones,
  weeklyDose, WEEKLY_DOSE, WEEKLY_DAYS_GOAL,
} from './engine.js';
import { SEALED } from './sealed.js';
import { unseal } from './vault.js';
import { load, save, clear, emptyState, exportData, importData } from './store.js';

const $app = document.getElementById('app');
const zoneLabel = Object.fromEntries(ZONES.map((z) => [z.id, z.label]));
const exById = Object.fromEntries(ALL_EXERCISES.map((e) => [e.id, e]));
const KINDS = {
  daily: { label: 'Quotidienne', durations: [6, 15, 20] },
  activation: { label: 'Activation', durations: [3, 6, 12] },
};
const SCORE_LABEL = ['Très raide', 'Raide', 'Correct', 'Souple'];
const MODS = [[-2, 'Exclure'], [-1, 'Moins'], [0, 'Auto'], [1, 'Plus']];
const DAY = 86400000;
const RETEST_AFTER = 28 * DAY;
const LIVE_MAX_AGE = 6 * 3600000;
// Figure shown with each mobility test, when an existing pose matches it.
const TEST_POSE = {
  neck: 'neck-rot', shoulders: 'sh-triceps', thoracic: 'th-twist-seated', wrists: 'act-wrist-rocks',
  hips: 'hip-lunge', glutes: 'gl-fig4-chair', hamstrings: 'lb-ragdoll', quads: 'qd-prone',
  adductors: 'ad-butterfly', ankles: 'an-knee-wall',
};
const ICONS = {
  prev: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  shuffle: '<path d="M3 7h3c5 0 6 10 11 10h4M3 17h3c1.7 0 2.9-1.1 3.9-2.6M13.6 9.6C14.6 8.1 15.8 7 17.5 7H21M18.5 4.5L21 7l-2.5 2.5M18.5 14.5L21 17l-2.5 2.5"/>',
  library: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  home: '<circle cx="12" cy="13.5" r="7"/><path d="M12 9.5v4l2.5 2M9.5 3h5"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.2-3.6 4-5.2 7.5-5.2s6.3 1.6 7.5 5.2"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
};
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

let state = load();
// Measures can arrive in the link; they are shown in the form and saved only once confirmed.
let pendingMeasures = parseLink(window.location.hash);
if (pendingMeasures) window.history.replaceState(null, '', window.location.pathname);
let view = !state.testedAt
  ? { name: 'welcome' }
  : pendingMeasures
    ? { name: 'measures', entry: pendingMeasures }
    : { name: 'home', step: 'kind' };
let homeView = { name: 'home', step: 'kind' };
let session = null;
let player = null;
let shownView = null;
let notice = null;

// ---------- helpers ----------

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const clock = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
function minutes(sec) {
  const m = Math.max(1, Math.round(sec / 60));
  return m >= 120 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`;
}
const doseText = (sec) => `${Math.floor(sec / 60)} min ${String(Math.round(sec % 60)).padStart(2, '0')}`;
const holdLabel = (ex) => (ex.sides ? `2 × ${ex.sec} s` : `${ex.sec} s`);
const metaLine = (ex) => `${zoneLabel[ex.zone]} · ${holdLabel(ex)}${GEAR[ex.id] ? ` · ${GEAR[ex.id]}` : ''}`;
const dayStart = (ts) => new Date(ts).setHours(0, 0, 0, 0);
const shortDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const fullDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

const kind = () => (Object.hasOwn(KINDS, state.kind) ? state.kind : 'daily');
const sport = () => SPORTS.find((s) => s.id === state.sport) ?? SPORTS[0];
function sessionMinutes() {
  const { durations } = KINDS[kind()];
  const m = state.minutesBy[kind()];
  return durations.includes(m) ? m : durations[1];
}
const recap = () => (kind() === 'activation' ? `Activation · ${sport().label}` : 'Quotidienne');

function newSession() {
  session = generateSession({
    profile: state,
    minutes: sessionMinutes(),
    history: state.history,
    exercises: ALL_EXERCISES,
    zones: ZONES,
    focus: kind() === 'activation' ? sport().zones : null,
    banned: state.banned,
  });
}

/** Other exercises that could take the place of one in the session. */
function alternatives(ex) {
  return ALL_EXERCISES.filter(
    (e) =>
      e.zone === ex.zone &&
      Boolean(e.dyn) === Boolean(ex.dyn) &&
      e.level <= maxLevel(state, e.zone) &&
      // Same rule as the engine: nothing that touches an excluded zone, even as a secondary one.
      [e.zone, ...(e.also ?? [])].every((id) => state.mods[id] !== -2) &&
      !state.banned.includes(e.id) &&
      !session.includes(e),
  );
}

const stillOnly = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const figures = new Map();
/** Figure markup, built once per exercise and mode. */
function figure(id, animate) {
  const key = `${id}|${animate}`;
  if (!figures.has(key)) figures.set(key, figureSvg(POSES[id], { animate }));
  return figures.get(key);
}

/** Small still figure for lists. */
const thumb = (ex) =>
  `<span class="thumb" aria-hidden="true">${Object.hasOwn(POSES, ex.id) ? figure(ex.id, false) : ''}</span>`;

/** A clip when there is one, else the figure: animated, or still in the final position. */
function demo(ex, { still = false, flip = false } = {}) {
  if (VIDEOS.has(ex.id)) {
    return `<video class="demo" src="videos/${ex.id}.mp4" autoplay loop muted playsinline preload="auto" aria-label="Démonstration : ${esc(ex.name)}"></video>`;
  }
  if (!Object.hasOwn(POSES, ex.id)) return '';
  return `<div class="demo motion ${flip ? 'flip' : ''}">${figure(ex.id, !still && !stillOnly)}</div>`;
}

// ---------- navigation ----------

// One spare history entry lets the phone's back gesture be handled inside the app.
let armed = Boolean(window.history.state?.dowog);
function arm() {
  if (armed) return;
  try {
    window.history.pushState({ dowog: true }, '');
    armed = true;
  } catch {
    // history unavailable: the back gesture simply leaves
  }
}

function go(next) {
  view = next;
  if (next.name === 'home') homeView = next;
  arm();
  render();
}

/** What the back gesture does on the current screen; false lets it leave the app. */
function back() {
  if (view.name === 'player') {
    actions[player.asking ? 'quit-cancel' : 'quit']();
    return true;
  }
  if (view.name === 'test') {
    actions['test-back']();
    return true;
  }
  if (view.name === 'home' && (view.step ?? 'kind') !== 'kind') {
    actions['home-back']();
    return true;
  }
  if (view.name === 'measures') {
    go({ name: 'profile', fold: 'measures' });
    return true;
  }
  if (['library', 'profile', 'done'].includes(view.name)) {
    go({ name: 'home', step: 'kind' });
    return true;
  }
  return false;
}

window.addEventListener('popstate', () => {
  armed = false;
  if (back()) arm();
});

// ---------- sound, voice, vibration, screen ----------

let audio = null;
let wake = null;

function unlockAudio() {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    // iOS suspends the context after a call or a trip to the background.
    if (audio.state !== 'running') audio.resume()?.catch?.(() => {});
  } catch {
    audio = null;
  }
}

function beep(freq, dur = 0.12) {
  if (!audio || !state.beeps) return;
  try {
    if (audio.state !== 'running') {
      // A beep scheduled on a suspended context would play late, with the others: skip it.
      audio.resume()?.catch?.(() => {});
      return;
    }
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.5, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // sound is a bonus
  }
}

/** Spoken cue: the screen is often out of sight during a stretch. */
function say(text) {
  if (!state.voice || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    // Cancelling right before speaking makes some engines drop the new sentence: cancel only if needed.
    if (synth.speaking || synth.pending) synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    u.rate = 1.05;
    synth.speak(u);
  } catch {
    // voice is a bonus
  }
}

async function keepAwake() {
  try {
    const lock = (await navigator.wakeLock?.request('screen')) ?? null;
    if (!player) return void lock?.release().catch(() => {}); // session ended meanwhile
    wake = lock;
  } catch {
    wake = null;
  }
}

function letSleep() {
  wake?.release().catch(() => {});
  wake = null;
}

// Leaving the app (lock screen, other app) pauses the session.
document.addEventListener('visibilitychange', () => {
  if (!player) return;
  if (document.visibilityState === 'hidden') {
    if (player.pausedLeft === null) togglePause();
  } else {
    keepAwake();
    unlockAudio();
  }
});

// ---------- player ----------

/** Remember the session in progress: it survives a reload or the phone closing the app. */
function saveLive() {
  state.live = {
    ids: session.map((ex) => ex.id),
    i: player.i,
    entryTs: player.entry?.ts ?? null,
    kind: kind(),
    sport: sport().id,
    ts: Date.now(),
  };
  save(state);
}

function liveSession() {
  const live = state.live;
  if (!live || Date.now() - live.ts > LIVE_MAX_AGE || !live.ids.every((id) => exById[id])) return null;
  return live;
}

function openPlayer(steps, i, paused) {
  player = {
    steps,
    i,
    endsAt: Date.now() + steps[i].sec * 1000,
    pausedLeft: paused ? steps[i].sec * 1000 : null,
    done: new Set(),
    lastBeep: null,
    startedAt: Date.now(),
    timer: setInterval(tick, 200),
  };
  unlockAudio();
  keepAwake();
}

function startPlayer() {
  if (!session?.length) return;
  openPlayer(buildSteps(session), 0, false);
  saveLive();
  announce();
  go({ name: 'player' });
}

function resumeLive() {
  const live = liveSession();
  if (!live) return;
  state.kind = live.kind;
  state.sport = live.sport;
  session = live.ids.map((id) => exById[id]);
  const steps = buildSteps(session);
  // Back to the start of the exercise that was under way.
  const at = Math.min(Math.max(live.i, 0), steps.length - 1);
  openPlayer(steps, steps.findIndex((st) => st.exIndex === steps[at].exIndex), true);
  player.entry = state.history.find((h) => h.ts === live.entryTs) ?? null;
  for (const id of player.entry?.items ?? []) player.done.add(id);
  go({ name: 'player' });
}

function leftMs() {
  return player.pausedLeft ?? player.endsAt - Date.now();
}

/** Say what comes now: the exercise and its side when getting ready, nothing during the hold (beeps). */
function announce() {
  const step = player.steps[player.i];
  if (step.type !== 'prep') return;
  say(step.side === 'Côté droit' ? 'Change de côté' : `${step.ex.name}${step.side ? `. ${step.side}` : ''}`);
}

function setStep(i) {
  const paused = player.pausedLeft !== null;
  player.i = i;
  player.endsAt = Date.now() + player.steps[i].sec * 1000;
  player.pausedLeft = paused ? player.steps[i].sec * 1000 : null;
  player.lastBeep = null;
  player.flash = true;
  saveLive();
  if (!paused) announce();
  render();
}

/** Save a finished exercise right away. */
function record(ex) {
  if (player.done.has(ex.id)) return;
  player.done.add(ex.id);
  if (!player.entry) {
    player.entry = { ts: Date.now(), sec: 0, items: [], kind: kind() };
    if (kind() === 'activation') player.entry.sport = sport().id;
    state.history.push(player.entry);
  }
  player.entry.items.push(ex.id);
  player.entry.sec += exerciseCost(ex, session[session.indexOf(ex) - 1]);
  save(state);
}

/** An exercise counts once its last hold is finished, or at least half done when cut short. */
function creditCurrent(manual) {
  const step = player.steps[player.i];
  const enough = !manual || leftMs() <= (step.sec * 1000) / 2;
  if (step.type === 'hold' && step.last && enough) record(step.ex);
}

function advance(manual) {
  const step = player.steps[player.i];
  creditCurrent(manual);
  if (!manual) {
    beep(step.type === 'prep' ? 880 : 660, 0.35);
    navigator.vibrate?.(120);
  }
  if (player.i + 1 >= player.steps.length) return finish(true);
  setStep(player.i + 1);
}

/** Seconds of countdown beeps before the end of a step: 5 for a movement, 3 while getting ready. */
const warnSeconds = (step) => (step.type === 'hold' ? 5 : 3);

function tick() {
  if (!player || player.pausedLeft !== null) return;
  const left = leftMs();
  if (left <= 0) return advance(false);
  const step = player.steps[player.i];
  const sec = Math.ceil(left / 1000);
  // No countdown beep on the very first second of a short step: the step-change tone is still playing.
  if (sec <= warnSeconds(step) && sec < step.sec && sec !== player.lastBeep) {
    player.lastBeep = sec;
    beep(step.type === 'hold' ? 587 : 440, 0.1);
    // Restart the pulse on the clock: a visual countdown for a phone on silent.
    const el = document.getElementById('clock');
    if (el) {
      el.classList.remove('pulse');
      void el.offsetWidth;
      el.classList.add('pulse');
    }
  }
  paintClock(left);
}

const clockText = (left) => {
  const sec = Math.max(0, Math.ceil(left / 1000));
  return sec >= 60 ? clock(sec) : String(sec);
};
const elapsed = (step, left) => 1 - Math.max(0, Math.min(1, left / (step.sec * 1000)));
const ending = (step, left) => step.type === 'hold' && left <= 5000;

function paintClock(left) {
  const step = player.steps[player.i];
  const el = document.getElementById('clock');
  const meter = document.getElementById('meter');
  if (!el || !meter) return;
  el.textContent = clockText(left);
  meter.style.transform = `scaleX(${elapsed(step, left)})`;
  el.closest('.player')?.classList.toggle('ending', ending(step, left));
}

function setPaused(paused) {
  if (paused === (player.pausedLeft !== null)) return;
  if (paused) {
    player.pausedLeft = Math.max(0, player.endsAt - Date.now());
    window.speechSynthesis?.cancel();
  } else {
    unlockAudio();
    // Resuming at the very start of a step (resumed session, step changed while paused): say it now.
    if (player.pausedLeft >= player.steps[player.i].sec * 1000) announce();
    player.endsAt = Date.now() + player.pausedLeft;
    player.pausedLeft = null;
  }
}

const phaseLabel = (step, paused) =>
  (step.type === 'hold'
    ? step.ex.dyn ? 'En mouvement' : 'Tiens la position'
    : step.side === 'Côté droit' ? 'Change de côté' : 'Installe-toi') + (paused ? ' · en pause' : '');
const pauseLabel = (paused) => (paused ? `${icon('play')}Reprendre` : `${icon('pause')}Pause`);

/** Freeze or resume the demonstration along with the timer. */
function syncDemo() {
  if (!player) return;
  const paused = player.pausedLeft !== null;
  const svg = $app.querySelector('.player .figure');
  if (paused) svg?.pauseAnimations?.();
  else svg?.unpauseAnimations?.();
  const clip = $app.querySelector('.player video');
  if (paused) clip?.pause();
  else clip?.play()?.catch?.(() => {});
}

/** Pause or resume without redrawing the screen, so that the demonstration does not restart. */
function togglePause() {
  setPaused(player.pausedLeft === null);
  const root = $app.querySelector('.player');
  if (!root) return render();
  const paused = player.pausedLeft !== null;
  root.classList.toggle('paused', paused);
  root.querySelector('#phase').textContent = phaseLabel(player.steps[player.i], paused);
  root.querySelector('[data-action="pause"]').innerHTML = pauseLabel(paused);
  syncDemo();
  paintClock(leftMs());
}

function finish(completed = false) {
  clearInterval(player.timer);
  letSleep();
  const count = player.done.size;
  const sec = player.entry?.sec ?? 0;
  const total = session.length;
  if (completed && count) say('Séance terminée');
  else window.speechSynthesis?.cancel();
  player = null;
  session = null;
  state.live = null;
  save(state);
  homeView = { name: 'home', step: 'kind' };
  go({ name: 'done', count, total, sec });
}

// ---------- shared blocks ----------

function tabs(active) {
  const items = [['library', 'Exercices'], ['home', 'Ma séance'], ['profile', 'Profil']];
  return `<nav class="tabs" aria-label="Navigation">${items
    .map(
      ([to, label]) =>
        `<button data-action="nav" data-to="${to}" ${active === to ? 'aria-current="page"' : ''}>${icon(to)}<span>${label}</span></button>`,
    )
    .join('')}</nav>`;
}

/** The last 7 days at a glance: which days had a session, against the habit goal. */
function weekCard() {
  const today = new Date(dayStart(Date.now()));
  const letter = new Intl.DateTimeFormat('fr-FR', { weekday: 'narrow' });
  const dates = [6, 5, 4, 3, 2, 1, 0].map((n) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - n));
  const recent = state.history.filter((h) => h.ts >= dates[0].getTime());
  const active = new Set(recent.map((h) => dayStart(h.ts)));
  const sec = recent.reduce((sum, h) => sum + (h.sec ?? 0), 0);
  return `
    <div class="card week">
      <div class="week-head">
        <p><b>${active.size}</b><small> / ${WEEKLY_DAYS_GOAL} jours actifs</small></p>
        <p class="week-meta">${active.size >= WEEKLY_DAYS_GOAL ? 'Objectif atteint' : '7 derniers jours'} · ${sec ? minutes(sec) : '0 min'}</p>
      </div>
      <ol class="days" aria-hidden="true">${dates
        .map(
          (d, i) =>
            `<li class="${active.has(d.getTime()) ? 'on' : ''} ${i === 6 ? 'today' : ''}"><i></i><span>${letter.format(d).toUpperCase()}</span></li>`,
        )
        .join('')}</ol>
    </div>`;
}

const retestDue = () => Number.isFinite(state.testedAt) && state.testedAt > 1 && Date.now() - state.testedAt > RETEST_AFTER;

/** One exercise line, expandable to its demonstration and cues. */
function exRow(ex, open, extra = '') {
  return `
        <li>
          <button class="row" data-action="open" data-id="${ex.id}" aria-expanded="${open}">
            ${thumb(ex)}
            <span class="row-text">
              <span class="ex-name">${esc(ex.name)}</span>
              <span class="ex-meta">${esc(metaLine(ex))}</span>
            </span>
            <span class="chev">${icon('chev')}</span>
          </button>
          ${open ? `<div class="details">${demo(ex)}<p>${esc(ex.cues)}</p>${extra}</div>` : ''}
        </li>`;
}

const choices = (action, items, current) => `
    <div class="choices">
      ${items
        .map(
          ([value, title, sub, pose]) => `
      <button class="choice ${value === current ? 'on' : ''} ${pose ? 'with-fig' : ''}" data-action="${action}" data-value="${value}">
        <span class="choice-text">
          <span class="choice-title">${esc(title)}</span>
          ${sub ? `<span class="choice-sub">${esc(sub)}</span>` : ''}
        </span>
        ${pose ? `<span class="choice-fig" aria-hidden="true">${figure(pose, !stillOnly)}</span>` : ''}
      </button>`,
        )
        .join('')}
    </div>`;

const banner = () => (notice ? `<p class="notice" role="status">${esc(notice)}</p>` : '');

// ---------- views ----------

function viewWelcome() {
  return `
  <section class="screen center">
    <div class="mark" aria-hidden="true"></div>
    <h1 class="brand">Dowog</h1>
    <p class="lead">Des séances de mobilité construites sur tes raideurs, pas sur celles des autres.</p>
    <div class="demo motion welcome-fig" aria-hidden="true">${figure('hip-lunge-reach', !stillOnly)}</div>
    <form data-form="welcome" class="stack">
      <label for="name">Ton prénom</label>
      <input id="name" name="name" autocomplete="given-name" maxlength="30" required value="${esc(state.name)}">
      <button class="btn primary">${state.draft ? 'Reprendre les tests' : 'Évaluer ma mobilité'}</button>
    </form>
    <p class="hint">11 tests, 5 à 10 minutes, avec une chaise et un mur à portée. Rien ne doit faire mal : arrête-toi à la première tension franche.</p>
  </section>`;
}

function viewTest() {
  const t = TESTS[view.i];
  const chosen = view.scores[t.zone];
  const pose = TEST_POSE[t.zone];
  return `
  <section class="screen">
    <header class="bar">
      <button class="link" data-action="test-back">← Retour</button>
      <span class="count">${view.i + 1} / ${TESTS.length}</span>
    </header>
    <div class="progress" aria-hidden="true"><i style="width:${((view.i + 1) / TESTS.length) * 100}%"></i></div>
    <p class="eyebrow">${esc(zoneLabel[t.zone])}</p>
    <h1>${esc(t.title)}</h1>
    ${pose ? `<div class="demo motion test-fig" aria-hidden="true">${figure(pose, !stillOnly)}</div>` : ''}
    <p class="lead">${esc(t.how)}</p>
    <div class="options">
      ${t.levels
        .map(
          (label, score) =>
            `<button class="option ${chosen === score ? 'on' : ''}" data-action="test-answer" data-score="${score}">${esc(label)}</button>`,
        )
        .join('')}
    </div>
  </section>`;
}

/** "Ma séance": type, then sport (activation only), then duration, then the session itself. */
function viewHome() {
  const step = view.step ?? 'kind';
  const activation = kind() === 'activation';
  const backBar = '<header class="bar"><button class="link" data-action="home-back">← Retour</button></header>';
  if (step === 'kind') {
    const live = liveSession();
    const last = state.history.at(-1);
    return `
  <section class="screen with-tabs">
    <p class="eyebrow">Salut ${esc(state.name)}</p>
    <h1>Ma séance</h1>
    ${
      live
        ? `<div class="card resume">
      <p class="ex-name">Séance en cours</p>
      <p class="ex-meta">${live.kind === 'activation' ? 'Activation' : 'Quotidienne'} · ${live.ids.length} exercices, interrompue</p>
      <div class="pair">
        <button class="btn" data-action="live-drop">Abandonner</button>
        <button class="btn primary" data-action="live-resume">${icon('play')}Reprendre</button>
      </div>
    </div>`
        : weekCard()
    }
    ${retestDue() ? '<button class="card nudge" data-action="retest"><span class="ex-name">4 semaines sont passées</span><span class="ex-meta">Refais les tests pour mesurer tes progrès et recaler tes séances →</span></button>' : ''}
    ${last && !live ? `<button class="btn primary block" data-action="again">${icon('play')}${esc(recap())} · ${sessionMinutes()} min</button>` : ''}
    <p class="lead">${last && !live ? 'Ou choisis un autre type de séance :' : 'Quel type de séance ?'}</p>
    ${choices('kind', [
      ['activation', 'Activation', 'Avant le sport · mouvements dynamiques', 'act-leg-swing'],
      ['daily', 'Quotidienne', 'Hors effort · étirements tenus', 'hip-lunge-reach'],
    ], kind())}
  </section>
  ${tabs('home')}`;
  }
  if (step === 'sport') {
    return `
  <section class="screen with-tabs">
    ${backBar}
    <p class="eyebrow">Activation</p>
    <h1>Quel sport ?</h1>
    ${choices('sport', SPORTS.map((s) => [s.id, s.label]), sport().id)}
  </section>
  ${tabs('home')}`;
  }
  if (step === 'minutes') {
    const names = ['Express', 'Standard', 'Complète'];
    return `
  <section class="screen with-tabs">
    ${backBar}
    <p class="eyebrow">${esc(recap())}</p>
    <h1>Combien de temps ?</h1>
    ${choices('minutes', KINDS[kind()].durations.map((m, i) => [m, `${m} min`, names[i]]), sessionMinutes())}
  </section>
  ${tabs('home')}`;
  }
  if (!session) newSession();
  if (!session.length) {
    return `
  <section class="screen with-tabs">
    ${backBar}
    <p class="eyebrow">${esc(recap())} · ${sessionMinutes()} min</p>
    <h1>Aucun exercice possible</h1>
    <p class="lead">Trop de zones sont exclues ou d'exercices écartés. Rétablis-en dans le Profil.</p>
    <button class="btn primary block" data-action="nav" data-to="profile">Ouvrir le Profil</button>
  </section>
  ${tabs('home')}`;
  }
  const total = sessionSeconds(session);
  const inWork = focusZones(state, ZONES).map((id) => `<b>${esc(zoneLabel[id])}</b>`).join(', ');
  return `
  <section class="screen with-tabs with-cta">
    ${backBar}
    <p class="eyebrow">${esc(recap())} · ${sessionMinutes()} min</p>
    <h1>Ma séance</h1>
    <p class="lead">${
      activation
        ? 'Du dynamique uniquement, pour finir debout et prêt.'
        : `Tension nette, jamais de douleur. Zones en travail : ${inWork}.`
    }</p>
    ${activation ? '' : '<p class="hint">Tenues longues : à faire après l\'effort ou à un autre moment, pas juste avant une séance de force ou de vitesse.</p>'}
    <p class="plan-head"><span>${session.length} exercice${session.length > 1 ? 's' : ''}</span><span>${minutes(total)}</span></p>
    <ol class="plan">${session
      .map((ex) =>
        exRow(
          ex,
          view.open === ex.id,
          `<div class="pair">
            <button class="btn small" data-action="swap" data-id="${ex.id}" ${alternatives(ex).length ? '' : 'disabled'}>Remplacer</button>
            <button class="btn small" data-action="ban" data-id="${ex.id}">Ne plus proposer</button>
          </div>`,
        ),
      )
      .join('')}</ol>
    <div class="cta">
      <button class="btn square" data-action="shuffle" aria-label="Proposer une autre séance">${icon('shuffle')}</button>
      <button class="btn primary" data-action="start">${icon('play')}Commencer</button>
    </div>
  </section>
  ${tabs('home')}`;
}

/** Every exercise of the app, by zone. */
function viewLibrary() {
  const dyn = view.filter === 'act';
  const list = ALL_EXERCISES.filter((e) => Boolean(e.dyn) === dyn);
  return `
  <section class="screen with-tabs">
    <p class="eyebrow">${ALL_EXERCISES.length} exercices</p>
    <h1>Exercices</h1>
    <div class="seg" role="group" aria-label="Type d'exercice">
      <button data-action="filter" data-value="stretch" aria-pressed="${!dyn}">Étirements</button>
      <button data-action="filter" data-value="act" aria-pressed="${dyn}">Activation</button>
    </div>
    ${ZONES.map((z) => {
      const rows = list.filter((e) => e.zone === z.id);
      return rows.length
        ? `<h2 class="group">${esc(z.label)}</h2>
    <ol class="plan">${rows.map((ex) => exRow(ex, view.open === ex.id)).join('')}</ol>`
        : '';
    }).join('')}
  </section>
  ${tabs('library')}`;
}

function viewPlayer() {
  const step = player.steps[player.i];
  const { ex } = step;
  const paused = player.pausedLeft !== null;
  const left = leftMs();
  const nextEx = session[step.exIndex + 1];
  const flash = player.flash ? 'enter' : '';
  player.flash = false;
  return `
  <section class="screen player ${step.type} ${flash} ${paused ? 'paused' : ''} ${ending(step, left) ? 'ending' : ''}">
    <header class="bar">
      <button class="link" data-action="quit">Arrêter</button>
      <div class="segs" aria-hidden="true">${session
        .map((_, n) => `<i class="${n < step.exIndex ? 'done' : n === step.exIndex ? 'now' : ''}"></i>`)
        .join('')}</div>
      <span class="count">${step.exIndex + 1}/${session.length}</span>
    </header>
    <div class="stage">
      ${demo(ex, { still: step.type === 'hold' && !ex.dyn, flip: step.side === 'Côté droit' })}
      <p class="eyebrow" id="phase">${phaseLabel(step, paused)}</p>
      <h1>${esc(ex.name)}</h1>
      <p class="side">${step.side ? `${esc(step.side)} <small>· le côté qui travaille</small>` : esc(zoneLabel[ex.zone])}</p>
    </div>
    <div class="timer">
      <span id="clock" class="clock" role="timer">${clockText(left)}</span>
      <div class="meter"><i id="meter" style="transform:scaleX(${elapsed(step, left)})"></i></div>
    </div>
    <p class="cues">${esc(ex.cues)}</p>
    <div class="extras">
      <button class="chip" data-action="more">+15 s</button>
      <button class="chip" data-action="skip">Passer l'exercice</button>
    </div>
    <p class="next">${nextEx ? `Ensuite · ${esc(nextEx.name)}` : 'Dernier exercice'}</p>
    <div class="controls">
      <button class="btn square" data-action="prev" aria-label="Étape précédente" ${player.i === 0 ? 'disabled' : ''}>${icon('prev')}</button>
      <button class="btn primary" data-action="pause">${pauseLabel(paused)}</button>
      <button class="btn square" data-action="next" aria-label="Étape suivante">${icon('next')}</button>
    </div>
    ${
      player.asking
        ? `<div class="sheet-wrap" data-action="quit-cancel">
        <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" data-action="none">
          <h2 id="sheet-title">Arrêter la séance ?</h2>
          <p>Les exercices terminés sont déjà enregistrés.</p>
          <button class="btn primary block" data-action="quit-cancel">Continuer la séance</button>
          <button class="btn block" data-action="quit-confirm">Arrêter maintenant</button>
        </div>
      </div>`
        : ''
    }
  </section>`;
}

function viewDone() {
  const none = view.count === 0;
  const weekAgo = dayStart(Date.now()) - 6 * DAY;
  const days = new Set(state.history.filter((h) => h.ts >= weekAgo).map((h) => dayStart(h.ts))).size;
  return `
  <section class="screen center done">
    <div class="badge ${none ? 'off' : ''}" aria-hidden="true">${icon(none ? 'pause' : 'check')}</div>
    <h1>${none ? 'Séance interrompue' : 'Séance terminée'}</h1>
    ${
      none
        ? '<p class="lead">Aucun exercice terminé, rien n\'a été enregistré.</p>'
        : `<dl class="stats">
      <div><dt>Exercices</dt><dd>${view.count}<small>/${view.total}</small></dd></div>
      <div><dt>Durée prévue</dt><dd>${minutes(view.sec)}</dd></div>
      <div><dt>Jours actifs</dt><dd>${days}<small>/${WEEKLY_DAYS_GOAL}</small></dd></div>
    </dl>
    <p class="lead">La prochaine séance en tiendra compte pour varier.</p>`
    }
    <button class="btn primary block" data-action="nav" data-to="home">Retour</button>
  </section>`;
}

// ---------- measures and sports ----------

const lastMeasures = () => state.measures.at(-1) ?? null;
const TONE = ['Limitant', 'À travailler', 'Correct', 'Atout'];
const pctBar = (pct) => `<span class="gauge s${scoreFromPct(pct)}" aria-hidden="true"><i style="width:${pct}%"></i></span>`;
function delta(now, before) {
  if (now === null || before === null || before === undefined) return '';
  const d = now - before;
  return `<small class="delta ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)}</small>`;
}

/** Measured mobility at a glance: overall score and the six groups. */
function measuresCard() {
  const last = lastMeasures();
  if (!last) return '';
  const prev = state.measures.at(-2);
  const score = (values) => (values ? globalScore(values) : null);
  return `
    <div class="card measured">
      <div class="week-head">
        <p><b>${score(last.values)}</b><small> % · mobilité mesurée</small>${delta(score(last.values), score(prev?.values))}</p>
        <p class="week-meta">${fullDate.format(new Date(last.ts))}</p>
      </div>
      <ul class="bars">${MEASURES.map((g) => {
        const pct = groupScore(g, last.values);
        return pct === null
          ? ''
          : `<li><span>${esc(g.label)}</span>${pctBar(pct)}<b>${pct}</b>${delta(pct, prev ? groupScore(g, prev.values) : null)}</li>`;
      }).join('')}</ul>
    </div>`;
}

/** Every measure, left and right. */
function measuresDetail() {
  const last = lastMeasures();
  const button = `<button class="btn small block" data-action="measures">${last ? 'Mettre à jour mes mesures' : 'Saisir mes mesures'}</button>`;
  if (!last) {
    return `<p class="hint">Tu as des mesures d'amplitude venant d'une autre app ou d'un kiné ? Saisis-les en % : elles recalent tes zones plus finement que l'autotest, côté gauche et côté droit.</p>${button}`;
  }
  const line = (label, pct) => `<li><span>${label}</span>${pctBar(pct)}<b>${pct}</b></li>`;
  return `${MEASURES.map((g) => {
    const parts = g.parts.filter((p) => Object.hasOwn(last.values, p.id));
    if (!parts.length) return '';
    return `<div class="card">
        <p class="ex-name">${esc(g.label)} · ${groupScore(g, last.values)} %</p>
        ${parts
          .map((p) => {
            const v = last.values[p.id];
            const gap = p.sides ? Math.abs(v[0] - v[1]) : 0;
            return `<p class="level">${esc(p.label)}${gap >= 10 ? ` · écart gauche / droite de ${gap} points` : ''}</p>
        <ul class="bars">${p.sides ? line('Gauche', v[0]) + line('Droite', v[1]) : line('Les deux', v)}</ul>`;
          })
          .join('')}
      </div>`;
  }).join('')}
      <p class="hint">Calcul de Dowog : moyenne simple des mesures, puis des groupes. Une zone est classée sur sa mesure la plus faible. Le total peut donc différer de celui de l'app d'origine.</p>
      ${button}`;
}

/** What a sport asks, and where the user stands for it. */
function sportsDetail() {
  const current = SPORTS.find((s) => s.id === view.sport) ?? sport();
  const values = lastMeasures()?.values ?? {};
  const measured = zoneRange(values);
  const level = sportLevel(current, state, values);
  const zones = Object.entries(current.zones).sort((a, b) => b[1] - a[1]);
  return `
      <div class="seg small" role="group" aria-label="Sport">
        ${SPORTS.map((s) => `<button data-action="sport-info" data-value="${s.id}" aria-pressed="${s.id === current.id}">${esc(s.label)}</button>`).join('')}
      </div>
      <div class="card measured">
        <div class="week-head">
          <p><b>${level.toFixed(1)}</b><small> / 10 · ta mobilité pour ${esc(current.label)}</small></p>
        </div>
        ${pctBar(level * 10)}
      </div>
      <div class="card sport-info">${current.info.map((text) => `<p>${esc(text)}</p>`).join('')}</div>
      <ul class="card needs">${zones
        .map(([id, need]) => {
          const tone = scoreFromPct(zonePct(state, id, values, 'min'));
          return `<li class="s${tone}">
          <span><span class="ex-name">${esc(zoneLabel[id])}</span><span class="ex-meta">${['', 'Utile', 'Important', 'Essentiel'][need]} · ${measured[id] ? 'mesuré' : 'autotest'}</span></span>
          <span class="zone-score">${TONE[tone]}</span>
        </li>`;
        })
        .join('')}</ul>
      <p class="hint">Niveau estimé par Dowog : tes zones, pondérées par ce que le sport leur demande. Un repère, pas une mesure de performance.</p>`;
}

function viewMeasures() {
  const entry = view.entry ?? lastMeasures() ?? { ts: null, values: {} };
  const day = new Date(entry.ts ?? Date.now());
  const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
  const field = (name, label, value) =>
    `<label class="num"><span>${label}</span><input name="${name}" type="number" inputmode="numeric" min="0" max="100" step="1" value="${value ?? ''}" aria-label="${label}"></label>`;
  return `
  <section class="screen">
    <header class="bar"><button class="link" data-action="nav" data-to="profile">← Retour</button></header>
    <p class="eyebrow">Profil</p>
    <h1>Mes mesures</h1>
    <p class="lead">En % de l'amplitude complète, de 0 à 100. Laisse vide ce que tu n'as pas.</p>
    ${banner()}
    ${
      SEALED.length && !view.entry
        ? `<form data-form="code" class="card fields">
      <label class="num"><span>Tu as un code personnel ? Il remplit le formulaire avec tes mesures.</span><input name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24" placeholder="XXXXX-XXXXX"></label>
      <button class="btn small">Déverrouiller</button>
    </form>`
        : ''
    }
    <form data-form="measures" class="stack">
      <label class="num wide"><span>Date de la mesure</span><input name="date" type="date" value="${iso}" max="${iso > new Date().toISOString().slice(0, 10) ? iso : new Date().toISOString().slice(0, 10)}"></label>
      ${MEASURES.map(
        (g) => `<h2 class="group">${esc(g.label)}</h2>
      <div class="card fields">${g.parts
        .map((p) => {
          const v = entry.values[p.id];
          return `<p class="ex-name">${esc(p.label)}</p>
        <div class="pair">${p.sides ? field(`${p.id}.0`, 'Gauche', v?.[0]) + field(`${p.id}.1`, 'Droite', v?.[1]) : field(p.id, '%', v)}</div>`;
        })
        .join('')}</div>`,
      ).join('')}
      <button class="btn primary">Enregistrer</button>
    </form>
  </section>`;
}

// Level of evidence of each rule, said plainly.
const PROTOCOL = [
  ['Établi', 'L\'étirement tenu augmente l\'amplitude', 'Toutes les revues convergent. Il ne remplace ni l\'échauffement ni le renforcement, n\'améliore pas la posture et ne suffit pas à prévenir les blessures.', '3, 5'],
  ['Établi', 'C\'est le volume de la semaine qui compte', 'Les gains augmentent jusqu\'à environ 10 min par muscle et par semaine, puis plafonnent. La fréquence et l\'intensité pèsent peu.', '3'],
  ['Probable', 'Environ 5 min par semaine, un minimum utile', 'Une revue plus ancienne situe le seuil autour de 5 min par semaine, en étirement tenu plutôt que balistique.', '2'],
  ['Établi', 'Les zones raides progressent le plus', 'Moins l\'amplitude de départ est grande, plus le gain est fort.', '3'],
  ['Établi', 'Pas de tenue longue juste avant l\'effort', 'Tenir 60 s ou plus par muscle réduit un peu la force et la vitesse juste après ; le dynamique, non. D\'où la séance Activation.', '4'],
  ['Établi', 'Tension nette, jamais de douleur', 'Recommandation de l\'ACSM : aller jusqu\'à une sensation de tension ou de léger inconfort.', '1'],
  ['Choix de Dowog', '3 zones en travail, les autres en entretien', 'Pour que la dose de 5 à 10 min soit atteignable avec 15 min, 4 à 5 fois par semaine.', ''],
  ['Choix de Dowog', 'Tests, pondérations, 4 min par zone et par séance, 4 jours visés', 'Ces réglages ne viennent d\'aucune étude. L\'autotest à 4 niveaux classe tes zones ; il ne mesure pas une amplitude.', ''],
  ['Non couvert', 'Ce que Dowog ne fait pas encore', 'Le renforcement en amplitude complète et le contracter-relâcher améliorent aussi l\'amplitude, et aident à la garder.', ''],
];
const SOURCES = [
  'Garber et al., position de l\'ACSM, Med Sci Sports Exerc, 2011 (citée de mémoire).',
  'Thomas et al., Int J Sports Med, 2018 (revue : type et durée d\'étirement).',
  'Ingram et al., Sports Medicine, 2025 (méta-analyse de la dose d\'étirement).',
  'Behm et al., Appl Physiol Nutr Metab, 2016 (revue : effets immédiats sur la performance).',
  'Warneke et al., J Sport Health Sci, 2025 (consensus d\'experts).',
];

/** Change of a zone's score between the first and the latest assessment. */
function progress(zoneId) {
  if (state.tests.length < 2) return '';
  const first = state.tests[0];
  const diff = scoreOf(state, zoneId) - scoreOf(first, zoneId);
  if (!diff) return `Inchangé depuis le ${shortDate.format(new Date(first.ts))}`;
  return `${diff > 0 ? '+' : '−'}${Math.abs(diff)} niveau${Math.abs(diff) > 1 ? 'x' : ''} depuis le ${shortDate.format(new Date(first.ts))}`;
}

function zoneRow(z, dose, inWork) {
  const score = scoreOf(state, z.id);
  const mod = state.mods[z.id] ?? 0;
  const sec = dose[z.id] ?? 0;
  const open = view.zone === z.id;
  const excluded = mod === -2;
  const level = sec >= WEEKLY_DOSE.max ? 'full' : sec >= WEEKLY_DOSE.min ? 'ok' : 'low';
  const tag = excluded ? 'Exclue' : mod > 0 ? 'Plus' : mod === -1 ? 'Moins' : '';
  return `
        <li class="s${score} ${excluded ? 'excluded' : ''}">
          <button class="zone-row" data-action="zone" data-zone="${z.id}" aria-expanded="${open}">
            <span class="zone-head">
              <span class="zone-name">${esc(z.label)}${tag ? `<small>${tag}</small>` : ''}</span>
              <span class="zone-score">${SCORE_LABEL[score]}</span>
            </span>
            ${
              inWork
                ? `<span class="dose ${level}" aria-hidden="true"><i style="width:${Math.min(100, (sec / WEEKLY_DOSE.max) * 100)}%"></i></span>
            <span class="zone-foot">
              <span>${sec ? doseText(sec) : 'Rien sur 7 jours'}</span>
              <span>${level === 'full' ? 'Dose complète' : level === 'ok' ? 'Dose utile atteinte' : 'Objectif 5 à 10 min'}</span>
            </span>`
                : `<span class="zone-foot"><span>${excluded ? 'Jamais proposée' : sec ? `${doseText(sec)} sur 7 jours` : 'Rien sur 7 jours'}</span><span>${excluded ? '' : 'Entretien'}</span></span>`
            }
          </button>
          ${
            open
              ? `<div class="zone-more">
            ${progress(z.id) ? `<p>${progress(z.id)}</p>` : ''}
            <p>Place de cette zone dans tes séances (Exclure : douleur ou blessure)</p>
            <div class="seg small" role="group" aria-label="Priorité : ${esc(z.label)}">
              ${MODS.map(
                ([value, label]) =>
                  `<button data-action="mod" data-zone="${z.id}" data-mod="${value}" aria-pressed="${value === mod}">${label}</button>`,
              ).join('')}
            </div>
          </div>`
              : ''
          }
        </li>`;
}

const toggle = (key, label, hint) => `
      <li>
        <button class="setting" data-action="toggle" data-key="${key}" role="switch" aria-checked="${state[key]}">
          <span><span class="ex-name">${label}</span><span class="ex-meta">${hint}</span></span>
          <span class="switch" aria-hidden="true"></span>
        </button>
      </li>`;

function viewProfile() {
  const dose = weeklyDose(state.history, ALL_EXERCISES);
  const inWork = focusZones(state, ZONES);
  const zone = (id) => ZONES.find((z) => z.id === id);
  const others = ZONES.filter((z) => !inWork.includes(z.id));
  const list = [...state.history].reverse().slice(0, 8);
  const date = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const section = (id, title, body) => `
    <button class="fold" data-action="fold" data-id="${id}" aria-expanded="${view.fold === id}"><span>${title}</span><span class="chev">${icon('chev')}</span></button>
    ${view.fold === id ? `<div class="fold-body">${body}</div>` : ''}`;
  return `
  <section class="screen with-tabs">
    <p class="eyebrow">Profil</p>
    <h1>${view.fresh ? 'Voici ta mobilité' : esc(state.name)}</h1>
    ${banner()}
    ${
      view.fresh
        ? `<p class="lead">Tes 3 zones en travail : ${inWork.map((id) => `<b>${esc(zoneLabel[id])}</b>`).join(', ')}. Elles prendront l'essentiel de tes séances.</p>
    <button class="btn primary block" data-action="nav" data-to="home">Voir ma première séance</button>`
        : weekCard()
    }
    ${pendingMeasures ? '<button class="card nudge" data-action="measures"><span class="ex-name">Mesures reçues par le lien</span><span class="ex-meta">Vérifie-les et enregistre-les →</span></button>' : ''}
    ${measuresCard()}
    ${retestDue() ? '<button class="card nudge" data-action="retest"><span class="ex-name">4 semaines sont passées</span><span class="ex-meta">Refais les tests pour mesurer tes progrès →</span></button>' : ''}
    <h2 class="group">Zones en travail</h2>
    <ul class="zones">${inWork.map((id) => zoneRow(zone(id), dose, true)).join('')}</ul>
    <p class="hint">Barre : temps d'étirement tenu par côté sur 7 jours, repère à 5 min, pleine à 10 min.</p>
    <h2 class="group">En entretien</h2>
    <ul class="zones">${others.map((z) => zoneRow(z, dose, false)).join('')}</ul>
    <button class="btn block" data-action="retest">Refaire les tests${state.tests.length ? ` · dernier le ${shortDate.format(new Date(state.tests.at(-1).ts))}` : ''}</button>
    ${section('measures', 'Mes mesures', measuresDetail())}
    ${section('sports', 'Ma mobilité par sport', sportsDetail())}
    ${section(
      'settings',
      'Réglages et sauvegarde',
      `<ul class="card settings">
        ${toggle('voice', 'Voix', 'Annonce l\'exercice et le changement de côté')}
        ${toggle('beeps', 'Bips', 'Décompte des 5 dernières secondes')}
      </ul>
      <p class="hint">Sur iPhone, le mode silencieux peut couper les bips et la voix : vérifie le bouton latéral.</p>
      <div class="pair">
        <button class="btn small" data-action="export">Exporter mes données</button>
        <label class="btn small">Importer<input type="file" accept="application/json,.json" data-input="import" hidden></label>
      </div>
      <button class="btn small block" data-action="share">Partager ma semaine</button>
      ${state.banned.length ? `<button class="btn small block" data-action="unban">Rétablir ${state.banned.length} exercice${state.banned.length > 1 ? 's' : ''} écarté${state.banned.length > 1 ? 's' : ''}</button>` : ''}
      <p class="hint">Tes données restent sur ce téléphone. Exporte-les avant d'en changer ou de supprimer l'app.</p>
      <button class="link danger" data-action="reset">Effacer mes données</button>`,
    )}
    ${section(
      'proto',
      'Le protocole et ses sources',
      `<ol class="card proto">
        ${PROTOCOL.map(([level, title, text, refs]) => `<li><p class="level">${level}</p><p class="ex-name">${esc(title)}</p><p class="ex-meta">${esc(text)}${refs ? ` <sup>${refs}</sup>` : ''}</p></li>`).join('')}
      </ol>
      <ol class="sources">${SOURCES.map((src) => `<li>${esc(src)}</li>`).join('')}</ol>
      <p class="hint">Études lues sur leurs résumés, pas sur les textes complets.</p>`,
    )}
    ${section(
      'history',
      `Mes séances · ${state.history.length}`,
      list.length
        ? `<ul class="log">${list
            .map((h) => {
              const zones = [...new Set(h.items.map((id) => exById[id]?.zone).filter(Boolean))];
              return `
          <li>
            <p class="ex-name">${esc(date.format(new Date(h.ts)))} · ${minutes(h.sec ?? 0)}</p>
            <p class="ex-meta">${
              h.kind === 'activation' ? `Activation ${esc(SPORTS.find((s) => s.id === h.sport)?.label ?? '')}` : 'Quotidienne'
            } · ${zones.map((id) => esc(zoneLabel[id])).join(', ')}</p>
          </li>`;
            })
            .join('')}</ul>`
        : '<p class="hint">Aucune séance pour l\'instant.</p>',
    )}
  </section>
  ${tabs('profile')}`;
}

const VIEWS = {
  welcome: viewWelcome,
  test: viewTest,
  home: viewHome,
  library: viewLibrary,
  player: viewPlayer,
  done: viewDone,
  profile: viewProfile,
  measures: viewMeasures,
};

function render() {
  // Redrawing replaces the scrolling screen: keep its position unless the screen changes.
  const scrolled = $app.querySelector('.screen')?.scrollTop ?? 0;
  $app.innerHTML = VIEWS[view.name]();
  const key = `${view.name}-${view.i ?? view.step ?? view.filter ?? ''}`;
  if (key === shownView) {
    const screen = $app.querySelector('.screen');
    if (screen) screen.scrollTop = scrolled;
  } else {
    shownView = key;
    $app.querySelector('.screen')?.classList.add('in');
  }
  if (view.name === 'player') syncDemo();
}

// ---------- actions ----------

function persist() {
  if (!save(state)) notice = 'Enregistrement impossible sur ce téléphone (stockage plein ou navigation privée).';
}

const actions = {
  nav(el) {
    notice = null;
    const to = el.dataset.to;
    if (to !== 'home') return go({ name: to });
    // Coming back to the tab keeps the step, as long as its session is still there.
    go(homeView.step === 'ready' && !session ? { name: 'home', step: 'kind' } : homeView);
  },
  'test-answer'(el) {
    view.scores[TESTS[view.i].zone] = Number(el.dataset.score);
    if (view.i + 1 < TESTS.length) {
      state.draft = { i: view.i + 1, scores: view.scores };
      persist();
      return go({ ...view, i: view.i + 1 });
    }
    // Zones covered by measures keep the measured score: it is finer than the self-assessment.
    state.scores = { ...view.scores, ...scoresFromMeasures(lastMeasures()?.values ?? {}) };
    state.testedAt = Date.now();
    state.tests.push({ ts: state.testedAt, scores: { ...state.scores } });
    state.draft = null;
    persist();
    session = null;
    go({ name: 'profile', fresh: true });
  },
  'test-back'() {
    if (view.i > 0) return go({ ...view, i: view.i - 1 });
    go(state.testedAt ? { name: 'profile' } : { name: 'welcome' });
  },
  retest() {
    const draft = state.draft;
    go({ name: 'test', i: draft ? Math.min(draft.i, TESTS.length - 1) : 0, scores: { ...state.scores, ...(draft?.scores ?? {}) } });
  },
  kind(el) {
    state.kind = el.dataset.value;
    persist();
    go({ name: 'home', step: kind() === 'activation' ? 'sport' : 'minutes' });
  },
  sport(el) {
    state.sport = el.dataset.value;
    persist();
    go({ name: 'home', step: 'minutes' });
  },
  minutes(el) {
    state.minutesBy[kind()] = Number(el.dataset.value);
    persist();
    newSession();
    go({ name: 'home', step: 'ready' });
  },
  again() {
    newSession();
    go({ name: 'home', step: 'ready' });
  },
  'home-back'() {
    const prev = { sport: 'kind', minutes: kind() === 'activation' ? 'sport' : 'kind', ready: 'minutes' };
    go({ name: 'home', step: prev[view.step] ?? 'kind' });
  },
  filter(el) {
    go({ name: 'library', filter: el.dataset.value });
  },
  open(el) {
    go({ ...view, open: view.open === el.dataset.id ? null : el.dataset.id });
  },
  shuffle() {
    newSession();
    go({ name: 'home', step: 'ready' });
  },
  swap(el) {
    const ex = exById[el.dataset.id];
    const pool = alternatives(ex);
    if (!pool.length) return;
    const other = pool[Math.floor(Math.random() * pool.length)];
    session[session.indexOf(ex)] = other;
    go({ ...view, open: other.id });
  },
  ban(el) {
    const ex = exById[el.dataset.id];
    const pool = alternatives(ex);
    if (!state.banned.includes(ex.id)) state.banned.push(ex.id);
    persist();
    if (pool.length) session[session.indexOf(ex)] = pool[Math.floor(Math.random() * pool.length)];
    else session = session.filter((e) => e !== ex);
    if (!session.length) newSession();
    go({ ...view, open: null });
  },
  unban() {
    state.banned = [];
    persist();
    session = null;
    render();
  },
  mod(el) {
    state.mods[el.dataset.zone] = Number(el.dataset.mod);
    persist();
    session = null;
    render();
  },
  zone(el) {
    go({ ...view, zone: view.zone === el.dataset.zone ? null : el.dataset.zone });
  },
  measures() {
    go({ name: 'measures', entry: pendingMeasures });
  },
  'sport-info'(el) {
    go({ ...view, sport: el.dataset.value });
  },
  fold(el) {
    go({ ...view, fold: view.fold === el.dataset.id ? null : el.dataset.id });
  },
  toggle(el) {
    state[el.dataset.key] = !state[el.dataset.key];
    persist();
    if (el.dataset.key === 'voice' && state.voice) say('Voix activée');
    render();
  },
  export() {
    const url = URL.createObjectURL(new Blob([exportData(state)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `dowog-${new Date().toISOString().slice(0, 10)}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  },
  async share() {
    const today = dayStart(Date.now());
    const recent = state.history.filter((h) => h.ts >= today - 6 * DAY);
    const days = new Set(recent.map((h) => dayStart(h.ts))).size;
    const sec = recent.reduce((sum, h) => sum + (h.sec ?? 0), 0);
    const text = `Dowog · ${state.name} : ${days} jour${days > 1 ? 's' : ''} actif${days > 1 ? 's' : ''} sur 7, ${sec ? minutes(sec) : '0 min'} de mobilité. À toi !`;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        notice = 'Résumé copié : colle-le dans un message.';
        render();
      }
    } catch {
      // sharing cancelled
    }
  },
  reset() {
    if (!window.confirm('Effacer ton profil et ton historique sur cet appareil ?')) return;
    clear();
    state = emptyState();
    session = null;
    homeView = { name: 'home', step: 'kind' };
    go({ name: 'welcome' });
  },
  'live-resume': resumeLive,
  'live-drop'() {
    state.live = null;
    persist();
    render();
  },
  start: startPlayer,
  pause: togglePause,
  prev() {
    if (player.i > 0) setStep(player.i - 1);
  },
  next() {
    advance(true);
  },
  more() {
    const step = player.steps[player.i];
    step.sec += 15;
    if (player.pausedLeft === null) player.endsAt += 15000;
    else player.pausedLeft += 15000;
    player.lastBeep = null;
    paintClock(leftMs());
  },
  skip() {
    creditCurrent(true);
    const { exIndex } = player.steps[player.i];
    const next = player.steps.findIndex((st) => st.exIndex > exIndex);
    if (next === -1) return finish();
    setStep(next);
  },
  quit() {
    player.resumeAfter = player.pausedLeft === null;
    setPaused(true);
    player.asking = true;
    render();
  },
  'quit-cancel'() {
    player.asking = false;
    if (player.resumeAfter) setPaused(false);
    render();
  },
  'quit-confirm'() {
    creditCurrent(true);
    finish();
  },
};

$app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  // A second tap on "Commencer" lands on the player's buttons, which appear at the same place.
  if (view.name === 'player' && Date.now() - player.startedAt < 450) return;
  actions[el.dataset.action]?.(el);
});

$app.addEventListener('change', async (event) => {
  if (event.target.dataset?.input !== 'import') return;
  const file = event.target.files?.[0];
  if (!file) return;
  const imported = importData(await file.text());
  if (!imported) {
    notice = 'Ce fichier n\'est pas une sauvegarde Dowog.';
  } else if (window.confirm('Remplacer les données de ce téléphone par celles du fichier ?')) {
    state = imported;
    session = null;
    notice = 'Données importées.';
    persist();
  }
  render();
});

/** A personal code fills the form with that person's measures; nothing is saved before "Enregistrer". */
async function unlock(code) {
  notice = 'Vérification…';
  render();
  let entry = null;
  try {
    const text = await unseal(SEALED, code ?? '');
    entry = text ? parseLink(`#mesures=${text}`) : null;
  } catch {
    entry = null;
  }
  if (view.name !== 'measures') return;
  notice = entry ? 'Mesures chargées : vérifie-les, puis enregistre.' : 'Code inconnu.';
  if (entry) view = { name: 'measures', entry };
  render();
}

function saveMeasures(form) {
  const num = (name) => {
    const text = form.get(name)?.toString().trim();
    return text ? Number(text) : null;
  };
  const raw = {};
  for (const part of PARTS) {
    if (!part.sides) raw[part.id] = num(part.id);
    else {
      // One side only: taken for both.
      const [left, right] = [num(`${part.id}.0`), num(`${part.id}.1`)];
      raw[part.id] = [left ?? right, right ?? left];
    }
  }
  const values = cleanValues(raw);
  if (!Object.keys(values).length) {
    notice = 'Saisis au moins une mesure, entre 0 et 100.';
    return render();
  }
  const picked = Date.parse(`${form.get('date')}T12:00:00`);
  const ts = Number.isFinite(picked) && picked < Date.now() ? picked : Date.now();
  // One entry per day: saving again the same day corrects it.
  state.measures = state.measures.filter((m) => dayStart(m.ts) !== dayStart(ts));
  state.measures.push({ ts, values });
  state.measures.sort((a, b) => a.ts - b.ts);
  if (state.measures.at(-1).ts === ts) {
    // The latest measures set the score of the zones they cover; the others keep their self-assessment.
    Object.assign(state.scores, scoresFromMeasures(values));
    state.tests.push({ ts: Date.now(), scores: { ...state.scores } });
    session = null;
  }
  pendingMeasures = null;
  notice = null;
  persist();
  go({ name: 'profile', fold: 'measures' });
}

$app.addEventListener('submit', (event) => {
  event.preventDefault();
  if (event.target.dataset.form === 'measures') return saveMeasures(new FormData(event.target));
  if (event.target.dataset.form === 'code') return unlock(new FormData(event.target).get('code'));
  const name = new FormData(event.target).get('name')?.toString().trim();
  if (!name) return;
  state.name = name;
  persist();
  actions.retest();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && player?.asking) actions['quit-cancel']();
});

if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  const registered = navigator.serviceWorker.register('sw.js').catch(() => null);
  // A new version has taken over. Load it without surprising anyone: at once on the first screen,
  // otherwise the next time the app goes to the background outside a session.
  let updateReady = false;
  const idle = () => view.name === 'home' && (view.step ?? 'kind') === 'kind';
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    if (idle()) window.location.reload();
    else updateReady = true;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (updateReady && !player && !['test', 'measures'].includes(view.name)) window.location.reload();
    } else if (!player) {
      // An installed app can stay in memory for days: look for a new version when it comes back.
      registered.then((reg) => reg?.update()).catch(() => {});
    }
  });
}

// Ask the browser not to evict the data when storage runs low.
navigator.storage?.persist?.().catch?.(() => {});

render();
