import { isConfiguration, MAX_BALLS } from './compositions.js';
import { renderBox } from './renderer.js';
import { isUint32 } from './rng.js';
import { advanceSession, changeConfiguration, currentTuple, restartSession, startSession } from './session.js';
import { loadSession, saveSession } from './storage.js';

const byId = (id) => document.getElementById(id);
const ui = Object.fromEntries([
  'minus', 'plus', 'ball-count', 'box', 'box-contents', 'box-description', 'equation',
  'shake', 'cover', 'solution', 'round', 'restart', 'shown', 'progress', 'remaining',
  'complete', 'rng-form', 'rng-mode', 'seed-field', 'seed', 'apply-rng',
  'storage-note', 'announcement',
].map((id) => [id, byId(id)]));
const chamberOptions = [...document.querySelectorAll('input[name="chambers"]')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let session = loadSession() ?? startSession();
let revealed = false;
let shaking = false;

function renderEquation() {
  const parts = revealed ? currentTuple(session) : Array(session.k).fill('?');
  ui.equation.textContent = `${session.n} = ${parts.join(' + ')}`;
  ui.solution.textContent = revealed ? 'Lösung verbergen' : 'Lösung zeigen';
}

function renderControls() {
  ui.minus.disabled = session.n === 1 || shaking;
  ui.plus.disabled = session.n === MAX_BALLS || shaking;
  ui.restart.disabled = shaking;
  ui['apply-rng'].disabled = shaking;
  ui.shake.setAttribute('aria-disabled', String(shaking));
  for (const option of chamberOptions) {
    option.checked = Number(option.value) === session.k;
    option.disabled = shaking;
  }
}

function render() {
  const shown = session.position + 1;
  const total = session.permutation.length;
  ui['ball-count'].textContent = session.n;
  renderBox(ui.box, ui['box-contents'], ui['box-description'], currentTuple(session), session.cover);
  ui.cover.setAttribute('aria-pressed', String(session.cover));
  renderEquation();
  renderControls();
  ui.round.textContent = `Runde ${session.round}`;
  ui.shown.textContent = `Gezeigt: ${shown} von ${total}`;
  ui.progress.max = total;
  ui.progress.value = shown;
  ui.remaining.textContent = `Noch übrig: ${total - shown}`;
  ui.complete.hidden = shown !== total;
}

function persist() {
  ui['storage-note'].hidden = saveSession(session);
}

function show(next) {
  session = next;
  revealed = false;
  render();
  persist();
  ui.announcement.textContent = [ui.round.textContent, ui.shown.textContent,
    ui['box-description'].textContent, ui.complete.hidden ? '' : ui.complete.textContent]
    .filter(Boolean).join('. ');
}

function change(n, k) {
  if (shaking || !isConfiguration(n, k)) return;
  const next = changeConfiguration(session, n, k);
  if (next !== session) show(next);
}

function animateShake() {
  if (reducedMotion.matches || typeof ui.box.animate !== 'function') return Promise.resolve();
  const duration = 360;
  const animation = ui.box.animate([
    { transform: 'translateX(0) rotate(0)' },
    { transform: 'translateX(-4px) rotate(-1.5deg)' },
    { transform: 'translateX(4px) rotate(1.5deg)' },
    { transform: 'translateX(-3px) rotate(-1deg)' },
    { transform: 'translateX(0) rotate(0)' },
  ], { duration, easing: 'ease-in-out' });

  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timeout);
      resolve();
    };
    const timeout = setTimeout(finish, duration + 100);
    animation.finished.then(finish, finish);
  });
}

ui.shake.addEventListener('click', async () => {
  if (shaking) return;
  shaking = true;
  renderControls();
  try {
    await animateShake();
  } finally {
    shaking = false;
    renderControls();
  }
  show(advanceSession(session));
});

ui.minus.addEventListener('click', () => change(session.n - 1, session.k));
ui.plus.addEventListener('click', () => change(session.n + 1, session.k));
for (const option of chamberOptions) {
  option.addEventListener('change', () => change(session.n, Number(option.value)));
}
ui.cover.addEventListener('click', () => {
  session = { ...session, cover: !session.cover };
  renderBox(ui.box, ui['box-contents'], ui['box-description'], currentTuple(session), session.cover);
  ui.cover.setAttribute('aria-pressed', String(session.cover));
  persist();
  ui.announcement.textContent = ui['box-description'].textContent;
});
ui.solution.addEventListener('click', () => {
  revealed = !revealed;
  renderEquation();
  ui.announcement.textContent = revealed ? `Lösung: ${ui.equation.textContent}` : 'Lösung verborgen.';
});
ui.restart.addEventListener('click', () => {
  if (!shaking) show(restartSession(session));
});

function updateSeedField() {
  const seeded = ui['rng-mode'].value === 'seeded';
  ui['seed-field'].hidden = !seeded;
  ui.seed.disabled = !seeded;
}

ui['rng-mode'].value = session.rng.mode;
ui.seed.value = session.rng.seed ?? 0;
updateSeedField();
ui['rng-mode'].addEventListener('change', updateSeedField);
ui['rng-form'].addEventListener('submit', (event) => {
  event.preventDefault();
  if (shaking) return;
  const mode = ui['rng-mode'].value;
  const seed = mode === 'seeded' ? ui.seed.valueAsNumber : undefined;
  if (mode === 'seeded' && !isUint32(seed)) return;
  if (mode !== session.rng.mode || seed !== session.rng.seed) {
    show(startSession({ ...session, rng: { mode, seed } }));
  }
});

render();
persist();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch((error) => {
    console.warn('Die Schüttelbox konnte nicht für die Offline-Nutzung vorbereitet werden.', error);
  });
}
