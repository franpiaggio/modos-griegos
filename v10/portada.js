// Portada: el recorrido por pilares, con las lecciones de cada uno, el avance y la práctica rápida.
import { MATERIAL } from './material.js';
import { lessons } from './lecciones.js';
import { CHAPTERS, chapterById, chapterResult, isChapterDone, doneCount, nextChapter, taskTotal, chapterTaskCount, tries, LOGROS, earned } from './logros.js';
import { esc, store, ICON, trial } from './ui.js';
import { createMetronome, tapper } from './tecnica-metro.js';
import { icon } from './icons.js';
import { openExplorer } from './explorar.js';
import { chapterIllus, TINT } from './illus.js';
import * as audio from './audio.js';

let showInstrument = new URLSearchParams(globalThis.location?.search || '').get('instrumento') === '1';
const expand = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M7 5h12v12"/></svg>';

// Dibujo y color de cada pilar (illus.js conserva los nombres de la v7)
const ILL = { p1: 'pentatonica', p2: 'acordes', p3: 'tonal', p4: 'modos', p5: 'tecnica', p6: 'extensiones', final: 'final' };
export const illustration = (c) => chapterIllus(ILL[c.id]);
export const tint = (c) => TINT[ILL[c.id]][0];

export const readState = (c, i) => !!store.get('lab.done', {})[c.id + '-' + i];
export function saveLab(c, i) {
  const done = store.get('lab.done', {});
  done[c.id + '-' + i] = true;
  store.set('lab.done', done);
}
export function sectionURL(c, i, view = '') {
  return '#/capitulos/' + c.id + (i >= c.pl.secs.length ? '/cierre' : '/s' + (i + 1) + (view ? '/' + view : ''));
}
export const endLabel = (c) => (c.check ? (c.parallel ? 'Mi rutina' : 'Entrega') : 'Desafío');
const labCount = (c) => c.pl.secs.filter((_, i) => readState(c, i)).length;
const started = (c) => labCount(c) > 0 || chapterTaskCount(c) > 0 || !!tries(c.id) || store.get('pl.last', null)?.id === c.id;
export const chapterState = (c) => (isChapterDone(c.id) ? 'done' : started(c) ? 'doing' : 'new');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// ---------------------------------------------------------------- recorrido
function metaHtml(c) {
  const labs = labCount(c), n = c.pl.secs.length, t = taskTotal(c), done = chapterTaskCount(c);
  const what = c.id === 'p5' ? 'ejercicios' : c.check ? 'tareas' : 'actividades';
  if (isChapterDone(c.id)) {
    const r = chapterResult(c.id);
    return `<span class="cp-meta ok">${icon('check')}Completado${r?.best && !c.check ? ` · desafío ${r.best} %` : ''}</span>`;
  }
  if (labs || done) {
    return `<span class="cp-meta"><span class="cp-mini" aria-hidden="true"><i style="transform:scaleX(${(labs + done) / (n + t)})"></i></span>${labs} de ${plural(n, 'práctica', 'prácticas')} · ${done} de ${t} ${what}</span>`;
  }
  return `<span class="cp-meta">${plural(n, 'lección', 'lecciones')} · ${t} ${what}${c.challenge ? ' · desafío' : ''}</span>`;
}
function lessonsHtml(c) {
  const rows = c.pl.secs.map((s, i) => {
    const name = esc(lessons[c.id][i][0]);
    return `<li><a href="${sectionURL(c, i)}"><span class="cl-n${readState(c, i) ? ' ok' : ''}">${readState(c, i) ? icon('check') : i + 1}</span>${name}</a><a class="cl-notes" href="${sectionURL(c, i, 'apuntes')}" aria-label="Apuntes de ${name}">Apuntes</a></li>`;
  });
  return `<ol class="cp-lessons" id="list-${c.id}" hidden>${rows.join('')}
    <li><a href="${sectionURL(c, c.pl.secs.length)}"><span class="cl-n">${icon('trofeo')}</span>${endLabel(c)}</a></li></ol>`;
}
function rowHtml(c, first) {
  const s = chapterState(c), n = c.pl.secs.length;
  const kicker = c.parallel ? '<small class="cp-k">En paralelo, desde el inicio</small>' : first ? '<small class="cp-k start">Empezá acá</small>' : '';
  return `<li class="cp-item ${s}${c.parallel ? ' par' : ''}" style="--tint:${tint(c)}">
    <span class="cp-n" aria-hidden="true">${s === 'done' ? icon('check') : c.id === 'final' ? '★' : c.n}</span>
    <div class="cp-card">
      <div class="cp-main"><a href="#/capitulos/${c.id}">
        <span class="cp-ill" aria-hidden="true">${illustration(c)}</span>
        <span class="cp-body">${kicker}<b><span class="sr">${c.id === 'final' ? '' : `Pilar ${c.n}: `}</span>${esc(c.short)}</b><span class="cp-d">${c.desc}</span>${metaHtml(c)}</span>
        <span class="cp-go" aria-hidden="true">${ICON.next}</span>
      </a>
      <div class="cp-foot">
        <button type="button" class="cp-more" aria-expanded="false" aria-controls="list-${c.id}" aria-label="${n === 1 ? 'Ver la lección' : `Ver las ${n} lecciones`}"><span>Ver</span><span class="cp-more-t">${n === 1 ? 'la lección' : `las ${n} lecciones`}</span>${ICON.next}</button>
        ${c.parallel ? `<a href="#/tecnica/ejercicios">${icon('ejercicios')}Ejercicios</a><a href="#/tecnica/metronomo">${icon('metronomo')}Metrónomo</a><a href="#/tecnica/v-i">${icon('acordes')}V – I</a>` : ''}
      </div></div>
      ${lessonsHtml(c)}
    </div>
  </li>`;
}
// Retoma la última lección abierta, o propone el pilar que sigue
function resumeHtml() {
  const last = store.get('pl.last', null), saved = chapterById(last?.id);
  if (!saved && !doneCount()) return '';
  const c = (saved && !isChapterDone(saved.id) ? saved : nextChapter());
  if (!c) return '';
  const i = store.get('pl.pos', {})[c.id] ?? 0, n = c.pl.secs.length;
  const where = `${c.id === 'final' ? 'Proyecto final' : `Pilar ${c.n} · ${esc(c.short)}`}${i < n && n > 1 ? ` · lección ${i + 1} de ${n}` : ''}`;
  return `<a class="cap-next" href="${sectionURL(c, i)}"><span class="cn-n" aria-hidden="true">${c.id === 'final' ? '★' : c.n}</span>
    <span class="cn-t"><small>${c === saved ? 'Seguí donde quedaste' : 'Lo que sigue'}</small><b>${i < n ? esc(lessons[c.id][i][0]) : endLabel(c)}</b><span>${where}</span></span>${ICON.next}</a>`;
}

// ---------------------------------------------------------------- práctica rápida
function metronome() {
  return `<section class="mini-metro" aria-label="Metrónomo">
    <div class="mini-head"><h3>Metrónomo</h3><a class="ib sm" href="#/tecnica/metronomo" aria-label="Metrónomo completo" title="Abrir el metrónomo completo">${expand}</a></div>
    <div class="tempo"><button class="ib" data-tempo="-1" aria-label="Bajar tempo">${ICON.minus}</button>
       <div><output id="tempoVal" for="tempoSlider"></output><small>bpm</small></div>
       <button class="ib" data-tempo="1" aria-label="Subir tempo">${ICON.plus}</button></div>
    <input type="range" id="tempoSlider" min="20" max="300" step="1" aria-label="Tempo en pulsos por minuto">
    <div class="metro-foot"><button class="metro-toggle" aria-label="Iniciar metrónomo">${ICON.play}</button>
       <div class="beats" aria-label="Cuatro pulsos"><i></i><i></i><i></i><i></i></div>
       <button class="plain tap" title="Tocá varias veces para marcar el tempo">Tap</button>
    </div>
  </section>`;
}
function bindMetro(box) {
  const range = box.querySelector('input'), val = box.querySelector('output'), toggle = box.querySelector('.metro-toggle');
  const beats = [...box.querySelectorAll('.beats i')];
  const tap = tapper();
  const light = (beat) => beats.forEach((b, i) => b.classList.toggle('lit', beat === i));
  const metro = createMetronome({ onVisual: light, onStop: () => light(-1) });
  function tempo(bpm, save = true) {
    bpm = Math.min(300, Math.max(20, bpm));
    if (save) store.set('tec.metro', { ...store.get('tec.metro', {}), bpm });
    metro.set({ bpm });
    val.value = bpm;
    range.value = bpm;
    range.style.setProperty('--at', (bpm - 20) / 2.8 + '%');
  }
  tempo(store.get('tec.metro', {}).bpm || 80, false);
  range.oninput = () => tempo(+range.value);
  box.querySelectorAll('[data-tempo]').forEach((b) => (b.onclick = () => tempo(+range.value + Number(b.dataset.tempo))));
  box.querySelector('.tap').onclick = (e) => {
    const b = e.currentTarget, bpm = tap();
    if (bpm) tempo(bpm);
    b.classList.add('tapped');
    setTimeout(() => b.classList.remove('tapped'), 160);
  };
  toggle.onclick = () => {
    metro.toggle();
    toggle.setAttribute('aria-label', metro.running ? 'Parar metrónomo' : 'Iniciar metrónomo');
    toggle.innerHTML = metro.running ? ICON.stop : ICON.play;
  };
  return () => metro.stop();
}
function toolsHtml() {
  const card = (tag, attrs, ico, title, text) => `<${tag} class="card" ${attrs}><span class="card-ico">${icon(ico)}</span><b>${title}</b><span>${text}</span></${tag}>`;
  return `<section class="cap-tools" aria-labelledby="toolsH">
    <div class="cr-head"><h2 id="toolsH">Práctica rápida</h2></div>
    <div class="cap-tools-grid">
      ${metronome()}
      ${card('button', 'type="button" data-explorer aria-haspopup="dialog"', 'guitarra', 'Diapasón 3D', 'Recorré el mástil completo, con la mano y las seis cuerdas.')}
      ${card('button', 'type="button" data-find="tabs" aria-haspopup="dialog"', 'info', 'Tablaturas', `Las ${MATERIAL.length} hojas del programa, para ver y escuchar.`)}
      ${card('a', 'href="#/teoria/oido-funcional/rapida"', 'oido-funcional', 'Prueba de oído', 'Tres preguntas: una cadencia y el grado de una nota.')}
      ${card('button', 'type="button" data-find="lecciones" aria-haspopup="dialog"', 'capitulos', 'Índice de lecciones', 'Buscá una lección de cualquier pilar.')}
    </div>
  </section>`;
}
function awards() {
  const got = earned(), have = LOGROS.filter((l) => got[l.id]);
  return `<details class="cap-logros">
    <summary><span class="lg-h">${icon('trofeo')}<b>Logros</b><small>${have.length} de ${LOGROS.length}</small></span>${have.length ? `<span class="lg-got">${have.slice(-3).map((l) => `<i>${esc(l.title)}</i>`).join('')}</span>` : '<span class="lg-got none">Se ganan con los desafíos y las actividades.</span>'}<span class="lg-chev">${ICON.next}</span></summary>
    <ul>${LOGROS.map((l) => `<li class="${got[l.id] ? 'got' : ''}"><span class="lg-ico">${icon(got[l.id] ? 'trofeo' : 'lock')}</span><span><b>${l.title}</b><small>${l.desc}</small></span><span class="sr">${got[l.id] ? 'Conseguido' : 'Pendiente'}</span></li>`).join('')}</ul>
  </details>`;
}

export function showHome(root) {
  const n = doneCount(), fresh = !n && !CHAPTERS.some(started);
  root.innerHTML = `<div class="t-wrap cap-wrap cap-home">
    <header class="t-intro cap-intro"><h1>Pilares</h1><p>Programa de guitarra para visualizar el diapasón: relacionar la figura de cada acorde con su arpegio y su escala. Seis pilares y un proyecto final.</p></header>
    ${resumeHtml()}
    <section class="cap-route" aria-labelledby="progH">
      <div class="cr-head"><h2 id="progH">El programa</h2><span class="cr-count"><b>${n}</b> de ${CHAPTERS.length} completados</span></div>
      <ol class="cap-path">${CHAPTERS.map((c) => rowHtml(c, fresh && c.n === 1)).join('')}</ol>
    </section>
    ${toolsHtml()}
    ${awards()}
    <footer class="cap-credit"><span>Programa de Sebastián «Teté» Gallardo</span>${trial ? '' : '<a href="?prueba=1#/capitulos" title="Recorré el curso sin modificar tu avance">Probar sin guardar</a>'}</footer>
  </div>`;
  const page = root.firstElementChild;
  const test = page.querySelector('.cap-credit a');
  if (test) {
    const url = new URL(location.href);
    url.searchParams.set('prueba', '1');
    test.href = url.href;
  }
  const stopMetro = bindMetro(page.querySelector('.mini-metro'));
  page.querySelectorAll('.cp-more').forEach((b) => (b.onclick = () => {
    const list = page.querySelector('#' + b.getAttribute('aria-controls'));
    list.hidden = !list.hidden;
    b.setAttribute('aria-expanded', String(!list.hidden));
  }));
  let closeExplorer;
  const explorer = page.querySelector('[data-explorer]');
  explorer.onclick = () => { audio.stop(); closeExplorer = openExplorer(); };
  if (showInstrument) {
    showInstrument = false;
    explorer.click();
  }
  return () => { closeExplorer?.(); stopMetro(); audio.stop(); };
}
