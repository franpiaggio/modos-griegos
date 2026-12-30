// Preguntas de práctica sacadas del programa Pilares: pentatónicas (Pilar 1), blues (Pilares 2 y 6),
// modos griegos (Pilar 4) y extensiones de arpegios (Pilar 6). Mismo formato que teoria-gen.js.
import { note, notePc, transpose, spellAll, scaleById, chordById, ivSemis, pick, shuffle, LETTERS } from './theory.js';
import { N, NL } from './teoria-engine.js';
import * as audio from './audio.js';
import * as F from './figuras.js';

const choice = (opts, answer) => ({ kind: 'choice', options: opts, answer });
const NAT = [0, 1, 2, 3, 4, 5, 6].map((l) => note(l));
const MAJ_KEYS = ['C', 'G', 'D', 'A', 'E', 'F'].map((s) => note(LETTERS.indexOf(s)));
const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
// Cifrado del autor (7M, m7b5, dim) en la notación elegida
const S = (root, type) => F.chordName(root, type);
// Altura MIDI de un acorde en registro medio
export function midis(root, type) {
  let r = 48 + notePc(root);
  if (r > 55) r -= 12;
  return chordById(type).intervals.map((iv) => r + ivSemis(iv));
}
// Escala en MIDI desde una tónica (registro medio), con la octava al final
export function scaleMidis(root, ivs) {
  let r = 60 + notePc(root);
  if (r > 66) r -= 12;
  return [...ivs.map((iv) => r + ivSemis(iv)), r + 12];
}
const sharp = (n) => note(n.l, n.a + 1);
// Improvisar sobre un acorde: el acorde queda sonando como pad y, encima, las notas a piano
const arp = (root, type) => midis(root, type).map((m) => m + 12);
const improvise = (root, type, notes) => audio.overPad(midis(root, type), notes, { step: 0.3 });
function uniqueOpts(correct, pool, n = 4, key = (x) => x) {
  const seen = new Set([key(correct)]);
  const out = [correct];
  shuffle(pool).forEach((x) => { if (out.length < n && !seen.has(key(x))) { seen.add(key(x)); out.push(x); } });
  return shuffle(out);
}

// ================================================================= Pilar 1: pentatónicas
export const pentas = {
  title: 'Escalas pentatónicas', group: 'Pilar 1',
  desc: 'Relativas, notas que se quitan, blue note y 3ra mayor de la mixolidia.',
  settings: [
    { key: 'tipo', label: 'Qué practicar', multi: true, options: [['quitar', 'Notas que se quitan'], ['relativa', 'Relativa menor / mayor'], ['blue', 'Blue note'], ['mixo', '3ra de la mixolidia']] },
  ],
  defaults: { tipo: ['quitar', 'relativa', 'blue', 'mixo'] },
  make(cfg) {
    return () => {
      const tipo = pick(cfg.tipo);
      const k = pick(MAJ_KEYS);
      const m = transpose(k, '6');
      if (tipo === 'quitar') {
        const ns = spellAll(k, scaleById('jonico').intervals);
        const ans = `${N(ns[3])} y ${N(ns[6])}`;
        const pairs = [[3, 6], [1, 5], [2, 6], [3, 5], [1, 3], [4, 6]].map(([a, b]) => `${N(ns[a])} y ${N(ns[b])}`);
        const opts = uniqueOpts(ans, pairs).map((x) => ({ id: x, label: x }));
        return {
          kicker: 'Pentatónica mayor', prompt: () => `¿Qué dos notas le quitamos a <b>${N(k)} mayor</b> para obtener su pentatónica mayor?`,
          ...choice(opts, ans), answerText: ans,
          explain: () => `La pentatónica mayor no tiene la 4ta ni la 7ma de la escala natural: ${N(k)} pentatónica = ${NL(spellAll(k, scaleById('penta-mayor').intervals))}.`,
          sound: () => audio.pianoSeq(scaleMidis(k, scaleById('penta-mayor').intervals), { step: 0.3 }),
        };
      }
      if (tipo === 'relativa') {
        const toMinor = Math.random() < 0.5;
        const ans = toMinor ? m : k;
        const pool = NAT.filter((x) => notePc(x) !== notePc(ans));
        const opts = uniqueOpts(ans, pool, 4, (x) => notePc(x)).map((x) => ({ id: String(notePc(x)), label: () => `${N(x)} ${toMinor ? 'menor' : 'mayor'}` }));
        return {
          kicker: 'Relativas', prompt: () => (toMinor ? `¿Cuál es la pentatónica menor relativa de <b>${N(k)} mayor</b>?` : `¿Cuál es la pentatónica mayor relativa de <b>${N(m)} menor</b>?`),
          ...choice(opts, String(notePc(ans))), answerText: () => `${N(ans)} ${toMinor ? 'menor' : 'mayor'}`,
          explain: () => `Las mismas cinco notas ordenadas desde la sexta nota de ${N(k)} mayor dan ${N(m)} menor: ${NL(spellAll(m, scaleById('penta-menor').intervals))}. Comparten las cinco posiciones.`,
          neck: () => F.posFig('penta', 1, { rel: notePc(k) }), neckCap: () => `${N(k)} mayor / ${N(m)} menor: la posición que empieza con ${N(m)} en la 6ta cuerda`,
          sound: () => audio.pianoSeq(scaleMidis(ans, scaleById(toMinor ? 'penta-menor' : 'penta-mayor').intervals), { step: 0.3 }),
        };
      }
      const blue = tipo === 'blue';
      const ans = transpose(m, blue ? 'b5' : '3');
      const sc = scaleById(blue ? 'blues' : 'blues-mayor');
      const pool = spellAll(m, ['b2', '2', 'b3', '4', 'b5', '3', '5', 'b6', '6', 'b7']);
      const opts = uniqueOpts(ans, pool, 4, (x) => notePc(x)).map((x) => ({ id: String(notePc(x)), label: () => N(x) }));
      return {
        kicker: blue ? 'Escala de blues' : 'Pentatónica mixolidia',
        prompt: () => (blue ? `¿Cuál es la <b>blue note</b> de la escala de blues de <b>${N(m)}</b>?` : `¿Qué nota le suma la <b>pentatónica mixolidia</b> a la pentatónica menor de <b>${N(m)}</b>?`),
        ...choice(opts, String(notePc(ans))), answerText: () => N(ans),
        explain: () => (blue ? `La blue note es la quinta bemol del acorde de tónica: ${N(ans)}. Escala de blues de ${N(m)}: ${NL(spellAll(m, sc.intervals))}.` : `Suma la tercera mayor (${N(ans)}) a la menor: tiene la 3ra menor y la 3ra mayor del acorde. ${N(m)}: ${NL(spellAll(m, sc.intervals))}.`),
        neck: () => F.posFig(blue ? 'blues' : 'mixo', 1, { rel: notePc(k) }), neckCap: () => `${N(m)} en la posición con tónica en 6ta cuerda; la nota agregada en color`,
        sound: () => audio.pianoSeq(scaleMidis(m, sc.intervals), { step: 0.3 }),
      };
    };
  },
};

// ================================================================= Pilares 2 y 6: blues
const BLUES = {
  Am: ['Am', 'Am', 'Am', 'Am', 'Dm', 'Dm', 'Am', 'Am', 'Em', 'Dm', 'Am', 'E7'],
  Em: ['Em', 'Em', 'Em', 'Em', 'Am', 'Am', 'Em', 'Em', 'Bm', 'Am', 'Em', 'B7'],
  Dm: ['Dm', 'Dm', 'Dm', 'Dm', 'Gm', 'Gm', 'Dm', 'Dm', 'Am', 'Gm', 'Dm', 'A7'],
};
const parseSym = (s) => {
  const m = s.match(/^([A-G])([#b]?)(.*)$/);
  const root = note(LETTERS.indexOf(m[1]), m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const type = { '': 'mayor', m: 'menor', 7: '7', '7M': 'maj7', m7: 'm7', m7b5: 'm7b5', dim: 'dim7', '°': 'dim' }[m[3]];
  return { root, type };
};
const SYM = (s) => { const c = parseSym(s); return S(c.root, c.type); };
// ¿Qué tocar sobre cada acorde? (Pilar 2 §5): primera versión y vocabulario expandido
const WHAT1 = { I: 'Arpegio, pentatónica menor y/o escala de blues', IV: 'Arpegio', V: 'Arpegio', V7: 'Pentatónica de la tónica' };
const PLAY1 = { I: ['arpegio', 'penta-menor'], IV: ['arpegio'], V: ['arpegio'], V7: ['tonica'] };
const PLAY2 = { I: ['arpegio', 'penta-menor'], IV: ['arpegio', 'penta-menor'], V: ['arpegio', 'penta-menor'], V7: ['arpegio', 'blues-mayor'] };
const WHAT2 = { I: 'Arpegio, pentatónica menor y/o escala de blues', IV: 'Arpegio y pentatónica menor', V: 'Arpegio y pentatónica menor', V7: 'Arpegio y pentatónica menor/mayor (mixolidia) del dominante' };
export const blues = {
  title: 'Blues', group: 'Pilares 2 y 6',
  desc: 'La forma de 12 compases y qué tocar sobre cada acorde.',
  settings: [
    { key: 'tipo', label: 'Qué practicar', multi: true, options: [['compas', 'Acorde de cada compás'], ['tocar', 'Qué tocar (Pilar 2)'], ['menor', 'Blues menor (Pilar 6)'], ['mayor', 'Blues mayor (Pilar 6)']] },
  ],
  defaults: { tipo: ['compas', 'tocar', 'menor', 'mayor'] },
  make(cfg) {
    return () => {
      const tipo = pick(cfg.tipo);
      const key = pick(Object.keys(BLUES));
      const form = BLUES[key];
      if (tipo === 'compas') {
        const bar = Math.floor(Math.random() * 12);
        const ans = form[bar];
        const opts = [...new Set(form)].map((x) => ({ id: x, label: () => SYM(x) }));
        return {
          kicker: `Blues en ${key}`, prompt: () => `En el blues de 12 compases en <b>${SYM(key)}</b>, ¿qué acorde suena en el compás <b>${bar + 1}</b>?`,
          ...choice(opts, ans), answerText: () => SYM(ans),
          explain: () => `Blues en ${SYM(key)}: ${form.map(SYM).join(' | ')}.`,
          sound: () => { const c = parseSym(ans); audio.pianoChord(midis(c.root, c.type)); },
        };
      }
      if (tipo === 'tocar') {
        const expanded = Math.random() < 0.5;
        const roles = { [form[0]]: 'I', [form[4]]: 'IV', [form[8]]: 'V', [form[11]]: 'V7' };
        const ch = pick(Object.keys(roles));
        const W = expanded ? WHAT2 : WHAT1;
        const ans = W[roles[ch]];
        const opts = [...new Set([...Object.values(WHAT1), ...Object.values(WHAT2)])].filter((x) => x !== ans);
        const list = uniqueOpts(ans, opts).map((x) => ({ id: x, label: x }));
        return {
          kicker: expanded ? 'Vocabulario expandido' : 'Primera versión', wide: true,
          prompt: () => `Blues en <b>${SYM(key)}</b>${expanded ? ' (vocabulario expandido)' : ''}: ¿qué tocamos sobre <b>${SYM(ch)}</b>?`,
          ...choice(list, ans), answerText: ans,
          explain: () => (expanded ? 'Sobre un acorde menor va una pentatónica menor y sobre un acorde con 7 va la pentatónica mixolidia (menor/mayor).' : 'Primero solo tocamos la escala en la tónica; sobre los otros acordes, solo sus arpegios tríadas, y sobre el dominante, la pentatónica de la tónica.'),
          sound: () => {
            const c = parseSym(ch);
            const notes = (expanded ? PLAY2 : PLAY1)[roles[ch]].flatMap((x) => (x === 'arpegio' ? arp(c.root, c.type)
              : x === 'tonica' ? scaleMidis(parseSym(key).root, scaleById('penta-menor').intervals) : scaleMidis(c.root, scaleById(x).intervals)));
            return improvise(c.root, c.type, notes);
          },
        };
      }
      // Pilar 6: arpegios que se suman sobre cada grado (blues menor: m7 desde la b3 y desde la 5ta; mayor: m7b5 desde la 3ra y m7 desde la 5ta)
      const minor = tipo === 'menor';
      const tonic = minor ? parseSym(key).root : transpose(parseSym(key).root, '1');
      const degs = [['I', '1'], ['IV', '4'], ['V', '5']];
      const [roman, iv] = pick(degs);
      const r = transpose(tonic, iv);
      const base = S(r, minor ? 'm7' : '7');
      const ans = minor ? `${S(transpose(r, 'b3'), 'mayor')} y ${S(transpose(r, '5'), 'm7')}` : `${S(transpose(r, '3'), 'm7b5')} y ${S(transpose(r, '5'), 'm7')}`;
      const pool = [];
      NAT.forEach((x) => { pool.push(minor ? `${S(transpose(x, 'b3'), 'mayor')} y ${S(transpose(x, '5'), 'm7')}` : `${S(transpose(x, '3'), 'm7b5')} y ${S(transpose(x, '5'), 'm7')}`); });
      const opts = uniqueOpts(ans, pool).map((x) => ({ id: x, label: x }));
      return {
        kicker: minor ? 'Blues menor' : 'Blues mayor', wide: true,
        prompt: () => `En un blues ${minor ? 'menor' : 'mayor'} en <b>${minor ? S(tonic, 'menor') : N(tonic)}</b>, además del arpegio de <b>${base}</b> (${roman}), ¿qué arpegios podés tocar?`,
        ...choice(opts, ans), answerText: ans,
        explain: () => (minor ? `Sobre ${base}: el arpegio mayor desde su 3ra menor y el m7 desde su 5ta. Escalas: pentatónica menor, su relativa mayor y escala de blues${{ I: ', modo eólico y modo dórico', IV: ' y modo dórico', V: ' y pentatónica mixolidia' }[roman]}.` : `Sobre ${base}: el m7b5 desde su 3ra y el m7 desde su 5ta. Escalas: pentatónica mixolidia y escala de blues.`),
        sound: () => improvise(r, minor ? 'm7' : '7', (minor ? [['b3', 'mayor'], ['5', 'm7']] : [['3', 'm7b5'], ['5', 'm7']]).flatMap(([x, t]) => arp(transpose(r, x), t))),
      };
    };
  },
};

// ================================================================= Pilar 4: modos griegos
const MODES = ['jonico', 'dorico', 'frigio', 'lidio', 'mixolidio', 'eolico', 'locrio'];
const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const CHAR = {
  jonico: 'Equivale a la escala mayor. Sonido estable, luminoso y resolutivo.',
  dorico: 'Modo menor con sexta mayor. Equilibrio entre carácter menor y sensación de apertura.',
  frigio: 'Menor con segunda menor. Sonido tenso, oscuro y fuertemente característico.',
  lidio: 'Mayor con cuarta aumentada. Sensación expansiva, etérea y poco convencional.',
  mixolidio: 'Mayor con séptima menor. Carácter estable pero menos conclusivo, muy usado en blues y rock.',
  eolico: 'Equivale a la escala menor natural. Sonido melancólico y expresivo.',
  locrio: 'Menor con quinta disminuida. Sonido inestable y disonante, de uso limitado.',
};
export const MODE_CHAR = CHAR;
const SHORT = { jonico: 'Mayor (escala mayor)', dorico: 'Menor con sexta mayor', frigio: 'Menor con segunda menor', lidio: 'Mayor con cuarta aumentada', mixolidio: 'Mayor con séptima menor', eolico: 'Menor natural', locrio: 'Menor con quinta disminuida' };
const CHORD7 = { jonico: 'maj7', lidio: 'maj7', mixolidio: '7', dorico: 'm7', frigio: 'm7', eolico: 'm7', locrio: 'm7b5' };
// Enlaces modales del autor (todos en Do)
export const MODAL = {
  jonico: [['C', 'Dm', 'Em', 'Dm'], ['C', 'F', 'C', 'G'], ['C', 'Em', 'F', 'Em']],
  dorico: [['Cm', 'F', 'Bb', 'Cm'], ['Cm', 'F', 'Eb', 'F', 'Cm'], ['Cm', 'Dm']],
  frigio: [['Cm', 'Db', 'Cm'], ['Cm', 'Db', 'Bbm', 'Cm'], ['Db', 'Cm', 'Db']],
  lidio: [['C', 'D', 'C', 'Am'], ['G', 'D', 'C', 'C'], ['C', 'Bm', 'D', 'C']],
  mixolidio: [['C', 'Bb', 'F', 'C'], ['C', 'F', 'Bb', 'C'], ['Am', 'F', 'Bb', 'C']],
  eolico: [['Cm', 'Fm', 'D°', 'Gm', 'Cm'], ['Cm', 'Ab', 'Ab', 'Bb', 'Cm'], ['Cm', 'Fm', 'Eb', 'Bb']],
};
export const modos = {
  title: 'Modos griegos', group: 'Pilar 4',
  desc: 'Grado de partida, carácter, acorde de cada modo y enlaces modales.',
  settings: [
    { key: 'tipo', label: 'Qué practicar', multi: true, options: [['grado', 'Grado de partida'], ['caracter', 'Carácter'], ['acorde', 'Acorde con séptima'], ['notas', 'Notas desde Do'], ['enlace', 'Enlaces modales']] },
  ],
  defaults: { tipo: ['grado', 'caracter', 'acorde', 'notas', 'enlace'] },
  make(cfg) {
    return () => {
      const tipo = pick(cfg.tipo);
      const i = Math.floor(Math.random() * 7);
      const id = MODES[i];
      const sc = scaleById(id);
      const C = note(0);
      const optsModes = (ids = MODES) => ids.map((x) => ({ id: x, label: scaleById(x).name }));
      const deg = transpose(C, ['1', '2', '3', '4', '5', '6', '7'][i]);
      const neck = () => F.modeFig(id, deg, 6);
      const neckCap = () => `${N(deg)} ${lc(sc.name)} con tónica en 6ta cuerda, dentro de las posiciones de ${N(C)} mayor`;
      if (tipo === 'grado') {
        return {
          kicker: 'Grado', prompt: () => `¿Qué modo se forma partiendo del grado <b>${ROM[i]}</b> de la escala mayor?`,
          ...choice(optsModes(), id), answerText: sc.name, explain: () => `${ROM[i]}: ${sc.name}. ${CHAR[id]}`, neck, neckCap,
          sound: () => audio.pianoSeq(scaleMidis(deg, sc.intervals), { step: 0.28 }),
        };
      }
      if (tipo === 'caracter') {
        return {
          kicker: 'Carácter', prompt: () => `¿Qué modo es: <b>${SHORT[id]}</b>?`,
          ...choice(optsModes(), id), answerText: sc.name, explain: () => CHAR[id], neck, neckCap,
          sound: () => audio.pianoSeq(scaleMidis(C, sc.intervals), { step: 0.28 }),
        };
      }
      if (tipo === 'acorde') {
        const types = ['maj7', '7', 'm7', 'm7b5'];
        const opts = types.map((t) => ({ id: t, label: () => S(C, t).replace(N(C), '') || 'Mayor' }));
        return {
          kicker: 'Acorde', prompt: () => `¿A qué tipo de acorde con séptima responde el modo <b>${sc.name}</b>?`,
          ...choice(opts, CHORD7[id]), answerText: () => S(C, CHORD7[id]).replace(N(C), ''),
          explain: () => 'Jónico y lidio: 7M. Mixolidio: 7 (dominante). Dórico, frigio y eólico: m7. Locrio: m7b5.',
          sound: () => audio.pianoChord(midis(C, CHORD7[id])),
        };
      }
      if (tipo === 'notas') {
        const pool = MODES.filter((x) => x !== 'locrio');
        const target = pool.includes(id) ? id : pick(pool);
        const sc2 = scaleById(target);
        const all = pool.map((x) => ({ id: x, label: () => NL(spellAll(C, scaleById(x).intervals)) }));
        const opts = uniqueOpts(all.find((o) => o.id === target), all, 4, (o) => o.id);
        return {
          kicker: 'Notas', wide: true, prompt: () => `¿Cuáles son las notas de <b>${N(C)} ${lc(sc2.name)}</b>?`,
          ...choice(opts, target),
          answerText: () => NL(spellAll(C, sc2.intervals)), explain: () => `${N(C)} ${lc(sc2.name)}: ${NL(spellAll(C, sc2.intervals))}. ${CHAR[target]}`,
          sound: () => audio.pianoSeq(scaleMidis(C, sc2.intervals), { step: 0.28 }),
        };
      }
      const mid = pick(Object.keys(MODAL));
      const s = pick(MODAL[mid]);
      return {
        kicker: 'Enlace modal', prompt: () => `¿De qué modo es este enlace? <b>${s.map(SYM).join(' – ')}</b>`,
        ...choice(optsModes(Object.keys(MODAL)), mid), answerText: () => `${N(C)} ${lc(scaleById(mid).name)}`,
        explain: () => `Ejemplo del programa para ${N(C)} ${lc(scaleById(mid).name)}. ${CHAR[mid]}`,
        // es una base, como en el texto: metrónomo y un acorde de piano por compás
        sound: () => audio.base(s.map((x) => { const c = parseSym(x); return [midis(c.root, c.type)]; }), { bpm: 110 }),
      };
    };
  },
};

// ================================================================= Pilar 6: extensiones
// Casos del programa, por grado. Los arpegios se superponen desde el III y el V grado del acorde.
// over: [intervalo desde la fundamental, tipo, modo]; key: grado del acorde en la tonalidad.
export const EXT_CASES = [
  { id: 'IV', deg: '4', base: 'maj7', over: [['3', 'm7', 'eólico'], ['5', 'maj7', 'jónico']], result: (r) => `${S(r, 'maj7')}(#11)`, ctx: 'IV grado (7M)' },
  { id: 'I-prob', deg: '1', base: 'maj7', over: [['3', 'm7', 'frigio'], ['5', '7', 'mixolidio']], result: (r) => `${N(r)}11M`, ctx: 'I grado (7M)', problem: 'Al superponer el arpegio del V grado (dominante) generamos tensión en un ámbito de reposo.' },
  { id: 'I', deg: '1', base: 'maj7', over: [['3', 'm7', 'eólico'], ['5', 'maj7', 'jónico']], result: (r) => `${S(r, 'maj7')}(#11)`, ctx: 'I grado (7M), solución: pensarlo como IV' },
  { id: 'II', deg: '2', base: 'm7', over: [['b3', 'maj7', 'lidio'], ['5', 'm7', 'eólico']], result: (r) => `${S(r, 'menor')}11`, ctx: 'II grado (m7)' },
  { id: 'VI', deg: '6', base: 'm7', over: [['b3', 'maj7', 'lidio'], ['5', 'm7', 'eólico']], result: (r) => `${S(r, 'menor')}11`, ctx: 'VI grado (m7), solución: pensarlo como II' },
  { id: 'III', deg: '3', base: 'm7', over: [['b3', 'maj7', 'jónico'], ['5', 'm7', 'frigio']], result: (r) => `${S(r, 'menor')}11`, ctx: 'III grado (m7), pensado como VI' },
  { id: 'V', deg: '5', base: '7', over: [['3', 'm7b5', 'locrio'], ['5', 'm7', 'dórico']], result: (r) => `${N(r)}11`, ctx: 'V7 que resuelve a un acorde mayor' },
];
export const extensiones = {
  title: 'Extensiones de arpegios', group: 'Pilar 6',
  desc: 'Qué arpegios y modos superponer desde el III y el V grado de cada acorde.',
  settings: [
    { key: 'tipo', label: 'Qué practicar', multi: true, options: [['arpegios', 'Arpegios a superponer'], ['modo', 'Modo de cada arpegio'], ['problema', 'Problema y solución'], ['menor', 'Dominante a menor']] },
  ],
  defaults: { tipo: ['arpegios', 'modo', 'problema', 'menor'] },
  make(cfg) {
    return () => {
      const tipo = pick(cfg.tipo);
      const k = pick(MAJ_KEYS);
      if (tipo === 'menor') {
        const m = transpose(k, '6');
        const v = transpose(m, '5');
        const ask = Math.random() < 0.5;
        if (ask) {
          const ans = S(transpose(v, '3'), 'dim7');
          // sin disminuidos equivalentes (desde la 3ra, 5ta, 7ma o b9 del dominante son el mismo acorde)
          const pool = [S(transpose(v, '3'), 'm7b5'), S(transpose(v, '5'), 'm7'), S(transpose(v, '4'), 'dim7'), S(transpose(v, '3'), 'm7'), S(transpose(v, '2'), 'dim7')];
          const opts = uniqueOpts(ans, pool).map((x) => ({ id: x, label: x }));
          return {
            kicker: 'Dominante a menor', prompt: () => `Sobre <b>${S(v, '7')}</b>, que resuelve a <b>${S(m, 'menor')}</b>, ¿qué arpegio disminuido del III grado podés tocar?`,
            ...choice(opts, ans), answerText: ans,
            explain: () => `${ans}: el disminuido desde la 3ra de ${S(v, '7')} (su sensible). Es simétrico: se puede tocar desde cada nota del acorde. Escala: la menor armónica de ${S(m, 'menor')} desde ${N(v)} (frigia dominante).`,
            sound: () => improvise(v, '7', arp(transpose(v, '3'), 'dim7')),
          };
        }
        const ans = `${N(m)} menor armónica desde ${N(v)} (frigia dominante)`;
        const pool = [`${N(v)} mixolidio`, `${N(m)} menor natural desde ${N(v)}`, `${N(v)} dórico`, `${N(v)} locrio`];
        const opts = uniqueOpts(ans, pool).map((x) => ({ id: x, label: x }));
        return {
          kicker: 'Dominante a menor', wide: true, prompt: () => `Sobre <b>${S(v, '7')}</b>, que resuelve a <b>${S(m, 'menor')}</b>, ¿qué escala usamos?`,
          ...choice(opts, ans), answerText: ans,
          explain: () => `${S(v, '7')} tiene una sola alteración respecto de ${S(m, 'menor')} natural (${N(transpose(v, '3'))}): con ella surge la menor armónica. Se usa solo en el momento de tensión.`,
          sound: () => improvise(v, '7', scaleMidis(v, scaleById('frigio-dom').intervals)),
        };
      }
      const cases = tipo === 'problema' ? EXT_CASES.filter((c) => c.id === 'I-prob' || c.id === 'VI' || c.id === 'III') : EXT_CASES.filter((c) => c.id !== 'I-prob');
      const c = pick(cases);
      const r = transpose(k, c.deg);
      const baseS = S(r, c.base);
      const arps = c.over.map(([iv, t]) => S(transpose(r, iv), t));
      const ansArps = arps.join(' y ');
      const hear = (over) => improvise(r, c.base, over.flatMap(([iv, t]) => arp(transpose(r, iv), t)));
      const sound = () => hear(c.over);
      const tones = [...new Set([...chordById(c.base).intervals.map((iv) => transpose(r, iv)), ...c.over.flatMap(([iv, t]) => chordById(t).intervals.map((x) => transpose(transpose(r, iv), x)))].map((n) => `${n.l}${n.a}`))];
      if (tipo === 'arpegios') {
        const pool = EXT_CASES.filter((x) => x.id !== c.id).map((x) => x.over.map(([iv, t]) => S(transpose(r, iv), t)).join(' y '));
        pool.push(`${S(transpose(r, c.base === '7' ? '3' : c.base === 'm7' ? 'b3' : '3'), c.base === 'm7' ? 'm7' : 'maj7')} y ${S(transpose(r, '5'), '7')}`);
        const opts = uniqueOpts(ansArps, pool).map((x) => ({ id: x, label: x }));
        return {
          kicker: 'Extensiones', wide: true, prompt: () => `En <b>${N(k)} mayor</b>, sobre <b>${baseS}</b> (${c.ctx}), ¿qué arpegios superponés desde su III y su V grado?`,
          ...choice(opts, ansArps), answerText: ansArps,
          explain: () => `${c.over.map(([iv, t, mo], j) => `${arps[j]} (modo ${mo})`).join(' y ')}. Resultado: ${c.result(r)}.`, sound,
        };
      }
      if (tipo === 'modo') {
        const j = Math.floor(Math.random() * 2);
        const [iv, t, mo] = c.over[j];
        const opts = ['jónico', 'dórico', 'frigio', 'lidio', 'mixolidio', 'eólico', 'locrio'].map((x) => ({ id: x, label: `Modo ${x}` }));
        return {
          kicker: 'Extensiones', prompt: () => `En <b>${N(k)} mayor</b>, sobre <b>${baseS}</b> (${c.ctx}) superponés el arpegio de <b>${arps[j]}</b>. ¿Con qué modo lo acompañás?`,
          ...choice(opts, mo), answerText: `Modo ${mo}`,
          explain: () => `${c.over.map(([, , m2], q) => `${arps[q]}: modo ${m2}`).join('; ')}.`, sound,
        };
      }
      // problema y solución
      if (c.id === 'I-prob') {
        const ans = `${S(transpose(r, '5'), 'maj7')}: pensar ${N(r)} como IV de ${N(transpose(r, '5'))}`;
        const pool = [`${S(transpose(r, '5'), '7')}: pensar ${N(r)} como I`, `${S(transpose(r, '4'), 'maj7')}: pensar ${N(r)} como V`, `${S(transpose(r, '5'), 'm7')}: pensar ${N(r)} como VI`];
        const opts = uniqueOpts(ans, pool).map((x) => ({ id: x, label: x }));
        return {
          kicker: 'Problema y solución', wide: true, prompt: () => `Sobre <b>${S(r, 'maj7')}</b> (I de ${N(k)}), el arpegio de <b>${S(transpose(r, '5'), '7')}</b> trae tensión de dominante a un reposo. ¿Cuál es la solución?`,
          ...choice(opts, ans), answerText: ans,
          explain: () => `Hay que romper la 5ta disminuida ${N(transpose(r, '7'))} – ${N(transpose(r, '4'))}. Bajar ${N(transpose(r, '7'))} daría un dominante; queda subir ${N(transpose(r, '4'))} a ${N(transpose(r, '#4'))}: la tonalidad de ${N(transpose(r, '5'))}. Resultado: ${S(r, 'maj7')}(#11).`,
          sound: () => hear(EXT_CASES.find((x) => x.id === 'I').over), // con el arpegio ya corregido
        };
      }
      const bad = c.id === 'VI' ? transpose(r, 'b6') : transpose(r, 'b2');
      const fix = sharp(bad);
      const newKey = c.id === 'VI' ? transpose(r, 'b7') : transpose(r, 'b3');
      const ans = `${N(bad)} → ${N(fix)}: pensar ${S(r, 'm7')} como ${c.id === 'VI' ? 'II' : 'VI'} de ${N(newKey)}`;
      const pool = [`${N(transpose(r, '5'))} → ${N(transpose(r, 'b5'))}: pensar ${S(r, 'm7')} como VII`, `${N(transpose(r, 'b3'))} → ${N(transpose(r, '3'))}: pensar ${S(r, 'm7')} como I`, `${N(transpose(r, '5'))} → ${N(sharp(transpose(r, '5')))}: pensar ${S(r, 'm7')} como III`];
      const opts = uniqueOpts(ans, pool).map((x) => ({ id: x, label: x }));
      return {
        kicker: 'Problema y solución', wide: true,
        prompt: () => (c.id === 'VI' ? `Sobre <b>${S(r, 'm7')}</b> (VI de ${N(k)}), el modo frigio de ${S(transpose(r, '5'), 'm7')} choca en un reposo. ¿Qué nota se cambia?` : `Sobre <b>${S(r, 'm7')}</b> (III de ${N(k)}) en un reposo, las extensiones traen las dos sensibles. ¿Qué nota se cambia?`),
        ...choice(opts, ans), answerText: ans,
        explain: () => `La nota que choca es ${N(bad)}: se sube medio tono a ${N(fix)} y el acorde pasa a pensarse en ${N(newKey)} mayor. Resultado: ${c.result(r)}.`, sound,
      };
    };
  },
};

export const PILAR_EXERCISES = { pentas, blues, modos, extensiones };
