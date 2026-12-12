// Hojas del programa para ver y escuchar. Cada hoja del autor está transcripta a tablatura (hojas.js) y se abre en
// el mismo lugar donde se la nombra (una sección de un pilar, un ejercicio de Técnica): una lista compacta y, al
// tocar una hoja, el reproductor con la tablatura, el mástil con la nota que suena, tempo y subdivisión. En la copia
// local, la hoja original (las páginas del PDF) está al lado de la tablatura. Las hojas de posiciones (diagramas) se
// muestran con las figuras del programa y se tocan subiendo y bajando cada posición.
import { esc, ICON, store, prefs } from './ui.js';
import { icon } from './icons.js';
import * as audio from './audio.js';
import { parseTab, tabSvg } from './tecnica-tab.js';
import { OPEN_MIDI, noteName, PREF } from './theory.js';
import { attachNeck, neckButton } from './mastil.js';
import * as V from './viz.js';
import * as F from './figuras.js';
import { stringNames } from './guitar.js';
import { MATERIAL, materialById, FILES } from './material.js';
import { HOJAS } from './hojas.js';

const stem = (m) => m.file.split('/').pop().replace(/\.[^.]+$/, '');
export const hojaOf = (m) => (m ? HOJAS[stem(m)] || HOJAS[m.id] || null : null);
export const hojaHref = (m) => `#/capitulos/${m.cap}/hoja/${encodeURIComponent(m.id)}`;
export const findMat = (ref) => materialById(ref) || MATERIAL.find((m) => stem(m) === ref) || null;

const SUBS = [[1, 'Negras', '♩'], [2, 'Corcheas', '♫'], [3, 'Tresillos', '3'], [4, 'Semicorcheas', '♬']];
const POS_NAME = { penta: 'Pentatónica', blues: 'Escala de blues', mixo: 'Pentatónica mixolidia', mayor: 'Escala mayor', armonica: 'Menor armónica' };
const ON = '#CE3468';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// de dónde se llegó a la pantalla de una hoja (para volver al mismo lugar)
let prevHash = '';
window.addEventListener('hashchange', (e) => { prevHash = new URL(e.oldURL).hash; });

let cur = null; // la hoja abierta: { box, m, h, rows, timer, srcs, vis, r, full }
const cfg = () => ({ bpm: 80, sub: 2, loop: false, pin: true, neck: true, ...store.get('hoja.cfg', {}) });
// ícono del botón que pliega el mástil: un diapasón chico
const FOLD = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6.5" width="19" height="11" rx="1.5"/><path d="M2.5 10.2h19M2.5 13.8h19M8.5 6.5v11M14.5 6.5v11"/></svg>';
const CHEV_DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const foldLabel = (open) => (open ? 'Ocultar mástil' : 'Mostrar mástil');
const save = (patch) => store.set('hoja.cfg', { ...cfg(), ...patch });

// Renglones de una hoja de posiciones: cada posición sube de la 6ta a la 1ra cuerda y vuelve
function posRows(h) {
  const n = F.POS_COUNT[h.pos];
  const list = h.i != null ? [h.i] : Array.from({ length: n }, (_, i) => i);
  return list.map((i) => {
    const marks = F.posMarks(h.pos, i);
    const up = [...marks].sort((a, b) => b.s - a.s || a.f - b.f);
    const seq = [...up, ...[...up].reverse().slice(1)];
    return { h: `Posición ${i + 1}`, tab: seq.map((m) => `${m.s}-${m.f}`).join(' '), pos: [h.pos, i] };
  });
}
// ---------------------------------------------------------------- tramos: la figura que suena
// Cada indicación de la hoja (C7M, Dm Dórico, Posición 2...) abre un tramo; el mástil muestra solo las notas del
// tramo que suena, con su tónica marcada, y cambia cuando la hoja pasa a otra figura.
const LET = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const IV12 = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
const CHORD_SUF = /^(m|M|7|7M|m7|m7b5|ø|dim7?|°)?(\/[A-G][#b]?)?$/;
const MODE_RE = /jónico|dórico|frigio|lidio|mixolidio|eólico|locrio/i;
const MODE_MIN = /dórico|frigio|eólico|locrio/i;
const pcOf = (s, f) => (OPEN_MIDI[s] + f) % 12;
// Las hojas de posiciones de la pentatónica (Pilar 1) están en Do mayor / La menor, con la convención del programa
function scaleCtx(m) {
  const id = m ? stem(m) : '';
  if (/pentatonica-(mayor|menor)/.test(id)) return { maj: 0, min: 9, add: {} };
  if (/blue-note/.test(id)) return { min: 9, add: { 3: F.COL.blue } };
  if (/pentatonica-mixolidia/.test(id)) return { min: 9, add: { 1: F.COL.mixo } };
  return null;
}
// Qué figura abre una indicación: un acorde (su arpegio o una escala sobre él), un modo o una posición
function figOf(label, ctx) {
  if (!label) return null;
  if (/^Posici/.test(label)) return ctx ? { kind: 'pos' } : null;
  const t = label.includes('·') ? label.split('·').pop().trim() : label;
  const m = t.match(/^([A-G])([#b]?)(\S*)/);
  if (!m || !CHORD_SUF.test(m[3])) return null;
  const pc = (LET[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
  return MODE_RE.test(label) ? { kind: 'mode', pc, minor: MODE_MIN.test(label) } : { kind: 'chord', pc };
}
// Marca de una nota según la figura: tónica en círculo (mayor) o cuadrado (menor), notas agregadas en su color
function markOf(s, f, fig, ctx) {
  const pc = pcOf(s, f);
  if (fig?.kind === 'chord') return pc === fig.pc ? { s, f, color: F.COL.maj, label: '1' } : { s, f, shape: 'num', label: IV12[(pc - fig.pc + 12) % 12] };
  if (fig?.kind === 'mode' && pc === fig.pc) return fig.minor ? { s, f, shape: 'sq', color: F.COL.min, label: '' } : { s, f, color: F.COL.maj, label: '' };
  if (fig?.kind === 'pos') {
    if (pc === ctx.maj) return { s, f, color: F.COL.maj, label: '' };
    if (pc === ctx.min) return { s, f, shape: 'sq', color: F.COL.min, label: '' };
    if (ctx.add[pc]) return { s, f, color: ctx.add[pc], label: '' };
  }
  return { s, f, shape: 'num', label: '' };
}

function rowsOf(h, m) {
  const raw = h.pos ? posRows(h) : h.pages.flatMap((pg, p) => pg.map((r, k) => ({ ...r, page: h.pages.length > 1 && k === 0 ? p + 1 : 0 })));
  const ctx = scaleCtx(m);
  const segs = [];
  let seg = null; // un tramo con figura sigue en el renglón siguiente hasta la próxima indicación
  const rows = raw.map((r) => {
    const ev = parseTab(r.tab);
    const notes = ev.map((e, i) => ({ e, i })).filter(({ e }) => !e.bar && e.notes);
    if (!seg?.fig) seg = null;
    // el encabezado del renglón también puede nombrar la figura ("Tétradas en 6ta cuerda · G7M", "Posición 3 Posición 2")
    const head = figOf(r.h, ctx);
    if (head && notes.length && !figOf(notes[0].e.ann, ctx)) {
      seg = { fig: head, label: r.h.includes('·') ? r.h.split('·').pop().trim() : r.h, notes: new Map() };
      segs.push(seg);
    }
    notes.forEach((n) => {
      const fig = figOf(n.e.ann, ctx);
      if (fig || !seg) { seg = { fig, label: fig ? n.e.ann : '', notes: new Map() }; segs.push(seg); }
      n.seg = segs.length - 1;
      n.e.notes.forEach((x) => x.f !== null && seg.notes.set(`${x.s}-${x.f}`, { s: x.s, f: x.f }));
    });
    return { ...r, ev, notes };
  });
  return { rows, segs, ctx };
}
// Páginas de la hoja original: solo en la copia local (material/ no se publica)
function originals(m, h) {
  if (!FILES) return [];
  if (/\.(png|jpe?g)$/i.test(m.file)) return [m.file];
  const base = m.file.replace(/\.pdf$/i, '');
  return Array.from({ length: h.np || 1 }, (_, i) => `${base}-pag-${i + 1}.png`);
}

function tabRow(r, k, title) {
  let svg = tabSvg(r.ev, { title });
  const [, w, hh] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
  // sin indicaciones arriba ni subdivisiones abajo: se recorta el aire que tabSvg les reserva
  // (sin nada arriba de la 1ra cuerda se recorta más, así el título del renglón queda pegado a la tablatura)
  const cut = svg.includes('tb-ann') ? 0 : svg.includes('tb-mark') || svg.includes('tb-bend') ? 18 : 32;
  svg = svg.replace(`viewBox="0 0 ${w} ${hh}"`, `viewBox="0 ${cut} ${w} ${hh - cut - 14}"`).replace(`height="${hh}"`, `height="${hh - cut - 14}"`);
  return `<section class="hj-row" data-r="${k}">
    ${r.page ? `<p class="hj-page">Página ${r.page}</p>` : ''}${r.h ? `<h3>${esc(r.h)}</h3>` : ''}
    <div class="hj-tab" style="--w:${w}px">${svg}</div></section>`;
}
function playLabel(on) {
  const t = document.createElement('template');
  t.innerHTML = on ? `${ICON.stop}<span>Parar</span>` : `${ICON.play}<span>Escuchar</span>`;
  return [...t.content.childNodes];
}
// Estado de reproducción en todos lados: el botón Escuchar, el play de la fila de la lista y el renglón en rojo
function syncPlay(box, on) {
  const btn = box.querySelector('[data-hj-play]');
  if (btn) { btn.replaceChildren(...playLabel(on)); btn.setAttribute('aria-pressed', String(on)); }
  box.classList.toggle('is-playing', on);
  const sp = box.closest('.sh-item')?.querySelector('.sh-play');
  if (sp) {
    sp.innerHTML = on ? ICON.stop : ICON.play;
    sp.classList.toggle('on', on);
    sp.setAttribute('aria-label', `${on ? 'Parar' : 'Escuchar'}: ${sp.dataset.t}`);
  }
}

// El reproductor de una hoja dentro de box
function mount(box, m, { full = false } = {}) {
  closeSheet();
  const h = hojaOf(m);
  const { rows, segs, ctx } = rowsOf(h, m);
  const c = cfg();
  const orig = originals(m, h);
  box.innerHTML = `${orig.length ? `<div class="hj-views" role="group" aria-label="Ver la hoja"><button data-hj-view="tab" aria-pressed="true">Tablatura que suena</button><button data-hj-view="orig" aria-pressed="false">Hoja original</button></div>` : ''}
    <!-- ajustes (se van al bajar) y, fijo arriba, lo que se usa mientras suena: escuchar, tempo y el mástil -->
    <div class="hj-setup">
      <span class="hj-lbl">Subdivisión</span><div class="seg hj-subs" role="group" aria-label="Subdivisión">${SUBS.map(([v, t, g]) => `<button data-hj-sub="${v}" aria-pressed="${v === c.sub}" title="${t}"><b>${g}</b><span>${t}</span></button>`).join('')}</div>
      <div class="hj-opts">
        <label class="hj-loop"><input type="checkbox" data-hj-loop ${c.loop ? 'checked' : ''}> Repetir</label>
        <label class="hj-loop" title="El mástil y los controles quedan a la vista mientras bajás por la tablatura"><input type="checkbox" data-hj-pin ${c.pin ? 'checked' : ''}> Mástil fijo</label>
        <button class="hj-fold" data-hj-fold aria-expanded="${c.neck}">${FOLD}<span>${foldLabel(c.neck)}</span></button>
      </div>
    </div>
    <div class="hj-panel${c.pin ? '' : ' is-free'}${c.neck ? '' : ' no-neck'}">
      <div class="hj-ctl">
        <button class="primary" data-hj-play aria-pressed="false">${ICON.play}<span>Escuchar</span></button>
        <div class="hj-bpm" role="group" aria-label="Tempo"><button class="ib sm" data-hj-bpm="-5" aria-label="Más lento">−</button><output data-hj-bpmv>${c.bpm}</output><small>bpm</small><button class="ib sm" data-hj-bpm="5" aria-label="Más rápido">+</button></div>
        ${neckButton}
      </div>
      <div class="hj-boards"><div class="hj-neck"></div></div>
    </div>
    <div class="hj-pane" data-pane="tab">
      ${h.sub && !full ? `<p class="hj-sub">${esc(h.sub)}</p>` : ''}
      <div class="hj-rows">${rows.map((r, k) => tabRow(r, k, m.title)).join('')}</div>
      <p class="hj-foot">${h.pos ? `${POS_NAME[h.pos]} en Do / La menor, como en la hoja del autor: cada posición sube de la 6ta a la 1ra cuerda y vuelve.` : 'Transcripción de la hoja del autor: cada nota en su cuerda y su traste, en el mismo orden.'} El ritmo es parejo, en la subdivisión elegida. Tocá un número para empezar desde ahí.</p>
    </div>
    ${orig.length ? `<div class="hj-pane hj-orig" data-pane="orig" hidden>${orig.map((src, i) => `<img src="${esc(src)}" alt="${esc(m.title)}${orig.length > 1 ? `, página ${i + 1}` : ''}" loading="lazy">`).join('')}
      <a class="hj-pdf" href="${esc(m.file)}" target="_blank" rel="noopener">${icon('pdf')}<span>Abrir el archivo original</span></a></div>` : ''}`;
  cur = { box, m, h, rows, segs, ctx, timer: null, srcs: [], vis: [], r: 0, full };
  box.querySelector('.hj-row')?.classList.add('cur');
  syncNeckVisibility();
  drawNeck(0, null);
  box.onclick = onClick;
  box.querySelector('[data-hj-loop]').onchange = (e) => save({ loop: e.target.checked });
  box.querySelector('[data-hj-pin]').onchange = (e) => { save({ pin: e.target.checked }); box.querySelector('.hj-panel').classList.toggle('is-free', !e.target.checked); };
}

function pauseSheet() {
  if (!cur) return;
  clearInterval(cur.timer);
  cur.timer = null;
  cur.srcs.forEach((s) => { try { s.stop(); } catch {} });
  cur.srcs = [];
  cur.vis.forEach(clearTimeout);
  cur.vis = [];
  syncPlay(cur.box, false);
}
function closeSheet() {
  if (!cur) return;
  pauseSheet();
  cur.neck?.destroy();
  cur = null;
}
export function stopHoja() {
  if (!cur) return;
  pauseSheet();
  highlight(null);
  cur.neck?.set({ active: [] });
  // Las secciones también pausan una hoja sin cerrarla al escuchar otro ejemplo.
  const sheet = cur;
  queueMicrotask(() => {
    if (cur !== sheet) return;
    if (!document.body.contains(sheet.box) || sheet.box.closest('[hidden]')) closeSheet();
    else drawNeck(sheet.r, null);
  });
}

// ---------------------------------------------------------------- lista de hojas (en una sección o un ejercicio)
export function sheetsHtml(mats) {
  const items = mats.filter((m) => hojaOf(m));
  if (!items.length) return '';
  const groups = [...new Set(items.map((m) => m.group))];
  const one = groups.length === 1 ? groups[0] : '';
  return `<section class="sheets">
    <h4 class="sh-h"><span>Hojas del programa</span>${one ? `<small>${esc(one)}</small>` : ''}</h4>
    <ol class="sh-list">${items.map((m) => `<li class="sh-item" data-mat="${esc(m.id)}">
      <div class="sh-head">
        <button class="sh-play" data-t="${esc(m.title)}" aria-label="Escuchar: ${esc(m.title)}" title="Escuchar">${ICON.play}</button>
        <button class="sh-row" aria-expanded="false"><span class="sh-t">${esc(m.title)}${one ? '' : `<small>${esc(m.group)}</small>`}</span><span class="sh-open"><span class="sh-open-l">Ver tablatura</span><span class="sh-open-s">Ver</span>${CHEV_DOWN}</span></button>
      </div>
      <div class="sh-body" hidden></div>
    </li>`).join('')}</ol>
  </section>`;
}
// Abre la hoja tocada en el lugar (una sola abierta a la vez)
export function bindSheets(el) {
  el.addEventListener('click', (e) => {
    const play = e.target.closest('.sh-play');
    const row = play ? play.closest('.sh-item').querySelector('.sh-row') : e.target.closest('.sh-row');
    if (!row || !el.contains(row)) return;
    const item = row.closest('.sh-item');
    const open = row.getAttribute('aria-expanded') === 'true';
    // el play de una hoja ya abierta solo arranca o para
    if (play && open && cur?.box === item.querySelector('.sh-body')) { if (cur.timer) stopHoja(); else start(cur.r, null); return; }
    closeSheet();
    el.querySelectorAll('.sh-row[aria-expanded="true"]').forEach((r) => {
      r.setAttribute('aria-expanded', 'false');
      r.querySelector('.sh-open-l').textContent = 'Ver tablatura';
      r.querySelector('.sh-open-s').textContent = 'Ver';
      const b = r.closest('.sh-item').querySelector('.sh-body');
      b.hidden = true;
      b.innerHTML = '';
    });
    if (open && !play) return;
    const body = item.querySelector('.sh-body');
    row.setAttribute('aria-expanded', 'true');
    row.querySelector('.sh-open-l').textContent = 'Cerrar';
    row.querySelector('.sh-open-s').textContent = 'Cerrar';
    body.hidden = false;
    mount(body, findMat(item.dataset.mat));
    if (play) start(0, null);
    const top = item.getBoundingClientRect().top;
    if (top < 70 || top > innerHeight * 0.6) item.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
  });
}

// ---------------------------------------------------------------- pantalla de una hoja (enlace directo)
export function renderHoja(root, ref) {
  closeSheet();
  const m = findMat(decodeURIComponent(ref));
  const h = hojaOf(m);
  if (!m || !h) { root.innerHTML = `<div class="t-wrap narrow"><p class="hint-s">No encontré esa hoja.</p><a href="#/capitulos">Volver a Pilares</a></div>`; return; }
  const back = prevHash && !prevHash.includes('/hoja/') ? prevHash : `#/capitulos/${m.cap}`;
  const kicker = [/^p\d$/.test(m.cap) ? `Pilar ${m.cap.slice(1)}` : '', m.group].filter(Boolean).join(' · ');
  root.innerHTML = `<div class="t-wrap hoja">
    <header class="t-head"><a class="ib" href="${esc(back)}" aria-label="Volver">${ICON.back}</a>
      <div class="t-title"><h1><small class="cap-kicker">${esc(kicker)}</small>${esc(m.title)}</h1>${h.sub ? `<p class="hj-sub">${esc(h.sub)}</p>` : ''}</div></header>
    <div class="hj-box"></div>
  </div>`;
  mount(root.querySelector('.hj-box'), m, { full: true });
}

// ---------------------------------------------------------------- mástil, resaltado y reproducción
function syncNeckVisibility() {
  const { box } = cur;
  const hide = box.querySelector('.hj-panel').classList.contains('no-neck') || box.querySelector('[data-pane="tab"]').hidden;
  box.querySelector('.hj-boards').hidden = hide;
  box.querySelector('[data-neck3d]').hidden = hide;
  if (!hide) cur.neck?.refresh();
}
function pickOnNeck(i) {
  const p = cur?.points?.[i];
  if (!p) return;
  pauseSheet();
  audio.pluck(OPEN_MIDI[p.s] + p.f);
  const row = cur.rows[cur.r];
  const match = row.notes.find(n => (row.pos || n.seg === cur.segment) && n.e.notes.some(x => x.s === p.s && x.f === p.f));
  highlight(match ? cur.r : null, match?.i);
  drawNeck(cur.r, { seg: cur.segment, e: { notes: [p] } });
}
function setSheetPoints(box, marks, figure) {
  if (figure === cur.figure) return;
  cur.figure = figure;
  cur.points = marks.map(({ s, f, label, color, shape }) => {
    const name = noteName(PREF[pcOf(s, f)], prefs.notation);
    const role = color === F.COL.maj || color === F.COL.min ? 'root' : color ? 'color' : 'normal';
    return { s, f, name, label: label || String(f), role, color, shape };
  });
  if (cur.neck) cur.neck.set({ points: cur.points });
  else cur.neck = attachNeck({
    button: cur.box.querySelector('[data-neck3d]'), flat: box,
    scope: 'sheets', points: cur.points, compact: true, onPick: pickOnNeck,
  });
}
// Mástil del renglón r con la nota que suena resaltada (n = evento o null)
function drawNeck(r, n) {
  if (!cur) return;
  const row = cur.rows[r];
  const box = cur.box.querySelector('.hj-neck');
  if (!row || !box) return;
  const hot = new Set((n?.e.notes || []).filter((x) => x.f !== null).map((x) => `${x.s}-${x.f}`));
  // solo la figura que suena (el tramo de la nota, o el primero del renglón); la nota que suena lleva un recuadro
  // rojo y conserva su marca (tónica en círculo o cuadrado, dedo, intervalo del arpegio)
  cur.segment = (n || row.notes[0])?.seg;
  const seg = row.pos ? null : cur.segs[cur.segment];
  if (!row.pos && !seg) { box.innerHTML = ''; return; }
  const notes = row.pos ? F.posMarks(...row.pos) : [...seg.notes.values()].map(({ s, f }) => markOf(s, f, seg.fig, cur.ctx));
  setSheetPoints(box, notes, row.pos ? row : seg);
  const active = [];
  const marks = notes.map((mk, i) => {
    if (!hot.has(`${mk.s}-${mk.f}`)) return mk;
    active.push(i);
    // Sin figura, la nota que suena además se pinta para distinguirla de las otras.
    return row.pos || seg.fig ? { ...mk, hot: true } : { s: mk.s, f: mk.f, color: ON, label: String(mk.f), hot: true };
  });
  cur.neck.set({ active });
  const fs = marks.map((x) => x.f);
  const lo = Math.min(...fs), hi = Math.max(...fs);
  const from = lo === 0 ? 0 : Math.max(0, lo - 1);
  box.innerHTML = V.fretboard(marks, { names: stringNames(), label: seg?.label || row.h || cur.m.title, from, to: Math.max(hi, from + 4) });
}
function highlight(r, i) {
  cur.box.querySelectorAll('.hj-rows .tb-n.on').forEach((t) => t.classList.remove('on'));
  if (r == null) return;
  const on = [...cur.box.querySelectorAll(`.hj-row[data-r="${r}"] .tb-n[data-i="${i}"]`)];
  on.forEach((t) => t.classList.add('on'));
  // en pantallas angostas la tablatura se desliza: sigue a la nota que suena
  const tab = on[0]?.closest('.hj-tab');
  if (tab && tab.scrollWidth > tab.clientWidth) {
    const x = on[0].getBoundingClientRect().left - tab.getBoundingClientRect().left;
    if (x < 24 || x > tab.clientWidth - 40) tab.scrollLeft += x - tab.clientWidth / 3;
  }
}
function setRow(r, scroll) {
  if (cur.r === r) return;
  cur.r = r;
  cur.box.querySelectorAll('.hj-row.cur').forEach((x) => x.classList.remove('cur'));
  const el = cur.box.querySelector(`.hj-row[data-r="${r}"]`);
  el?.classList.add('cur');
  if (scroll && el && !el.closest('[hidden]')) {
    const panel = cur.box.querySelector('.hj-panel');
    const top = el.getBoundingClientRect().top;
    // con el mástil fijo, el renglón queda justo debajo del panel; si no, debajo de la barra de arriba
    const minTop = panel && !panel.classList.contains('is-free') ? panel.getBoundingClientRect().bottom + 8 : 130;
    if (top < minTop || el.getBoundingClientRect().bottom > innerHeight - 8) window.scrollBy({ top: top - minTop, behavior: calm() ? 'auto' : 'smooth' });
  }
}

// Reproducción desde el renglón r0, evento i0 (programa con anticipación para que el tempo no se corra)
function start(r0 = 0, i0 = null) {
  pauseSheet();
  audio.preload();
  const seq = [];
  cur.rows.forEach((row, r) => {
    if (r < r0) return;
    row.notes.forEach((n) => { if (r > r0 || i0 == null || n.i >= i0) seq.push({ r, ...n, midis: n.e.notes.filter((x) => x.f !== null).map((x) => OPEN_MIDI[x.s] + (x.to ?? x.f)) }); });
  });
  if (!seq.length) return;
  const ctx = audio.getCtx();
  const c = cfg();
  const step = 60 / c.bpm / c.sub;
  let k = 0;
  let t = ctx.currentTime + 0.12;
  syncPlay(cur.box, true);
  const me = cur;
  cur.timer = setInterval(() => {
    while (t < ctx.currentTime + 0.15) {
      if (k >= seq.length) {
        if (!cfg().loop) {
          const endAt = t;
          clearInterval(me.timer);
          me.timer = null;
          me.vis.push(setTimeout(() => { highlight(null); syncPlay(me.box, false); drawNeck(me.r, null); }, Math.max(0, (endAt - ctx.currentTime) * 1000 + 300)));
          return;
        }
        k = 0;
        t += step * 2; // respiro al repetir
      }
      const n = seq[k];
      if (n.midis.length) me.srcs.push(...audio.chordAt(n.midis, t, step * 1.6, 0.012, n.midis.length > 1 ? 0.5 : 0.85));
      me.vis.push(setTimeout(() => { setRow(n.r, true); highlight(n.r, n.i); drawNeck(n.r, n); }, Math.max(0, (t - ctx.currentTime) * 1000)));
      k++;
      t += step;
    }
    if (me.srcs.length > 96) me.srcs = me.srcs.slice(-48);
    if (me.vis.length > 200) me.vis = me.vis.slice(-100);
  }, 25);
}

function onClick(e) {
  if (!cur || cur.box !== e.currentTarget) return;
  const box = cur.box;
  const b = e.target.closest('button');
  e.stopPropagation(); // los controles de la hoja no son de la página que la contiene
  if (b?.dataset.hjPlay !== undefined) { if (cur.timer) stopHoja(); else start(cur.r, null); return; }
  if (b?.dataset.hjBpm) {
    const bpm = Math.max(30, Math.min(240, cfg().bpm + Number(b.dataset.hjBpm)));
    save({ bpm });
    box.querySelector('[data-hj-bpmv]').textContent = bpm;
    if (cur.timer) start(cur.r, null);
    return;
  }
  if (b?.dataset.hjSub) {
    save({ sub: Number(b.dataset.hjSub) });
    box.querySelectorAll('[data-hj-sub]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    if (cur.timer) start(cur.r, null);
    return;
  }
  // plegar o desplegar el mástil del panel (queda la línea con la nota que suena)
  if (b?.dataset.hjFold !== undefined) {
    const open = b.getAttribute('aria-expanded') !== 'true';
    save({ neck: open });
    b.setAttribute('aria-expanded', String(open));
    b.querySelector('span').textContent = foldLabel(open);
    box.querySelector('.hj-panel').classList.toggle('no-neck', !open);
    syncNeckVisibility();
    return;
  }
  if (b?.dataset.hjView) {
    const v = b.dataset.hjView;
    box.querySelectorAll('[data-hj-view]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    box.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== v; });
    syncNeckVisibility();
    return;
  }
  // un número de la tablatura: suena y la reproducción sigue desde ahí
  const num = e.target.closest('.tb-n');
  const row = e.target.closest('.hj-row');
  if (row) {
    const r = Number(row.dataset.r);
    const i = num?.dataset.i != null ? Number(num.dataset.i) : null;
    setRow(r, false);
    if (i != null) start(r, i);
    else { highlight(null); drawNeck(r, null); }
  }
}

// Espacio: escuchar / parar (en la pantalla de la hoja, o con el foco dentro de una hoja abierta)
window.addEventListener('keydown', (e) => {
  if (!cur || !document.body.contains(cur.box) || cur.box.closest('[hidden]')) return;
  if (e.target.closest?.('[data-neck3d],.neck-scene')) return;
  if (!cur.full && !cur.box.contains(document.activeElement) && !cur.box.parentElement.contains(document.activeElement)) return;
  if (e.key !== ' ' || e.metaKey || e.ctrlKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.target.tagName === 'BUTTON' && !cur.box.parentElement.contains(e.target)) return;
  e.preventDefault();
  e.stopPropagation();
  cur.box.querySelector('[data-hj-play]')?.click();
}, true);
