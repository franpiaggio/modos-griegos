// Mano que pisa el diapasón. El cero indica una cuerda al aire o apagada.
// Las indicaciones de púa y de mano derecha (mark) no dicen qué dedo pisa.
const digits = [1, 2, 3, 4];
const id = x => String(x?.id ?? x ?? '');
const fret = n => Number(n?.f) > 0 ? Number(n.f) : 0;
const digit = x => digits.includes(Number(x)) ? Number(x) : 0;

// En los ejercicios cromáticos el par de dedos es parte de la consigna.
// El resto de las indicaciones se obtiene de la geometría de cada frase.
export function hasWrittenFingers(seq, { variant, heading } = {}) {
  const name=id(variant), title=String(heading || variant?.label || seq[0]?.ann || '');
  return /^(?:2n-)?[1-4]-?[1-4]$|^1234/.test(name) || /dedos\s+[1-4]\s*[-–]\s*[1-4]/i.test(title);
}
function written(seq, { exercise, variant, heading }) {
  const ex = id(exercise), name = id(variant);
  const title = String(heading || variant?.label || seq[0]?.ann || '');
  const pair = name.match(/^(?:2n-)?([1-4])-?([1-4])$/)
    || title.match(/dedos\s+([1-4])\s*[-–]\s*([1-4])\b(?!\s*[-–])/i);
  const out = [];
  const single = i => seq[i]?.notes?.length === 1 ? seq[i].notes[0] : null;
  if (ex === 'acorde-mayor-menor' || ex.includes('salto-de-cuerda-acordes')) {
    // Sostener la forma de Mi con cejilla al arpegiar en vez de trasladar
    // el anular entre las cuerdas quinta y cuarta en cada salto.
    for (let i = 0; i < seq.length; i += 8) {
      const group = seq.slice(i, i + 8).map(e => e.notes?.[0]);
      const root = group.find(n => n?.s === 6 || n?.s === 2)?.f;
      if (!root) continue;
      group.forEach((n, j) => {
        if (n) out[i + j] = n.f === root ? 1 : n.s === 5 ? 3 : n.s === 3 ? 2 : 4;
      });
    }
  } else if (pair) {
    const a = +pair[1], b = +pair[2];
    for (let i = 0; i < seq.length; i += 2) {
      const up = single(i + 1) ? fret(single(i)) < fret(single(i + 1)) : fret(single(i)) === a;
      out[i] = up ? a : b;
      out[i + 1] = up ? b : a;
    }
  } else if (ex.includes('patrones-cromaticos')) {
    for (let i = 0; i < seq.length; i += 4) {
      const group = [0, 1, 2, 3].map(k => single(i + k));
      if (group.some(n => !n)) continue;
      if (new Set(group.map(n => n.s)).size === 4) {
        // Patrón vertical desplazado por el mástil.
        for (let j = 0; j < 4; j++) out[i + j] = j + 1;
      } else {
        // En la hoja del autor el par 3–4 también aparece en trastes 4–5.
        for (const j of [0, 2]) {
          const a = group[j], b = group[j + 1];
          const offset = a.f === 4 && b.f === 5 ? 1 : 0;
          out[i + j] = a.f - offset;
          out[i + j + 1] = b.f - offset;
        }
      }
    }
  } else if (ex.includes('ligados-cromaticos') || name.startsWith('1234') || /dedos\s+1-2-3-4/i.test(title)) {
    for (let i = 0; i < seq.length; i += 4) {
      const frets = [0, 1, 2, 3].map(k => fret(single(i + k)));
      const shift = new Set(frets).size === 4 ? Math.min(...frets) - 1 : 0;
      frets.forEach((f, k) => { out[i + k] = f - shift; });
    }
  }
  return out;
}

// Cada alternativa tiene una posición de referencia (traste del índice).
// El índice o el meñique pueden extenderse un traste en las escalas de cinco trastes.
function melody(n, fixed, tech) {
  const choices = [];
  for (const d of fixed ? [fixed] : digits) {
    if (!fixed && d > n.f) continue;
    const pos = Math.max(1, n.f - d + 1);
    const bend = n.to != null || tech === 'b';
    const cost = (d - 1) * .12 + (bend ? 3.5 : n.vib ? .22 : 0) * Math.abs(3 - d);
    choices.push({ pos, ds: [d], cost });
    if (d === 1 || (d === 4 && pos > 1)) {
      choices.push({ pos: pos + (d === 1 ? 1 : -1), ds: [d], cost: cost + 1.1 });
    }
  }
  return choices;
}

// En un acorde solo se comparte un dedo si forma una cejilla posible. No puede
// atravesar una cuerda que deba sonar al aire o en un traste anterior.
function chord(notes, fixed) {
  const order = notes.map((n, i) => ({ i, f: fret(n), s: n.s }))
    .filter(n => n.f).sort((a, b) => a.f - b.f || b.s - a.s);
  const ds = notes.map(() => 0);
  const choices = [];
  function assign(k, penalty) {
    if (k === order.length) {
      const bases = order.map(n => n.f - ds[n.i] + 1).sort((a, b) => a - b);
      const pos = Math.max(1, bases[Math.floor(bases.length / 2)]);
      const stretch = bases.reduce((sum, b) => sum + Math.abs(pos - b), 0);
      choices.push({ pos, ds: ds.slice(), cost: penalty + stretch * .55 });
      return;
    }
    const n = order[k], prev = order[k - 1];
    for (const d of fixed[n.i] ? [fixed[n.i]] : digits) {
      const prior = prev && ds[prev.i];
      if (prev && (d < prior || (d === prior && n.f !== prev.f))) continue;
      const shared = d === prior;
      if (shared && notes.some(p => p.s > n.s && p.s < prev.s && p.f != null && +p.f < n.f)) continue;
      ds[n.i] = d;
      assign(k + 1, penalty + d * .08 + (shared ? (d === 1 ? 1.1 : 1.8) : 0));
    }
  }
  assign(0, 0);
  // Una digitación explícita puede cruzar dedos. Conservarla, aun si queda
  // fuera de las posiciones ordinarias que busca el algoritmo.
  if (!choices.length) {
    const pos = order[0].f;
    order.forEach(n => { ds[n.i] = fixed[n.i] || Math.min(4, n.f - pos + 1); });
    choices.push({ pos, ds, cost: 0 });
  }
  return choices;
}

function movement(a, b, prev, next, gap, turn) {
  const shift = Math.abs(b.pos - a.pos);
  const move = shift ? 3.5 + .45 * Math.min(4, shift) : 0;
  if (gap) return move * .35;
  if (prev.notes.length !== 1 || next.notes.length !== 1) return move * .45;
  const n = next.notes[0], p = prev.notes[0];
  const df = n.f - p.f, dd = b.ds[0] - a.ds[0];
  if (n.s !== p.s) return move + (!dd && Math.abs(df) === 1 ? 2 : 0);
  if (next.tech === '/' || next.tech === '\\') return dd ? 24 : move * .1;
  if (!df) return move + (dd ? 6 : 0);
  const ligado = next.tech === 'h' || next.tech === 'p';
  // La altura real manda incluso si una marca de ligado está invertida.
  if (ligado && dd * df <= 0) return move + 30;
  if (!shift && dd * df <= 0) return 14;
  if (turn && !dd && Math.abs(df) === 1) return move * .65;
  if (!dd && Math.abs(df) <= 2) return move + 2;
  if (Math.abs(df) > 4 && !ligado) return move;
  return move + Math.abs(df - dd) * (ligado ? 1 : .35);
}

/**
 * Una fila de dedos por evento, en el orden original de notes. No modifica seq.
 * Prioridad de las fuentes: e.fingers[j], nota.d o nota.finger, consigna y
 * finalmente digitación sugerida. exercise y variant aceptan un id o un objeto.
 */
export function fingerings(seq, options = {}) {
  const hints = written(seq, options);
  const result = seq.map(e => (e.notes || []).map(() => 0));
  // Programación dinámica por frase. Elegir un dedo mirando solo la nota actual
  // hace que la mano se desplace de más al volver por las mismas cuerdas.
  let states = [], previous = -1;
  function finish() {
    let best = states.reduce((a, b) => !a || b.total < a.total ? b : a, null);
    while (best) {
      result[best.index] = best.ds;
      best = best.back;
    }
    states = [];
  }
  seq.forEach((e, i) => {
    const linked = ['h', 'p', '/', '\\'].includes(e.tech);
    if (e.rest || (!linked && e.ann && !/^(simile|≈)$/i.test(e.ann))) finish();
    if (e.rest || !e.notes?.some(fret)) return;
    const fixed = e.notes.map((n, j) => digit(e.fingers?.[j]) || digit(n.d)
      || digit(n.finger) || (e.notes.length === 1 ? digit(hints[i]) : 0));
    const choices = e.notes.length === 1
      ? melody(e.notes[0], fixed[0], e.tech) : chord(e.notes, fixed);
    const n = e.notes[0], after = seq[i + 1]?.notes?.[0];
    const turn = after && n.s === after.s && (n.f - seq[previous]?.notes?.[0]?.f) * (after.f - n.f) < 0;
    for (const b of choices) {
      b.index = i;
      b.total = states.length ? Infinity : b.cost;
      for (const a of states) {
        const total = a.total + b.cost + movement(a, b, seq[previous], e, previous + 1 !== i, turn);
        if (total < b.total) { b.total = total; b.back = a; }
      }
    }
    previous = i;
    states = choices;
  });
  finish();
  return result;
}
