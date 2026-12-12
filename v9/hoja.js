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
const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';
const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14M19 5 9 12l10 7z"/></svg>';
const LOOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m16 2 4 4-4 4M4 12v-2a4 4 0 0 1 4-4h12M8 22l-4-4 4-4m12-2v2a4 4 0 0 1-4 4H4"/></svg>';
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
  let svg = tabSvg(r.ev, { title: esc(title) });
  const [, w, hh] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
  // sin indicaciones arriba ni subdivisiones abajo: se recorta el aire que tabSvg les reserva
  // (sin nada arriba de la 1ra cuerda se recorta más, así el título del renglón queda pegado a la tablatura)
  const cut = svg.includes('tb-ann') ? 0 : svg.includes('tb-mark') || svg.includes('tb-bend') ? 18 : 32;
  svg = svg.replace(`viewBox="0 0 ${w} ${hh}"`, `viewBox="0 ${cut} ${w} ${hh - cut - 14}"`).replace(`height="${hh}"`, `height="${hh - cut - 14}"`);
  // La columna entera se puede tocar, incluso si la nota es un acorde.
  const columns = new Map();
  for (const [, x, i] of svg.matchAll(/<text x="(\d+)" [^>]*class="tb-n" data-i="(\d+)"/g)) {
    columns.set(i, `<rect x="${x - 14}" y="36" width="28" height="82" rx="3" class="hj-hit" data-i="${i}"/>`);
  }
  svg = svg.replace('<line ', () => [...columns.values()].join('') + '<line ');
  return `<section class="hj-row" data-r="${k}">
    ${r.page ? `<p class="hj-page">Página ${r.page}</p>` : ''}${r.h ? `<h3>${esc(r.h)}</h3>` : ''}
    <div class="hj-tab" style="--w:${w}px">${svg}</div></section>`;
}
// Un mismo control en la hoja y en la fila de la lista.
function syncPlay(box, on) {
  const btn = box.querySelector('[data-hj-play]');
  if (!btn) return;
  const name = on ? 'Pausar' : cur.resume ? 'Seguir' : 'Escuchar';
  const glyph = on ? PAUSE : ICON.play;
  btn.innerHTML = `${glyph}<span>${name}</span>`;
  btn.setAttribute('aria-label', name);
  btn.title = `${name} (espacio)`;
  box.classList.toggle('is-playing', on);
  const sp = box.closest('.sh-item')?.querySelector('.sh-play');
  if (sp) {
    sp.innerHTML = glyph;
    sp.classList.toggle('on', on);
    sp.title = name;
    sp.setAttribute('aria-label', `${name}: ${sp.dataset.t}`);
  }
}

// El reproductor de una hoja dentro de box
function mount(box, m, { full = false } = {}) {
  closeSheet();
  const h = hojaOf(m);
  const { rows, segs, ctx } = rowsOf(h, m);
  const c = cfg();
  const orig = originals(m, h);
  const seq = rows.flatMap((row, r) => row.notes.map(n => {
    n.r = r;
    n.midis = n.e.notes.filter(x => x.f !== null).map(x => OPEN_MIDI[x.s] + (x.to ?? x.f));
    return n;
  }));
  seq.forEach((n, index) => { n.index = index; });
  box.innerHTML = `${orig.length ? `<div class="hj-views" role="group" aria-label="Ver la hoja"><button data-hj-view="tab" aria-pressed="true">Tablatura que suena</button><button data-hj-view="orig" aria-pressed="false">Hoja original</button></div>` : ''}
    <!-- ajustes (se van al bajar) y, fijo arriba, lo que se usa mientras suena: escuchar, tempo y el mástil -->
    <div class="hj-setup">
      <span class="hj-lbl">Subdivisión</span><div class="seg hj-subs" role="group" aria-label="Subdivisión">${SUBS.map(([v, t, g]) => `<button data-hj-sub="${v}" aria-pressed="${v === c.sub}" title="${t}" aria-label="${t}"><b aria-hidden="true">${g}</b><span>${t}</span></button>`).join('')}</div>
      <div class="hj-opts">
        <label class="hj-loop" title="El mástil y los controles quedan a la vista mientras bajás por la tablatura"><input type="checkbox" data-hj-pin ${c.pin ? 'checked' : ''}> Mástil fijo</label>
        <button class="hj-fold" data-hj-fold aria-expanded="${c.neck}">${FOLD}<span>${foldLabel(c.neck)}</span></button>
      </div>
    </div>
    <div class="hj-panel${c.pin ? '' : ' is-free'}${c.neck ? '' : ' no-neck'}">
      <div class="hj-ctl">
        <button class="primary" data-hj-play aria-label="Escuchar" title="Escuchar (espacio)">${ICON.play}<span>Escuchar</span></button>
        <div class="hj-bpm" role="group" aria-label="Tempo">
          <button class="ib sm" data-hj-bpm="-5" aria-label="Bajar 5 bpm">−</button>
          <input data-hj-bpmv type="number" min="30" max="240" value="${c.bpm}" inputmode="numeric" aria-label="Tempo en pulsos por minuto">
          <small>bpm</small>
          <button class="ib sm" data-hj-bpm="5" aria-label="Subir 5 bpm">+</button>
        </div>
        <button class="hj-ab" data-hj-ab aria-label="Repetir un pasaje" title="Repetir un pasaje" aria-pressed="false">${LOOP}A–B</button>
        ${neckButton}
      </div>
      <div class="hj-track">
        <button data-hj-home aria-label="Volver al inicio" title="Volver al inicio">${BACK}</button>
        <span class="hj-count"></span>
        <input data-hj-seek aria-label="Posición en la tablatura" title="Mové la barra para probar cada nota" type="range" min="1" max="${seq.length}" value="1">
        <span class="hj-note"></span>
        <span class="hj-tip" role="status" hidden></span>
        <button class="hj-repeat" data-hj-loop aria-pressed="${c.loop}" title="Repetir la tablatura"><b aria-hidden="true">∞</b> Bucle</button>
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
  const seek = box.querySelector('[data-hj-seek]');
  const bpm = box.querySelector('[data-hj-bpmv]');
  cur = {
    box, m, h, rows, segs, ctx, seq, seek, timer: null, srcs: new Set(), vis: new Set(), r: 0, full,
    index: 0, resume: 0, range: null, loop: c.loop, selecting: false, from: null, dragging: false,
    count: box.querySelector('.hj-count'), note: box.querySelector('.hj-note'),
    elements: [...box.querySelectorAll('.hj-row')],
  };
  // Las barras de compás no cuentan como eventos. Un acorde ocupa una sola posición.
  cur.elements.forEach((el, r) => {
    const byEvent = new Map(rows[r].notes.map(n => [n.i, n]));
    el.querySelectorAll('.hj-hit, .tb-n').forEach(target => {
      const n = byEvent.get(Number(target.dataset.i));
      if (target.classList.contains('hj-hit')) n.column = target;
      else (n.glyphs ||= []).push(target);
    });
  });
  cur.elements[0]?.classList.add('cur');
  syncNeckVisibility();
  drawNeck(0, null);
  updatePosition(0);
  box.onclick = onClick;
  bpm.onfocus = () => bpm.select();
  bpm.onchange = () => setTempo(Number(bpm.value) || cfg().bpm);
  bpm.onkeydown = e => {
    if (e.key === 'Enter') bpm.blur();
    if (e.key === 'Escape') { bpm.value = cfg().bpm; bpm.blur(); }
  };
  seek.oninput = () => {
    cur.dragging ||= !!cur.timer;
    preview(Number(seek.value) - 1);
  };
  seek.onchange = () => {
    if (cur.dragging) start(cur.index);
    cur.dragging = false;
  };
  box.querySelector('[data-hj-pin]').onchange = (e) => { save({ pin: e.target.checked }); box.querySelector('.hj-panel').classList.toggle('is-free', !e.target.checked); };
}

function soundAt(midis, time, duration) {
  const { srcs } = cur;
  const sources = midis.length ? audio.chordAt(midis, time, duration, .012, midis.length > 1 ? .5 : .85) : [];
  sources.forEach(src => {
    srcs.add(src);
    src.onended = () => srcs.delete(src);
  });
  return sources;
}
function pauseSheet() {
  if (!cur) return;
  clearInterval(cur.timer);
  cur.timer = null;
  cur.srcs.forEach((s) => { try { s.stop(); } catch {} });
  cur.srcs.clear();
  cur.vis.forEach(clearTimeout);
  cur.vis.clear();
  cur.cancelRepeat = null;
  syncPlay(cur.box, false);
}
function closeSheet() {
  if (!cur) return;
  pauseSheet();
  cur.box.onclick = null;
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
    else if (!sheet.timer) drawNeck(sheet.r, null);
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
    if (play && open && cur?.box === item.querySelector('.sh-body')) { togglePlayback(); return; }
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
    if (play) start(0);
    const top = item.getBoundingClientRect().top;
    if (top < 70 || top > window.innerHeight * 0.6) item.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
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
  box.querySelector('[data-hj-fold]').hidden = box.querySelector('[data-pane="tab"]').hidden;
  if (!hide) cur.neck?.refresh();
}
function describe(p) {
  if (p.f == null) return 'Cuerda apagada';
  const name = noteName(PREF[pcOf(p.s, p.f)], prefs.notation);
  return `${name} · ${p.s}ª ${p.f === 0 ? 'al aire' : 'traste ' + p.f}`;
}
function pickOnNeck(i) {
  const p = cur?.points?.[i];
  if (!p) return;
  const row = cur.rows[cur.r];
  const matches = row.notes.filter(n => (row.pos || n.seg === cur.segment) && n.e.notes.some(x => x.s === p.s && x.f === p.f));
  const match = matches.find(n => n.index >= cur.index) || matches[0];
  if (match && cur.selecting) return selectEdge(match.index);
  if (match && !inRange(match.index)) clearRange();
  if (match) cur.resume = match.index;
  pauseSheet();
  soundAt([OPEN_MIDI[p.s] + p.f], audio.getCtx().currentTime + .01, .4);
  if (match) updatePosition(match.index);
  cur.note.textContent = describe(p);
  highlight(match);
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
// El gráfico de una posición se dibuja una sola vez. Las zonas para tocar
// quedan encima de los puntos originales, sin cambiar sus formas ni etiquetas.
function focusFret(i) {
  cur.targets.forEach((target, k) => target.setAttribute('tabindex', i === k ? 0 : -1));
}
function moveFret(i, key) {
  const { s, f } = cur.points[i];
  const dx = (key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0) * (store.get('neck.left', false) ? -1 : 1);
  const dy = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
  let selected = i, distance = Infinity;
  cur.points.forEach((p, j) => {
    const along = dx ? (p.f - f) * dx : (p.s - s) * dy;
    const across = Math.abs(dx ? p.s - s : p.f - f);
    if (along > 0 && along + across * 3 < distance) {
      distance = along + across * 3;
      selected = j;
    }
  });
  focusFret(selected);
  cur.targets[selected].focus();
}
function flatTargets(box) {
  const svg = box.querySelector('svg');
  svg.setAttribute('role', 'group');
  svg.setAttribute('aria-description', 'Recorré las posiciones con las flechas. Enter para tocar.');
  const width = Number(svg.getAttribute('viewBox')?.split(' ')[2]);
  box.style.setProperty('--neck-min', `${Math.floor(width * .83)}px`);
  box.classList.toggle('mirror', !!store.get('neck.left', false));
  const marks = svg.querySelectorAll('circle[r="11.5"],circle[r="12.5"],rect[width="23"]');
  return [...marks].map((mark, i) => {
    const p = cur.points[i];
    const x = mark.hasAttribute('cx') ? Number(mark.getAttribute('cx')) : Number(mark.getAttribute('x')) + 11.5;
    const y = mark.hasAttribute('cy') ? Number(mark.getAttribute('cy')) : Number(mark.getAttribute('y')) + 11.5;
    const target = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    const attrs = {
      x: x - 17, y: y - 14, width: 34, height: 28, rx: 6,
      class: 'hj-fret', 'data-pick': i, role: 'button', tabindex: i === 0 ? 0 : -1, 'aria-label': describe(p),
    };
    Object.entries(attrs).forEach(([k, v]) => target.setAttribute(k, v));
    svg.append(target);
    if (!cur.figure.pos && !cur.figure.fig) {
      const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('x', x);
      label.setAttribute('y', y + 4);
      label.setAttribute('class', 'hj-fret-label');
      label.setAttribute('aria-hidden', 'true');
      label.textContent = p.f;
      svg.append(label);
    }
    return target;
  });
}
function drawNeck(r, n) {
  if (!cur) return;
  const row = cur.rows[r];
  const box = cur.box.querySelector('.hj-neck');
  if (!row || !box) return;
  cur.segment = (n || row.notes[0])?.seg;
  const seg = row.pos ? null : cur.segs[cur.segment];
  const figure = row.pos ? row : seg;
  if (!figure) return;
  if (figure !== cur.figure) {
    const marks = row.pos ? F.posMarks(...row.pos) : [...seg.notes.values()].map(({ s, f }) => markOf(s, f, seg.fig, cur.ctx));
    setSheetPoints(box, marks, figure);
    const fs = marks.map(x => x.f);
    const from = Math.max(0, Math.min(...fs) - 1);
    box.innerHTML = V.fretboard(marks, { names: stringNames(), label: seg?.label || row.h || cur.m.title, from, to: Math.max(...fs, from + 4) });
    cur.targets = flatTargets(box);
  }
  const hot = new Set((n?.e.notes || []).filter(x => x.f !== null).map(x => `${x.s}-${x.f}`));
  const active = [];
  cur.points.forEach((p, i) => {
    const on = hot.has(`${p.s}-${p.f}`);
    cur.targets[i].classList.toggle('fb-hot', on);
    if (on) active.push(i);
  });
  cur.neck.set({ active });
  const target = cur.targets[active[0]];
  if (!box.hidden && target && box.scrollWidth > box.clientWidth) {
    const x = target.getBoundingClientRect().left - box.getBoundingClientRect().left;
    if (x < 5 || x > box.clientWidth - 40) box.scrollLeft += x - box.clientWidth / 2;
  }
}
function highlight(n) {
  cur.lit?.glyphs.forEach(t => t.classList.remove('on'));
  cur.lit?.column.classList.remove('on');
  cur.lit = n;
  if (!n) return;
  n.glyphs.forEach(t => t.classList.add('on'));
  n.column.classList.add('on');
  const tab = n.column.closest('.hj-tab');
  if (tab && tab.scrollWidth > tab.clientWidth) {
    const x = n.column.getBoundingClientRect().left - tab.getBoundingClientRect().left;
    if (x < 0 || x > tab.clientWidth - 35) tab.scrollLeft += x - tab.clientWidth / 3;
  }
}
function setRow(r, scroll) {
  cur.elements[cur.r]?.classList.remove('cur');
  cur.r = r;
  const el = cur.elements[r];
  el?.classList.add('cur');
  if (scroll && el && !el.closest('[hidden]')) {
    const panel = cur.box.querySelector('.hj-panel');
    const { top, bottom } = el.getBoundingClientRect();
    const style = window.getComputedStyle?.(panel);
    const minTop = style?.position === 'sticky' ? (parseFloat(style.top) || 0) + panel.offsetHeight + 8 : 100;
    if (top < minTop || bottom > window.innerHeight - 8) window.scrollBy({ top: top - minTop, behavior: calm() ? 'auto' : 'smooth' });
  }
}
function inRange(index) {
  return !cur.range || index >= cur.range.a && index <= cur.range.b;
}
function updatePosition(index) {
  const { seek, seq, range } = cur;
  cur.index = index;
  const notes = seq[index].e.notes;
  const info = notes.length === 1 ? describe(notes[0]) : notes.map(x => x.f === null ? '×' : noteName(PREF[pcOf(x.s, x.f)], prefs.notation)).join(' · ');
  cur.note.textContent = info;
  cur.note.title = notes.map(describe).join(', ');
  cur.count.textContent = `${index + 1}/${seq.length}`;
  seek.value = index + 1;
  seek.setAttribute('aria-valuetext', `Nota ${index + 1} de ${seq.length}. ${cur.note.title}`);
  const lo = range?.a ?? 0, hi = range?.b ?? seq.length - 1;
  seek.style.setProperty('--at', `${100 * (index - lo) / Math.max(1, hi - lo)}%`);
}
function display(index, follow) {
  const n = cur.seq[index];
  if (follow || n.r !== cur.r) setRow(n.r, true);
  updatePosition(index);
  highlight(n);
  drawNeck(n.r, n);
}
function rangeUI() {
  const { box, range, selecting, from, seek, seq } = cur;
  const btn = box.querySelector('[data-hj-ab]');
  const tip = box.querySelector('.hj-tip');
  const repeat = box.querySelector('[data-hj-loop]');
  btn.setAttribute('aria-pressed', String(selecting || !!range));
  btn.title = selecting ? 'Cancelar selección' : range ? `Quitar pasaje ${range.a + 1}–${range.b + 1}` : 'Repetir un pasaje';
  btn.setAttribute('aria-label', btn.title);
  seek.title = selecting ? 'Elegí una nota con las flechas y confirmá con Enter' : 'Mové la barra para probar cada nota';
  tip.hidden = !selecting;
  tip.textContent = selecting ? (from == null ? 'Tocá el inicio' : 'Tocá el final') : '';
  cur.note.hidden = selecting;
  repeat.setAttribute('aria-pressed', String(cur.loop));
  repeat.title = `${cur.loop ? 'Dejar de repetir' : 'Repetir'} ${range ? 'el pasaje' : 'la tablatura'}`;
  seek.min = (range?.a ?? 0) + 1;
  seek.max = range ? range.b + 1 : seq.length;
  seek.disabled = !!range && range.a === range.b;
  updatePosition(cur.index);
}
function clearRange() {
  if (!cur.range && !cur.selecting) return;
  cur.box.querySelectorAll('.hj-hit.edge,.hj-hit.passage').forEach(t => t.classList.remove('edge', 'passage'));
  cur.cancelRepeat?.();
  cur.loop = cfg().loop;
  cur.from = cur.range = null;
  cur.selecting = false;
  rangeUI();
}
function selectEdge(index) {
  const { from, seq } = cur;
  seq[index].column.classList.add('edge');
  if (from == null) {
    cur.from = index;
    preview(index);
    rangeUI();
    return;
  }
  const a = Math.min(from, index), b = Math.max(from, index);
  cur.selecting = false;
  cur.range = { a, b };
  cur.loop = true;
  for (let i = a; i <= b; i++) seq[i].column.classList.add('passage');
  cur.index = a;
  rangeUI();
  start(a);
}
function preview(index, sound = true) {
  if (!cur.seq[index] || !inRange(index)) return;
  cur.resume = index;
  pauseSheet();
  display(index, true);
  const { midis } = cur.seq[index];
  if (sound) soundAt(midis, audio.getCtx().currentTime + .01, .4);
}
function setTempo(value) {
  const bpm = Math.max(30, Math.min(240, Math.round(value)));
  save({ bpm });
  cur.box.querySelector('[data-hj-bpmv]').value = bpm;
}
function togglePlayback() {
  if (cur.timer) pauseSheet();
  else {
    if (cur.selecting) clearRange();
    start(cur.resume);
  }
}

// El reloj de audio adelanta la programación. El cursor y el punto de
// reanudación avanzan recién cuando llega el instante de escuchar la nota.
function start(index) {
  pauseSheet();
  const me = cur;
  const { seq, vis } = me;
  if (!seq.length) return;
  audio.preload();
  const ctx = audio.getCtx();
  let next = inRange(index) && seq[index] ? index : me.range?.a ?? 0;
  me.resume = next;
  let time = ctx.currentTime + .055;
  let first = true;
  syncPlay(me.box, true);
  function schedule() {
    const now = ctx.currentTime;
    // Al volver de una pestaña suspendida, evitar una ráfaga de notas atrasadas.
    if (time < now - .08) time = now + .02;
    while (time < now + .09 && !me.cancelRepeat) {
      const begin = me.range?.a ?? 0, end = me.range?.b ?? seq.length - 1;
      if (next > end) {
        if (me.loop) {
          // No dejar armada otra vuelta si se apaga el bucle justo en el último pulso.
          if (time > now + .04) return;
          next = begin;
        } else {
          if (now >= time) {
            clearInterval(me.timer);
            me.timer = null;
            me.resume = begin;
            syncPlay(me.box, false);
          }
          return;
        }
      }
      const { bpm, sub } = cfg();
      const step = 60 / bpm / sub;
      const n = seq[next];
      const at = time;
      const sources = soundAt(n.midis, at, step * 1.6);
      const id = setTimeout(() => {
        vis.delete(id);
        if (me !== cur || !me.timer) return;
        if (n.index === begin) me.cancelRepeat = null;
        const last = me.range?.b ?? seq.length - 1;
        me.resume = n.index < last ? n.index + 1 : me.range?.a ?? 0;
        display(n.index, first);
        first = false;
      }, Math.max(0, (time - ctx.currentTime) * 1000));
      vis.add(id);
      if (n.index === begin && !first) {
        me.cancelRepeat = () => {
          clearTimeout(id);
          vis.delete(id);
          sources.forEach(s => s.stop());
          time = at;
          next = end + 1;
          me.cancelRepeat = null;
        };
      }
      next++;
      time += step;
    }
  }
  me.timer = setInterval(schedule, 20);
  schedule();
}

function onClick(e) {
  if (!cur || cur.box !== e.currentTarget) return;
  const box = cur.box;
  const b = e.target.closest('button');
  e.stopPropagation();
  if (b?.hasAttribute('data-hj-play')) return togglePlayback();
  if (b?.hasAttribute('data-hj-loop')) {
    if (cur.loop) cur.cancelRepeat?.();
    cur.loop = !cur.loop;
    if (!cur.range) save({ loop: cur.loop });
    rangeUI();
    return;
  }
  if (b?.hasAttribute('data-hj-ab')) {
    if (cur.range || cur.selecting) return clearRange();
    if (box.querySelector('[data-pane="tab"]').hidden) box.querySelector('[data-hj-view="tab"]').click();
    pauseSheet();
    cur.selecting = true;
    rangeUI();
    return;
  }
  if (b?.hasAttribute('data-hj-home')) {
    const home = cur.range?.a ?? 0;
    if (cur.timer) start(home);
    else preview(home, false);
    return;
  }
  if (b?.dataset.hjBpm) return setTempo(cfg().bpm + Number(b.dataset.hjBpm));
  if (b?.dataset.hjSub) {
    save({ sub: Number(b.dataset.hjSub) });
    box.querySelectorAll('[data-hj-sub]').forEach(x => x.setAttribute('aria-pressed', x === b));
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
    if (v === 'orig' && cur.selecting) clearRange();
    box.querySelectorAll('[data-hj-view]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    box.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== v; });
    syncNeckVisibility();
    return;
  }
  if (b?.dataset.view3 === 'left' || b?.hasAttribute('data-neck3d')) {
    box.querySelector('.hj-neck').classList.toggle('mirror', !!store.get('neck.left', false));
    return;
  }
  const fret = e.target.closest('.hj-fret');
  if (fret) {
    const i = Number(fret.dataset.pick);
    focusFret(i);
    return pickOnNeck(i);
  }
  const hit = e.target.closest('.tb-n,.hj-hit');
  const row = e.target.closest('.hj-row');
  if (!row) return;
  const notes = cur.rows[Number(row.dataset.r)].notes;
  const n = hit ? notes.find(n => n.i === Number(hit.dataset.i)) : notes[0];
  if (!n) return;
  if (cur.selecting) return selectEdge(n.index);
  if (!inRange(n.index)) clearRange();
  if (hit) start(n.index);
  else preview(n.index, false);
}

window.addEventListener('keydown', (e) => {
  if (!cur || !document.body.contains(cur.box) || cur.box.closest('[hidden]')) return;
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('dialog, [contenteditable], .neck-scene')) return;
  if (!cur.box.contains(e.target) && !(cur.full && e.target === document.body)) return;
  const fret = e.target.closest?.('.hj-fret');
  if (e.key === 'Escape' && cur.selecting) clearRange();
  else if (fret && e.key.startsWith('Arrow')) moveFret(Number(fret.dataset.pick), e.key);
  else if (fret && [' ', 'Enter'].includes(e.key)) pickOnNeck(Number(fret.dataset.pick));
  else if (e.key === 'Enter' && e.target === cur.seek && cur.selecting) selectEdge(cur.index);
  else if (e.key === ' ' && (e.target === cur.seek || !e.target.closest?.('a, button, input, select, textarea'))) {
    if (!e.repeat) togglePlayback();
  } else return;
  e.preventDefault();
  e.stopPropagation();
}, true);
