// Figuras del programa Pilares, dibujadas con la convención del autor (hojas de posiciones de Teté Gallardo):
// el número es el dedo; círculo = tónica mayor; cuadrado naranja = tónica menor;
// círculo de color = nota que se agrega (azul: blue note de la escala de blues; verde: 3ra mayor de la pentatónica mixolidia).
// Las posiciones están transcriptas de las hojas del autor en Do mayor / La menor y se transportan por semitonos.
import { OPEN_MIDI, noteName, notePc, transpose, chordById, scaleById, ivSemis, note } from './theory.js';
import { prefs } from './ui.js';
import * as V from './viz.js';
import { stringNames } from './guitar.js';

const mod = (n, m = 12) => ((n % m) + m) % m;
const nn = (n) => noteName(n, prefs.notation);
export const COL = { maj: '#C8325A', min: '#E0892A', blue: '#3D6A9E', mixo: '#2F9A5A' };
const IV12 = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
const PC_NAMES = [note(0), note(0, 1), note(1), note(2, -1), note(2), note(3), note(3, 1), note(4), note(5, -1), note(5), note(6, -1), note(6)];

// ---------------------------------------------------------------- posiciones del autor (Do mayor / La menor)
// Cada posición: { cuerda: [[traste, dedo], ...] }
const PENTA = [
  { 1: [[3, 2], [5, 4]], 2: [[3, 2], [5, 4]], 3: [[2, 1], [5, 4]], 4: [[2, 1], [5, 4]], 5: [[3, 2], [5, 4]], 6: [[3, 2], [5, 4]] },
  { 1: [[5, 1], [8, 4]], 2: [[5, 1], [8, 4]], 3: [[5, 1], [7, 3]], 4: [[5, 1], [7, 3]], 5: [[5, 1], [7, 3]], 6: [[5, 1], [8, 4]] },
  { 1: [[8, 2], [10, 4]], 2: [[8, 2], [10, 4]], 3: [[7, 1], [9, 3]], 4: [[7, 1], [10, 4]], 5: [[7, 1], [10, 4]], 6: [[8, 2], [10, 4]] },
  { 1: [[10, 1], [12, 3]], 2: [[10, 1], [13, 4]], 3: [[9, 1], [12, 3]], 4: [[10, 1], [12, 3]], 5: [[10, 1], [12, 3]], 6: [[10, 1], [12, 3]] },
  { 1: [[12, 1], [15, 4]], 2: [[13, 2], [15, 4]], 3: [[12, 1], [14, 3]], 4: [[12, 1], [14, 3]], 5: [[12, 1], [15, 4]], 6: [[12, 1], [15, 4]] },
];
// Notas que se suman a cada posición de la pentatónica: [cuerda, traste, dedo]
const ADD = {
  blues: [[[2, 4, 3], [5, 6, 4]], [[3, 8, 4], [5, 6, 2]], [[1, 11, 4], [3, 8, 2], [6, 11, 4]], [[1, 11, 2], [4, 13, 4], [6, 11, 2]], [[2, 16, 4], [4, 13, 2]]],
  mixo: [[[2, 2, 1], [5, 4, 3]], [[1, 9, 4], [3, 6, 2], [6, 9, 4]], [[1, 9, 3], [4, 11, 4], [6, 9, 3]], [[1, 9, 1], [4, 11, 2], [6, 9, 1]], [[2, 14, 3], [5, 16, 4]]],
};
const MAYOR = [
  { 1: [[1, 1], [3, 2], [5, 4]], 2: [[3, 2], [5, 4]], 3: [[2, 1], [4, 3], [5, 4]], 4: [[2, 1], [3, 2], [5, 4]], 5: [[2, 1], [3, 2], [5, 4]], 6: [[1, 1], [3, 2], [5, 4]] },
  { 1: [[3, 1], [5, 2], [7, 4]], 2: [[5, 2], [6, 3]], 3: [[4, 1], [5, 2], [7, 4]], 4: [[3, 1], [5, 2], [7, 4]], 5: [[3, 1], [5, 2], [7, 4]], 6: [[3, 1], [5, 2], [7, 4]] },
  { 1: [[5, 1], [7, 3], [8, 4]], 2: [[5, 1], [6, 2], [8, 4]], 3: [[5, 1], [7, 3]], 4: [[5, 1], [7, 3], [9, 4]], 5: [[5, 1], [7, 3], [8, 4]], 6: [[5, 1], [7, 3], [8, 4]] },
  { 1: [[7, 1], [8, 2], [10, 4]], 2: [[8, 2], [10, 4]], 3: [[7, 1], [9, 3], [10, 4]], 4: [[7, 1], [9, 3], [10, 4]], 5: [[7, 1], [8, 2], [10, 4]], 6: [[7, 1], [8, 2], [10, 4]] },
  { 1: [[8, 1], [10, 2], [12, 4]], 2: [[10, 2], [12, 4]], 3: [[9, 1], [10, 2], [12, 4]], 4: [[9, 1], [10, 2], [12, 4]], 5: [[8, 1], [10, 2], [12, 4]], 6: [[8, 1], [10, 2], [12, 4]] },
  { 1: [[10, 1], [12, 3], [13, 4]], 2: [[10, 1], [12, 3], [13, 4]], 3: [[10, 1], [12, 3]], 4: [[10, 1], [12, 2], [14, 4]], 5: [[10, 1], [12, 3], [14, 4]], 6: [[10, 1], [12, 3], [13, 4]] },
  { 1: [[12, 1], [13, 2], [15, 4]], 2: [[12, 1], [13, 2], [15, 4]], 3: [[12, 1], [14, 3]], 4: [[12, 1], [14, 3], [15, 4]], 5: [[12, 1], [14, 3], [15, 4]], 6: [[12, 1], [13, 2], [15, 4]] },
];
// La menor armónica
const ARMONICA = [
  { 1: [[1, 1], [4, 3], [5, 4]], 2: [[3, 2], [5, 4]], 3: [[2, 1], [4, 3], [5, 4]], 4: [[2, 1], [3, 2], [6, 4]], 5: [[2, 1], [3, 2], [5, 4]], 6: [[1, 1], [4, 3], [5, 4]] },
  { 1: [[4, 1], [5, 2], [7, 4]], 2: [[5, 2], [6, 3]], 3: [[4, 1], [5, 2], [7, 4]], 4: [[3, 1], [6, 3], [7, 4]], 5: [[3, 1], [5, 2], [7, 4]], 6: [[4, 1], [5, 2], [7, 4]] },
  { 1: [[5, 1], [7, 3], [8, 4]], 2: [[5, 1], [6, 2], [9, 4]], 3: [[5, 1], [7, 3]], 4: [[6, 1], [7, 2], [9, 4]], 5: [[5, 1], [7, 3], [8, 4]], 6: [[5, 1], [7, 3], [8, 4]] },
  { 1: [[7, 1], [8, 2], [10, 4]], 2: [[9, 3], [10, 4]], 3: [[7, 1], [9, 3], [10, 4]], 4: [[7, 1], [9, 3], [10, 4]], 5: [[7, 1], [8, 2], [11, 4]], 6: [[7, 1], [8, 2], [10, 4]] },
  { 1: [[8, 1], [10, 2], [12, 4]], 2: [[9, 1], [10, 2], [12, 4]], 3: [[9, 1], [10, 2]], 4: [[9, 1], [10, 2], [12, 4]], 5: [[8, 1], [11, 3], [12, 4]], 6: [[8, 1], [10, 2], [12, 4]] },
  { 1: [[10, 1], [12, 3], [13, 4]], 2: [[10, 1], [12, 2], [13, 3]], 3: [[10, 1], [13, 3]], 4: [[10, 1], [12, 2], [14, 4]], 5: [[11, 1], [12, 2], [14, 4]], 6: [[10, 1], [12, 3], [13, 4]] },
  { 1: [[12, 1], [13, 2], [16, 4]], 2: [[12, 1], [13, 2], [15, 4]], 3: [[13, 2], [14, 3]], 4: [[12, 1], [14, 3], [15, 4]], 5: [[12, 1], [14, 3], [15, 4]], 6: [[12, 1], [13, 2], [16, 4]] },
];
// kind: penta | blues | mixo | mayor | armonica. Notas de referencia: Do (mayor) y La (menor).
const BASE = { penta: PENTA, blues: PENTA, mixo: PENTA, mayor: MAYOR, armonica: ARMONICA };
export const POS_COUNT = { penta: 5, blues: 5, mixo: 5, mayor: 7, armonica: 7 };
export const SCALE_OF = { penta: 'penta-menor', blues: 'blues', mixo: 'blues-mayor', mayor: 'jonico', armonica: 'menor-armonica' };

// Notas crudas de una posición en la referencia (Do / La): [{ s, f, d, add }]
function rawPos(kind, i) {
  const out = [];
  const p = BASE[kind][i];
  for (let s = 6; s >= 1; s--) (p[s] || []).forEach(([f, d]) => out.push({ s, f, d }));
  (ADD[kind]?.[i] || []).forEach(([s, f, d]) => out.push({ s, f, d, add: kind }));
  return out.sort((a, b) => b.s - a.s || a.f - b.f);
}
// Desplazamiento en trastes para llevar la posición a otra tonalidad (rel = semitonos desde Do mayor / La menor)
function shiftFor(notes, rel) {
  const lo = Math.min(...notes.map((n) => n.f)), hi = Math.max(...notes.map((n) => n.f));
  let sh = mod(rel);
  if (lo + sh > 12 && lo + sh - 12 >= 0) sh -= 12;
  if (hi + sh > 17 && lo + sh - 12 >= 0) sh -= 12;
  return sh;
}
const pcOf = (s, f) => mod(OPEN_MIDI[s] + f);

// Etiqueta según la preferencia "Etiquetas en el diagrama": dedo, nota o intervalo (desde la tónica de referencia)
function labelOf(n, tonicPc, spell) {
  if (prefs.labels === 'note') return nn(spell(pcOf(n.s, n.f)));
  if (prefs.labels === 'interval') return IV12[mod(pcOf(n.s, n.f) - tonicPc)];
  return n.d ? String(n.d) : IV12[mod(pcOf(n.s, n.f) - tonicPc)];
}
// Nombre escrito de cada altura dentro de una escala (para que en La menor armónica salga Sol# y no Lab)
function speller(tonic, ivs) {
  const map = new Map(ivs.map((iv) => { const n = transpose(tonic, iv); return [notePc(n), n]; }));
  return (pc) => map.get(pc) || PC_NAMES[pc];
}

// Marcas de una posición. opts: rel (semitonos desde Do/La), maj/min (mostrar tónica mayor / menor),
// tonic: { pc, kind: 'maj'|'min' } para resaltar otra tónica (modos).
export function posMarks(kind, i, { rel = 0, maj = null, min = null, tonic = null } = {}) {
  const raw = rawPos(kind, i);
  const sh = shiftFor(raw, rel);
  const showMaj = maj ?? (kind === 'penta' || kind === 'mayor');
  const showMin = min ?? true;
  const majPc = mod(0 + rel), minPc = mod(9 + rel);
  const majorRef = kind === 'penta' || kind === 'mayor';
  const refTonic = tonic ? tonic.pc : majorRef ? majPc : minPc;
  // nombres escritos: desde la tónica mayor con la escala mayor (penta y mayor) o desde la tónica de la escala
  const sc = scaleById(tonic?.scale || (majorRef ? 'jonico' : SCALE_OF[kind]));
  const spell = speller(tonic?.note || PC_NAMES[refTonic], sc.intervals);
  return raw.map((n) => {
    const f = n.f + sh;
    const pc = pcOf(n.s, f);
    const m = { s: n.s, f, d: n.d };
    m.label = labelOf({ ...n, f }, refTonic, spell);
    if (n.add) { m.color = n.add === 'blues' ? COL.blue : COL.mixo; return m; }
    if (tonic) {
      if (pc === tonic.pc) { if (tonic.kind === 'maj') m.color = COL.maj; else { m.shape = 'sq'; m.color = COL.min; } return m; }
      m.shape = 'num'; return m;
    }
    if (showMaj && pc === majPc) { m.color = COL.maj; return m; }
    if (showMin && pc === minPc) { m.shape = 'sq'; m.color = COL.min; return m; }
    m.shape = 'num';
    return m;
  });
}
export function posFig(kind, i, opts = {}) {
  const marks = posMarks(kind, i, opts);
  const lo = Math.min(...marks.map((m) => m.f)), hi = Math.max(...marks.map((m) => m.f));
  return V.fretboard(marks, { names: stringNames(), label: opts.title || `Posición ${i + 1}`, from: Math.max(0, lo - 1), to: Math.max(hi, lo + 4) });
}
// Primer traste de una posición ya transportada (para ordenar o titular)
export const posFret = (kind, i, rel = 0) => Math.min(...posMarks(kind, i, { rel }).map((m) => m.f));

// Leyenda de la convención del autor (sin la indicación "Dedo": el autor pidió sacarla de todas las figuras)
export function legend(items = ['maj', 'min'], dedo = false) {
  const T = {
    maj: [`<i class="lg-c" style="background:${COL.maj}"></i>`, 'Tónica mayor'],
    min: [`<i class="lg-s" style="border-color:${COL.min}"></i>`, 'Tónica menor'],
    blue: [`<i class="lg-c" style="background:${COL.blue}"></i>`, 'Blue note (b5)'],
    mixo: [`<i class="lg-c" style="background:${COL.mixo}"></i>`, '3ra mayor'],
    dedo: ['<i class="lg-n">1</i>', prefs.labels === 'note' ? 'Nota' : prefs.labels === 'interval' ? 'Intervalo' : 'Dedo'],
  };
  return `<span class="pl-legend">${[...(dedo ? ['dedo'] : []), ...items].map((k) => `<span>${T[k][0]}${T[k][1]}</span>`).join('')}</span>`;
}

// ---------------------------------------------------------------- diapasón completo
// Todas las notas de una escala del traste 0 al 15, con las tónicas marcadas (Pilar 3: "Diapasón completo").
export function fullNeck(scaleId, tonicNote, { maj = null, min = null, to = 15, title = '' } = {}) {
  const sc = scaleById(scaleId);
  const tpc = notePc(tonicNote);
  const pcs = new Map(sc.intervals.map((iv) => [mod(tpc + ivSemis(iv)), iv]));
  const spell = speller(tonicNote, sc.intervals);
  const marks = [];
  for (let s = 6; s >= 1; s--) {
    for (let f = 0; f <= to; f++) {
      const pc = pcOf(s, f);
      if (!pcs.has(pc)) continue;
      const m = { s, f, label: prefs.labels === 'note' ? nn(spell(pc)) : prefs.labels === 'interval' ? pcs.get(pc) : '' };
      if (maj != null && pc === mod(maj)) m.color = COL.maj;
      else if (min != null && pc === mod(min)) { m.shape = 'sq'; m.color = COL.min; } else m.shape = 'num';
      marks.push(m);
    }
  }
  return V.fretboard(marks, { names: stringNames(), label: title || `${sc.name} en todo el diapasón`, from: 0, to });
}

// ---------------------------------------------------------------- modos (Pilar 4)
// Un modo con tónica en la 6ta o 5ta cuerda: la posición de la escala mayor donde esa tónica cae en el dedo 1.
const MAJOR_TYPE = new Set(['jonico', 'lidio', 'mixolidio']);
export function modePos(modeId, rootNote, string = 6) {
  const sc = scaleById(modeId);
  const rpc = notePc(rootNote);
  const parent = mod(rpc - sc.offset);
  for (let i = 0; i < 7; i++) {
    const marks = posMarks('mayor', i, { rel: parent });
    const hit = marks.find((m) => m.s === string && m.d === 1 && pcOf(m.s, m.f) === rpc);
    if (hit) return { i, parent };
  }
  return { i: 0, parent };
}
export function modeFig(modeId, rootNote, string = 6, opts = {}) {
  const sc = scaleById(modeId);
  const { i, parent } = modePos(modeId, rootNote, string);
  const tonic = { pc: notePc(rootNote), note: rootNote, kind: MAJOR_TYPE.has(modeId) ? 'maj' : 'min', scale: modeId };
  const marks = posMarks('mayor', i, { rel: parent, tonic });
  // las etiquetas de intervalo/nota se calculan desde la tónica del modo
  const spell = speller(rootNote, sc.intervals);
  marks.forEach((m) => { if (prefs.labels === 'note') m.label = nn(spell(pcOf(m.s, m.f))); else if (prefs.labels === 'interval') m.label = sc.intervals.find((iv) => mod(ivSemis(iv)) === mod(pcOf(m.s, m.f) - tonic.pc)) || ''; });
  const lo = Math.min(...marks.map((m) => m.f)), hi = Math.max(...marks.map((m) => m.f));
  return V.fretboard(marks, { names: stringNames(), label: opts.title || `${nn(rootNote)} ${sc.name}`, from: Math.max(0, lo - 1), to: Math.max(hi, lo + 4) });
}

// ---------------------------------------------------------------- acordes (Pilar 2): un solo voicing, tónica en dedo 1
// Trastes relativos a la tónica (6ta a 1ra cuerda; null = no suena) y dedos. Disminuido y semidisminuido en 6ta: dedo 2.
const SHAPES = {
  6: {
    mayor: [[0, 2, 2, 1, 0, 0], [1, 3, 4, 2, 1, 1]],
    menor: [[0, 2, 2, 0, 0, 0], [1, 3, 4, 1, 1, 1]],
    7: [[0, 2, 0, 1, 0, 0], [1, 3, 1, 2, 1, 1]],
    maj7: [[0, null, 1, 1, 0, null], [1, 0, 3, 4, 2, 0]],
    m7: [[0, 2, 0, 0, 0, 0], [1, 3, 1, 1, 1, 1]],
    m7b5: [[0, null, 0, 0, -1, null], [2, 0, 3, 4, 1, 0]],
    dim7: [[0, null, -1, 0, -1, null], [2, 0, 1, 3, 1, 0]],
  },
  5: {
    mayor: [[null, 0, 2, 2, 2, 0], [0, 1, 2, 3, 4, 1]],
    menor: [[null, 0, 2, 2, 1, 0], [0, 1, 3, 4, 2, 1]],
    7: [[null, 0, 2, 0, 2, 0], [0, 1, 3, 1, 4, 1]],
    maj7: [[null, 0, 2, 1, 2, 0], [0, 1, 3, 2, 4, 1]],
    m7: [[null, 0, 2, 0, 1, 0], [0, 1, 3, 1, 2, 1]],
    m7b5: [[null, 0, 1, 0, 1, null], [0, 1, 3, 2, 4, 0]],
    dim7: [[null, 0, 1, -1, 1, null], [0, 2, 3, 1, 4, 0]],
  },
};
export const chordShape = (type, string) => SHAPES[string]?.[type] || null;
// Cifrado del autor (C7M, Dm7, Bm7b5, G#dim) en la notación elegida
const SYM = { mayor: '', menor: 'm', 7: '7', maj7: '7M', m7: 'm7', m7b5: 'm7b5', dim7: 'dim', dim: 'dim' };
export const chordName = (root, type) => nn(root) + SYM[type];
// Traste de la tónica en la cuerda (las figuras que bajan un traste necesitan la tónica en el 2 o más)
export function chordFret(root, type, string) {
  const [fr] = SHAPES[string][type];
  const min = 1 - Math.min(...fr.filter((x) => x != null));
  let f = mod(notePc(root) - OPEN_MIDI[string]);
  while (f < min) f += 12;
  return f;
}
// Diagrama vertical de acorde (como los del autor): nombre arriba, traste inicial, cejilla, dedos abajo.
export function chordBox(root, type, string, { name = null, fret = null } = {}) {
  const [fr, fi] = SHAPES[string][type];
  const r = fret ?? chordFret(root, type, string);
  const abs = fr.map((x) => (x == null ? null : r + x));
  const used = abs.filter((x) => x != null);
  const lo = Math.min(...used);
  const base = lo <= 1 ? 1 : lo;
  const rows = Math.max(4, Math.max(...used) - base + 1);
  const W = 132, sx = 22, sw = 15, top = 44, fh = 22;
  const X = (i) => sx + i * sw; // i: 0 = 6ta cuerda
  const Y = (f) => top + (f - base + 0.5) * fh;
  let b = `<text x="${sx + 2.5 * sw}" y="20" style="font-size:16px;font-weight:600;fill:#1b1b1f">${name || chordName(root, type)}</text>`;
  if (base === 1) b += `<rect x="${X(0) - 1}" y="${top - 4}" width="${5 * sw + 2}" height="5" fill="#1b1b1f"/>`;
  else b += `<text x="${X(5) + 8}" y="${top + fh * 0.5 + 4}" style="font-size:11px;fill:#6b6b75;text-anchor:start">${base}fr</text>`;
  for (let k = 0; k <= rows; k++) b += `<line x1="${X(0)}" x2="${X(5)}" y1="${top + k * fh}" y2="${top + k * fh}" stroke="#9a9aa3" stroke-width="1"/>`;
  for (let i = 0; i < 6; i++) b += `<line x1="${X(i)}" x2="${X(i)}" y1="${top}" y2="${top + rows * fh}" stroke="#9a9aa3" stroke-width="1"/>`;
  // cejilla: el dedo 1 en el mismo traste en varias cuerdas
  const barre = abs.map((f, i) => (fi[i] === 1 && f != null ? i : -1)).filter((i) => i >= 0);
  if (barre.length > 1 && barre.every((i) => abs[i] === abs[barre[0]])) {
    const y0 = Y(abs[barre[0]]) - 9;
    b += `<path d="M${X(barre[0])} ${y0 + 4} Q ${(X(barre[0]) + X(barre[barre.length - 1])) / 2} ${y0 - 7} ${X(barre[barre.length - 1])} ${y0 + 4}" fill="none" stroke="#1b1b1f" stroke-width="2"/>`;
  }
  const rpc = notePc(root);
  abs.forEach((f, i) => {
    const s = 6 - i;
    if (f == null) { b += `<text x="${X(i)}" y="${top - 9}" style="font-size:12px;fill:#1b1b1f">×</text>`; return; }
    const isRoot = pcOf(s, f) === rpc;
    b += `<circle cx="${X(i)}" cy="${Y(f)}" r="6.2" fill="${isRoot ? COL.maj : '#1b1b1f'}"/>`;
    b += `<text x="${X(i)}" y="${top + rows * fh + 15}" style="font-size:11px;fill:#3a3a42">${fi[i]}</text>`;
  });
  const H = top + rows * fh + 22;
  return `<svg class="viz chordbox" viewBox="0 0 ${W} ${H}" style="max-width:${W * 1.25}px" role="img" aria-label="${chordName(root, type)}: tónica en ${string}ta cuerda, traste ${r}" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
}

// ---------------------------------------------------------------- arpegios (Pilar 2 y 4)
// Arpegio desde la tónica en la 6ta o 5ta cuerda: las notas del acorde de esa cuerda hacia las agudas,
// en la zona de la figura del acorde (cada altura una sola vez, en la cuerda más cercana al centro de la mano).
export function arpMarks(root, type, string = 6, { fret = null } = {}) {
  const ch = chordById(type === 'dim7' ? 'dim7' : type);
  const r = fret ?? chordFret(root, SHAPES[string][type] ? type : 'mayor', string);
  const rpc = notePc(root);
  const pcs = new Map(ch.intervals.map((iv) => [mod(rpc + ivSemis(iv)), iv]));
  const rootMidi = OPEN_MIDI[string] + r;
  const c = r + 1.5;
  const best = new Map();
  for (let s = string; s >= 1; s--) {
    for (let f = Math.max(0, r - 1); f <= r + 5; f++) {
      const m = OPEN_MIDI[s] + f;
      if (m < rootMidi || !pcs.has(mod(m))) continue;
      const d = Math.abs(f - c);
      const cur = best.get(m);
      if (!cur || d < cur.d - 1e-9) best.set(m, { s, f, d });
    }
  }
  const spell = speller(root, ch.intervals);
  return [...best.entries()].sort((a, b) => a[0] - b[0]).map(([m, p]) => {
    const iv = pcs.get(mod(m));
    const label = prefs.labels === 'note' ? nn(spell(mod(m))) : iv;
    return iv === '1' ? { s: p.s, f: p.f, label, color: COL.maj } : { s: p.s, f: p.f, label, shape: 'num' };
  });
}
export function arpFig(root, type, string = 6, opts = {}) {
  const marks = arpMarks(root, type, string, opts);
  const lo = Math.min(...marks.map((m) => m.f)), hi = Math.max(...marks.map((m) => m.f));
  return V.fretboard(marks, { names: stringNames(), label: opts.title || `Arpegio de ${chordName(root, type)}`, from: Math.max(0, lo - 1), to: Math.max(hi, lo + 4) });
}
