// Exploración libre. Cada intersección suena, aunque esté fuera de la escala.
import { ICON, prefs } from './ui.js';
import { midiOf, pcOf, noteName, notePc, PREF, ROOT_PCS, scaleById, bestRoot, transpose } from './theory.js';
import { getCtx, noteAt } from './audio.js';
import { createScene } from './mastil.js';
import { handButton, bindHand } from './mano.js';
import { POS_COUNT, posMarks } from './figuras.js';

const scales = ['penta-menor', 'penta-mayor', 'blues', 'blues-mayor', 'jonico', 'eolico'];
const name = n => noteName(n, prefs.notation);
const degree = iv => iv.replace('b', '♭').replace('#', '♯');
const width = 5, maxStart = 24 - width + 1;

function windowPoints(start, scale, tonic, degrees) {
  const notes = new Map();
  if (scale) {
    const root = bestRoot(tonic, scale.intervals);
    for (const iv of scale.intervals) {
      const n = transpose(root, iv);
      notes.set(notePc(n), { name: name(n), iv });
    }
  }
  const points = [];
  for (let s = 1; s <= 6; s++) {
    for (let f = start; f < start + width; f++) {
      const pc = pcOf(s, f);
      const n = notes.get(pc);
      const text = n?.name || name(PREF[pc]);
      const color = scale?.id === 'blues' ? 'b5' : scale?.id === 'blues-mayor' ? '3' : null;
      const role = !scale ? 'normal' : !n ? 'quiet' : n.iv === '1' ? 'root' : n.iv === color ? 'color' : 'normal';
      const label = role === 'quiet' ? '' : n && degrees ? degree(n.iv) : text;
      points.push({ s, f, name: text, label, role });
    }
  }
  return points;
}

// Si la ventana contiene una posición completa del autor, respetar sus
// dedos. En los demás puntos la guía calcula una sugerencia para la frase.
function handEvents(points, start, scale, tonic) {
  const family = { blues: 'blues', 'blues-mayor': 'mixo' }[scale?.id] || scale?.fam;
  const rel = tonic - (scale?.offset ?? 0) - (family === 'armonica' ? 9 : 0);
  let position = [];
  for (let i = 0; i < (POS_COUNT[family] || 0); i++) {
    const marks = posMarks(family, i, { rel });
    const first = Math.min(...marks.map(m => m.f));
    const shift = Math.ceil((start - first) / 12) * 12;
    if (marks.every(m => m.f + shift < start + width)) {
      position = marks.map(m => ({ ...m, f: m.f + shift }));
      break;
    }
  }
  return points.map(({ s, f, name }) => {
    const event = { notes: [{ s, f, name }] };
    const finger = f && position.find(m => m.s === s && m.f === f)?.d;
    if (finger != null) event.fingers = [finger];
    return event;
  });
}

let closePrevious;
export function openExplorer({tonic=9, scale='penta-menor', start=5}={}) {
  closePrevious?.();
  tonic = ROOT_PCS.includes(Number(tonic)) ? Number(tonic) : 9;
  start = Number.isFinite(Number(start)) ? Math.min(maxStart, Math.max(0, Math.round(Number(start)))) : 5;
  const initial = scaleById(scale)?.id || (scale === 'libre' ? 'libre' : 'penta-menor');
  const choices = initial === 'libre' || scales.includes(initial) ? scales : [...scales, initial];
  const dialog = document.createElement('dialog');
  dialog.setAttribute('id', 'neckExplorer');
  dialog.setAttribute('aria-labelledby', 'exploreTitle');
  dialog.setAttribute('aria-description', 'Flechas para tocar. Teclas del 1 al 6 para cambiar de cuerda. Avance y retroceso de página para mover la posición.');
  dialog.innerHTML = `<div class="ex-shell">
    <header class="ex-title">
      <h2 id="exploreTitle">Diapasón 3D</h2>
      <output aria-live="polite" aria-atomic="true"></output>
      <button type="button" class="ex-close" aria-label="Cerrar diapasón" autofocus>${ICON.x}</button>
    </header>
    <div class="ex-tools">
      <div class="ex-picks">
        <label class="ex-scale"><select aria-label="Escala">
          ${choices.map(id => {
            const sc = scaleById(id);
            return `<option value="${id}">${sc.alias && sc.fam === 'mayor' ? sc.alias : sc.name}</option>`;
          }).join('')}
          <option value="libre">Libre</option>
        </select>${ICON.next}</label>
        <label class="ex-tonic"><select aria-label="Tónica"></select>${ICON.next}</label>
      </div>
      <div class="ex-labels" role="group" aria-label="Etiquetas">
        <button type="button" aria-pressed="true">Notas</button>
        <button type="button" aria-pressed="false">Grados</button>
      </div>
      <div class="ex-range" role="group" aria-label="Trastes visibles">
        <button type="button" aria-label="Un traste menos">${ICON.back}</button>
        <span></span>
        <button type="button" aria-label="Un traste más">${ICON.next}</button>
      </div>
    </div>
    <div class="ex-board"></div>
    <span class="ex-hand-anchor" hidden></span>
  </div>`;
  const get = selector => dialog.querySelector(selector);
  const field = get('output'), root = get('.ex-tonic select'), mode = get('.ex-scale select');
  const [notes, degrees] = dialog.querySelectorAll('.ex-labels button');
  const [prev, next] = dialog.querySelectorAll('.ex-range button');
  let asDegrees = false, selected = -1, lastTime = 0;
  const hint = 'Tocá o deslizá. Girá desde el fondo.';
  const voices = new Map();
  let scene, points, hand, toggle, events, closed = false;

  function syncSelection() {
    const active = selected < 0 ? [] : [selected];
    const guide = [];
    if (selected < 0 && toggle?.getAttribute('aria-pressed') === 'true') {
      // Antes del primer ataque, la mano y el mástil señalan la misma tónica.
      const rootIndex = points.findIndex(p => p.role === 'root');
      guide.push(Math.max(0, rootIndex));
    }
    scene?.set({ points, active, guide });
    if (active.length || guide.length) hand?.show(events[active[0] ?? guide[0]]);
  }

  function redraw() {
    const scale = scaleById(mode.value);
    const showDegrees = !!scale && asDegrees;
    root.disabled = degrees.disabled = !scale;
    notes.setAttribute('aria-pressed', String(!showDegrees));
    degrees.setAttribute('aria-pressed', String(showDegrees));
    prev.disabled = start === 0;
    next.disabled = start === maxStart;
    get('.ex-range span').textContent = 'Trastes ' + start + '–' + (start + width - 1);
    points = windowPoints(start, scale, tonic, showDegrees);
    // Se pueden pulsar también los puntos que quedan fuera de la escala.
    events = handEvents(points, start, scale, tonic);
    hand?.setEvents(events);
    if (selected < 0) field.textContent = hint;
    syncSelection();
  }
  function chooseScale() {
    const scale = scaleById(mode.value);
    root.innerHTML = ROOT_PCS.map(pc =>
      `<option value="${pc}">${name(bestRoot(pc, scale?.intervals))}</option>`
    ).join('');
    root.value = String(tonic);
    selected = -1;
    redraw();
  }
  function move(to) {
    const value = Math.min(maxStart, Math.max(0, Math.round(to)));
    if (value === start) return;
    start = value;
    selected = -1;
    redraw();
  }
  function play(i) {
    const p = points[i];
    if (!p || closed) return;
    // Un barrido rápido puede cruzar varias cuerdas en un solo evento.
    // Separar los ataques y apagar la nota anterior de la misma cuerda.
    const now = getCtx().currentTime;
    lastTime = Math.max(now + .006, Math.min(lastTime + .014, now + .08));
    voices.get(p.s)?.stop(lastTime + .012);
    voices.set(p.s, noteAt(midiOf(p.s, p.f), lastTime, 1.1, .77));
    selected = i;
    field.textContent = p.name + ' · ' + p.s + '.ª cuerda · ' + (p.f ? 'traste ' + p.f : 'al aire');
    syncSelection();
  }
  function close() {
    if (closed) return;
    closed = true;
    for (const voice of voices.values()) voice.stop();
    voices.clear();
    hand?.destroy();
    scene?.destroy();
    if (dialog.open) dialog.close();
    dialog.remove();
    if (closePrevious === close) closePrevious = null;
  }

  mode.onchange = chooseScale;
  root.onchange = () => { tonic = Number(root.value); selected = -1; redraw(); };
  notes.onclick = () => { asDegrees = false; redraw(); };
  degrees.onclick = () => { asDegrees = true; redraw(); };
  prev.onclick = () => move(start - 1);
  next.onclick = () => move(start + 1);
  get('.ex-close').onclick = close;
  dialog.addEventListener('close', close);
  dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
  let outside = false;
  dialog.onpointerdown = e => {
    outside = e.target === dialog;
    if (selected < 0) field.textContent = hint;
  };
  dialog.onclick = e => { if (outside && e.target === dialog) close(); };
  dialog.onkeydown = e => {
    e.stopPropagation();
    if (selected < 0 && e.key === 'Tab') field.textContent = 'Tocá con flechas o teclas del 1 al 6';
    if (e.defaultPrevented || e.target.closest('select') || e.ctrlKey || e.altKey || e.metaKey) return;
    if (/^[1-6]$/.test(e.key)) {
      e.preventDefault();
      const fret = points[selected]?.f ?? start;
      const i = points.findIndex(p => p.s === Number(e.key) && p.f === fret);
      get('[data-spot="' + i + '"]')?.focus({preventScroll:true});
      play(i);
      return;
    }
    if (e.key !== 'PageUp' && e.key !== 'PageDown') return;
    e.preventDefault();
    move(start + (e.key === 'PageUp' ? -width : width));
  };

  mode.value = initial;
  chooseScale();
  document.body.append(dialog);
  dialog.showModal();
  closePrevious = close;
  try {
    scene = createScene({
      host: get('.ex-board'), points, compact: false, glide: true, onPick: play,
      onFret: f => move(f - Math.floor(width / 2)),
    });
    get('[data-view3="reset"]').insertAdjacentHTML('beforebegin', handButton);
    toggle = get('[data-hand]');
    hand = bindHand(toggle, get('.ex-hand-anchor'), events);
    toggle.addEventListener('click', () => {
      syncSelection();
      if (toggle.getAttribute('aria-pressed') !== 'true') return;
      const guide = get('.finger-guide');
      if (!guide) return;
      const bottom = guide.getBoundingClientRect().bottom - dialog.getBoundingClientRect().bottom;
      if (bottom > 0) dialog.scrollTop += bottom + 8;
    });
    syncSelection();
    scene.refresh();
  } catch (err) {
    close();
    throw err;
  }
  return close;
}
