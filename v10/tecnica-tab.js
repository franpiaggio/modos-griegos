// Tablatura mínima: texto -> eventos -> SVG.
// Tokens (separados por espacios):
//   6-5        cuerda 6, traste 5            6-X   nota muerta (apagada)
//   6-5D 6-5U  púa abajo / arriba            6-5p 6-5i 6-5m 6-5a  dedos de mano derecha
//   h1-7       ligado ascendente (hammer)    p1-5  ligado descendente (pull-off)
//   /3-7 \3-5  deslizar hacia arriba/abajo  b2-8(10)  bend hasta la altura del traste 10
//   2-8~       vibrato                        [6-0,5-2]D  acorde (doble cuerda)
//   |          barra de compás                !texto  indicación arriba (pp, ff, PM...)
//   @2         subdivisión desde acá (1 negra, 2 corcheas, 3 tresillos, 4 semicorcheas)
import { OPEN_MIDI } from './theory.js';

const NOTE = /^([hp/\\b]?)(\d)-(\d+|X)(?:\((\d+)\))?(~?)([DUpima]?)$/;

export function parseTab(src) {
  const ev = [];
  let ann = null;
  let sub = null;
  src.trim().split(/\s+/).forEach((tok) => {
    if (tok === '|') { ev.push({ bar: true }); return; }
    if (tok[0] === '!') { ann = tok.slice(1).replace(/_/g, ' '); return; }
    if (tok[0] === '@') { sub = Number(tok.slice(1)); return; }
    let notes = [];
    let mark = '';
    let tech = '';
    if (tok[0] === '[') {
      const m = tok.match(/^\[(.+)\]([DUpima]?)$/);
      notes = m[1].split(',').map((t) => parseNote(t).n);
      mark = m[2];
    } else {
      const p = parseNote(tok);
      notes = [p.n];
      mark = p.mark;
      tech = p.tech;
    }
    ev.push({ notes, mark, tech, ann, sub });
    ann = null;
    sub = null;
  });
  return ev;
}
function parseNote(t) {
  const m = t.match(NOTE);
  if (!m) throw new Error('Token de tablatura inválido: ' + t);
  const s = Number(m[2]);
  const dead = m[3] === 'X';
  return {
    n: { s, f: dead ? null : Number(m[3]), to: m[4] ? Number(m[4]) : null, vib: !!m[5] },
    mark: m[6] || '',
    tech: m[1] || '',
  };
}

const MARK = { D: '⊓', U: 'V' };
const TECH = { h: 'h', p: 'p', '/': '/', '\\': '\\' };
const SUB = { 1: '♩', 2: '♫', 3: '3', 4: '♬' };
const xml = text => String(text).replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+);)/g, '&amp;')
  .replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function tabSvg(ev, { title = '' } = {}) {
  // El reproductor de hojas recorta el margen superior e inferior. Conservamos
  // la altura de las cuerdas y el centro de cada columna para los tres lectores.
  const gy = 13, top = 46, step = 28;
  let x = 20;
  const items = ev.map((e, i) => {
    const item = { ...e, i, x: x + (e.bar ? 4 : step / 2) };
    x += e.bar ? 8 : step;
    return item;
  });
  const w = x + 6;
  const y = s => top + (s - 1) * gy;
  const mid = (y(3) + y(4)) / 2;
  const bottom = y(6) + 22;
  const h = bottom + (ev.some(e => e.sub) ? 14 : 0);
  const out = [`<svg class="tab" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Tablatura ${xml(title)}">`];
  // Un margen propio para TAB mantiene las letras libres de líneas y cifras.
  for (let s = 1; s <= 6; s++) out.push(`<line x1="16" x2="${w - 4}" y1="${y(s)}" y2="${y(s)}" class="tb-l"/>`);
  for (const [k, letter] of [...'TAB'].entries()) {
    out.push(`<text x="8" y="${mid + (k - 1) * gy + 3.5}" class="tb-tab">${letter}</text>`);
  }
  const bar = x => out.push(`<line x1="${x}" x2="${x}" y1="${y(1)}" y2="${y(6)}" class="tb-b"/>`);
  bar(16);
  bar(w - 4);
  items.forEach((it) => {
    const cx = it.x;
    if (it.bar) { bar(cx); return; }
    if (it.ann) {
      // Si la indicación empieza en las últimas notas, alinear su extremo
      // derecho evita cortar nombres como «Posición 3» sin mover la tablatura.
      const end = cx + it.ann.length * 8 > w - 5;
      const anchor = end ? ' style="text-anchor:end"' : '';
      out.push(`<text x="${end ? w - 5 : cx}" y="12" class="tb-ann"${anchor}>${xml(it.ann)}</text>`);
    }
    if (it.sub) out.push(`<text x="${cx}" y="${bottom - 4}" class="tb-sub">${SUB[it.sub] || it.sub}</text>`);
    if (it.mark) out.push(`<text x="${cx}" y="28" class="tb-mark${/[pima]/.test(it.mark) ? ' rh' : ''}">${MARK[it.mark] || it.mark}</text>`);

    // El silencio ocupa un pulso de la subdivisión elegida. El texto comparte
    // el contrato de las notas para poder iniciar la escucha en este paso.
    if (it.rest) {
      out.push(`<rect x="${cx - 12}" y="${mid - 6}" width="24" height="12" rx="3" class="tb-bg" style="fill:#ececf1"/>`);
      out.push(`<text x="${cx}" y="${mid + 3.5}" class="tb-n" data-i="${it.i}" data-rest="true" aria-label="Silencio" style="font-size:11px;font-weight:600">sil.</text>`);
      return;
    }
    // Los ligados y deslizamientos quedan entre los trastes de su cuerda.
    if (TECH[it.tech]) {
      const cy = y(it.notes[0].s);
      const tx = cx - (it.i && !ev[it.i - 1].bar ? 14 : 13);
      out.push(`<rect x="${tx - 4}" y="${cy - 5}" width="8" height="10" class="tb-bg"/>`);
      out.push(`<text x="${tx}" y="${cy + 3}" class="tb-tech" style="font-weight:600">${TECH[it.tech]}</text>`);
    }
    it.notes.forEach((n) => {
      const dead = n.f === null;
      const t = dead ? '×' : String(n.f);
      const bw = t.length > 1 ? 19 : 12;
      out.push(`<rect x="${cx - bw / 2}" y="${y(n.s) - 6}" width="${bw}" height="12" class="tb-bg"/>`);
      out.push(`<text x="${cx}" y="${y(n.s) + 4}" class="tb-n" data-i="${it.i}"${dead ? ' aria-label="Nota apagada"' : ''}>${t}</text>`);
    });
    // El bend y el vibrato tienen su propio espacio, por encima de la primera
    // cuerda y debajo de las indicaciones de púa o de mano derecha.
    const vib = it.notes.some(n => n.vib);
    if (it.tech === 'b') {
      const n = it.notes[0];
      const amount = n.to - n.f === 1 ? '½' : n.to - n.f === 2 ? 'full' : '1½';
      out.push(`<path d="M${cx - 13} 38q5 0 5-7m-2 2 2-2 2 2" class="tb-bend"/>`);
      out.push(`<text x="${cx + 3}" y="38" class="tb-tech" style="font-size:9px">${amount}${vib ? '~' : ''}</text>`);
    } else if (vib) {
      out.push(`<text x="${cx}" y="38" class="tb-tech">~~</text>`);
    }
  });
  out.push('</svg>');
  return out.join('');
}

// Alturas y duración en pulsos. La subdivisión @ se mantiene hasta la próxima
// indicación, incluso si hay barras de compás, notas apagadas o silencios.
export function tabNotes(ev, baseSub = 1) {
  let sub = baseSub;
  const list = [];
  ev.forEach((e, i) => {
    if (e.bar) return;
    if (e.sub) sub = e.sub;
    const midis = e.rest ? [] : e.notes.filter(n => n.f !== null).map(n => OPEN_MIDI[n.s] + (n.to ?? n.f));
    list.push({ midis, dur: 1 / sub, i });
  });
  return list;
}
