// Sección "Teoría y práctica": cada tema muestra las secciones del programa Pilares que lo explican
// (Teoría) y una sesión de preguntas con corrección (Práctica).
import { prefs, onPrefs, store, ICON } from './ui.js';
import { icon } from './icons.js';
import { Session, settingsHtml, bindSettings, stats } from './teoria-engine.js';
import { EXERCISES } from './teoria-gen.js';
import { CHAPTERS } from './logros.js';
import { pilarById } from './pilares.js';
import { sectionHtml, bind as bindPilar } from './pilares-view.js';
import { stopHoja } from './hoja.js';

let root = null;
let session = null;
let current = '';

const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';
const BOOK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5M8 7h8M8 10.5h6"/></svg>';
const PENCIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 4.5-1L19 8.5 15.5 5 5 15.5zM13.5 7l3.5 3.5"/></svg>';

// Secciones de los pilares que explican cada tema: [[pilar, [índices de sección]]]
const LESSON_SECS = {
  pentas: [['p1', [0, 2, 3, 4]]],
  escalas: [['p1', [2, 3, 4]], ['p3', [1, 2]], ['p4', [1]]],
  acordes: [['p3', [1]], ['p2', [1]]],
  blues: [['p2', [4]], ['p6', [1, 2]]],
  grados: [['p3', [1]], ['p4', [4]]],
  funciones: [['p3', [2]]],
  'oido-funcional': [['p3', [2]]],
  secundarios: [['p3', [4]]],
  modos: [['p4', [1, 5]]],
  extensiones: [['p6', [3, 4, 5, 6]]],
};

export function mount(el) {
  root = el;
  window.addEventListener('keydown', onKey);
  onPrefs(() => { if (document.body.dataset.sec !== 'teoria') return; if (session) session.render(); else route(current); });
}
export function leave() { session = null; stopHoja(); }

export function route(sub) {
  stopHoja();
  current = sub || '';
  session = null;
  if (!sub) return renderHome();
  const [id, mode = ''] = sub.split('/');
  if (!EXERCISES[id]) return renderHome();
  if (mode === 'practica') return renderExercise(id);
  return renderLesson(id);
}

// ---------------------------------------------------------------- inicio: temas agrupados por pilar
function badge(id) {
  const s = stats(id);
  return s ? `<span class="badge" title="Último ${s.last}%">Mejor ${s.best}%</span>` : '';
}
function renderHome() {
  const groups = CHAPTERS.filter((c) => c.lessons.length);
  root.innerHTML = `<div class="t-wrap">
    <header class="t-intro"><h1>Teoría y práctica</h1><div class="two-parts"><span>${BOOK}<b>Teoría</b> el texto del programa, con el mástil</span><span>${PENCIL}<b>Práctica</b> 10 preguntas con corrección</span></div></header>
    ${groups.map((c) => `<section class="t-group"><h2><a href="#/capitulos/${c.id}">Pilar ${c.n}</a> · ${c.title}</h2><div class="cards">
      ${c.lessons.map((id) => { const e = EXERCISES[id]; return `<a class="card" href="#/teoria/${id}"><span class="card-ico">${icon(ICONS[id] || 'teoria')}</span><b>${e.title}</b><span>${e.desc}</span>${badge(id)}</a>`; }).join('')}
    </div></section>`).join('')}
  </div>`;
}
const ICONS = { pentas: 'escalas', escalas: 'escalas', acordes: 'acordes', blues: 'impro', grados: 'grados', funciones: 'funciones', 'oido-funcional': 'funciones', secundarios: 'secundarios', modos: 'escalas', extensiones: 'extensiones' };

// ---------------------------------------------------------------- tema
function modeTabs(id, active) {
  const tabs = [['', 'Teoría', BOOK, 'El texto del programa'], ['practica', 'Práctica', PENCIL, 'Preguntas con corrección']];
  return `<nav class="mode-tabs" aria-label="Teoría o práctica">${tabs.map(([m, t, ic, d]) => `<a href="#/teoria/${id}${m ? '/' + m : ''}" class="${m === active ? 'on' : ''}" ${m === active ? 'aria-current="page"' : ''} title="${d}">${ic}<span>${t}</span></a>`).join('')}</nav>`;
}
function head(title) {
  return `<header class="t-head">
    <a class="ib" href="#/teoria" aria-label="Volver a Teoría">${ICON.back}</a>
    <div class="t-title"><h1>${title}</h1></div>
    <button class="ib" data-cfg aria-expanded="false" aria-label="Opciones del ejercicio" title="Opciones">${GEAR}</button>
  </header>`;
}
function renderLesson(id) {
  const ex = EXERCISES[id];
  const parts = (LESSON_SECS[id] || []).map(([pid, idx]) => {
    const pl = pilarById(pid);
    // cada sección lleva al mismo lugar dentro del pilar
    return `<div class="pl-from"><a href="#/capitulos/${pid}/s${idx[0] + 1}">${icon('capitulos')}<span>Pilar ${pl.n} · ${pl.title}</span>${ICON.next}</a></div>${idx.map((i) => sectionHtml(pl, pl.secs[i], i).replace('</section>', `<a class="pl-nextsec" href="#/capitulos/${pid}/s${i + 1}"><small>Leer en contexto</small><span>Pilar ${pl.n} · ${pl.secs[i].n ? `<b>${pl.secs[i].n}</b> ` : ''}${pl.secs[i].title}</span>${ICON.next}</a></section>`)).join('')}`;
  }).join('');
  root.innerHTML = `<div class="t-wrap narrow pl-body">${head(ex.title)}${modeTabs(id, '')}
    ${parts}
    <div class="lesson-cta"><span>¿Listo? Practicá lo que acabás de leer.</span><a class="primary" href="#/teoria/${id}/practica">Ir a la práctica ${ICON.next}</a></div></div>`;
  root.querySelector('[data-cfg]').hidden = true;
  bindPilar(root.firstElementChild);
}

// ---------------------------------------------------------------- práctica
function cfgOf(id) {
  const ex = EXERCISES[id];
  const saved = store.get(`teoria.cfg.${id}`, {});
  const cfg = { ...ex.defaults, count: 10 };
  Object.keys(saved).forEach((k) => {
    const g = ex.settings.find((x) => x.key === k);
    if (k === 'count') cfg.count = saved.count === 20 ? 20 : 10;
    else if (g) {
      const valid = g.options.map((o) => o[0]);
      if (g.multi && Array.isArray(saved[k]) && saved[k].some((v) => valid.includes(v))) cfg[k] = saved[k].filter((v) => valid.includes(v));
      else if (!g.multi && valid.includes(saved[k])) cfg[k] = saved[k];
    }
  });
  return cfg;
}
const COUNT_GROUP = { key: 'count', label: 'Preguntas por sesión', options: [[10, '10'], [20, '20']] };
function renderExercise(id) {
  const ex = EXERCISES[id];
  const cfg = cfgOf(id);
  const groups = [...ex.settings, COUNT_GROUP];
  root.innerHTML = `<div class="t-wrap narrow">${head(ex.title)}${modeTabs(id, 'practica')}<div class="cfg-panel" hidden></div><div class="q-area"></div></div>`;
  const panel = root.querySelector('.cfg-panel');
  const qa = root.querySelector('.q-area');
  const start = () => { session = new Session(qa, { id, title: ex.title, gen: ex.make(cfg), count: cfg.count, onExit: () => { location.hash = '#/teoria'; } }); };
  const drawPanel = () => {
    panel.innerHTML = `${settingsHtml(groups, cfg)}<div class="cfg-act"><span class="hint-s">Los cambios reinician la sesión.</span><button class="primary" data-apply>Empezar</button></div>`;
    bindSettings(panel, groups, cfg, () => { store.set(`teoria.cfg.${id}`, cfg); drawPanel(); });
    panel.querySelector('[data-apply]').addEventListener('click', () => { togglePanel(false); start(); });
  };
  const btn = root.querySelector('[data-cfg]');
  const togglePanel = (show = panel.hidden) => { panel.hidden = !show; btn.setAttribute('aria-expanded', show); if (show) drawPanel(); };
  btn.onclick = () => togglePanel();
  start();
}

// ---------------------------------------------------------------- teclado
function onKey(e) {
  if (document.body.dataset.sec !== 'teoria' || !session) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = e.target.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
  if (!document.getElementById('settings').hidden) return;
  if (root.querySelector('.cfg-panel:not([hidden])')) return;
  if (e.key === 'Enter' && e.target.closest?.('button, a') && !e.target.matches('[data-next], [data-again]')) return;
  session.key(e);
}
export const _session = () => session;
