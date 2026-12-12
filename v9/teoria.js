// Sección "Teoría y práctica": cada tema muestra las secciones del programa Pilares que lo explican
// (Teoría) y una sesión de preguntas con corrección (Práctica).
import { esc, onPrefs, store, ICON } from './ui.js';
import { icon } from './icons.js';
import { Session, settingsHtml, bindSettings, stats } from './teoria-engine.js';
import { EXERCISES } from './teoria-gen.js';
import { CHAPTERS } from './logros.js';
import { pilarById } from './pilares.js';
import { sectionHtml, bind as bindPilar, stopBase } from './pilares-view.js';
import { stopHoja } from './hoja.js';

let root = null;
let session = null;
let current = '';
let paused = null;
let filter = 'all';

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
export function leave() { session = paused = null; stopHoja(); stopBase(); }

export function route(sub) {
  stopHoja();
  stopBase();
  const [id, mode = ''] = (sub || '').split('/');
  // Conservar la pregunta y su respuesta al consultar la teoría del mismo tema.
  if (session) paused = session;
  if (paused?.id !== id) paused = null;
  session = null;
  if (sub !== current) window.scrollTo(0, 0);
  current = sub || '';
  if (!Object.hasOwn(EXERCISES, id)) return renderHome();
  if (mode === 'practica') return renderExercise(id);
  return renderLesson(id);
}

// Índice de temas. Las lecciones compartidas figuran en cada pilar y una sola vez en la vista general.
const ICONS = { pentas: 'escalas', escalas: 'intervalos', acordes: 'acordes', blues: 'impro', grados: 'grados', funciones: 'funciones', 'oido-funcional': 'oido-funcional', secundarios: 'secundarios', modos: 'teoria', extensiones: 'extensiones' };
const groups = CHAPTERS.filter((c) => c.lessons.length);
const topics = [...new Set(groups.flatMap((c) => c.lessons))];

function topicRow(id) {
  const e = EXERCISES[id];
  const s = stats(id);
  const href = '#/teoria/' + id;
  return `<li class="topic-row">
    <a class="topic-link" href="${href}" title="Leer teoría">
      <span class="topic-symbol">${icon(ICONS[id])}</span>
      <span class="topic-copy"><strong>${esc(e.title)}</strong><span>${esc(e.desc)}</span></span>
    </a>
    ${s ? `<span class="topic-score" title="Última sesión ${s.last}%">Mejor <b>${s.best}%</b></span>` : ''}
    <div class="topic-actions">
      <a class="topic-read" href="${href}" aria-label="Leer ${esc(e.title)}">${BOOK}Leer</a>
      <a class="topic-play" href="${href}/practica" aria-label="Practicar ${esc(e.title)}">Practicar ${ICON.next}</a>
    </div>
  </li>`;
}
function renderHome() {
  const practiced = topics.filter(stats);
  const pending = topics.filter((id) => stats(id)?.last < 100);
  if (filter === 'review' && !pending.length) filter = 'all';
  const items = [{ id: 'all', name: 'Todos los temas', list: topics, symbol: icon('teoria') },
    ...groups.map((c) => ({ id: c.id, name: c.short, list: c.lessons, symbol: c.n, pilar: c })),
    ...(pending.length ? [{ id: 'review', name: 'Para repasar', list: pending, symbol: ICON.undo }] : [])];
  root.innerHTML = `<div class="t-wrap theory-index">
    <header class="study-header"><h1>Teoría y práctica</h1>
      <div class="study-score"><span>${practiced.length} de ${topics.length} temas practicados</span>
        <div class="study-bars" aria-hidden="true">${topics.map((_, i) => `<i class="${i < practiced.length ? 'filled' : ''}"></i>`).join('')}</div>
      </div>
    </header>
    <div class="study-grid">
      <nav class="study-filter" aria-label="Filtrar temas por pilar">${items.map(({id, symbol, name, pilar}) => `
        <button data-group="${id}" ${pilar ? `aria-label="Pilar ${pilar.n} · ${esc(name)}"` : ''}><span aria-hidden="true">${symbol}</span>${esc(name)}</button>
      `).join('')}
      <select aria-label="Filtrar por pilar">${items.map(({id, name, pilar}) => `<option value="${id}">${pilar ? 'Pilar ' + pilar.n + ' · ' : ''}${esc(name)}</option>`).join('')}</select></nav>
      <section class="study-topics" aria-live="polite" aria-label="Temas"></section>
    </div>
  </div>`;
  const selector = root.querySelector('.study-filter select');
  const buttons = root.querySelectorAll('[data-group]');
  function showGroup(id) {
    const { pilar, list } = items.find((item) => item.id === id);
    filter = id;
    buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.group === id));
    selector.value = id;
    root.querySelector('.study-topics').innerHTML = `
      ${pilar ? `<a class="study-pillar" href="#/capitulos/${pilar.id}">Pilar ${pilar.n} · ${esc(pilar.title)} ${ICON.next}</a>` : ''}
      ${id === 'review' ? '<p>Temas con errores en tu última sesión.</p>' : ''}
      <ul>${list.map(topicRow).join('')}</ul>`;
  }
  selector.onchange = () => showGroup(selector.value);
  buttons.forEach((b) => b.onclick = () => showGroup(b.dataset.group));
  showGroup(filter);
}

// ---------------------------------------------------------------- tema
function modeTabs(id, active) {
  const tabs = [['', 'Teoría', BOOK, 'El texto del programa'], ['practica', !active && paused && !paused.done ? 'Retomar práctica' : 'Práctica', PENCIL, 'Preguntas con corrección']];
  return `<nav class="mode-tabs" aria-label="Teoría o práctica">${tabs.map(([m, t, ic, d]) => `<a href="#/teoria/${id}${m ? '/' + m : ''}" class="${m === active ? 'on' : ''}" ${m === active ? 'aria-current="page"' : ''} title="${d}">${ic}<span>${t}</span></a>`).join('')}</nav>`;
}
function head(title, practice = false) {
  return `<header class="t-head">
    <a class="ib" href="#/teoria" aria-label="Volver a Teoría">${ICON.back}</a>
    <div class="t-title"><h1>${title}</h1></div>
    ${practice ? `<button class="ib" data-cfg aria-expanded="false" aria-controls="quizConfig" aria-label="Opciones del ejercicio" title="Opciones">${GEAR}</button>` : ''}
  </header>`;
}
function renderLesson(id) {
  const ex = EXERCISES[id];
  const sections = LESSON_SECS[id].flatMap(([pid, idx]) => {
    const pl = pilarById(pid);
    return idx.map((i) => `Pilar ${pl.n} · ${pl.secs[i].title}`);
  });
  const parts = LESSON_SECS[id].map(([pid, idx]) => {
    const pl = pilarById(pid);
    // cada sección lleva al mismo lugar dentro del pilar
    return `<div class="pl-from"><a href="#/capitulos/${pid}/s${idx[0] + 1}">${icon('capitulos')}<span>Pilar ${pl.n} · ${pl.title}</span>${ICON.next}</a></div>${idx.map((i) => sectionHtml(pl, pl.secs[i], i).replace(/<\/section>$/, `<a class="pl-nextsec" href="#/capitulos/${pid}/s${i + 1}"><small>Leer en contexto</small><span>Pilar ${pl.n} · ${pl.secs[i].n ? `<b>${pl.secs[i].n}</b> ` : ''}${pl.secs[i].title}</span>${ICON.next}</a></section>`)).join('')}`;
  }).join('');
  root.innerHTML = `<div class="t-wrap narrow pl-body">${head(ex.title)}${modeTabs(id, '')}
    ${sections.length > 1 ? `<select class="study-jump" aria-label="Ir a una sección"><option value="">Ir a una sección (${sections.length})</option>
      ${sections.map((s, i) => `<option value="${i}">${esc(s)}</option>`).join('')}</select>` : ''}
    ${parts}
    <div class="lesson-cta"><span>${esc(ex.title)}</span><a class="primary" href="#/teoria/${id}/practica">${paused && !paused.done ? 'Retomar la práctica' : 'Ir a la práctica'} ${ICON.next}</a></div></div>`;
  const jump = root.querySelector('.study-jump');
  if (jump) jump.onchange = () => {
    if (jump.value === '') return;
    const target = root.querySelectorAll('.pl-sec')[Number(jump.value)];
    target.scrollIntoView({ block: 'start' });
    target.focus({ preventScroll: true });
    jump.value = '';
  };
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
  const groups = [...ex.settings, COUNT_GROUP];
  root.innerHTML = `<div class="t-wrap narrow">${head(ex.title, true)}${modeTabs(id, 'practica')}<div class="cfg-panel" id="quizConfig" hidden></div><div class="q-area"></div></div>`;
  const panel = root.querySelector('.cfg-panel');
  const qa = root.querySelector('.q-area');
  const btn = root.querySelector('[data-cfg]');
  const start = (cfg) => {
    stopBase();
    session = new Session(qa, { id, title: ex.title, gen: ex.make(cfg), count: cfg.count, onExit: () => { location.hash = '#/teoria'; } });
  };
  function togglePanel(show) {
    panel.hidden = !show;
    qa.hidden = show;
    btn.setAttribute('aria-expanded', show);
    if (!show) return btn.focus({ preventScroll: true });
    stopBase();
    const draft = cfgOf(id);
    // No afectar la sesión en curso hasta confirmar los cambios.
    panel.innerHTML = `${settingsHtml(groups, draft)}
      <div class="cfg-act"><button class="plain" data-cancel>Cancelar</button><button class="primary" data-apply>Reiniciar sesión</button></div>`;
    bindSettings(panel, groups, draft, () => {
      panel.querySelectorAll('[data-key]').forEach((box) => {
        const value = draft[box.dataset.key];
        box.querySelectorAll('button').forEach((b) => {
          const enabled = Array.isArray(value) ? value.map(String).includes(b.dataset.v) : String(value) === b.dataset.v;
          b.classList.toggle('on', enabled);
          b.setAttribute('aria-pressed', enabled);
        });
      });
    });
    panel.querySelector('[data-cancel]').onclick = () => togglePanel(false);
    panel.querySelector('[data-apply]').onclick = () => {
      store.set(`teoria.cfg.${id}`, draft);
      togglePanel(false);
      start(draft);
    };
  }
  btn.onclick = () => togglePanel(panel.hidden);
  if (paused) {
    session = paused;
    paused = null;
    session.el = qa;
    session.render();
  } else start(cfgOf(id));
}

// ---------------------------------------------------------------- teclado
function onKey(e) {
  if (document.body.dataset.sec !== 'teoria' || !session) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = e.target.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
  if (!document.getElementById('settings').hidden) return;
  if (root.querySelector('.cfg-panel:not([hidden])')) {
    if (e.key === 'Escape') root.querySelector('[data-cfg]').click();
    return;
  }
  if (e.key === 'Enter' && e.target.closest?.('button, a') && !e.target.matches('[data-next], [data-again]')) return;
  session.key(e);
}
export const _session = () => session;
