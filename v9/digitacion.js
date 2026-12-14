// Mano que pisa el diapasón. El cero indica una cuerda al aire o apagada.
// Las indicaciones de púa y de mano derecha (mark) no dicen qué dedo pisa.
const digits = [1, 2, 3, 4];
const id = x => String(x?.id ?? x ?? '');
const fret = n => Number(n?.f) > 0 ? Number(n.f) : 0;
const digit = x => digits.includes(Number(x)) ? Number(x) : 0;
const slide = e => e?.tech === '/' || e?.tech === '\\';
const legato = e => e?.tech === 'h' || e?.tech === 'p';
const single = e => e?.notes?.length === 1 ? e.notes[0] : null;

// Números de mano izquierda bajo la tablatura de las hojas de Gallardo
// (Pilares 2 y 3). El punto deja a criterio del digitador una indicación
// ausente o contradictoria, como el Am que repite los trastes de G.
const majorFifth = '1422214', minorFifth = '1433214', majorSixth = '14332114', minorSixth = '14331114';
const maj7Fifth = '14212214', m7Fifth = '14313214', dom7Fifth = '14213314';
const halfDimFifth = '14213214', dimFifth = '14213213';
const maj7Sixth = '1421321414', m7Sixth = '1431311414';
const halfDimSixth = '1421313314', dimSixth = '1421313213';
const reverse = s => [...s].reverse().join('');
const both = s => s + reverse(s);
const link = (a,b) => a + reverse(b) + a;
// En las vueltas de la tríada mayor de sexta la última cifra impresa
// es 3 tras un salto de cuatro trastes desde el meñique. Dejar libre el
// último dedo permite retomar el índice de la posición original.
const majorReturn = '4112334.';
const minorLink = '14...14411...4.';
const scores = {
  'triadas-y-dominante-1-arpegios-triadas-en-sexta': [
    majorSixth + majorReturn + both(minorSixth), both(minorSixth) + majorSixth + majorReturn,
    majorSixth + majorReturn + both(minorSixth), both(halfDimSixth)
  ],
  'triadas-y-dominante-2-arpegios-triadas-en-quinta': [
    both(majorFifth) + both(minorFifth), both(minorFifth) + both(majorFifth),
    both(majorFifth) + '.'.repeat(14), both(halfDimFifth)
  ],
  'triadas-y-dominante-3-arpegios-dominantes': [both(dom7Fifth),both(maj7Sixth),both(dom7Fifth),both(maj7Sixth)],
  'triadas-y-dominante-4-articulando-registros': [
    majorFifth + majorReturn + minorLink, minorLink + majorFifth + majorReturn,
    majorFifth + '41......' + minorLink, link(halfDimFifth,halfDimSixth)
  ],
  'con-septima-1-arpegios-septima-en-quinta': [
    both(maj7Fifth) + both(m7Fifth), both(m7Fifth) + both(maj7Fifth), both(dom7Fifth) + both(m7Fifth), both(halfDimFifth).repeat(2)
  ],
  'con-septima-2-arpegios-septima-en-sexta-hoja-1': [both(maj7Sixth),both(m7Sixth),both(m7Sixth),both(maj7Sixth)],
  'con-septima-2-arpegios-septima-en-sexta-hoja-2': [both(maj7Sixth),both(m7Sixth),both(halfDimSixth),both(dimSixth)],
  'con-septima-3-articulando-registros-hoja-1': [link(maj7Fifth,maj7Sixth),link(m7Fifth,m7Sixth),link(m7Fifth,m7Sixth),link(maj7Sixth,maj7Fifth)],
  'con-septima-3-articulando-registros-hoja-2': [link(maj7Sixth,dom7Fifth),link(m7Sixth,m7Fifth),link(halfDimFifth,halfDimSixth),link(dimFifth,dimSixth)],
  'con-septima-4-descensos-y-ascensos-por-escala-hoja-1': [
    maj7Fifth + reverse(m7Fifth), m7Fifth + reverse(maj7Fifth), dom7Fifth + reverse(m7Fifth), halfDimFifth + dimFifth, '.'.repeat(16)
  ],
  'con-septima-4-descensos-y-ascensos-por-escala-hoja-2': [
    maj7Sixth + '414113', '1341' + m7Sixth + '..', '........' + maj7Sixth.slice(0,8),
    '14' + reverse(m7Sixth) + halfDimSixth.slice(0,8) + dimSixth.slice(0,8)
  ]
};

// Se indican los destinos de los deslizamientos en la secuencia sin
// barras. Algunas figuras cambian de renglón durante el desplazamiento.
const shifts = {
  'triadas-y-dominante-4-articulando-registros': [7,22,37,52,67,82],
  'con-septima-3-articulando-registros-hoja-1': [8,34,60,88],
  'con-septima-3-articulando-registros-hoja-2': [10,38],
  'con-septima-4-descensos-y-ascensos-por-escala-hoja-1': [8,16,24,32,40,48],
  'con-septima-4-descensos-y-ascensos-por-escala-hoja-2': [10,20,30,40,50,60],
  'sweep-picking-2-triadas-cueradas-5-y-6': [9,26,43,59],
  'sweep-picking-3-tetradas-cuerdas-5-y-6': [8,16,24,40,48,56,73,82,91,100,109,118]
};
export function scoreArpeggios(events,{exercise,rows}={}) {
  const key = id(exercise).replace(/^ejercicios-(?:arpegios-|4-)/,'');
  const source = scores[key], slides = shifts[key] || [];
  const topSweep = key === 'sweep-picking-1-triadas-cuerda-1-y-2';
  if (!rows || (!source && !slides.length && !topSweep)) return events;
  if (source && (source.length !== rows.length || rows.some((r,k) => r.length !== source[k].length))) return events;
  const written = source?.join('');
  return events.map((e,i) => {
    const n = single(e), prev = single(events[i-1]);
    if (!fret(n)) return e;
    const d = digit(written?.[i]);
    const marked = d && !digit(e.fingers?.[0]) && !digit(n.d) && !digit(n.finger) ? {...e,fingers:[d]} : e;
    // El «simile» del primer barrido repite el pull-off de la prima
    // en cada célula, como en las variantes mayor y menor de Técnica.
    if (topSweep && !e.tech && !e.ann && n.s === 1 && prev?.s === 1 && n.f < prev.f) {
      return {...marked, tech:'p'};
    }
    if (slides.includes(i) && !e.tech && prev?.s === n.s && prev.f !== n.f) {
      return {...marked, tech:n.f > prev.f ? '/' : '\\'};
    }
    return marked;
  });
}

// En los ejercicios cromáticos el par de dedos es parte de la consigna.
// Las cifras de los arpegios originales ya viajan en cada evento.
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
  const at = i => single(seq[i]);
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
      const up = at(i + 1) ? fret(at(i)) < fret(at(i + 1)) : fret(at(i)) === a;
      out[i] = up ? a : b;
      out[i + 1] = up ? b : a;
    }
  } else if (ex.includes('patrones-cromaticos')) {
    for (let i = 0; i < seq.length; i += 4) {
      const group = [0, 1, 2, 3].map(k => at(i + k));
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
      const frets = [0, 1, 2, 3].map(k => fret(at(i + k)));
      const shift = new Set(frets).size === 4 ? Math.min(...frets) - 1 : 0;
      frets.forEach((f, k) => { out[i + k] = f - shift; });
    }
  }
  return out;
}

// Velocidad por cuerda repite dos veces la misma célula antes de desplazar
// la mano. Si la optimizamos nota por nota, la segunda vuelta puede cambiar
// de dedo antes de tiempo. Los tres trastes tienen que estar en una cuerda.
function scaleCells(seq, exercise) {
  const out = [];
  if (!/escalas-por-cuerda|velocidad-en-escalas/.test(id(exercise))) return out;
  for (let i = 0; i + 5 < seq.length; i++) {
    const group = seq.slice(i, i + 6).map(single);
    if (!group.every((p, j) => fret(p) && p.s === group[0].s && p.f === group[j % 3].f)) continue;
    const [a, b, c] = group.map(p => p.f);
    if ((b - a) * (c - b) <= 0 || Math.max(Math.abs(b - a), Math.abs(c - b)) > 2) continue;
    const low = Math.min(a, c), high = Math.max(a, c);
    const middle = b - low === 2 && high - b === 1 ? 3 : 2;
    const top = high - low === 2 ? 3 : 4;
    group.forEach(({ f }, j) => { out[i + j] = f === low ? 1 : f === high ? top : middle; });
    i += 5;
  }
  return out;
}

// Reconocer la figura por las cuerdas y los intervalos de la tab, incluso
// si está transportada o vuelve en sentido contrario. El cifrado también
// aparece sobre ejercicios de escala y por sí solo no define una postura.
function arpeggioCells(seq, exercise) {
  const out = [];
  if (!/arpegio|sweep/.test(id(exercise))) return out;
  const boundary = e => e.rest || slide(e) || (e.ann && !/^(simile|≈)$/i.test(e.ann));
  for (let i = 0; i < seq.length; i++) {
    const first = single(seq[i]);
    if (!fret(first) || seq[i].rest || slide(seq[i])) continue;
    if (first.s === 1) {
      // Barrido en las dos agudas. Al volver a la prima sigue disponible
      // el índice, salvo que deba bascular en el mismo traste.
      const low = single(seq[i + 1]), b = single(seq[i + 2]), back = single(seq[i + 3]);
      if (low?.s !== 1 || b?.s !== 2 || back?.s !== 1 || low.f !== back.f || !fret(low)) continue;
      const span = first.f - low.f, middle = b.f - low.f + 1;
      if (span < 3 || span > 5 || !digit(middle) || seq.slice(i + 1, i + 4).some(boundary)) continue;
      out[i] = 4;
      out[i + 1] = out[i + 3] = 1;
      out[i + 2] = middle;
      i += 3;
      continue;
    }
    if (first.s < 5) continue;
    for (const dir of [1, -1]) {
      const run = [first];
      for (let j = i + dir; seq[j]; j += dir) {
        const n = single(seq[j]), prev = run.at(-1);
        if (!fret(n) || n.s === 1 || n.f < first.f || n.f > first.f + 4) break;
        if (n.s > prev.s || (n.s === prev.s && n.f <= prev.f)) break;
        if (boundary(seq[dir > 0 ? j : j + 1]) || seq[j].rest || slide(seq[j])) break;
        run.push(n);
      }
      const [, third, fifth, octave, high] = run;
      if (third?.s !== first.s || fifth?.s !== first.s - 1) continue;
      if (![3, 4].includes(third.f - first.f) || fifth.f !== first.f + 2) continue;
      // En la tríada mayor con raíz en quinta, el medio rueda por tres
      // cuerdas. En la forma de sexta el anular cubre la quinta y la cuarta.
      const seventh = octave?.s === first.s - 2 && octave.f < fifth.f;
      let pattern;
      if (third.f === first.f + 4) {
        if (first.s === 6) pattern = seventh ? maj7Sixth : majorSixth;
        else if (seventh) pattern = octave.f === first.f ? dom7Fifth : maj7Fifth;
        else if (octave?.s === 3 && octave.f === fifth.f && high?.s === 2 && high.f === fifth.f) pattern = majorFifth;
      }
      run.forEach((n, k) => {
        out[i + dir * k] = digit(pattern?.[k]) || Math.min(4, n.f - first.f + 1);
      });
    }
  }
  return out;
}

// Cada alternativa tiene una posición de referencia (traste del índice).
// El índice o el meñique pueden extenderse un traste en las escalas de cinco trastes.
function melody(n, fixed, tech, linked) {
  const choices = [];
  for (const d of fixed ? [fixed] : digits) {
    // Un ligado o un slide puede llevar incluso el meñique al primer traste.
    if (!fixed && d > n.f && !linked) continue;
    const pos = Math.max(1, n.f - d + 1);
    const bend = n.to != null || tech === 'b';
    const cost = (d - 1) * .12 + (bend ? 3.5 : n.vib ? .22 : 0) * Math.abs(3 - d)
      + Math.max(0, d - n.f) * 2;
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
      // Una cejilla cuesta más que sustituir un solo dedo. Evitar inventarla
      // para retener una nota común cuando hay una postura abierta sencilla.
      assign(k + 1, penalty + d * .08 + (shared ? (d === 1 ? 2.5 : 3.6) : 0));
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
  if (prev.notes.length !== 1 || next.notes.length !== 1) {
    // Solo se puede dejar un dedo en su sitio si coinciden cuerda y traste.
    // Las notas comunes al aire no inmovilizan la mano.
    let changes = 0;
    for (const [j, n] of next.notes.entries()) {
      if (!fret(n)) continue;
      const i = prev.notes.findIndex(p => p.s === n.s && p.f === n.f);
      if (i !== -1 && a.ds[i] !== b.ds[j]) changes++;
    }
    return move * .15 + 1.8 * changes;
  }
  const n = next.notes[0], p = prev.notes[0];
  const df = n.f - p.f, dd = b.ds[0] - a.ds[0];
  if (n.s !== p.s) return move + (!dd && Math.abs(df) === 1 ? 2 : 0);
  if (slide(next)) return dd ? 100 : move * .1;
  if (!df) return move + (dd ? 6 : 0);
  const ligado = legato(next);
  // La altura real manda incluso si una marca de ligado está invertida.
  if (ligado && dd * df <= 0) return move + 100;
  if (!shift && dd * df <= 0) return 14;
  if (turn && !dd && Math.abs(df) === 1) return move * .65;
  if (!dd && Math.abs(df) <= 2) return move + 2;
  if (Math.abs(df) > 4 && !ligado) return move;
  return move + Math.abs(df - dd) * (ligado ? 1 : .35);
}

// Al terminar un ligado hay un dedo ya puesto debajo de la nota que se
// libera. Buscarlo solo a través de notas más altas de la misma cuerda.
function pivot(seq, i) {
  const n = single(seq[i]);
  if (!fret(n) || !legato(seq[i])) return -1;
  for (let k = i - 1; k >= 0 && legato(seq[k + 1]); k--) {
    const p = single(seq[k]);
    if (!p || p.s !== n.s || p.f < n.f) break;
    if (p.f === n.f) return k;
  }
  return -1;
}

/**
 * Una fila de dedos por evento, en el orden original de notes. No modifica seq.
 * Prioridad de las fuentes: e.fingers[j], nota.d o nota.finger, consigna y
 * finalmente digitación sugerida. exercise y variant aceptan un id o un objeto.
 */
export function fingerings(seq, options = {}) {
  const hints = written(seq, options);
  const scales = scaleCells(seq, options.exercise);
  const arpeggios = arpeggioCells(seq, options.exercise);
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
    const linked = legato(e) || slide(e);
    const chords = e.notes?.length > 1 && seq[i - 1]?.notes?.length > 1;
    if (e.rest || (!linked && !chords && e.ann && !/^(simile|≈)$/i.test(e.ann))) finish();
    if (e.rest || !e.notes?.some(fret)) return;
    const fixed = e.notes.map((n, j) => digit(e.fingers?.[j]) || digit(n.d)
      || digit(n.finger) || (e.notes.length === 1
        ? digit(hints[i]) || digit(scales[i]) || digit(n.suggestedFinger) || digit(arpeggios[i]) : 0));
    const choices = e.notes.length === 1
      ? melody(e.notes[0], fixed[0], e.tech, linked || slide(seq[i + 1]) || legato(seq[i + 1]))
      : chord(e.notes, fixed);
    const n = e.notes[0], after = seq[i + 1]?.notes?.[0];
    const anchor = pivot(seq, i);
    const turn = after && n.s === after.s && (n.f - seq[previous]?.notes?.[0]?.f) * (after.f - n.f) < 0;
    for (const b of choices) {
      b.index = i;
      b.total = states.length ? Infinity : b.cost;
      for (const a of states) {
        let total = a.total + b.cost + movement(a, b, seq[previous], e, previous + 1 !== i, turn);
        if (anchor >= 0) {
          let held = a;
          while (held && held.index > anchor) held = held.back;
          if (held?.index === anchor && held.ds[0] !== b.ds[0]) total += 25;
        }
        if (total < b.total) { b.total = total; b.back = a; }
      }
    }
    previous = i;
    states = choices;
  });
  finish();
  return result;
}
