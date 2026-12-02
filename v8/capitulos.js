// Sección "Capítulos": el programa Pilares. Inicio con el programa y los logros; cada pilar
// muestra su contenido (texto del autor, figuras en el mástil, secuencias, actividades y hojas PDF) y cierra con el
// desafío. Todos los pilares están abiertos: el desafío (o las tareas) marcan el pilar como completado.
import { esc, ICON, onPrefs, prefs, store } from './ui.js';
import { icon } from './icons.js';
import { Session } from './teoria-engine.js';
import { EXERCISES } from './teoria-gen.js';
import {
  CHAPTERS, chapterById, isChapterDone, chapterResult, doneCount, LOGROS, earned,
  recordChallenge, tries, PASS, chapterTaskCount, taskTotal,
} from './logros.js';
import { chapterIllus, TINT } from './illus.js';
import { pilarHtml, bind as bindPilar } from './pilares-view.js';
import { renderHoja, stopHoja } from './hoja.js';

let root = null;
let session = null;
let current = '';
let spy = null; // IntersectionObserver de la sección visible
// Dibujo de cada pilar (illus.js conserva los nombres de la v7)
const ILL = { p1: 'pentatonica', p2: 'acordes', p3: 'tonal', p4: 'modos', p5: 'tecnica', p6: 'extensiones', final: 'final' };
const ill = (c) => chapterIllus(ILL[c.id]);
const tint = (c) => TINT[ILL[c.id]][0];

export function mount(el) {
  root = el;
  window.addEventListener('keydown', onKey);
  onPrefs((k) => {
    if (document.body.dataset.sec !== 'capitulos') return;
    if (session) session.render(); else route(current, true);
  });
}
export function leave() { session = null; spy?.disconnect(); spy = null; stopHoja(); }

export function route(sub, keepScroll = false) {
  current = sub || '';
  session = null;
  const [id, mode, ref] = current.split('/');
  stopHoja();
  spy?.disconnect();
  // #/capitulos/p1/hoja/<id>: una hoja del autor para ver y escuchar
  if (mode === 'hoja' && ref) { window.scrollTo(0, 0); return renderHoja(root, ref); }
  const c = chapterById(id);
  if (!c) return renderHome();
  if (mode === 'desafio' && c.challenge) return renderChallenge(c);
  const y = window.scrollY;
  renderChapter(c);
  if (keepScroll) { window.scrollTo(0, y); return; }
  // cada pilar abre arriba, o donde quedó la última vez; #/capitulos/p1/s3 abre en la sección 3 y
  // #/capitulos/p1/cierre en el desafío
  window.scrollTo(0, 0);
  const at = /^s\d+$/.test(mode || '') ? Number(mode.slice(1)) - 1 : mode === 'cierre' ? 'end' : savedPos(c);
  if (at === 'end' || at > 0) requestAnimationFrame(() => goTo(at, false));
}

// ---------------------------------------------------------------- piezas
// done: desafío superado (o todas las tareas, en el Pilar 5 y el proyecto final); doing: empezado; new: sin tocar
const LAST = 'pl.last'; // última sección leída: { id, i }
const POS = 'pl.pos'; // sección donde quedó cada pilar: { [id]: i } (i = cantidad de secciones: el cierre)
const lastRead = () => store.get(LAST, null);
const posOf = (c) => store.get(POS, {})[c.id] ?? null;
const savedPos = (c) => { const i = posOf(c); return i == null ? 0 : i >= c.pl.secs.length ? 'end' : i; };
function savePos(c, i) {
  store.set(LAST, { id: c.id, i });
  const all = store.get(POS, {});
  all[c.id] = i;
  store.set(POS, all);
}
// "vas por la sección 3" (o el nombre de la sección, si no tiene número)
function atLabel(c) {
  const i = posOf(c);
  if (!i) return '';
  if (i >= c.pl.secs.length) return `vas por ${endLabel(c).toLowerCase() === 'desafío' ? 'el desafío' : `la ${endLabel(c).toLowerCase()}`}`;
  const sec = c.pl.secs[i];
  return sec.n ? `vas por la sección ${sec.n}` : `vas por «${sec.title}»`;
}
const started = (c) => chapterTaskCount(c) > 0 || !!tries(c.id) || lastRead()?.id === c.id;
const state = (c) => (isChapterDone(c.id) ? 'done' : started(c) ? 'doing' : 'new');
function stateTag(c) {
  if (!isChapterDone(c.id)) return '';
  const r = chapterResult(c.id);
  return `<span class="cap-state done">${icon('check')}<span class="st-t">Completado${r && !c.check ? ` · ${r.best}%` : ''}</span></span>`;
}
const kicker = (c) => (c.id === 'final' ? 'Cierre del programa' : `Pilar ${c.n} de 6`);
function logrosHtml() {
  const got = earned();
  const have = LOGROS.filter((l) => got[l.id]);
  return `<details class="cap-logros">
    <summary><span class="lg-h">${icon('trofeo')}<b>Logros</b><small>${have.length} de ${LOGROS.length}</small></span>${have.length ? `<span class="lg-got">${have.slice(-3).map((l) => `<i>${esc(l.title)}</i>`).join('')}</span>` : '<span class="lg-got none">Se ganan con los desafíos y las actividades.</span>'}<span class="lg-chev">${ICON.next}</span></summary>
    <ul>${LOGROS.map((l) => `<li class="${got[l.id] ? 'got' : ''}"><span class="lg-ico">${icon(got[l.id] ? 'trofeo' : 'lock')}</span><span><b>${l.title}</b><small>${l.desc}</small></span><span class="sr">${got[l.id] ? 'Conseguido' : 'Pendiente'}</span></li>`).join('')}</ul>
  </details>`;
}
// Progreso de un pilar en la lista: completado, barra de actividades o qué tiene
function metaHtml(c) {
  const t = taskTotal(c), n = chapterTaskCount(c);
  const r = chapterResult(c.id);
  if (isChapterDone(c.id)) return `<span class="cp-meta ok">${icon('check')}Completado${r && !c.check ? ` · desafío ${r.best}%` : ''}</span>`;
  const what = c.id === 'p5' ? 'ejercicios' : c.check ? 'tareas' : 'actividades';
  const at = atLabel(c);
  const atHtml = at ? `<span class="cp-at">${esc(at)}</span>` : '';
  if (n) return `<span class="cp-meta"><span class="cp-mini" role="progressbar" aria-label="${what} hechas" aria-valuemin="0" aria-valuemax="${t}" aria-valuenow="${n}"><i style="transform:scaleX(${n / t})"></i></span>${n} de ${t} ${what}${atHtml}</span>`;
  return `<span class="cp-meta">${t} ${what}${c.challenge ? ' · desafío' : ''}${atHtml}</span>`;
}
// Cada pilar es un paso del recorrido: el número en la columna del camino y la tarjeta al lado
function rowHtml(c, first) {
  const s = state(c);
  const par = c.parallel;
  return `<li class="cp-item ${s}${par ? ' par' : ''}" style="--tint:${tint(c)}">
    <span class="cp-n" aria-hidden="true">${s === 'done' ? icon('check') : c.id === 'final' ? '★' : c.n}</span>
    <div class="cp-card">
      <a href="#/capitulos/${c.id}">
        <span class="cp-ill" aria-hidden="true">${ill(c)}</span>
        <span class="cp-body">
          ${par ? '<small class="cp-k">En paralelo, desde el inicio</small>' : first ? '<small class="cp-k start">Empezá acá</small>' : ''}
          <b><span class="sr">${c.id === 'final' ? '' : `Pilar ${c.n}: `}</span>${esc(c.short)}</b>
          <span class="cp-d">${c.desc}</span>
          ${metaHtml(c)}
        </span>
        <span class="cp-go" aria-hidden="true">${ICON.next}</span>
      </a>
      ${par ? `<p class="cp-quick"><a href="#/tecnica/ejercicios">${icon('ejercicios')}Ejercicios</a><a href="#/tecnica/metronomo">${icon('metronomo')}Metrónomo</a><a href="#/tecnica/v-i">${icon('acordes')}V – I</a></p>` : ''}
    </div>
  </li>`;
}

// ---------------------------------------------------------------- inicio
function renderHome() {
  const n = doneCount();
  const fresh = !lastRead() && !CHAPTERS.some(started) && !n;
  root.innerHTML = `<div class="t-wrap cap-wrap cap-home">
    <header class="t-intro cap-intro"><h1>Pilares</h1><p>Programa de guitarra para visualizar el diapasón: relacionar la figura de cada acorde con su arpegio y su escala. Seis pilares y un proyecto final.</p></header>
    <section class="cap-route" aria-labelledby="progH">
      <div class="cr-head"><h2 id="progH">El programa</h2><span class="cr-count"><b>${n}</b> de ${CHAPTERS.length} completados</span></div>
      <ol class="cap-path">${CHAPTERS.map((c) => rowHtml(c, fresh && c.n === 1)).join('')}</ol>
    </section>
    ${logrosHtml()}
  </div>`;
}

// ---------------------------------------------------------------- pilar
function head(title, back = '#/capitulos', label = 'Pilares') {
  return `<header class="t-head"><a class="ib" href="${back}" aria-label="Volver a ${label}">${ICON.back}</a><div class="t-title"><h1>${title}</h1></div></header>`;
}
function closeHtml(c) {
  if (c.check) {
    const n = chapterTaskCount(c), t = taskTotal(c);
    return `<section class="lbox cap-sec cap-chal"><h2>${icon('trofeo')} ${c.id === 'final' ? 'Entrega' : 'Rutina'}</h2>
      <p class="ct-count">${n === t ? `Completaste las ${t} tareas.` : `Marcá cada tarea cuando la tengas lista: <b>${n} de ${t}</b>.`}</p>
      <div class="cp-bar" role="progressbar" aria-label="Tareas hechas" aria-valuemin="0" aria-valuemax="${t}" aria-valuenow="${n}"><span style="transform:scaleX(${t ? n / t : 0})"></span></div>
      <div class="ct-res" aria-live="polite"></div></section>`;
  }
  const t = tries(c.id);
  return `<section class="lbox cap-sec cap-chal"><h2>${icon('trofeo')} Desafío</h2>
      <p>10 preguntas sobre este pilar. Con <b>${PASS}%</b> lo completás.</p>
      ${t ? `<p class="hint-s">Mejor resultado: <b>${t.best}%</b> · intentos: ${t.n}</p>` : ''}
      <p class="hint-s">Para practicar por tema: ${c.lessons.map((id) => `<a href="#/teoria/${id}/practica">${esc(EXERCISES[id].title)}</a>`).join(' · ')}.</p>
      <a class="primary" href="#/capitulos/${c.id}/desafio">${isChapterDone(c.id) ? 'Repetir desafío' : 'Empezar desafío'} ${ICON.next}</a>
      <div class="ct-res" aria-live="polite"></div>
    </section>`;
}
const secLabel = (c, s, i) => (s.n ? s.n : '·');
const endLabel = (c) => (c.check ? (c.id === 'final' ? 'Entrega' : 'Rutina') : 'Desafío');
// Índice lateral (escritorio): todos los pilares y las secciones de este, con la sección visible marcada
function railHtml(c) {
  return `<aside class="pl-rail" aria-label="Navegación del pilar">
    <nav class="pr-block" aria-label="Pilares"><p class="pr-h">Pilares</p><ol class="pr-pilares">${CHAPTERS.map((x) => {
      const st = state(x);
      return `<li><a href="#/capitulos/${x.id}" class="pr-pl ${st}${x.id === c.id ? ' on' : ''}" ${x.id === c.id ? 'aria-current="page"' : ''}><span class="pr-n">${x.id === 'final' ? '★' : x.n}</span><span class="pr-t">${esc(x.short)}</span>${st === 'done' ? icon('check') : ''}</a></li>`;
    }).join('')}</ol></nav>
    <nav class="pr-block" aria-label="Secciones de este pilar"><p class="pr-h">En este pilar</p><ol class="pr-secs">${secLinks(c)}</ol></nav>
  </aside>`;
}
function secLinks(c) {
  return `${c.pl.secs.map((s, i) => `<li><a href="#/capitulos/${c.id}/s${i + 1}" data-goto="${i}" title="${esc(s.title)}"><span class="pr-n">${secLabel(c, s, i)}</span><span class="pr-t">${esc(s.title)}</span></a></li>`).join('')}
    <li><a href="#/capitulos/${c.id}/cierre" data-goto="end" class="pr-end"><span class="pr-n">${icon('trofeo')}</span><span class="pr-t">${endLabel(c)}</span></a></li>`;
}
// Barra fija (tablet y celular): sección actual, anterior/siguiente y menú con secciones y pilares
function barHtml(c) {
  const N = c.pl.secs.length;
  return `<div class="pl-bar">
    <button class="ib sm" data-step="-1" aria-label="Sección anterior">${ICON.back}</button>
    <details class="pl-jump"><summary><span class="pj-k">Sección <b data-cur-n>1</b> de ${N}</span><span class="pj-t" data-cur-t>${esc(c.pl.secs[0].title)}</span><svg class="pj-car" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
      <div class="pj-panel"><p class="pr-h">En este pilar</p><ol class="pr-secs">${secLinks(c)}</ol>
      <p class="pr-h">Otros pilares</p><ol class="pr-pilares">${CHAPTERS.map((x) => `<li><a href="#/capitulos/${x.id}" class="pr-pl ${state(x)}${x.id === c.id ? ' on' : ''}"><span class="pr-n">${x.id === 'final' ? '★' : x.n}</span><span class="pr-t">${esc(x.short)}</span>${state(x) === 'locked' ? icon('lock') : state(x) === 'done' ? icon('check') : ''}</a></li>`).join('')}</ol></div>
    </details>
    <button class="ib sm" data-step="1" aria-label="Sección siguiente">${ICON.next}</button>
    <span class="pl-prog" aria-hidden="true"><i></i></span>
  </div>`;
}
function renderChapter(c) {
  spy?.disconnect();
  root.innerHTML = `<div class="t-wrap cap-wrap pl-body pl-page">
    ${railHtml(c)}
    <div class="pl-main">
      <div class="cap-top" style="--tint:${tint(c)}">
        <div class="cap-top-t">${head(`<small class="cap-kicker">${kicker(c)}</small>${c.title}`)}
        <p class="cap-desc">${c.desc} ${stateTag(c)}</p></div>
        <div class="cap-top-ill">${ill(c)}</div>
      </div>
      ${prefs.mano === 'on' ? `<p class="hands-tip">${icon('guitarra')}<span>Guitarra en mano: pasá de sección con <kbd>↓</kbd> <kbd>↑</kbd> o con un pedal de pasar páginas. La pantalla queda encendida.</span></p>` : ''}
      ${barHtml(c)}
      ${pilarHtml(c.pl)}
      ${closeHtml(c)}
      ${chapterNav(c)}
    </div>
  </div>`;
  const page = root.firstElementChild;
  // al final de cada sección: seguir con la próxima (o con el cierre)
  const secs = [...page.querySelectorAll('.pl-sec')];
  secs.forEach((el, i) => {
    const nx = c.pl.secs[i + 1];
    // en los pilares de tareas la lista ya está acá y el cierre viene justo abajo: no hace falta el enlace
    if (!nx && c.check) return;
    el.insertAdjacentHTML('beforeend', nx
      ? `<a class="pl-nextsec" href="#/capitulos/${c.id}/s${i + 2}" data-goto="${i + 1}"><small>Seguir con</small><span>${nx.n ? `<b>${nx.n}</b> ` : ''}${esc(nx.title)}</span>${ICON.next}</a>`
      : `<a class="pl-nextsec" href="#/capitulos/${c.id}/cierre" data-goto="end"><small>Terminaste el pilar</small><span>Ir al desafío</span>${ICON.next}</a>`);
  });
  bindPilar(page, { onTask: (r) => onTask(c, r) });
  page.addEventListener('click', (e) => {
    const g = e.target.closest('[data-goto]');
    if (g) { e.preventDefault(); g.closest('details')?.removeAttribute('open'); goTo(g.dataset.goto === 'end' ? 'end' : Number(g.dataset.goto)); return; }
    const st = e.target.closest('[data-step]');
    if (st) {
      const next = Math.max(0, active + Number(st.dataset.step));
      goTo(next >= secs.length ? 'end' : next);
    }
  });
  watch(c, page, secs);
}
// Sección visible: la que cruza la franja superior de la pantalla
let active = 0; // índice de la sección visible (secs.length = el cierre)
function goTo(i, smooth = true) {
  const page = root.querySelector('.pl-page');
  if (!page) return;
  const el = i === 'end' ? page.querySelector('.cap-chal') : page.querySelectorAll('.pl-sec')[i];
  if (!el) return;
  el.scrollIntoView({ block: 'start', behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  el.focus?.({ preventScroll: true });
}
function watch(c, page, secs) {
  active = 0;
  const targets = [...secs, page.querySelector('.cap-chal')].filter(Boolean);
  const links = [...page.querySelectorAll('.pr-secs a')];
  const curN = page.querySelector('[data-cur-n]'), curT = page.querySelector('[data-cur-t]');
  const prog = page.querySelector('.pl-prog i');
  let scrolled = false;
  const set = (i) => {
    active = i;
    const key = i >= secs.length ? 'end' : String(i);
    links.forEach((a) => { const on = a.dataset.goto === key; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    if (curN) { curN.textContent = Math.min(i + 1, secs.length); curT.textContent = i >= secs.length ? endLabel(c) : c.pl.secs[i].title; }
    if (prog) prog.style.transform = `scaleX(${Math.min(1, (i + 1) / targets.length)})`;
    // la dirección refleja la sección (se puede compartir o recargar sin perder el lugar)
    // y queda guardada: el pilar vuelve a abrir ahí
    if (scrolled) { history.replaceState(null, '', `#/capitulos/${c.id}/${i >= secs.length ? 'cierre' : 's' + (i + 1)}`); savePos(c, i); }
  };
  set(0);
  spy = new IntersectionObserver((entries) => {
    const vis = entries.filter((e) => e.isIntersecting);
    if (!vis.length) return;
    const i = targets.indexOf(vis[vis.length - 1].target);
    if (i >= 0) set(i);
  }, { rootMargin: '-28% 0px -64% 0px' });
  targets.forEach((t) => spy.observe(t));
  // solo cuenta el scroll de quien lee: el que hace la app al abrir el pilar (arriba o a la sección guardada) no
  // cambia la dirección ni la sección guardada
  requestAnimationFrame(() => requestAnimationFrame(() => window.addEventListener('scroll', () => { scrolled = true; }, { once: true, passive: true })));
}
// Al marcar una tarea: progreso del cierre, estado del capítulo, logros y desbloqueos
function onTask(c, r) {
  const tag = root.querySelector('.cap-desc .cap-state');
  if (tag) tag.outerHTML = stateTag(c);
  if (c.check) {
    const n = r.count, t = r.total;
    root.querySelector('.ct-count').innerHTML = n === t ? `Completaste las ${t} tareas.` : `Marcá cada tarea cuando la tengas lista: <b>${n} de ${t}</b>.`;
    const bar = root.querySelector('.cap-chal .cp-bar');
    bar.setAttribute('aria-valuenow', n);
    bar.querySelector('span').style.transform = `scaleX(${t ? n / t : 0})`;
  }
  const box = root.querySelector('.cap-chal .ct-res');
  if (r.firstPass || r.unlocked || r.newLogros.length) {
    box.innerHTML = resultHtml(c, { passed: !!r.complete, ...r });
    celebrate(box);
  }
}
function chapterNav(c) {
  const p = CHAPTERS[c.n - 2];
  const n = CHAPTERS[c.n];
  const card = (x, dir) => `<a class="pn-card ${dir}" href="#/capitulos/${x.id}">${dir === 'prev' ? ICON.back : ''}<span><small>${dir === 'prev' ? 'Anterior' : 'Siguiente'}${x.id === 'final' ? '' : ` · Pilar ${x.n}`}</small><b>${esc(x.id === 'final' ? 'Proyecto final' : x.short)}</b></span>${dir === 'next' ? ICON.next : ''}</a>`;
  return `<nav class="pl-pnav" aria-label="Otros pilares">${p ? card(p, 'prev') : '<span></span>'}${n ? card(n, 'next') : '<a class="pn-card next" href="#/capitulos"><span><small>Fin del programa</small><b>Volver a Pilares</b></span>' + ICON.next + '</a>'}</nav>`;
}

// ---------------------------------------------------------------- desafío
function mixGen(c) {
  const gens = c.challenge.map(([id, cfg]) => EXERCISES[id].make({ ...EXERCISES[id].defaults, ...cfg }));
  return () => gens[Math.floor(Math.random() * gens.length)]();
}
function renderChallenge(c) {
  root.innerHTML = `<div class="t-wrap narrow cap-wrap">${head(`<small class="cap-kicker">Desafío · Pilar ${c.n}</small>${c.title}`, `#/capitulos/${c.id}`, c.title)}<div class="q-area"></div></div>`;
  session = new Session(root.querySelector('.q-area'), {
    id: 'cap-' + c.id, title: c.title, gen: mixGen(c), count: 10, exitLabel: 'Volver al pilar',
    onExit: () => { location.hash = `#/capitulos/${c.id}`; },
    onFinish: (pct, s) => resultHtml(c, recordChallenge(c.id, pct, s.bestStreak)),
  });
  session.afterSummary = (el) => celebrate(el);
}
function resultHtml(c, r) {
  const out = [];
  if (r.passed) {
    out.push(`<div class="cap-res ok">${icon('check')}<div><b>${r.firstPass ? (doneCount() === CHAPTERS.length ? '¡Programa completo!' : c.id === 'final' ? 'Proyecto final entregado.' : `¡Pilar ${c.n} completado!`) : c.check ? 'Pilar completo.' : 'Desafío superado.'}</b>${r.unlocked ? `<span>Se desbloqueó el <a href="#/capitulos/${r.unlocked.id}">${r.unlocked.id === 'final' ? 'proyecto final' : `Pilar ${r.unlocked.n}: ${r.unlocked.title}`}</a>.</span>` : ''}</div></div>`);
  } else if (!c.check) {
    out.push(`<div class="cap-res">${icon('lock')}<div><b>Te falta poco: necesitás ${PASS}%.</b><span>Repasá el <a href="#/capitulos/${c.id}">pilar</a> o practicá en <a href="#/teoria/${c.lessons[0]}/practica">${EXERCISES[c.lessons[0]].title}</a> y volvé a intentarlo.</span></div></div>`);
  }
  if (r.newLogros.length) {
    out.push(`<ul class="cap-new">${r.newLogros.map((l) => `<li>${icon('trofeo')}<span><b>Logro: ${l.title}</b><small>${l.desc}</small></span></li>`).join('')}</ul>`);
    setTimeout(() => toast(`Nuevo logro: ${r.newLogros.map((l) => l.title).join(', ')}`), 600);
  }
  return out.join('');
}
function celebrate(el) {
  const gs = !matchMedia('(prefers-reduced-motion: reduce)').matches && window.gsap;
  if (!gs) return;
  const items = el.querySelectorAll('.cap-res.ok, .cap-new li');
  if (!items.length) return;
  gs.fromTo(items, { autoAlpha: 0, y: 10, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.6, ease: 'back.out(2)', stagger: 0.12, delay: 0.35, clearProps: 'transform,opacity,visibility' });
}

// ---------------------------------------------------------------- teclado
// Guitarra en mano: flechas o pedal de pasar páginas (PageDown/PageUp o flechas) recorren las secciones
const NEXT = new Set(['ArrowDown', 'ArrowRight', 'PageDown']);
const PREV = new Set(['ArrowUp', 'ArrowLeft', 'PageUp']);
function secKey(e) {
  if (prefs.mano !== 'on' || e.metaKey || e.ctrlKey || e.altKey) return;
  if (!document.getElementById('settings').hidden) return;
  if (e.target.matches?.('input, select, textarea, button, [role=tab]')) return;
  const items = [...root.querySelectorAll('.pl-sec')];
  if (!items.length) return;
  const dir = NEXT.has(e.key) ? 1 : PREV.has(e.key) ? -1 : 0;
  if (!dir) return;
  e.preventDefault();
  const cur = items.findIndex((x) => x.classList.contains('is-cur'));
  // sin sección actual: la primera que se ve en pantalla
  const first = Math.max(0, items.findIndex((x) => x.getBoundingClientRect().bottom > 80));
  const i = cur < 0 ? first : Math.max(0, Math.min(items.length - 1, cur + dir));
  items.forEach((x, k) => x.classList.toggle('is-cur', k === i));
  items[i].focus({ preventScroll: true });
  items[i].scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function onKey(e) {
  if (document.body.dataset.sec === 'capitulos' && !session) return secKey(e);
  if (document.body.dataset.sec !== 'capitulos' || !session) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = e.target.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
  if (!document.getElementById('settings').hidden) return;
  if (e.key === 'Enter' && e.target.closest?.('button, a') && !e.target.matches('[data-next], [data-again]')) return;
  session.key(e);
}
export const _session = () => session;
