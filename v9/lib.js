// Biblioteca. La vista interactiva, el visor y la impresión comparten las figuras del programa.
import {
  SCALES, CHORDS, FAMILIES, ROOT_PCS, rootLabel, noteName, PREF, midiOf,
  diatonic, pentatonicsIn, transpose, ivSemis, intervalBetween,
} from './theory.js';
import { steps, clock, stack, roleLegend, roleOf, ROLE } from './viz.js';
import { sheetSvg, layoutLegend, boxOf } from './render.js';
import { sheetOpts } from './info-sheet.js';
import * as audio from './audio.js';
import { pieceSvg, pngBlob, save, printPiece, zipAll, slug } from './export.js';
import { $, store, prefs, onPrefs, toast, esc, setPref } from './ui.js';
import { unlockedInfo, prevGate } from './logros.js';
import * as Gt from './guitar.js';
import { icon } from './icons.js';
import * as motion from './motion.js';
import { attachNeck, neckButton } from './mastil.js';
let drawn = false;

const ZOOMS = [0.5, 0.6, 0.75, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2, 2.5];
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII'];
const SHORT = { mayor: 'Mayor', menor: 'Menor', dim: 'Dism.', aum: 'Aum.' };

const q = new URLSearchParams(location.search);
const state = {
  kind: q.get('k') === 'arpegio' ? 'arpegio' : 'escala',
  root: Math.min(11, Math.max(0, Math.trunc(Number(q.get('r'))) || 0)),
  type: q.get('t') || '',
  zoom: ZOOMS.includes(Number(q.get('z'))) ? Number(q.get('z')) : store.get('zoom', 1),
  focus: null,
  playPos: 0,
  bpm: store.get('bpm', 80),
  dir: store.get('dir', 'both'),
  loop: store.get('loop', false),
  info: false,
  sheet: q.has('z'),
};
// v8: solo las escalas y los arpegios que trabaja el programa Pilares
const PROGRAM_SCALES = ['jonico', 'dorico', 'frigio', 'lidio', 'mixolidio', 'eolico', 'locrio', 'penta-mayor', 'penta-menor', 'blues', 'blues-mayor', 'menor-armonica', 'frigio-dom'];
const PROGRAM_CHORDS = ['mayor', 'menor', '7', 'maj7', 'm7', 'm7b5', 'dim7'];
const SCALES_P = SCALES.filter((x) => PROGRAM_SCALES.includes(x.id));
const ARPS = CHORDS.filter((c) => PROGRAM_CHORDS.includes(c.id));
const all = () => (state.kind === 'escala' ? SCALES_P : ARPS);
if (!all().some((t) => t.id === state.type)) state.type = all()[0].id;
const cur = () => all().find((t) => t.id === state.type);
const groupOf = (t) => (state.kind === 'escala' ? t.fam : t.group);
// variantes = la familia (escalas) o el grupo (arpegios) del tipo actual
const types = () => all().filter((t) => groupOf(t) === groupOf(cur()));

let data = null;
let opts = null;
let mounted = false;

// ---------- dibujo ----------
function compute() {
  ({ data, opts } = sheetOpts(state.kind, state.root, state.type));
}
function render() {
  compute();
  if (state.playPos >= data.positions.length) state.playPos = 0;
  if (typeof state.focus === 'number' && state.focus >= data.positions.length) {
    state.focus = 0;
    updateFocusHash();
  }
  const paper = $('paper');
  paper.innerHTML = sheetSvg(opts);
  const svg = paper.querySelector('svg');
  document.fonts.ready.then(() => layoutLegend(svg));
  svg.setAttribute('role', 'group');
  svg.querySelectorAll('.pos, .neck').forEach((part) => {
    part.setAttribute('role', 'button');
    part.setAttribute('tabindex', '0');
    part.setAttribute('aria-label', part.dataset.i === 'neck' ? 'Ampliar mástil' : 'Ampliar posición ' + (+part.dataset.i + 1));
  });
  paper.classList.toggle('short', data.positions.length < 7);
  if (drawn) motion.swap(paper);
  drawn = true;
  markSelected();
  $('pickKind').textContent = state.kind === 'escala'
    ? [FAMILIES.find((f) => f.id === data.meta.fam).long, data.meta.alias].filter(Boolean).join(' · ')
    : `Arpegio · ${data.meta.group === 'Con 7ma' ? 'con 7ma' : data.meta.group.toLowerCase()} · ${data.meta.intervals.join(' ')}`;
  $('pickKind').title = $('pickKind').textContent;
  $('pickName').textContent = opts.display;
  if (document.body.dataset.sec === 'info') document.title = `${opts.display} – Guitarra`;
  renderPicker();
  renderVariants();
  renderInfo();
  renderPlayerPositions();
  renderStudio();
  if (state.focus !== null) renderFocus();
  applyZoom();
  syncUrl();
}
function applyZoom() {
  const base = Math.min(860, $('stage').clientWidth - (window.innerWidth < 760 ? 16 : 32));
  document.documentElement.style.setProperty('--paper-w', `${Math.round(base * state.zoom)}px`);
  $('zoomVal').textContent = `${Math.round(state.zoom * 100)}%`;
}
function syncUrl() {
  if (document.body.dataset.sec !== 'info') return;
  // En la versión descargable solo se puede modificar el fragmento de una URL file:.
  if (location.protocol === 'file:') {
    if (state.focus === null) history.replaceState({ library: true }, '', `#/info/${state.kind}/${state.root}/${state.type}`);
    return;
  }
  const u = new URL(location.href);
  u.searchParams.set('k', state.kind);
  u.searchParams.set('r', state.root);
  u.searchParams.set('t', state.type);
  if (state.sheet) u.searchParams.set('z', state.zoom); else u.searchParams.delete('z');
  history.replaceState(history.state, '', u);
}

// ---------- ficha (información básica) ----------
function scaleLink(id, pc, label) {
  return `<button class="lnk" data-go-k="escala" data-go-t="${id}" data-go-r="${pc}">${esc(label)}</button>`;
}
function chordLink(id, pc, label) {
  if (!ARPS.some((x) => x.id === id)) return esc(label);
  return `<button class="lnk" data-go-k="arpegio" data-go-t="${id}" data-go-r="${pc}">${esc(label)}</button>`;
}
const CHAR_COLOR = '#CE3468'; // nota característica en el reloj
function renderInfo() {
  const card = $('infoCard');
  card.hidden = !state.info;
  $('infoBtn').setAttribute('aria-pressed', state.info);
  $('infoBtn').classList.toggle('on', state.info);
  if (!state.info) return;
  const m = data.meta;
  const n = prefs.notation;
  const spelled = m.intervals.map((iv) => transpose(data.root, iv));
  const notes = spelled.map((x) => noteName(x, n));
  const rows = [];
  if (state.kind === 'escala') {
    const fam = FAMILIES.find((f) => f.id === m.fam);
    // nota característica: los intervalos de la fórmula que aparecen en su descripción ("#4", "b6 y 7")
    const charIvs = new Set((String(m.char || '').match(/(bb|b|#)?\d+/g) || []).filter((iv) => m.intervals.includes(iv)));
    const markOf = new Map(data.marks.map((mk) => [mk.pc, mk]));
    const pcOfIv = (iv) => (state.root + ivSemis(iv)) % 12;
    // si la característica ya está marcada con su color (blue note, nota mixolidia, alteración), no se repite
    [...charIvs].forEach((iv) => markOf.has(pcOfIv(iv)) && charIvs.delete(iv));
    const markIdx = new Set(m.intervals.map((iv, i) => (charIvs.has(iv) || markOf.has(pcOfIv(iv)) ? i : -1)).filter((i) => i > 0));
    const items = m.intervals.map((iv, i) => {
      const mk = markOf.get(pcOfIv(iv));
      return { k: ivSemis(iv), name: notes[i], iv, color: i === 0 ? ROLE[1] : mk ? mk.color : charIvs.has(iv) ? CHAR_COLOR : '#8a8a93' };
    });
    rows.push(`<div class="viz-row">
      <figure class="wide">${steps([...notes, notes[0]], m.intervals, { label: `Tonos y semitonos de ${opts.display}`, mark: markIdx })}<figcaption>Fórmula y distancias${charIvs.size ? ` · <span class="ic-char"><i></i>característica: <b>${esc([...charIvs].join(', '))}</b></span>` : ''}</figcaption></figure>
      <figure class="sm">${clock(items, { label: `Reloj cromático de ${opts.display}`, size: 200 })}<figcaption>Las 12 notas, con la tónica arriba</figcaption></figure>
    </div>`);
    if (data.marks.length) rows.push(`<p class="viz-legend">${data.marks.map((mk) => `<span><i style="background:${mk.color}"></i>${esc(mk.text)}${mk.root ? ' ' : ' · '}${noteName(data.spelled.get(mk.pc) || PREF[mk.pc], n)}</span>`).join('')}</p>`);
    if (m.intervals.length === 7) {
      const ds = diatonic(m.intervals, true);
      rows.push(`<div class="ic-row"><span>Acordes de la escala</span><div class="ds">${ds.map((d) => {
        const r = transpose(data.root, d.iv);
        const pc = (state.root + ivSemis(d.iv)) % 12;
        return `<span class="dch">${d.chord ? chordLink(d.chord.id, pc, noteName(r, n) + d.chord.sym) : '?'}<small>${esc(d.roman)}</small></span>`;
      }).join('')}</div></div>`);
    }
    if (m.intervals.length === 7) {
      const pents = pentatonicsIn(state.root, m.intervals);
      if (pents.length) rows.push(`<div class="ic-row"><span>Pentatónicas adentro</span><div class="ds">${pents.map((p) => `<span class="dch">${scaleLink('penta-mayor', p.majorPc, noteName(PREF[p.majorPc], n) + ' mayor')}<small>= ${scaleLink('penta-menor', p.minorPc, noteName(PREF[p.minorPc], n) + ' menor')}</small></span>`).join('')}</div></div>`);
    }
    rows.push(`<p class="ic-note">${esc(fam.info)}</p>`);
  } else {
    const gaps = spelled.slice(1).map((x, i) => intervalBetween(spelled[i], x).id);
    rows.push(`<div class="viz-row">
      <figure class="sm">${stack(m.intervals.map((iv, i) => ({ name: notes[i], iv })), gaps, { label: `${opts.display} apilado por terceras` })}<figcaption>Apilado por terceras</figcaption></figure>
      <figure class="neckf">${(() => { const s = [5, 6].map((x) => ({ s: x, f: Gt.fretOf(state.root, x, 0) })).sort((a, b) => a.f - b.f)[0]; return Gt.oneString(data.root, m.intervals, { s: s.s, startFret: s.f, inOctave: true, label: 'iv', color: (iv) => ROLE[roleOf(iv)], title: `${opts.display} en una cuerda` }); })()}<figcaption>En una sola cuerda: la distancia de cada nota a la tónica, en trastes${m.intervals.some((iv) => /9|11|13/.test(iv)) ? ' (las 9, 11 y 13 se muestran dentro de la octava)' : ''}</figcaption></figure>
    </div>${roleLegend([...new Set(m.intervals.map(roleOf))])}`);
    const tones = new Set(m.intervals.map((iv) => (state.root + ivSemis(iv)) % 12));
    const containing = SCALES_P.filter((s) => {
      const set = new Set(s.intervals.map((iv) => (state.root + ivSemis(iv)) % 12));
      return [...tones].every((t) => set.has(t));
    });
    if (containing.length) rows.push(`<div class="ic-row"><span>Escalas que lo contienen</span><div class="ds">${containing.map((s) => `<span class="dch">${scaleLink(s.id, state.root, s.name)}</span>`).join('')}</div></div>`);
    rows.push('<p class="ic-note">Posiciones con la tónica en el dedo 1, un dedo por traste.</p>');
  }
  card.innerHTML = `<div class="ic-head"><b>${esc(opts.display)}</b>${m.alias ? `<small>${esc(m.alias)}</small>` : ''}</div>${rows.join('')}`;
}
function goTo(k, t, r) {
  stopPlay();
  state.kind = k;
  state.type = t;
  state.root = r;
  render();
  window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

// ---------- selector ----------
function renderPicker() {
  $('kindSeg').querySelectorAll('button').forEach((b) => {
    const on = b.dataset.kind === state.kind;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', on);
  });
  $('roots').innerHTML = ROOT_PCS.map((p) => `<button data-r="${p}" class="${p === state.root ? 'on' : ''}" aria-pressed="${p === state.root}" title="${rootLabel(p, prefs.notation)}">${rootLabel(p, prefs.notation).split('/').map((n) => `<span>${esc(n)}</span>`).join('')}</button>`).join('');

  let html = '';
  let grp = null;
  all().forEach((t) => {
    const g = groupOf(t);
    if (g !== grp) { grp = g; html += `<div class="grp">${state.kind === 'escala' ? FAMILIES.find((f) => f.id === g).long : g}</div>`; }
    const name = state.kind === 'escala' ? t.name : `${esc(opts.rn)}${esc(t.sym)} <small class="sym">${esc(t.name)}</small>`;
    const lk = unlockedInfo(state.kind, t.id);
    const lockTip = lk.ok ? '' : `Se abre al llegar al capítulo ${lk.chapter.n}`;
    html += `<button data-t="${t.id}" class="${t.id === state.type ? 'on' : ''}${lk.ok ? '' : ' locked'}" aria-current="${t.id === state.type}"${lk.ok ? '' : ' aria-disabled="true"'} title="${esc(lockTip || t.intervals.join(' '))}" style="--c:${prefs.tonic === 'color' ? t.color : '#1E1E1E'}"><span class="dot"></span><span class="nm">${name}${lk.ok ? '' : `<span class="sr"> (bloqueado: ${lockTip})</span>`}</span>${lk.ok ? `<small class="fx">${esc(t.intervals.join(' '))}</small>` : icon('lock', 'lk')}</button>`;
  });
  const selected = document.activeElement?.closest('#types [data-t]')?.dataset.t;
  $('types').innerHTML = html;
  if (selected) $('types').querySelector(`[data-t="${selected}"]`)?.focus({ preventScroll: true });
  if (!smallNav.matches) {
    const nav = $('libNav');
    const item = $('types').querySelector('button.on').getBoundingClientRect();
    const bounds = nav.getBoundingClientRect();
    if (item.top < bounds.top || item.bottom > bounds.bottom) nav.scrollTop += item.top - bounds.top - 40;
  }
  applyLock();
}
// v5: la información se desbloquea por capítulos (ver logros.js). Un ítem bloqueado muestra un aviso en lugar de la hoja.
let stageLocked = false;
function applyLock() {
  const lk = unlockedInfo(state.kind, state.type);
  stageLocked = !lk.ok;
  $('stage').classList.toggle('is-locked', stageLocked);
  $('playBtn').disabled = stageLocked;
  $('infoBtn').disabled = stageLocked;
  const card = $('lockCard');
  card.hidden = !stageLocked;
  if (!stageLocked) { card.innerHTML = ''; return; }
  if (audio.isPlaying()) stopPlay();
  const c = lk.chapter;
  const prevCh = prevGate(c) || c;
  card.innerHTML = `<span class="lc-ico">${icon('lock')}</span>
    <h2>Se abre en el capítulo ${c.n} · ${esc(c.title)}</h2>
    <p>${esc(opts.display)} es parte del capítulo ${c.n}. Para llegar, superá el desafío del capítulo ${prevCh.n} (<b>${esc(prevCh.title)}</b>). Si preferís ver todo, activá el modo libre.</p>
    <div class="lc-act"><a class="primary" href="#/capitulos/${prevCh.id}">Ir al capítulo ${prevCh.n}</a><button class="plain" data-libre>Desbloquear todo</button></div>`;
  card.querySelector('[data-libre]').addEventListener('click', () => setPref('libre', 'on'));
}
function lockToast(t) {
  const lk = unlockedInfo(state.kind, t);
  if (lk.ok) return false;
  toast(`Se abre al llegar al capítulo ${lk.chapter.n}: ${lk.chapter.title}.`, false, { href: `#/capitulos/${lk.chapter.id}`, label: 'Ir al capítulo' });
  return true;
}
// En pantallas chicas la lista de escalas y arpegios es un cajón lateral; en las grandes está siempre visible.
let openPop = null;
const smallNav = matchMedia('(max-width: 999px)');
function showPop() {
  openPop = { el: $('libNav'), btn: $('pickBtn') };
  $('libNav').inert = false;
  document.body.classList.add('nav-open');
  $('scrim').hidden = false;
  $('pickBtn').setAttribute('aria-expanded', 'true');
  $('libNav').querySelector('.ln-list button.on')?.scrollIntoView({ block: 'center' });
  $('libNav').querySelector('.ln-list button.on')?.focus({ preventScroll: true });
}
function closePop() {
  if (!openPop) return;
  document.body.classList.remove('nav-open');
  $('pickBtn').setAttribute('aria-expanded', 'false');
  openPop = null;
  $('libNav').inert = smallNav.matches;
  $('scrim').hidden = true;
  $('pickBtn').focus({ preventScroll: true });
}

// ---------- variantes ----------
function centerVariant(el) {
  const active = el.querySelector('.on');
  if (active && el.scrollWidth > el.clientWidth) {
    el.scrollLeft += active.getBoundingClientRect().left - el.getBoundingClientRect().left - (el.clientWidth - active.offsetWidth) / 2;
  }
}
function renderVariants() {
  const html = types().map((t) => {
    const label = state.kind === 'escala' ? t.name : (SHORT[t.id] || t.sym);
    const on = t.id === state.type;
    const ok = unlockedInfo(state.kind, t.id).ok;
    return `<button data-t="${t.id}" class="${on ? 'on' : ''}${ok ? '' : ' locked'}" aria-pressed="${on}"${ok ? '' : ' aria-disabled="true"'} title="${esc(opts.rn + ' ' + t.name)}${ok ? '' : ' (bloqueado)'}" style="--c:${prefs.tonic === 'color' ? t.color : '#1E1E1E'}">${esc(label)}</button>`;
  }).join('');
  ['variants', 'fVariants'].forEach((id) => {
    const el = $(id);
    el.innerHTML = html;
    centerVariant(el);
  });
}
function pickVariant(e) {
  const b = e.target.closest('button[data-t]'); if (!b || b.dataset.t === state.type) return;
  if (lockToast(b.dataset.t)) return;
  const was = audio.isPlaying();
  stopPlay();
  state.type = b.dataset.t;
  render();
  if (was && state.focus !== 'neck') startPlay();
}

// ---------- zoom ----------
function setZoom(z) {
  if (!state.sheet) { openFocus(state.playPos); return; }
  const paper = $('paper');
  const main = $('stage');
  const r = paper.getBoundingClientRect();
  const cy = (window.innerHeight / 2 - r.top) / r.height;
  const cx = (main.clientWidth / 2 + main.scrollLeft - paper.offsetLeft) / paper.offsetWidth;
  state.zoom = z;
  store.set('zoom', z);
  applyZoom();
  syncUrl();
  requestAnimationFrame(() => setTimeout(() => {
    const r2 = paper.getBoundingClientRect();
    window.scrollBy(0, r2.top + cy * r2.height - window.innerHeight / 2);
    main.scrollLeft = paper.offsetLeft + cx * paper.offsetWidth - main.clientWidth / 2;
  }, 220));
}
const stepZoom = (d) => {
  const i = ZOOMS.indexOf(state.zoom);
  const n = ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, (i < 0 ? ZOOMS.indexOf(1) : i) + d))];
  if (n !== state.zoom) setZoom(n);
};

// ---------- Estudio por posición ----------
// La misma hoja sigue disponible para ver, imprimir y exportar. El estudio recorta una
// posición de esa hoja para poder tocarla y comparar sus notas en distintos registros.
const NS = 'http://www.w3.org/2000/svg';
const hint = 'Tocá una nota en el diapasón o elegí un grado.';
let studyNeck = null;
let studyPoints = [];
function initStudio() {
  $('infoBtn').insertAdjacentHTML('beforeend', '<span>Ficha</span>');
  $('infoBtn').insertAdjacentHTML('beforebegin', '<button id="sheetToggle" class="ib"></button>');
  $('stage').before($('infoCard'));
  $('stage').insertAdjacentHTML('beforebegin', `
    <section id="studio" aria-label="Diapasón interactivo">
      <div class="study-tools">
        <div class="study-positions" role="group" aria-label="Posición" id="studyPos"></div>
        <div class="seg" role="group" aria-label="Etiquetas del diagrama" id="studyLabels">
          <button data-label="finger">Dedos</button><button data-label="note">Notas</button><button data-label="interval">Intervalos</button>
        </div>
        ${neckButton}
        <button class="ib" id="studyExpand" aria-label="Ampliar posición" title="Ampliar posición">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>
        </button>
      </div>
      <div class="study-paper">
        <div id="studyBoard"></div>
        <div id="studyLegend"></div>
      </div>
      <div class="study-note" id="studyReadout"></div>
      <div role="group" aria-label="Escuchar cada grado y ubicarlo en la posición" id="studyKeys"></div>
    </section>
  `);
  $('focusBody').insertAdjacentHTML('afterend', '<div class="study-note" id="focusReadout"></div>');
  $('studyLabels').addEventListener('click', (e) => {
    const label = e.target.closest('button')?.dataset.label;
    if (label && prefs.labels !== label) setPref('labels', label);
  });
  $('studyPos').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pos === 'neck') return openFocus('neck');
    const i = Number(b.dataset.pos);
    pickPosition(i);
    $('studyPos').querySelector(`[data-pos="${i}"]`).focus({ preventScroll: true });
  });
  $('studyKeys').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const pc = Number(b.dataset.pc);
    const notes = data.positions[state.playPos].notes
      .map(([s, f]) => ({ midi: midiOf(s, f), key: `${s}:${f}` }))
      .filter((n) => n.midi % 12 === pc).sort((a, b) => a.midi - b.midi);
    if (!notes.length) return;
    // Pulsaciones sucesivas del mismo grado recorren todas sus ubicaciones.
    const index = notes.findIndex((n) => n.key === currentNote);
    playOne(notes[(index + 1) % notes.length].key, true);
  });
  $('studyExpand').addEventListener('click', () => openFocus(state.playPos));
  $('sheetToggle').addEventListener('click', () => {
    state.sheet = !state.sheet;
    renderStudio();
    markSelected();
    syncUrl();
    window.scrollTo(0, 0);
  });
  $('studyBoard').addEventListener('click', hitNote);
  $('focusBody').addEventListener('click', hitNote);
  $('v-info').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const b = e.target.closest('g[role="button"]');
    if (!b) return;
    e.preventDefault();
    b.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}
function pickPosition(i) {
  if (!data.positions[i] || state.playPos === i) return;
  const was = audio.isPlaying();
  stopPlay();
  state.playPos = i;
  $('pPos').value = i;
  renderStudio();
  markSelected();
  if (was) startPlay();
}
function renderStudio() {
  const wasHidden = $('studio').hidden;
  $('v-info').classList.toggle('sheet-mode', state.sheet);
  $('stage').inert = !state.sheet;
  $('studio').hidden = state.sheet;
  $('sheetToggle').innerHTML = state.sheet ? icon('info') + '<span>Diapasón</span>' : icon('pdf') + '<span>Hoja completa</span>';
  $('sheetToggle').setAttribute('aria-label', state.sheet ? 'Ver diapasón interactivo' : 'Ver hoja completa');
  dockPlayer();
  const i = state.playPos;
  $('studyPos').innerHTML = '<span>Posición</span>' + data.positions.map((p, k) =>
    `<button data-pos="${k}" aria-pressed="${k === i}" aria-label="Posición ${k + 1}" title="Trastes ${p.start}–${p.start + 4}">${k + 1}</button>`
  ).join('') + (opts.showNeck ? '<button data-pos="neck" aria-label="Ver mástil completo" title="Ver mástil completo">' + icon('info') + '</button>' : '');
  $('studyLabels').querySelectorAll('button').forEach((b) => {
    const selected = b.dataset.label === prefs.labels;
    b.classList.toggle('on', selected);
    b.setAttribute('aria-pressed', selected);
  });
  const pos = $('paper').querySelector(`.pos[data-i="${i}"]`).cloneNode(true);
  pos.removeAttribute('role');
  pos.removeAttribute('tabindex');
  pos.removeAttribute('aria-label');
  pos.classList.remove('sel');
  pos.querySelector('.hit').remove();
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-label', `${opts.display}. Posición ${i + 1}`);
  const [x, y, w, h] = boxOf(i);
  // En pantallas angostas acortamos solo los trastes. Los puntos siguen siendo circulares.
  const scale = compactBoard.matches ? 0.5 : 1;
  pos.setAttribute('transform', `scale(${scale} 1)`);
  svg.setAttribute('viewBox', `${x * scale - 9} ${y} ${w * scale + 18} ${h}`);
  svg.append(pos);
  $('studyBoard').replaceChildren(svg);
  bindNotes(svg);
  if (scale !== 1) {
    pos.querySelectorAll('.n, :scope > text').forEach((el) => {
      const cx = (el.querySelector('.ring') || el).getAttribute(el.matches('.n') ? 'cx' : 'x');
      el.setAttribute('transform', `translate(${cx} 0) scale(${1 / scale} 1) translate(-${cx} 0)`);
    });
  }
  const start = data.positions[i].start;
  $('studyLegend').innerHTML = `<span>Trastes ${start}–${start + 4}</span>` + opts.legend.map((l) =>
    `<span><i style="background:${l.color}"></i>${esc(l.text)}</span>`
  ).join('');
  $('studyKeys').innerHTML = data.meta.intervals.map((iv) => {
    const pc = (state.root + ivSemis(iv)) % 12;
    return `<button data-pc="${pc}" aria-label="Escuchar ${esc(opts.names[pc])}, grado ${iv}"><b>${esc(opts.names[pc])}</b><small>${iv}</small></button>`;
  }).join('');
  if (!state.sheet) {
    // Una sola digitación y ortografía para los dos diapasones, incluso al cambiar de tonalidad.
    studyPoints = [...svg.querySelectorAll('.n')].map(n => {
      const key = n.dataset.k;
      const [s, f] = key.split(':').map(Number);
      const pc = Number(n.dataset.pc);
      const role = pc === opts.tonicPc ? 'root' : opts.marks.has(pc) ? 'color' : 'normal';
      return { key, s, f, pc, role, name: opts.names[pc], label: n.querySelector('text')?.textContent || '' };
    });
    if (studyNeck) {
      studyNeck.set({ points: studyPoints });
      if (wasHidden) studyNeck.refresh();
    } else {
      studyNeck = attachNeck({
        button: $('studio').querySelector('[data-neck3d]'),
        flat: $('studio').querySelector('.study-paper'),
        scope: 'library', points: studyPoints,
        onPick: index => playOne(studyPoints[index].key),
      });
    }
  }
  flash(currentNote, allOctaves);
}
const compactBoard = matchMedia('(max-width: 610px)');
function dockPlayer() {
  const inFocus = state.focus !== null;
  const parent = inFocus ? $('focus') : state.sheet ? $('v-info') : $('studio');
  const player = $('player');
  const floating = !player.hidden && player.parentNode === $('v-info');
  if (player.parentNode !== parent) parent.append(player);
  player.hidden = !inFocus && state.sheet && !floating && !audio.isPlaying();
}
function noteInfo(key) {
  const [s, f] = key.split(':').map(Number);
  const midi = midiOf(s, f);
  const pc = midi % 12;
  const label = data.label(pc);
  const role = label === '1' ? 'tónica' : 'grado ' + label;
  return { midi, pc, name: `${opts.names[pc]} · ${role} · cuerda ${s} · traste ${f}` };
}
function bindNotes(svg) {
  svg.setAttribute('role', 'group');
  svg.querySelectorAll('.n').forEach((n) => {
    const { pc, name } = noteInfo(n.dataset.k);
    n.dataset.pc = pc;
    n.setAttribute('role', 'button');
    n.setAttribute('tabindex', '0');
    n.setAttribute('aria-label', name);
    const title = document.createElementNS(NS, 'title');
    title.textContent = name;
    n.prepend(title);
  });
}
function playOne(key, all = false) {
  stopPlay();
  audio.pluck(noteInfo(key).midi);
  flash(key, all);
}
function hitNote(e) {
  const n = e.target.closest('.n');
  if (n) playOne(n.dataset.k);
}

// ---------- vista ampliada ----------
const focusList = () => [...data.positions.map((_, i) => i), ...(opts.showNeck ? ['neck'] : [])];
const focusHash = (i) => `#/info/${i === 'neck' ? 'mastil' : 'p' + (i + 1)}`;
function updateFocusHash() {
  history.replaceState({ focus: state.focus, pushed: !!history.state?.pushed }, '', focusHash(state.focus));
}
let returnFocus;
function openFocus(i, push = true) {
  if (!focusList().includes(i)) return;
  if (state.focus === null) returnFocus = document.activeElement;
  const was = audio.isPlaying();
  if (i !== 'neck' && i !== state.playPos) stopPlay();
  state.focus = i;
  if (i !== 'neck') state.playPos = i;
  $('focus').hidden = false;
  centerVariant($('fVariants'));
  document.body.classList.add('in-focus');
  dockPlayer();
  $('v-info').querySelector('.lib').inert = true;
  $('pPos').value = state.playPos;
  store.set('seenFocus', true);
  $('hintM').hidden = true;
  document.body.style.overflow = 'hidden';
  renderFocus();
  markSelected();
  if (push) history.pushState({ focus: i, pushed: true }, '', focusHash(i));
  $('focus').focus({ preventScroll: true });
  if (was && !audio.isPlaying()) startPlay();
}
function closeFocus(fromPop = false) {
  if (state.focus === null) return;
  state.focus = null;
  toggleDl(false);
  $('focus').hidden = true;
  $('v-info').querySelector('.lib').inert = false;
  $('focusBody').replaceChildren();
  renderStudio();
  markSelected();
  returnFocus?.focus({ preventScroll: true });
  document.body.style.overflow = '';
  document.body.classList.remove('in-focus');
  if (!fromPop) {
    if (history.state?.pushed) history.back();
    else { history.replaceState(null, '', '#/info'); syncUrl(); }
  }
}
function renderFocus() {
  const i = state.focus;
  const body = $('focusBody');
  body.innerHTML = sheetSvg(opts);
  const svg = body.querySelector('svg');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.querySelectorAll(i === 'neck' ? '.pos' : `.pos:not([data-i="${i}"]), .neck`).forEach((g) => g.remove());
  svg.querySelectorAll(':scope > rect, .title, .legend, .hit').forEach((el) => el.remove());
  const [bx, by, bw, bh] = boxOf(i);
  const vertical = body.clientHeight > body.clientWidth * 1.1;
  body.classList.toggle('vertical', vertical);
  if (i === 'neck' && !vertical) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', 'rotate(-90)');
    g.append(...svg.childNodes);
    svg.appendChild(g);
    svg.setAttribute('viewBox', [by, -bx - bw, bh, bw].join(' '));
    g.querySelectorAll('.n text').forEach((t) => {
      const r = t.parentNode.querySelector('.ring');
      t.setAttribute('transform', `rotate(90 ${r.getAttribute('cx')} ${r.getAttribute('cy')})`);
    });
  } else if (vertical && i !== 'neck') {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('transform', 'rotate(90)');
    while (svg.firstChild) g.appendChild(svg.firstChild);
    svg.appendChild(g);
    svg.setAttribute('viewBox', [-(by + bh), bx, bh, bw].join(' '));
    g.querySelectorAll('.pos text').forEach((t) => {
      const fs = parseFloat(getComputedStyle(t).fontSize) || 14;
      const x = Number(t.getAttribute('x'));
      const y = Number(t.getAttribute('y')) - fs * 0.36;
      t.setAttribute('transform', `rotate(-90 ${x} ${y})`);
    });
  } else {
    svg.setAttribute('viewBox', [bx, by, bw, bh].join(' '));
  }
  svg.setAttribute('aria-label', i === 'neck' ? 'Mástil completo' : `Posición ${i + 1}`);
  bindNotes(svg);
  flash(currentNote, allOctaves);
  if (i === 'neck') {
    $('focusTitle').textContent = 'Mástil completo';
    $('focusSub').textContent = opts.display;
  } else {
    const p = data.positions[i];
    $('focusTitle').textContent = `Posición ${i + 1} de ${data.positions.length}`;
    $('focusSub').textContent = `${opts.display} · trastes ${ROMAN[p.start]}–${ROMAN[p.start + 4]}`;
  }
  const list = focusList();
  $('fDots').innerHTML = list.map((x) => `<button data-f="${x}" role="tab" aria-selected="${x === i}" class="${x === i ? 'on' : ''}" aria-label="${x === 'neck' ? 'Mástil completo' : 'Posición ' + (x + 1)}">${x === 'neck' ? 'M' : x + 1}</button>`).join('');
  $('fPrev').disabled = list.indexOf(i) === 0;
  $('fNext').disabled = list.indexOf(i) === list.length - 1;
}
function stepFocus(d) {
  const list = focusList();
  const j = list.indexOf(state.focus) + d;
  if (j < 0 || j >= list.length) return;
  const was = audio.isPlaying();
  stopPlay();
  state.focus = list[j];
  if (state.focus !== 'neck') state.playPos = state.focus;
  $('pPos').value = state.playPos;
  updateFocusHash();
  renderFocus();
  markSelected();
  if (was && state.focus !== 'neck') startPlay();
}
const FZ = [1, 1.35, 1.8, 2.4, 3];
let fz = 1;
function applyFz() {
  const b = $('focusBody');
  b.style.setProperty('--fz', fz);
  b.classList.toggle('zoomed', fz > 1);
  $('fzOut').disabled = fz === FZ[0];
  $('fzIn').disabled = fz === FZ[FZ.length - 1];
}

// ---------- reproducción ----------
function renderPlayerPositions() {
  const sel = $('pPos');
  if (state.playPos >= data.positions.length) state.playPos = 0;
  sel.innerHTML = data.positions.map((p, i) => `<option value="${i}">${i + 1} · ${ROMAN[p.start]}</option>`).join('');
  sel.value = state.playPos;
  $('bpmVal').textContent = state.bpm;
  $('dirSeg').querySelectorAll('button').forEach((b) => {
    const on = b.dataset.dir === state.dir;
    b.classList.toggle('on', on);
    b.setAttribute('aria-label', b.getAttribute('title'));
    b.setAttribute('aria-pressed', on);
  });
  $('loopBtn').setAttribute('aria-pressed', state.loop);
}
function markSelected() {
  const show = !$('player').hidden;
  document.querySelectorAll('#paper .pos').forEach((g) => g.classList.toggle('sel', show && Number(g.dataset.i) === state.playPos));
}
function sequence() {
  const notes = [...data.positions[state.playPos].notes].map(([s, f]) => ({ midi: midiOf(s, f), key: `${s}:${f}`, s }))
    .sort((a, b) => a.midi - b.midi || b.s - a.s);
  const up = notes.filter((n, i) => i === 0 || n.midi !== notes[i - 1].midi);
  if (state.dir === 'up') return up;
  if (state.dir === 'down') return [...up].reverse();
  return [...up, ...up.slice(0, -1).reverse()];
}
let currentNote = null;
let allOctaves = false;
function flash(key, all = false) {
  currentNote = key;
  allOctaves = all;
  const note = key && noteInfo(key);
  $('studyReadout').textContent = note ? note.name : hint;
  $('focusReadout').textContent = note ? note.name : 'Tocá una nota para escucharla.';
  $('studyKeys').querySelectorAll('button').forEach((b) => b.classList.toggle('on', Number(b.dataset.pc) === note?.pc));
  document.querySelectorAll('#v-info .n.on, #v-info .n.octave').forEach((n) => n.classList.remove('on', 'octave'));
  if (studyNeck && !state.sheet && state.focus === null) {
    const active = [], hit = [];
    studyPoints.forEach((p, i) => {
      if (p.key === key) active.push(i);
      else if (all && p.pc === note?.pc) hit.push(i);
    });
    studyNeck.set({ active, hit });
  }
  if (!key) return;
  if (all) {
    const locations = $('studyBoard').querySelectorAll(`.n[data-pc="${note.pc}"]`);
    locations.forEach((n) => n.classList.add('octave'));
    if (locations.length > 1) $('studyReadout').textContent += ' · Tocá otra vez para cambiar de cuerda.';
  }
  document.querySelectorAll(`#v-info .n[data-k="${key}"]`).forEach((n) => {
    const pos = n.closest('#paper .pos');
    if (pos && Number(pos.dataset.i) !== state.playPos) return;
    n.classList.add('on');
  });
}
function setPlayingUi(on) {
  $('playBtn').classList.toggle('playing', on);
  $('pPlay').classList.toggle('playing', on);
  $('pPlay').setAttribute('aria-pressed', on);
  $('playBtn').setAttribute('aria-label', on ? 'Detener (espacio)' : 'Reproducir (espacio)');
  $('playBtn').title = $('playBtn').getAttribute('aria-label');
}
let playToken = 0;
function startPlay() {
  const token = ++playToken;
  showPlayer();
  setPlayingUi(true);
  audio.play(sequence(), {
    bpm: state.bpm, loop: state.loop,
    onNote: (key) => { if (token === playToken) flash(key); },
    onEnd: () => { if (token === playToken) setPlayingUi(false); },
  });
}
function stopPlay() {
  playToken++;
  audio.stop();
  flash(null);
  setPlayingUi(false);
}
const togglePlay = () => (audio.isPlaying() ? stopPlay() : startPlay());
function showPlayer() {
  if (!$('player').hidden) return;
  $('player').hidden = false;
  renderPlayerPositions();
  markSelected();
}
const restartIfPlaying = () => { if (audio.isPlaying()) startPlay(); };

// ---------- exportar ----------
const pieceName = (i) => `${slug(opts.display)}-${i === 'neck' ? 'mastil' : 'posicion-' + (i + 1)}`;
function toggleDl(open) {
  const m = $('dlMenu');
  const show = open ?? m.hidden;
  m.hidden = !show;
  $('dlBtn').setAttribute('aria-expanded', show);
  if (show) m.querySelector('button').focus({ preventScroll: true });
}

// ---------- montaje ----------
export function mount() {
  mounted = true;
  initStudio();
  $('libNav').inert = smallNav.matches;
  smallNav.addEventListener('change', () => {
    if (openPop) closePop();
    $('libNav').inert = smallNav.matches;
  });
  $('pickBtn').addEventListener('click', () => (openPop ? closePop() : showPop()));
  $('navClose').addEventListener('click', closePop);
  $('scrim').addEventListener('click', closePop);
  $('kindSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.dataset.kind === state.kind) return;
    stopPlay();
    state.kind = b.dataset.kind;
    state.type = (all().find((t) => unlockedInfo(state.kind, t.id).ok) || all()[0]).id;
    render();
  });
  $('roots').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    stopPlay();
    state.root = Number(b.dataset.r);
    render();
    $('roots').querySelector(`[data-r="${state.root}"]`)?.focus({ preventScroll: true });
  });
  $('types').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-t]');
    if (!b) return;
    if (b.dataset.t !== state.type && !unlockedInfo(state.kind, b.dataset.t).ok) { lockToast(b.dataset.t); return; }
    pickVariant(e);
    closePop();
  });
  $('variants').addEventListener('click', pickVariant);
  $('fVariants').addEventListener('click', pickVariant);
  $('infoBtn').addEventListener('click', () => {
    state.info = !state.info;
    renderInfo();
    if (state.info) window.scrollTo(0, 0);
  });
  $('infoCard').addEventListener('click', (e) => {
    const b = e.target.closest('[data-go-k]'); if (!b) return;
    goTo(b.dataset.goK, b.dataset.goT, Number(b.dataset.goR));
  });
  $('printBtn').addEventListener('click', () => { $('setBtn').click(); setTimeout(() => window.print(), 80); });
  $('zipBtn').addEventListener('click', async () => {
    $('setBtn').click();
    try {
      const list = focusList();
      toast(`Exportando 0 de ${list.length}…`, true);
      const blob = await zipAll(opts, list, slug(opts.display), (n, t) => toast(`Exportando ${n} de ${t}…`, true));
      save(blob, slug(opts.display) + '-posiciones.zip');
      toast('ZIP descargado (PNG y SVG de cada posición)');
    } catch (err) { console.error(err); toast('No se pudo exportar. Probá de nuevo.'); }
  });
  $('zoomIn').addEventListener('click', () => stepZoom(1));
  $('zoomOut').addEventListener('click', () => stepZoom(-1));
  $('zoomVal').addEventListener('click', () => setZoom(1));
  window.addEventListener('resize', () => {
    if (document.body.dataset.sec !== 'info') return;
    applyZoom();
    if (state.focus !== null) renderFocus();
  });
  compactBoard.addEventListener('change', () => { if (document.body.dataset.sec === 'info') renderStudio(); });
  $('fPrev').addEventListener('click', () => stepFocus(-1));
  $('fNext').addEventListener('click', () => stepFocus(1));
  $('fClose').addEventListener('click', () => { stopPlay(); closeFocus(); });
  $('fDots').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const v = b.dataset.f === 'neck' ? 'neck' : Number(b.dataset.f);
    stepFocus(focusList().indexOf(v) - focusList().indexOf(state.focus));
  });
  $('fzIn').addEventListener('click', () => { fz = FZ[Math.min(FZ.length - 1, FZ.indexOf(fz) + 1)]; applyFz(); });
  $('fzOut').addEventListener('click', () => { fz = FZ[Math.max(0, FZ.indexOf(fz) - 1)]; applyFz(); });
  applyFz();
  let touchX = null;
  $('focusBody').addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  $('focusBody').addEventListener('touchend', (e) => {
    if (touchX === null || fz > 1) { touchX = null; return; }
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) stepFocus(dx < 0 ? 1 : -1);
  });
  $('paper').addEventListener('click', (e) => {
    const g = e.target.closest('.pos, .neck'); if (!g) return;
    openFocus(g.dataset.i === 'neck' ? 'neck' : Number(g.dataset.i));
  });
  $('playBtn').addEventListener('click', togglePlay);
  $('pPlay').addEventListener('click', togglePlay);
  $('pClose').addEventListener('click', () => { stopPlay(); $('player').hidden = true; markSelected(); });
  $('pPos').addEventListener('change', (e) => {
    const i = Number(e.target.value);
    if (state.focus !== null && state.focus !== 'neck') stepFocus(i - state.focus);
    else pickPosition(i);
  });
  function adjustBpm(change) {
    const next = Math.max(40, Math.min(240, state.bpm + change));
    if (next === state.bpm) return;
    state.bpm = next;
    store.set('bpm', next);
    $('bpmVal').textContent = next;
    restartIfPlaying();
  }
  $('bpmDown').addEventListener('click', () => adjustBpm(-10));
  $('bpmUp').addEventListener('click', () => adjustBpm(10));
  $('dirSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    state.dir = b.dataset.dir; store.set('dir', state.dir); renderPlayerPositions(); restartIfPlaying();
  });
  $('loopBtn').addEventListener('click', () => { state.loop = !state.loop; store.set('loop', state.loop); renderPlayerPositions(); restartIfPlaying(); });
  $('dlBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleDl(); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.dl-wrap')) toggleDl(false); });
  $('dlMenu').addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    toggleDl(false);
    const i = state.focus;
    try {
      toast('Preparando…', true);
      const piece = await pieceSvg(opts, i);
      if (b.dataset.fmt === 'svg') save(new Blob([piece.text], { type: 'image/svg+xml' }), pieceName(i) + '.svg');
      else if (b.dataset.fmt === 'png') save(await pngBlob(piece), pieceName(i) + '.png');
      else printPiece(piece);
      toast(b.dataset.fmt === 'pdf' ? 'Elegí “Guardar como PDF” en el diálogo' : 'Descargado');
    } catch (err) { console.error(err); toast('No se pudo exportar. Probá de nuevo.'); }
  });
  window.addEventListener('keydown', onKey);
  onPrefs(() => { if (mounted && document.body.dataset.sec === 'info') render(); });
  if (store.get('seenFocus', false)) $('hintM').hidden = true;
}

function onKey(e) {
  if (e.defaultPrevented || e.target.closest?.('dialog, .vz')) return;
  if (document.body.dataset.sec !== 'info') return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (!$('settings').hidden) return;
  if (e.key === 'Tab' && (openPop || state.focus !== null)) {
    const area = openPop ? $('libNav') : $('focus');
    const items = [...area.querySelectorAll('button:enabled, [tabindex="0"]')].filter((el) => el.getClientRects().length);
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && (e.target === area || e.target === first)) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && e.target === last) { e.preventDefault(); first?.focus(); }
    return;
  }
  const tag = e.target.tagName;
  if (tag === 'SELECT' || tag === 'INPUT') return;
  if (e.key === 'Escape') {
    if (!$('dlMenu').hidden) { toggleDl(false); $('dlBtn').focus(); return; }
    if (openPop) closePop();
    else if (state.focus !== null) { stopPlay(); closeFocus(); }
    return;
  }
  if (openPop || stageLocked) return;
  if (e.key === ' ' && tag !== 'BUTTON') { e.preventDefault(); togglePlay(); }
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const d = e.key === 'ArrowRight' ? 1 : -1;
    if (state.focus !== null) stepFocus(d);
    else pickPosition(state.playPos + d);
  } else if (/^[1-7]$/.test(e.key)) {
    const i = Number(e.key) - 1;
    if (i >= data.positions.length) return;
    if (state.focus !== null) stepFocus(focusList().indexOf(i) - focusList().indexOf(state.focus));
    else openFocus(i);
  } else if (e.key === '[' || e.key === ']') {
    const list = types();
    const j = list.findIndex((t) => t.id === state.type) + (e.key === ']' ? 1 : -1);
    if (j >= 0 && j < list.length) $('variants').querySelector(`[data-t="${list[j].id}"]`).click();
  } else if (e.key === '+' || e.key === '=') (state.focus !== null ? $('fzIn').click() : stepZoom(1));
  else if (e.key === '-') (state.focus !== null ? $('fzOut').click() : stepZoom(-1));
}

// El buscador enlaza por hash sin recargar. Después conservamos la URL compartible de las hojas.
export function route(sub) {
  const [kind, r, type] = sub.split('/');
  const list = kind === 'escala' ? SCALES_P : kind === 'arpegio' ? ARPS : [];
  if (list.some((x) => x.id === type) && ROOT_PCS.includes(Number(r))) {
    if (state.focus !== null || (history.state?.library && kind === state.kind && type === state.type && Number(r) === state.root)) {
      stopPlay();
      closeFocus(true);
      render();
      return;
    }
    stopPlay();
    if (location.protocol !== 'file:') history.replaceState(null, '', '#/info');
    Object.assign(state, { sheet: false, info: false, playPos: 0 });
    goTo(kind, type, Number(r));
    return;
  }
  render();
  if (opts) document.title = `${opts.display} – Guitarra`;
  const m = sub.match(/^p(\d)$/);
  if (m && !stageLocked) { if (state.focus !== Number(m[1]) - 1) openFocus(Number(m[1]) - 1, false); }
  else if (sub === 'mastil' && opts.showNeck && !stageLocked) { if (state.focus !== 'neck') openFocus('neck', false); }
  else if (state.focus !== null) { stopPlay(); closeFocus(true); }
}
export function leave() {
  stopPlay();
  closePop();
  if (state.focus !== null) closeFocus(true);
  studyNeck?.destroy();
  studyNeck = null;
  studyPoints = [];
  $('player').hidden = true;
}
