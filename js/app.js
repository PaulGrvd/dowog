import { ZONES, TESTS, ALL_EXERCISES, SPORTS } from './data.js';
import { VIDEOS } from './videos.js';
import { POSES } from './poses.js';
import { figureSvg } from './figure.js';
import { generateSession, sessionSeconds, exerciseCost, priorities, scoreOf, buildSteps } from './engine.js';
import { load, save, clear, emptyState } from './store.js';

const $app = document.getElementById('app');
const zoneLabel = Object.fromEntries(ZONES.map((z) => [z.id, z.label]));
const exById = Object.fromEntries(ALL_EXERCISES.map((e) => [e.id, e]));
const KINDS = {
  daily: { label: 'Quotidienne', durations: [6, 15, 20] },
  activation: { label: 'Activation', durations: [3, 6, 12] },
};
const SCORE_LABEL = ['Très raide', 'Raide', 'Correct', 'Souple'];
const MODS = [[-1, 'Moins'], [0, 'Auto'], [1, 'Plus']];
const RING = 2 * Math.PI * 54;

let state = load();
let view = state.testedAt ? { name: 'home' } : { name: 'welcome' };
let session = null;
let player = null;
let shownView = null;

// ---------- helpers ----------

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const clock = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
const minutes = (sec) => `${Math.max(1, Math.round(sec / 60))} min`;
const holdLabel = (ex) => (ex.sides ? `2 × ${ex.sec} s` : `${ex.sec} s`);
const videoUrl = (ex) =>
  ex.video || `https://www.youtube.com/results?search_query=${encodeURIComponent(`${ex.name} étirement`)}`;

const kind = () => (state.kind in KINDS ? state.kind : 'daily');
const sport = () => SPORTS.find((s) => s.id === state.sport) ?? SPORTS[0];
function sessionMinutes() {
  const { durations } = KINDS[kind()];
  const m = state.minutesBy[kind()];
  return durations.includes(m) ? m : durations[1];
}

function newSession() {
  session = generateSession({
    profile: state,
    minutes: sessionMinutes(),
    history: state.history,
    exercises: ALL_EXERCISES,
    zones: ZONES,
    focus: kind() === 'activation' ? sport().zones : null,
  });
}

const stillOnly = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const hasDemo = (ex) => VIDEOS.has(ex.id) || Object.hasOwn(POSES, ex.id);

/** A clip when there is one, else the animated figure, else a link to a video search. */
function demo(ex, label) {
  if (VIDEOS.has(ex.id)) {
    return `<video class="demo" src="videos/${ex.id}.mp4" autoplay loop muted playsinline preload="auto" aria-label="Démonstration : ${esc(ex.name)}"></video>`;
  }
  if (Object.hasOwn(POSES, ex.id)) {
    return `<div class="demo motion">${figureSvg(POSES[ex.id], { animate: !stillOnly })}</div>`;
  }
  return `<a class="video" href="${esc(videoUrl(ex))}" target="_blank" rel="noopener">${label}</a>`;
}

function go(next) {
  view = next;
  render();
}

// ---------- sound, vibration, screen ----------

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
  if (!audio) return;
  try {
    if (audio.state !== 'running') audio.resume()?.catch?.(() => {});
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch {
    // sound is a bonus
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

// Leaving the app (video link, lock screen, other app) pauses the session.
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

function startPlayer() {
  if (!session?.length) return;
  const steps = buildSteps(session);
  player = {
    steps,
    i: 0,
    endsAt: Date.now() + steps[0].sec * 1000,
    pausedLeft: null,
    done: new Set(),
    lastBeep: null,
    timer: setInterval(tick, 200),
  };
  unlockAudio();
  keepAwake();
  go({ name: 'player' });
}

function leftMs() {
  return player.pausedLeft ?? player.endsAt - Date.now();
}

function setStep(i) {
  const paused = player.pausedLeft !== null;
  player.i = i;
  player.endsAt = Date.now() + player.steps[i].sec * 1000;
  player.pausedLeft = paused ? player.steps[i].sec * 1000 : null;
  player.lastBeep = null;
  player.flash = true;
  render();
}

/** Save a finished exercise right away: the session survives a reload or a closed app. */
function record(ex) {
  if (player.done.has(ex.id)) return;
  player.done.add(ex.id);
  if (!player.entry) {
    player.entry = { ts: Date.now(), sec: 0, items: [], kind: kind() };
    if (kind() === 'activation') player.entry.sport = sport().id;
    state.history.push(player.entry);
  }
  player.entry.items.push(ex.id);
  player.entry.sec += exerciseCost(ex);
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
  if (player.i + 1 >= player.steps.length) return finish();
  if (!manual) {
    beep(step.type === 'prep' ? 880 : 660, 0.35);
    navigator.vibrate?.(120);
  }
  setStep(player.i + 1);
}

function tick() {
  if (!player || player.pausedLeft !== null) return;
  const left = leftMs();
  if (left <= 0) return advance(false);
  const sec = Math.ceil(left / 1000);
  if (sec <= 3 && sec !== player.lastBeep) {
    player.lastBeep = sec;
    beep(440);
  }
  paintClock(left);
}

function paintClock(left) {
  const step = player.steps[player.i];
  const el = document.getElementById('clock');
  const ring = document.getElementById('ring');
  if (!el || !ring) return;
  el.textContent = clock(Math.max(0, Math.ceil(left / 1000)));
  ring.style.strokeDashoffset = String(RING * (1 - Math.max(0, Math.min(1, left / (step.sec * 1000)))));
}

function togglePause() {
  if (player.pausedLeft === null) {
    player.pausedLeft = Math.max(0, player.endsAt - Date.now());
  } else {
    unlockAudio();
    player.endsAt = Date.now() + player.pausedLeft;
    player.pausedLeft = null;
  }
  render();
}

function finish() {
  clearInterval(player.timer);
  letSleep();
  const count = player.done.size;
  const sec = player.entry?.sec ?? 0;
  const total = session.length;
  player = null;
  session = null;
  go({ name: 'done', count, total, sec });
}

// ---------- views ----------

function tabs(active) {
  const items = [['home', 'Séance'], ['profile', 'Profil'], ['history', 'Historique']];
  return `<nav class="tabs" aria-label="Navigation">${items
    .map(
      ([to, label]) =>
        `<button data-action="nav" data-to="${to}" ${active === to ? 'aria-current="page"' : ''}>${label}</button>`,
    )
    .join('')}</nav>`;
}

function viewWelcome() {
  return `
  <section class="screen center">
    <div class="mark" aria-hidden="true"></div>
    <h1 class="brand">Dowog</h1>
    <p class="lead">Des séances d'étirements construites sur tes raideurs, pas sur celles des autres.</p>
    <form data-form="welcome" class="stack">
      <label for="name">Ton prénom</label>
      <input id="name" name="name" autocomplete="given-name" maxlength="30" required value="${esc(state.name)}">
      <button class="btn primary">Évaluer ma mobilité</button>
    </form>
    <p class="hint">11 tests, environ 5 minutes. Rien ne doit faire mal : arrête-toi à la première tension franche.</p>
  </section>`;
}

function viewTest() {
  const t = TESTS[view.i];
  const chosen = view.scores[t.zone];
  return `
  <section class="screen">
    <header class="bar">
      <button class="link" data-action="test-back">← Retour</button>
      <span class="count">${view.i + 1} / ${TESTS.length}</span>
    </header>
    <div class="progress" aria-hidden="true"><i style="width:${((view.i + 1) / TESTS.length) * 100}%"></i></div>
    <p class="eyebrow">${esc(zoneLabel[t.zone])}</p>
    <h1>${esc(t.title)}</h1>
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

function viewHome() {
  if (!session) newSession();
  const top = priorities(state, ZONES).slice(0, 3);
  const total = sessionSeconds(session);
  const activation = kind() === 'activation';
  const seg = (label, action, items, current) => `
    <div class="seg" role="group" aria-label="${label}">
      ${items.map(([value, text]) => `<button data-action="${action}" data-value="${value}" aria-pressed="${value === current}">${text}</button>`).join('')}
    </div>`;
  return `
  <section class="screen with-tabs with-cta">
    <p class="eyebrow">Séance du jour</p>
    <h1>Salut ${esc(state.name)}</h1>
    ${seg('Type de séance', 'kind', Object.entries(KINDS).map(([id, k]) => [id, k.label]), kind())}
    ${activation ? seg('Sport', 'sport', SPORTS.map((s) => [s.id, s.label]), sport().id) : ''}
    ${seg('Durée de la séance', 'minutes', KINDS[kind()].durations.map((m) => [m, `${m} min`]), sessionMinutes())}
    <p class="lead">${
      activation
        ? `Mouvements dynamiques pour préparer les zones sollicitées : <b>${esc(sport().label)}</b>.`
        : `Étirements tenus. Priorités : ${top.map((z) => `<b>${esc(z.label)}</b>`).join(', ')}.`
    }</p>
    <ol class="plan">
      ${session
        .map((ex) => {
          const open = view.open === ex.id;
          return `
        <li>
          <button class="row" data-action="open" data-id="${ex.id}" aria-expanded="${open}">
            <span>
              <span class="ex-name">${esc(ex.name)}</span>
              <span class="ex-meta">${esc(zoneLabel[ex.zone])} · ${holdLabel(ex)}</span>
            </span>
            <span class="chev" aria-hidden="true">${open ? '−' : '+'}</span>
          </button>
          ${open ? `<div class="details">${demo(ex, 'Chercher une vidéo')}<p>${esc(ex.cues)}</p></div>` : ''}
        </li>`;
        })
        .join('')}
    </ol>
    <div class="cta">
      <button class="btn" data-action="shuffle">Autre séance</button>
      <button class="btn primary" data-action="start">Démarrer · ${minutes(total)}</button>
    </div>
  </section>
  ${tabs('home')}`;
}

function viewPlayer() {
  const step = player.steps[player.i];
  const { ex } = step;
  const paused = player.pausedLeft !== null;
  const left = leftMs();
  const nextEx = session[step.exIndex + 1];
  const phase =
    step.type === 'hold'
      ? ex.dyn ? 'En mouvement' : 'Tiens la position'
      : step.side === 'Côté droit' ? 'Change de côté' : 'Installe-toi';
  const hasVideo = hasDemo(ex);
  const flash = player.flash ? 'enter' : '';
  player.flash = false;
  return `
  <section class="screen player ${step.type} ${flash} ${hasVideo ? 'has-video' : ''}">
    <header class="bar">
      <button class="link" data-action="quit">Terminer</button>
      <span class="count">${step.exIndex + 1} / ${session.length}</span>
    </header>
    <p class="eyebrow" aria-live="polite">${phase}${paused ? ' · en pause' : ''}</p>
    <h1>${esc(ex.name)}</h1>
    <p class="side">${esc(step.side ?? zoneLabel[ex.zone])}</p>
    ${hasVideo ? demo(ex) : ''}
    <div class="dial">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle class="track" cx="60" cy="60" r="54"/>
        <circle id="ring" class="prog" cx="60" cy="60" r="54" stroke-dasharray="${RING}"
          style="stroke-dashoffset:${RING * (1 - Math.max(0, Math.min(1, left / (step.sec * 1000))))}"/>
      </svg>
      <span id="clock" class="clock">${clock(Math.max(0, Math.ceil(left / 1000)))}</span>
    </div>
    <p class="cues">${esc(ex.cues)}</p>
    <p class="next">
      ${hasVideo ? '' : demo(ex, 'Chercher une vidéo')}
      <span>${nextEx ? `Ensuite : ${esc(nextEx.name)}` : 'Dernier exercice'}</span>
    </p>
    <div class="controls">
      <button class="btn" data-action="prev" aria-label="Étape précédente" ${player.i === 0 ? 'disabled' : ''}>←</button>
      <button class="btn primary" data-action="pause">${paused ? 'Reprendre' : 'Pause'}</button>
      <button class="btn" data-action="next" aria-label="Étape suivante">→</button>
    </div>
  </section>`;
}

function viewDone() {
  const none = view.count === 0;
  return `
  <section class="screen center">
    <div class="mark" aria-hidden="true"></div>
    <h1>${none ? 'Séance interrompue' : 'Séance terminée'}</h1>
    <p class="lead">${
      none
        ? 'Aucun exercice terminé, rien n\'a été enregistré.'
        : `${view.count} exercice${view.count > 1 ? 's' : ''} sur ${view.total}, ${minutes(view.sec)}. La prochaine séance en tiendra compte pour varier.`
    }</p>
    <button class="btn primary" data-action="nav" data-to="home">Retour</button>
  </section>`;
}

function viewProfile() {
  return `
  <section class="screen with-tabs">
    <p class="eyebrow">Profil de ${esc(state.name)}</p>
    <h1>${view.fresh ? 'Voici ta mobilité' : 'Ta mobilité'}</h1>
    <p class="lead">Les zones raides prennent plus de place dans tes séances. Utilise Moins ou Plus pour corriger.</p>
    <ul class="zones">
      ${ZONES.map((z) => {
        const score = scoreOf(state, z.id);
        const mod = state.mods[z.id] ?? 0;
        return `
        <li>
          <div class="zone-head">
            <span class="zone-name">${esc(z.label)}</span>
            <span class="zone-score s${score}">${SCORE_LABEL[score]}</span>
          </div>
          <div class="pips s${score}" aria-hidden="true">${[0, 1, 2, 3].map((n) => `<i class="${n <= score ? 'on' : ''}"></i>`).join('')}</div>
          <div class="seg small" role="group" aria-label="Priorité : ${esc(z.label)}">
            ${MODS.map(
              ([value, label]) =>
                `<button data-action="mod" data-zone="${z.id}" data-mod="${value}" aria-pressed="${value === mod}">${label}</button>`,
            ).join('')}
          </div>
        </li>`;
      }).join('')}
    </ul>
    ${view.fresh ? '<button class="btn primary block" data-action="nav" data-to="home">Voir ma première séance</button>' : ''}
    <button class="btn block" data-action="retest">Refaire les tests</button>
    <button class="link danger" data-action="reset">Effacer mes données</button>
  </section>
  ${tabs('profile')}`;
}

function viewHistory() {
  const list = [...state.history].reverse();
  const weekAgo = Date.now() - 7 * 86400000;
  const week = list.filter((h) => h.ts >= weekAgo).length;
  const totalSec = list.reduce((sum, h) => sum + (h.sec ?? 0), 0);
  const date = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return `
  <section class="screen with-tabs">
    <p class="eyebrow">Historique</p>
    <h1>Tes séances</h1>
    <dl class="stats">
      <div><dt>Séances</dt><dd>${list.length}</dd></div>
      <div><dt>7 derniers jours</dt><dd>${week}</dd></div>
      <div><dt>Temps total</dt><dd>${list.length ? minutes(totalSec) : '0 min'}</dd></div>
    </dl>
    ${
      list.length
        ? `<ul class="log">${list
            .map((h) => {
              const zones = [...new Set((h.items ?? []).map((id) => exById[id]?.zone).filter(Boolean))];
              return `
              <li>
                <p class="ex-name">${esc(date.format(new Date(h.ts)))} · ${minutes(h.sec ?? 0)}</p>
                <p class="ex-meta">${
                  h.kind === 'activation'
                    ? `Activation ${esc(SPORTS.find((s) => s.id === h.sport)?.label ?? '')}`
                    : 'Quotidienne'
                } · ${zones.map((id) => esc(zoneLabel[id])).join(', ')}</p>
              </li>`;
            })
            .join('')}</ul>`
        : '<p class="lead">Aucune séance pour l\'instant. La première apparaîtra ici.</p>'
    }
  </section>
  ${tabs('history')}`;
}

const VIEWS = {
  welcome: viewWelcome,
  test: viewTest,
  home: viewHome,
  player: viewPlayer,
  done: viewDone,
  profile: viewProfile,
  history: viewHistory,
};

function render() {
  $app.innerHTML = VIEWS[view.name]();
  const key = view.name === 'test' ? `test-${view.i}` : view.name;
  if (key !== shownView) {
    window.scrollTo(0, 0);
    shownView = key;
  }
}

// ---------- actions ----------

const actions = {
  nav(el) {
    go({ name: el.dataset.to });
  },
  'test-answer'(el) {
    view.scores[TESTS[view.i].zone] = Number(el.dataset.score);
    if (view.i + 1 < TESTS.length) return go({ ...view, i: view.i + 1 });
    state.scores = view.scores;
    state.testedAt = Date.now();
    save(state);
    session = null;
    go({ name: 'profile', fresh: true });
  },
  'test-back'() {
    if (view.i > 0) return go({ ...view, i: view.i - 1 });
    go({ name: state.testedAt ? 'profile' : 'welcome' });
  },
  retest() {
    go({ name: 'test', i: 0, scores: { ...state.scores } });
  },
  kind(el) {
    state.kind = el.dataset.value;
    save(state);
    newSession();
    go({ name: 'home' });
  },
  sport(el) {
    state.sport = el.dataset.value;
    save(state);
    newSession();
    go({ name: 'home' });
  },
  minutes(el) {
    state.minutesBy[kind()] = Number(el.dataset.value);
    save(state);
    newSession();
    go({ name: 'home' });
  },
  open(el) {
    go({ name: 'home', open: view.open === el.dataset.id ? null : el.dataset.id });
  },
  shuffle() {
    newSession();
    go({ name: 'home' });
  },
  mod(el) {
    state.mods[el.dataset.zone] = Number(el.dataset.mod);
    save(state);
    session = null;
    render();
  },
  reset() {
    if (!window.confirm('Effacer ton profil et ton historique sur cet appareil ?')) return;
    clear();
    state = emptyState();
    session = null;
    go({ name: 'welcome' });
  },
  start: startPlayer,
  pause: togglePause,
  prev() {
    if (player.i > 0) setStep(player.i - 1);
  },
  next() {
    advance(true);
  },
  quit() {
    if (player.pausedLeft === null) togglePause();
    if (!window.confirm('Arrêter la séance ? Les exercices terminés sont déjà enregistrés.')) return;
    creditCurrent(true);
    finish();
  },
};

$app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (el && !el.disabled) actions[el.dataset.action]?.(el);
});

$app.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = new FormData(event.target).get('name')?.toString().trim();
  if (!name) return;
  state.name = name;
  save(state);
  go({ name: 'test', i: 0, scores: {} });
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

render();
