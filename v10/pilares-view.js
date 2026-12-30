// Dibuja el contenido de un pilar (pilares.js): texto, figuras en el mástil, tablas, secuencias que suenan,
// tareas que se marcan y hojas PDF del autor. bind() conecta los botones y selectores.
import { esc, prefs, store, toast, ICON } from './ui.js';
import { pvButton, pvPanel, bindPreviews } from './preview.js';
import { icon } from './icons.js';
import { note, noteName, notePc, transpose, spellAll, scaleById, chordById, ivSemis, intervalBetween, LETTERS } from './theory.js';
import * as V from './viz.js';
import * as F from './figuras.js';
import * as audio from './audio.js';
import { materialById, FILES } from './material.js';
import { sheetsHtml, bindSheets, findMat, stopHoja } from './hoja.js';
import { MODE_CHAR, midis, scaleMidis } from './pilares-gen.js';
import { taskDone, toggleTask, tecTasks } from './logros.js';
import { EXERCISES as TEC } from './tecnica-ejercicios.js';

const nn = (n) => noteName(n, prefs.notation);
const mod = (n) => ((n % 12) + 12) % 12;

// ---------------------------------------------------------------- cifrados del programa (C, Am, G7, C7M, Bm7b5, G#dim)
// '°' (tríada disminuida de los enlaces modales) se escribe 'dim' igual que el autor, pero suena sin la 7ma
const SUF = { '': 'mayor', m: 'menor', 7: '7', '7M': 'maj7', m7: 'm7', m7b5: 'm7b5', 'm7♭5': 'm7b5', dim: 'dim7', '°': 'dim' };
export function parseChord(sym) {
  const m = String(sym).match(/^([A-G])([#b♭]?)(.*)$/);
  if (!m || !(m[3] in SUF)) return null;
  return { root: note(LETTERS.indexOf(m[1]), m[2] === '#' ? 1 : m[2] ? -1 : 0), type: SUF[m[3]] };
}
// En la notación elegida: Do, Lam, Sol7, Do7M, Sim7b5, Sol#dim (como escribe el autor)
export function chordSym(sym) {
  const c = parseChord(sym);
  return c ? F.chordName(c.root, c.type) : sym;
}
function chordMidis(sym) {
  const c = parseChord(sym);
  if (!c) return [];
  let r = 48 + notePc(c.root);
  if (r > 54) r -= 12;
  return chordById(c.type).intervals.map((iv) => r + ivSemis(iv));
}
// la base que está sonando (su botón dice "Parar")
let baseBtn = null, playbackTimer;
export function stopBase() {
  clearTimeout(playbackTimer);
  audio.hush();
  if (!baseBtn) return;
  baseBtn.classList.remove('on');
  baseBtn.setAttribute('aria-pressed','false');
  baseBtn.setAttribute('aria-label',baseBtn.dataset.name||baseBtn.dataset.label);
  baseBtn.innerHTML = icon('play')+'<span>'+esc(baseBtn.dataset.label)+'</span>';
  baseBtn.closest('.pl-seq')?.querySelectorAll('.pl-bars li.on').forEach((li) => li.classList.remove('on'));
  baseBtn = null;
}
const playBtn = (data, label = 'Escuchar') => `<div class="pl-audio">
  <button class="pl-play plain" data-play="${esc(JSON.stringify(data))}" data-label="${esc(label)}" aria-pressed="false" aria-label="${esc(label)}">${icon('play')}<span>${esc(label)}</span></button>
  <button class="plain pl-toggle" type="button" aria-pressed="false" title="Repetir este ejemplo sin límite"><b aria-hidden="true">∞</b> Bucle</button>
</div>`;
// Un ejemplo suelto, sin bucle: una escala nota por nota o un acorde, a piano
const hearBtn = (notes, name) => `<div class="pl-audio"><button class="pl-play plain" data-play="${esc(JSON.stringify({ notes }))}" data-label="Escuchar" data-name="${esc(`Escuchar ${name}`)}" aria-pressed="false" aria-label="${esc(`Escuchar ${name}`)}">${icon('play')}<span>Escuchar</span></button></div>`;

function playExample(pb) {
  const was = pb === baseBtn;
  stopBase();
  if (was) return;
  stopHoja();
  const d=JSON.parse(pb.dataset.play);
  const loop=pb.closest('.pl-audio').querySelector('.pl-toggle');
  const repeating=()=>loop?.getAttribute('aria-pressed')==='true';
  baseBtn=pb;
  pb.classList.add('on');
  pb.setAttribute('aria-pressed','true');
  pb.setAttribute('aria-label','Parar');
  pb.innerHTML=ICON.stop+'<span>Parar</span>';
  const ctx=audio.getCtx();
  audio.preloadPiano();
  const bars=d.base?.map(bar=>bar.map(chordMidis));
  const items=pb.closest('.pl-seq')?.querySelectorAll('.pl-bars li');
  function playPass(at) {
    if(pb!==baseBtn) return;
    let duration;
    if(Array.isArray(d)) {
      duration=audio.pianoSeq(d.map(chordMidis),{step:.9});
    } else if(d.notes) {
      duration=audio.pianoSeq(d.notes,{step:.34});
    } else if(d.ext) {
      const [[r,t],...over]=d.ext;
      const toM = (n, tp) => { let x = 48 + notePc(noteOf(n)); if (x > 54) x -= 12; return chordById(tp).intervals.map((iv) => x + ivSemis(iv)); };
      duration=audio.overPad(toM(r,t),over.flatMap(([n,tp])=>toM(n,tp).map(m=>m+12)),{step:.32});
    } else if(bars) {
      // Reservar la próxima vuelta en el mismo reloj musical, sin un silencio entre compases.
      duration=audio.base(bars,{at,onBar:i=>{
        if(i!==null && baseBtn===pb) items.forEach((li,k)=>li.classList.toggle('on',k===i));
      }});
    }
    const end=at+duration;
    function boundary() {
      if(pb!==baseBtn) return;
      if(repeating()) playPass(Math.max(end,ctx.currentTime+.01));
      else if(ctx.currentTime<end) playbackTimer=setTimeout(boundary,(end-ctx.currentTime)*1000+5);
      else stopBase();
    }
    playbackTimer=setTimeout(boundary,Math.max(0,(end-ctx.currentTime-(bars ? .12 : 0))*1000));
  }
  playPass(ctx.currentTime+.06);
}

// ---------------------------------------------------------------- figuras
const figure = (svg, cap = '', cls = '') => `<figure class="pl-fig ${cls}">${svg}${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
const KEYS12 = [0, 7, 2, 9, 4, 11, 5, 10, 3, 8, 1, 6]; // círculo de quintas, desde Do
const MAJ_NAMES = [note(0), note(0, 1), note(1), note(2, -1), note(2), note(3), note(3, 1), note(4), note(5, -1), note(5), note(6, -1), note(6)];
const MAJ_BY_PC = { 0: note(0), 7: note(4), 2: note(1), 9: note(5), 4: note(2), 11: note(6), 5: note(3), 10: note(6, -1), 3: note(2, -1), 8: note(5, -1), 1: note(1, -1), 6: note(3, 1) };
const keyLabel = (rel, kind) => {
  const maj = MAJ_BY_PC[mod(rel)];
  const min = transpose(maj, '6');
  return kind === 'armonica' || kind === 'blues' || kind === 'mixo' ? `${nn(min)} menor` : `${nn(maj)} mayor / ${nn(min)} menor`;
};
function posGrid(kind, rel, list = null) {
  const idx = list || [...Array(F.POS_COUNT[kind]).keys()];
  return idx.map((i) => figure(F.posFig(kind, i, { rel, title: `Posición ${i + 1}` }), `Posición ${i + 1} · desde el traste ${F.posFret(kind, i, rel)}`)).join('');
}
function noteOf(name) { const c = parseChord(name); return c ? c.root : note(0); }

function figHtml(b) {
  switch (b.k) {
    case 'chords':
      // 7 u 8 figuras no entran en una fila: van de a 4 por fila (4 + 3 o 4 + 4), parejas y centradas
      return `<div class="pl-chords${b.items.length > 6 ? ' by4' : ''}">${b.items.map(([sym, type, s]) => figure(F.chordBox(parseChord(sym).root, type, s, { name: chordSym(sym) }), `${s}ta cuerda`, 'cb')).join('')}</div>${b.cap ? `<p class="pl-cap">${b.cap}</p>` : ''}`;
    case 'pos': {
      const rels = b.rels || [0];
      const body = rels.map((rel) => b.list.map((i) => figure(F.posFig(b.kind, i, { rel, title: `Posición ${i + 1}` }), `${rels.length > 1 ? `${keyLabel(rel, b.kind)} · ` : ''}Posición ${i + 1}`)).join('')).join('');
      return `<div class="pl-grid">${body}</div><div class="pl-cap">${b.legend ? F.legend(b.legend) : ''}${b.cap ? `<span>${b.cap}</span>` : ''}</div>`;
    }
    case 'posAll': {
      const opts = KEYS12.map((pc) => `<option value="${pc}">${esc(keyLabel(pc, b.kind))}</option>`).join('');
      return `<div class="pl-posall" data-kind="${b.kind}">
        <div class="pl-tools"><label>Tonalidad <select data-rel>${opts}</select></label>${F.legend(b.legend || ['maj', 'min'])}</div>
        <div class="pl-grid" data-grid>${posGrid(b.kind, 0)}</div></div>`;
    }
    case 'steps': {
      const r = noteOf(b.root);
      const sc = scaleById(b.scale);
      const names = spellAll(r, sc.intervals).map(nn);
      return figure(V.steps([...names, names[0]], sc.intervals, { label: b.cap || sc.name, mark: new Set(b.mark || []) }), b.cap || '', 'wide') + hearBtn(scaleMidis(r, sc.intervals), `${nn(r)} ${{ jonico: 'mayor', eolico: 'menor' }[b.scale] || sc.name.toLowerCase()}`);
    }
    case 'full':
      return figure(F.fullNeck(b.scale, noteOf(b.tonic), { maj: b.maj ? notePc(noteOf(b.maj)) : null, min: b.min ? notePc(noteOf(b.min)) : null }), `${F.legend([...(b.maj ? ['maj'] : []), ...(b.min ? ['min'] : [])], false)}${b.cap ? `<span>${b.cap}</span>` : ''}`, 'full');
    case 'arps':
      return `<div class="pl-grid arps">${b.items.map(([sym, type]) => figure(F.arpFig(parseChord(sym).root, type, b.string), `${chordSym(sym)} · tónica en ${b.string}ta`)).join('')}</div>${b.cap ? `<p class="pl-cap">${b.cap}</p>` : ''}`;
    case 'chordArp':
      return b.items.map(([sym, type, s]) => `<div class="pl-pair">${figure(F.chordBox(parseChord(sym).root, type, s, { name: chordSym(sym) }), 'Acorde', 'cb')}${figure(F.arpFig(parseChord(sym).root, type, s), `Arpegio de ${chordSym(sym)}: tónica en ${s}ta cuerda`)}</div>`).join('');
    case 'stacks':
      return `<div class="pl-row">${b.items.map(([r, t]) => {
        const root = noteOf(r);
        const ch = chordById(t);
        const ns = spellAll(root, ch.intervals);
        const name = `${nn(root)}${t === 'dim' ? ' disminuido' : t === 'menor' ? ' menor' : ' mayor'}`;
        return `<div class="pl-hear">${figure(V.stack(ch.intervals.map((iv, i) => ({ name: nn(ns[i]), iv })), ns.slice(1).map((x, i) => intervalBetween(ns[i], x).id), { label: `${nn(root)} por terceras` }), `${name}: ${ns.map(nn).join(' - ')}`, 'sm')}${hearBtn([midis(root, t)], name)}</div>`;
      }).join('')}</div>`;
    case 'circle': {
      const names = KEYS12.map((pc) => nn(MAJ_BY_PC[pc]));
      const minors = KEYS12.map((pc) => nn(transpose(MAJ_BY_PC[pc], '6')) + 'm');
      return figure(V.fifths(names, minors, { label: 'Círculo de quintas', duo: true }), '<span class="cf-key"><i class="maj"></i>Tonalidades mayores (afuera)</span><span class="cf-key"><i class="min"></i>Relativas menores (adentro)</span><span>Sentido horario: se suman sostenidos. Antihorario: se suman bemoles.</span>', 'circle');
    }
    case 'secondary':
      return `<div class="pl-chords">${[['A7', 'Dm'], ['B7', 'Em'], ['C7', 'F'], ['D7', 'G']].map(([d, t]) => {
        const dc = parseChord(d), tc = parseChord(t);
        return `<div class="pl-res">${figure(F.chordBox(dc.root, '7', 5, { name: chordSym(d) }), '', 'cb')}<span class="pl-arrow" aria-hidden="true">→</span>${figure(F.chordBox(tc.root, tc.type, 6, { name: chordSym(t) }), '', 'cb')}${playBtn([d, t], `Escuchar ${chordSym(d)} → ${chordSym(t)}`)}</div>`;
      }).join('')}</div><p class="pl-cap">V/II, V/III, V/IV y V/V en Do: cada dominante resuelve una 5ta abajo.</p>`;
    case 'dimMove':
      return `<div class="pl-chords">${[['G#', 4], ['B', 7], ['D', 10], ['F', 13]].map(([r, f]) => figure(F.chordBox(noteOf(r), 'dim7', 6, { name: `${nn(noteOf(r))}dim`, fret: f }), `traste ${f}`, 'cb')).join('')}</div><p class="pl-cap">La misma figura movida de a un tono y medio (3 trastes): las mismas cuatro notas, en otro orden.</p>`;
    case 'dorianInMinor':
      return `<div class="pl-grid">${figure(F.posFig('mayor', 2, { rel: 0, maj: false, title: 'La menor' }), 'La menor: la posición con tónica en la 6ta cuerda (traste 5)')}${figure(F.modeFig('dorico', note(1), 5), `${nn(note(1))} dórico con tónica en la 5ta cuerda: es la misma posición, con otro punto de partida`)}</div><div class="pl-cap">${F.legend(['maj', 'min'])}</div>`;
    default:
      return '';
  }
}

// ---------------------------------------------------------------- bloques
const MODES = ['jonico', 'dorico', 'frigio', 'lidio', 'mixolidio', 'eolico', 'locrio'];
const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const BASE7 = { jonico: 'maj7', dorico: 'm7', frigio: 'm7', lidio: 'maj7', mixolidio: '7', eolico: 'm7', locrio: 'm7b5' };
const MODE_MARK = { jonico: [], dorico: [5], frigio: [1], lidio: [3], mixolidio: [6], eolico: [5], locrio: [4] };
const degRoot = (i) => transpose(note(0), ['1', '2', '3', '4', '5', '6', '7'][i]);

function modePanel(i) {
  const id = MODES[i];
  const r = degRoot(i);
  const sc = scaleById(id);
  return `<h4>${nn(r)} ${sc.name} · acorde base ${F.chordName(r, BASE7[id])}</h4>
    <div class="pl-grid">${figure(F.modeFig(id, r, 6), 'Tónica en 6ta cuerda')}${figure(F.modeFig(id, r, 5), 'Tónica en 5ta cuerda')}</div>
    <div class="pl-chords">${[6, 5].map((s) => figure(F.chordBox(r, BASE7[id], s), `${s}ta cuerda`, 'cb')).join('')}</div>`;
}
function degreePanel(i, s) {
  const id = MODES[i];
  const r = degRoot(i);
  return `<div class="pl-triad">${figure(F.chordBox(r, BASE7[id], s), 'Acorde', 'cb')}${figure(F.arpFig(r, BASE7[id], s), `Arpegio de ${F.chordName(r, BASE7[id])}`)}${figure(F.modeFig(id, r, s), `${nn(r)} ${scaleById(id).name}`)}</div>`;
}
function extTable(b) {
  const r = noteOf(b.base[0]);
  const cols = [[r, b.base[1]], ...b.over.map(([n, t]) => [noteOf(n), t])];
  // filas por terceras desde la fundamental: 1 3 5 7 9 11 (13 si hace falta)
  const steps = ['1', '3', '5', '7', '9', '11', '13'];
  const letterAt = (k) => (r.l + 2 * k) % 7;
  const colNotes = cols.map(([cr, t]) => chordById(t).intervals.map((iv) => transpose(cr, iv)));
  const rows = [];
  for (let k = 0; k < 7; k++) {
    const cells = colNotes.map((ns) => ns.find((n) => n.l === letterAt(k)) || null);
    if (cells.every((x) => !x)) continue;
    const any = cells.find(Boolean);
    const ivName = (() => { const d = mod(notePc(any) - notePc(r)); const base = { 1: 0, 3: 4, 5: 7, 7: 11, 9: 2, 11: 5, 13: 9 }[steps[k]]; const diff = mod(d - base); return (diff === 1 ? '#' : diff === 11 ? 'b' : diff === 10 ? 'bb' : '') + steps[k]; })();
    rows.push({ iv: ivName, cells, res: any });
  }
  rows.reverse();
  // el cifrado del resultado se escribe como el autor (C11M, F7M(#11), E7b9/11), con la fundamental en la notación elegida
  const resName = !b.result ? 'Suma' : b.result.replace(/^([A-G])([#b]?)/, (m0, l, a) => nn(note(LETTERS.indexOf(l), a === '#' ? 1 : a === 'b' ? -1 : 0)));
  // un arpegio de encima puede llevar el nombre que le da el autor (['C', 'maj7', 'C']: el Do con su Si agregado)
  const head = [F.chordName(r, b.base[1]), ...b.over.map(([n, t, name]) => (name ? nn(noteOf(name)) : F.chordName(noteOf(n), t))), resName];
  // sin mástil al lado (el autor pidió sacarlo): la tabla y el botón para escuchar
  return `<div class="pl-ext">
    <table class="pl-table grid ext"><thead><tr>${head.map((x) => `<th>${esc(x)}</th>`).join('')}<th class="iv">Grado</th></tr></thead>
    <tbody>${rows.map((x) => `<tr>${x.cells.map((c) => `<td>${c ? esc(nn(c)) : ''}</td>`).join('')}<td class="res">${esc(nn(x.res))}</td><td class="iv">${esc(x.iv)}</td></tr>`).join('')}</tbody></table>
    <div class="pl-ext-side">${playBtn({ ext: [[b.base[0], b.base[1]], ...b.over.map(([n, t]) => [n, t])] }, 'Escuchar acorde y arpegios')}</div>
    ${b.clash ? '<p class="pl-warn">Este caso trae un problema: ver la explicación.</p>' : ''}
  </div>`;
}
function tasksHtml(b, chId) {
  const done = taskDone(b.id);
  return `<div class="pl-tasks" data-task="${b.id}" data-ch="${chId}"><h4>${icon('check')}<span>${esc(b.title)}</span><small>${done.size} de ${b.items.length}</small></h4>
    <ul>${b.items.map((it, i) => `<li class="${done.has(i) ? 'is-done' : ''}"><label><input type="checkbox" data-i="${i}" ${done.has(i) ? 'checked' : ''}><span>${it}</span></label></li>`).join('')}</ul></div>`;
}
function matHtml(b) {
  // las hojas del autor se abren acá mismo: tablatura, mástil y sonido, y la hoja original en la copia local
  return sheetsHtml(b.ids.map(materialById).filter(Boolean));
}
// Escalas y arpegios: la hoja de Información se abre acá (preview.js). Herramientas y prácticas: van a su sección,
// y el botón dice a cuál.
function linkHtml([kind, id, label]) {
  if (kind === 'escala' || kind === 'arpegio') return pvButton({ kind, id, r: 0, label });
  const [href, where, ico] = kind === 'teoria' ? [`#/teoria/${id}/practica`, 'Teoría', 'teoria'] : [`#/tecnica/${id}`, 'Técnica', 'tecnica'];
  return `<a class="pl-link go" href="${href}">${icon(ico)}<span>${esc(label)}</span><small>${where}</small>${ICON.next}</a>`;
}
function seqHtml(b) {
  const bars = b.ch.map((bar) => bar.split(' '));
  return `<div class="pl-seq"><div class="pl-seq-h"><b>${esc(b.title)}</b>${playBtn({ base: bars }, 'Escuchar la base')}</div>
    <ol class="pl-bars" style="--n:${bars.length}">${bars.map((bar, i) => `<li><span class="ch">${bar.map((x) => esc(chordSym(x))).join(' <i>·</i> ')}</span>${b.deg?.[i] ? `<small>${esc(b.deg[i])}</small>` : ''}</li>`).join('')}</ol></div>`;
}
// Blues de 12 compases: cifrado americano (Am, Dm, E7) y, debajo de cada acorde, su grado (1, 4 o 5), como pidió el autor
const BLUES_DEG = { 0: '1', 5: '4', 7: '5' };
function bluesHtml(b) {
  const t = notePc(parseChord(b.ch[0]).root);
  return `<div class="pl-seq blues"><div class="pl-seq-h"><b>${esc(b.title)}</b>${playBtn({ base: b.ch.map((c) => [c]) }, 'Escuchar la base')}</div>
    <ol class="pl-bars b12">${b.ch.map((c) => `<li><span class="ch">${esc(c)}</span><small>${BLUES_DEG[mod(notePc(parseChord(c).root) - t)] || ''}</small></li>`).join('')}</ol></div>`;
}
function modesHtml() {
  return `<div class="pl-modes">${MODES.map((id, i) => {
    const r = degRoot(i);
    const sc = scaleById(id);
    const names = spellAll(r, sc.intervals).map(nn);
    return `<article class="pl-mode"><div class="pl-mode-h"><h4><span class="rn">${ROM[i]}</span>${sc.name}</h4>${hearBtn(scaleMidis(r, sc.intervals), `${nn(r)} ${sc.name.toLowerCase()}`)}</div><p>${MODE_CHAR[id]}</p>${figure(V.steps([...names, names[0]], sc.intervals, { label: `${nn(r)} ${sc.name}`, mark: new Set(MODE_MARK[id]) }), `${nn(r)} ${sc.name.toLowerCase()} · acorde ${F.chordName(r, BASE7[id])}`, 'wide')}</article>`;
  }).join('')}</div>`;
}
function modeTableHtml(b) {
  const C = note(0);
  return b.groups.map(([title, ids]) => `<div class="pl-tw"><table class="pl-table grid modes"><caption>${esc(title)}</caption><tbody>${ids.map((id) => {
    const sc = scaleById(id);
    const ns = spellAll(C, sc.intervals);
    const mark = new Set(MODE_MARK[id]);
    return `<tr><th>${sc.name}</th>${ns.map((n, k) => `<td class="${mark.has(k) ? 'mk' : ''}">${esc(nn(n))}</td>`).join('')}</tr>`;
  }).join('')}</tbody></table></div>`).join('');
}
function modalHtml(b) {
  return `<div class="pl-modal">${b.items.map((m) => `<article class="pl-mode"><h4>${esc(m.title)}</h4><p>${esc(m.d)}</p>
    ${m.seqs.map((s, k) => seqHtml({ title: `Enlace ${k + 1}`, ch: s })).join('')}
    <div class="pl-modal-fig">${figure(F.modeFig(m.mode, note(0), 5), `${nn(note(0))} ${scaleById(m.mode).name.toLowerCase()} con tónica en 5ta cuerda`)}</div>
    <p class="pl-tip"><b>Tip:</b> ${esc(m.tip)}</p></article>`).join('')}</div>`;
}
// Pilar 5: los ejercicios de un grupo, cada uno con el texto del autor, sus hojas y la casilla de rutina
function tecexHtml(b, chId) {
  const t = tecTasks();
  const done = taskDone(t.id);
  const seen = new Set(); // una hoja que sirve para varios ejercicios aparece una sola vez, en el primero
  return TEC.filter((e) => e.group === b.group).map((e) => {
    const i = TEC.indexOf(e);
    const on = done.has(i);
    const mats = (e.material || []).map(findMat).filter((m) => m && !seen.has(m.id));
    mats.forEach((m) => seen.add(m.id));
    return `<article class="pl-ex${on ? ' is-done' : ''}" id="ej-${e.id}" data-task="${t.id}" data-ch="${chId}">
      <div class="pl-ex-h"><h3>${e.name}</h3><label class="pl-ex-done"><input type="checkbox" data-i="${i}" ${on ? 'checked' : ''}><span>En mi rutina</span></label></div>
      <p>${e.desc}</p>
      ${e.steps?.length ? `<ul class="pl-ul">${e.steps.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}
      ${(e.notes || []).map((x) => `<aside class="pl-note"><b>Nota:</b> ${x}</aside>`).join('')}
      ${sheetsHtml(mats)}
    </article>`;
  }).join('');
}

function blockHtml(b, chId) {
  switch (b.t) {
    case 'p': return `<p>${b.x}</p>`;
    case 'note': return `<aside class="pl-note"><b>${esc(b.label)}:</b> ${b.x}</aside>`;
    case 'ul': return `<ul class="pl-ul">${b.items.map((x) => `<li>${x}</li>`).join('')}</ul>`;
    case 'h': return `<h3>${b.x}</h3>`;
    case 'fig': return figHtml(b);
    case 'table': {
      const cell = (x) => esc(b.chords ? chordSym(x) : x);
      // hl: notas marcadas en color en toda la tabla ({ Si: 'r', Fa: 'b' } = Si en rojo y Fa en azul)
      const td = (x) => `<td${b.hl?.[x] ? ` class="hl-${b.hl[x]}"` : ''}>${b.cls === 'pl-opts' ? esc(x) : cell(x)}</td>`;
      const head = b.spanHead ? `<tr><th colspan="${b.rows[0].length}">${esc(b.head[0])}</th></tr>` : `<tr>${b.head.map((x) => `<th>${cell(x)}</th>`).join('')}</tr>`;
      return `<div class="pl-tw"><table class="pl-table ${b.cls || ''}">${b.caption ? `<caption>${esc(b.caption)}</caption>` : ''}<thead>${head}</thead><tbody>${b.rows.map((r) => `<tr>${r.map((x, k) => (k === 0 && b.firstCol ? `<th>${esc(x)}</th>` : td(x))).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    case 'seq': return seqHtml(b);
    case 'blues': return bluesHtml(b);
    case 'tasks': return tasksHtml(b, chId);
    case 'mat': return matHtml(b);
    case 'track': return `<a class="pl-track" href="https://www.youtube.com/results?search_query=${encodeURIComponent(b.x)}" target="_blank" rel="noopener">${icon('play')}<span><small>Base sugerida</small><b>${esc(b.x)}</b></span></a>`;
    case 'links': return `<div class="pv"><div class="pl-links">${b.items.map(linkHtml).join('')}</div>${pvPanel()}</div>`;
    case 'modes': return modesHtml();
    case 'steps4': return `<ol class="pl-steps">${b.items.map((x, i) => `<li><b>Paso ${i + 1}</b><span>${esc(x)}</span></li>`).join('')}</ol>`;
    case 'modePositions': return `<div class="pl-modepos"><div class="seg pl-seg" role="tablist" aria-label="Modo">${MODES.map((id, i) => `<button role="tab" data-mode="${i}" aria-selected="${i === 0}">${scaleById(id).name}</button>`).join('')}</div><div data-panel>${modePanel(0)}</div><div class="pl-cap">${F.legend(['maj', 'min'])}<span>La tónica del modo: en círculo si el modo es mayor, en cuadrado si es menor.</span></div></div>`;
    case 'degreeTriad': return `<div class="pl-degree"><div class="pl-tools"><div class="seg pl-seg" role="tablist" aria-label="Grado">${ROM.map((r, i) => `<button role="tab" data-deg="${i}" aria-selected="${i === 0}">${r}</button>`).join('')}</div><div class="seg pl-seg" aria-label="Cuerda de la tónica"><button data-str="6" aria-pressed="true">6ta cuerda</button><button data-str="5" aria-pressed="false">5ta cuerda</button></div></div><div data-panel>${degreePanel(0, 6)}</div><p class="pl-cap">Cada grado de ${nn(note(0))} mayor: acorde, arpegio y modo con la tónica en dedo 1.</p></div>`;
    case 'modal': return modalHtml(b);
    case 'modeTable': return modeTableHtml(b);
    case 'ext': return extTable(b);
    case 'tecex': return tecexHtml(b, chId);
    default: return '';
  }
}

export const secId = (pl, s, i) => `${pl.id}-s${i + 1}`;
export function sectionHtml(pl, s, i) {
  return `<section class="pl-sec" id="${secId(pl, s, i)}" tabindex="-1"><h2>${s.n ? `<span class="pl-n">${s.n}</span>` : ''}${esc(s.title)}</h2>${s.blocks.map((b) => blockHtml(b, pl.id)).join('')}</section>`;
}
export function pilarHtml(pl, only = null) {
  return pl.secs.map((s, i) => (only && !only.includes(i) ? '' : sectionHtml(pl, s, i))).join('');
}
export function tocHtml(pl) {
  return `<nav class="pl-toc" aria-label="Secciones del pilar"><ol>${pl.secs.map((s, i) => `<li><a href="#${secId(pl, s, i)}" data-sec="${secId(pl, s, i)}">${s.n ? `<b>${s.n}</b>` : ''}<span>${esc(s.title)}</span></a></li>`).join('')}</ol></nav>`;
}

// ---------------------------------------------------------------- interacción
export function bind(el, { onTask = null } = {}) {
  el.addEventListener('click', e=>{
    if(baseBtn && e.target.closest('.sh-play,[data-hj-play],.hj-row,.hj-neck,[data-hj-next],[data-hj-prev]')) stopBase();
  },true);
  bindSheets(el,{onStart:()=>{if(baseBtn)stopBase();}});
  bindPreviews(el);
  el.addEventListener('click', (e) => {
    const toc = e.target.closest('.pl-toc a');
    if (toc) {
      e.preventDefault();
      const t = el.querySelector('#' + CSS.escape(toc.dataset.sec));
      if (t) { t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); t.focus({ preventScroll: true }); }
      return;
    }
    const toggle=e.target.closest('.pl-toggle');
    if(toggle) {
      toggle.setAttribute('aria-pressed',String(toggle.getAttribute('aria-pressed')!=='true'));
      return;
    }
    const pb=e.target.closest('[data-play]');
    if(pb) return playExample(pb);
    const mb = e.target.closest('[data-mode]');
    if (mb) {
      const box = mb.closest('.pl-modepos');
      box.querySelectorAll('[data-mode]').forEach((x) => x.setAttribute('aria-selected', String(x === mb)));
      box.querySelector('[data-panel]').innerHTML = modePanel(Number(mb.dataset.mode));
      return;
    }
    const db = e.target.closest('[data-deg], [data-str]');
    if (db) {
      const box = db.closest('.pl-degree');
      if (db.dataset.deg) box.querySelectorAll('[data-deg]').forEach((x) => x.setAttribute('aria-selected', String(x === db)));
      if (db.dataset.str) box.querySelectorAll('[data-str]').forEach((x) => x.setAttribute('aria-pressed', String(x === db)));
      const i = Number(box.querySelector('[data-deg][aria-selected="true"]').dataset.deg);
      const s = Number(box.querySelector('[data-str][aria-pressed="true"]').dataset.str);
      box.querySelector('[data-panel]').innerHTML = degreePanel(i, s);
    }
  });
  el.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-rel]');
    if (sel) {
      const box = sel.closest('.pl-posall');
      box.querySelector('[data-grid]').innerHTML = posGrid(box.dataset.kind, Number(sel.value));
      return;
    }
    // casillas de tareas: listas (.pl-tasks) o un ejercicio del Pilar 5 (.pl-ex)
    const cb = e.target.closest('[data-task] input[type=checkbox][data-i]');
    if (cb) {
      const box = cb.closest('[data-task]');
      const r = toggleTask(box.dataset.ch, box.dataset.task, Number(cb.dataset.i), cb.checked);
      cb.closest('li, .pl-ex').classList.toggle('is-done', cb.checked);
      const count = box.matches('.pl-tasks') && box.querySelector('h4 small');
      if (count) count.textContent = `${taskDone(box.dataset.task).size} de ${box.querySelectorAll('li').length}`;
      onTask?.(r, box);
    }
  });
}
