// Enrutador de Pilares: #/capitulos[/pilar[/desafio]], #/info[/p3|/mastil], #/teoria[/ejercicio], #/tecnica[/herramienta]
// Cada sección es un módulo con mount(el) (una vez), route(sub) (en cada cambio) y leave() (al salir).
import { $, prefs, setPref, onPrefs, toast, store, trial } from './ui.js';
import { icon } from './icons.js';
import * as motion from './motion.js';
import { initSearch } from './buscar.js';
import { initVisor } from './visor.js';

// toda figura se puede ver en pantalla completa y descargar (antes de los demás oyentes de Atrás y del teclado)
initSearch();
initVisor();
if (trial) {
  document.body.classList.add('trial');
  $('trialExit').hidden = false;
  const home = new URL(location.href);
  home.searchParams.delete('prueba');
  home.hash = '#/capitulos';
  $('trialExit').href = home.href;
  $('trialSwitch').href = home.href;
  $('trialSwitch').textContent = 'Salir de la prueba y volver al programa';
}

document.querySelectorAll('.tabs [data-ico], #handBtn [data-ico]').forEach((i) => (i.outerHTML = icon(i.dataset.ico)));
let navigation = 0;
// el navegador solo permite crear el audio después de un gesto: ahí se cargan las muestras de guitarra
import('./audio.js').then((a) => a.setInstrument(prefs.sound));
window.addEventListener('pointerdown', () => import('./audio.js').then((a) => a.preload()), { once: true });
window.addEventListener('keydown', () => import('./audio.js').then((a) => a.preload()), { once: true });

const SECTIONS = {
  capitulos: () => import('./capitulos.js'),
  info: () => import('./lib.js'),
  teoria: () => import('./teoria.js'),
  tecnica: () => import('./tecnica.js'),
};
const loaded = {};
let current = null;

function parse() {
  const m = location.hash.match(/^#\/(capitulos|info|teoria|tecnica)(?:\/([^?]*))?/);
  // compatibilidad con los enlaces de la v3 (#p3, #mastil)
  const legacy = location.hash.match(/^#(p\d|mastil)$/);
  if (legacy) return { sec: 'info', sub: legacy[1] };
  if (m) {
    try { return { sec: m[1], sub: decodeURIComponent(m[2] || '') }; } catch { /* enlace incompleto */ }
  }
  return { sec: 'capitulos', sub: '' };
}

// popstate y hashchange llegan juntos al volver atrás: se procesa una sola vez
let lastHash = null;
let lastT = 0;
async function route() {
  if (location.hash === lastHash && performance.now() - lastT < 120) return;
  lastHash = location.hash;
  lastT = performance.now();
  const { sec, sub } = parse();
  const id = ++navigation;
  if (open) toggleSettings(false);
  document.getElementById('finder').close();
  document.title = 'Pilares · ' + document.querySelector(`.tabs a[data-sec="${sec}"]`).textContent.trim();
  if (current && current !== sec) loaded[current]?.leave?.();
  document.body.dataset.sec = sec;
  document.querySelectorAll('.view').forEach((v) => (v.hidden = v.id !== `v-${sec}`));
  document.querySelectorAll('.tabs a').forEach((a) => {
    const on = a.dataset.sec === sec;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  if (!loaded[sec]) {
    const mod = await SECTIONS[sec]();
    if (id !== navigation) return;
    loaded[sec] = mod;
    loaded[sec].mount?.($(`v-${sec}`));
  }
  const changed = current !== sec;
  // Capítulos gestiona su propia posición de lectura al alternar pestañas.
  if (changed || (sec !== 'info' && sec !== 'capitulos')) window.scrollTo(0, 0);
  current = sec;
  const prevHtml = $(`v-${sec}`).firstElementChild;
  loaded[sec].route?.(sub);
  // anima la entrada cuando cambia la sección o la pantalla dentro de la sección (no al abrir una posición)
  if (sec !== 'info' && (changed || $(`v-${sec}`).firstElementChild !== prevHtml)) motion.enter($(`v-${sec}`));
  else if (changed) motion.enter($('v-info'));
}
document.querySelector('.skip').addEventListener('click', e=>{ e.preventDefault(); $('main').focus(); });
window.addEventListener('hashchange', route);

window.addEventListener('popstate', () => setTimeout(route));

// La apariencia se actualiza sin volver a montar la lección ni cortar el sonido.
const scheme = matchMedia('(prefers-color-scheme: light)');
let appearance = store.get('appearance', 'auto');
const themeButton = $('themeBtn');
function applyTheme() {
  const light = appearance === 'light' || (appearance === 'auto' && scheme.matches);
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  document.querySelector('meta[name="theme-color"]').setAttribute('content',light ? '#f7f7f4' : '#111214');
  const label = light ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro';
  themeButton.title = label;
  themeButton.setAttribute('aria-label', label);
  for (const b of $('appearance').querySelectorAll('button')) {
    const on = b.dataset.themeChoice === appearance;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  }
}
function chooseTheme(choice) {
  appearance = choice;
  store.set('appearance', choice);
  applyTheme();
}
themeButton.addEventListener('click', () => chooseTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
$('appearance').addEventListener('click', e => {
  const choice = e.target.closest('button')?.dataset.themeChoice;
  if (choice) chooseTheme(choice);
});
scheme.addEventListener?.('change', () => { if (appearance === 'auto') applyTheme(); });
window.addEventListener('storage', e => {
  if (e.key === 'v9-astra-6.3.appearance' || e.key === null) {
    appearance = store.get('appearance','auto');
    applyTheme();
  }
});
applyTheme();

// ---------- configuración global ----------
let open = false;
function renderSettings() {
  document.querySelectorAll('#settings .seg[data-set]').forEach((seg) => {
    seg.querySelectorAll('button').forEach(b => {
      const on = prefs[seg.dataset.set] === b.dataset.v;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  });
}
function toggleSettings(show = !open) {
  open = show;
  if (show) {
    renderSettings();
    if (!trial) {
      const test = new URL(location.href);
      test.searchParams.set('prueba', '1');
      $('trialSwitch').href = test.href;
    }
  }
  $('settings').hidden = !show;
  $('scrim').hidden = !show;
  $('setBtn').setAttribute('aria-expanded', show);
  if (show) $('settings').querySelector('button.on, button')?.focus({ preventScroll: true });
}
$('closeSettings').addEventListener('click', () => { toggleSettings(false); $('setBtn').focus(); });
$('setBtn').addEventListener('click', () => toggleSettings());
$('scrim').addEventListener('click', () => open && toggleSettings(false));
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { e.stopImmediatePropagation(); toggleSettings(false); $('setBtn').focus(); } }, true);
$('settings').addEventListener('click', (e) => {
  const b = e.target.closest('.seg[data-set] button'); if (!b) return;
  setPref(b.closest('.seg').dataset.set, b.dataset.v);
  if (b.closest('.seg').dataset.set === 'sound') import('./audio.js').then((a) => { a.setInstrument(b.dataset.v); a.preload().then(() => a.playChord([40, 47, 52, 56, 59, 64])); });
  renderSettings();
});
renderSettings();

// ---------- guitarra en mano ----------
// Pantalla siempre encendida (Wake Lock) y todo más grande para leer a un metro, con las manos ocupadas.
let wake = null;
async function keepAwake(on) {
  try {
    if (on && !wake && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      wake = await navigator.wakeLock.request('screen');
      wake.addEventListener('release', () => { wake = null; });
    } else if (!on && wake) { await wake.release(); wake = null; }
  } catch { wake = null; }
}
function applyHands(announce = false) {
  const on = prefs.mano === 'on';
  document.body.classList.toggle('hands', on);
  $('handBtn').setAttribute('aria-pressed', on);
  keepAwake(on);
  if (announce) toast(on ? 'Guitarra en mano: pantalla encendida y letra grande' : 'Guitarra en mano desactivado');
}
$('handBtn').addEventListener('click', () => setPref('mano', prefs.mano === 'on' ? 'off' : 'on'));
onPrefs((k) => { if (k === 'mano') { applyHands(true); renderSettings(); } });
document.addEventListener('visibilitychange', () => { if (prefs.mano === 'on') keepAwake(document.visibilityState === 'visible'); });
applyHands();
if (!location.hash) history.replaceState(null, '', '#/capitulos');
route();
