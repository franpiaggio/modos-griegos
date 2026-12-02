// Catálogo de ejercicios técnicos: Pilar 5 del programa "Pilares" (Sebastián "Teté" Gallardo).
// Todo sale del texto del Pilar 5 o de las hojas en PDF del autor (material/p5). No hay tempos objetivo: el autor no los da.
// Campos: id, group, name, desc, steps (incisos del autor), notes ("Nota" del autor que aplican),
//   sub (notas por pulso de la tablatura), subs (el autor pide variar la subdivisión: se ofrece elegirla),
//   minutes (el autor pide trabajarlo durante N minutos), tab | variants [{ id, label, tab, sub? }], varLabel,
//   material: [ids o nombres de archivo de material.js].
// Tablatura: ver tecnica-tab.js. "!=Do7" anota un cifrado que se escribe según la notación elegida (C7 / Do7).

// Grupos en el orden del texto del autor
export const GROUPS = [
  {
    id: 'derecha', name: 'Mano derecha y ejercicios de púa',
    notes: ['Lo importante es que todas las cuerdas suenen al mismo volumen controlando las subdivisiones del pulso.'],
  },
  {
    id: 'izquierda', name: 'Mano izquierda y púa alternada', intro: 'Usando metrónomo.',
    notes: ['Todos estos ejercicios podemos variarlos usando distintas subdivisiones de un mismo pulso, generando así diferentes alternativas y distintos grados de dificultad con un mismo ejercicio.'],
  },
  { id: 'velocidad', name: 'Velocidad por cuerdas' },
  { id: 'ligado', name: 'Ejercicios de ligado (legato)', intro: 'Algunos ejercicios específicos de entrenamiento de fuerza de dedos para mejorar el ligado.' },
  { id: 'sweep', name: 'Ejercicios de sweep picking (barridos)', intro: 'Para estos ejercicios vamos a usar diferentes figuras de arpegios tríadas en las primeras 2 cuerdas y luego lo aplicaremos sobre los arpegios completos.' },
  { id: 'ligados-313', name: 'Ligados 3-1-3' },
];
export const groupById = (id) => GROUPS.find((g) => g.id === id);

// Subdivisiones que nombra el autor (en su orden): [notas por pulso, nombre]
export const SUBS = [[1, 'Negras'], [2, 'Corcheas'], [4, 'Semicorcheas'], [3, 'Tresillos'], [6, 'Seisillos']];

// ---------------------------------------------------------------- ayudas para escribir tablaturas
// Agrega una barra de compás cada `per` elementos
const bars = (toks, per) => toks.map((t, i) => (i && i % per === 0 ? '| ' : '') + t).join(' ');
// Púa alternada (abajo-arriba) sobre una lista de notas
const alt = (toks) => toks.map((t, i) => t + (i % 2 ? 'U' : 'D'));
// Las mismas posiciones en cada cuerda: [6, 5] x [1, 2] -> 6-1 6-2 5-1 5-2
const per = (strings, frets) => strings.flatMap((s) => frets.map((f) => `${s}-${f}`));
// Una cuerda con una lista de trastes
const cuerda = (s, frets) => frets.split(/\s+/).map((f) => `${s}-${f}`);

// Cuerdas al aire: n notas por pulso, un pulso por cuerda, púa alternada; compás de 4 pulsos
function aire(order, n) {
  const toks = alt(order.flatMap((s) => Array.from({ length: n }, () => `${s}-0`)));
  return bars(toks, 4 * n);
}
const AIRE = [6, 5, 4, 3, 2, 1];
const SALTO = [6, 4, 5, 3, 4, 2, 3, 1];
const subVariants = (order) => SUBS.map(([n, label]) => ({ id: String(n), label, sub: n, tab: aire(order, n) }));

// Ostinato (texto: orden de cuerdas; PDF: 4 corcheas por cuerda con púa alternada)
const OSTINATO = [5, 4, 3, 2, 1, 2, 3, 4, 5];
const ostinato = () => bars(OSTINATO.map((s) => alt([6, s].flatMap((x) => Array(4).fill(`${x}-0`))).join(' ')), 1);

// Ligados cromáticos por pares de dedos (PDF "Ligados cromáticos"): púa en la primera nota de cada cuerda
function ligadoPar(a, b) {
  const up = [6, 5, 4, 3, 2, 1].map((s) => `${s}-${a}D h${s}-${b} p${s}-${a} h${s}-${b}`);
  const down = [1, 2, 3, 4, 5, 6].map((s) => `${s}-${b}D p${s}-${a} h${s}-${b} p${s}-${a}`);
  return bars([...up, ...down], 4);
}
// Grupos de 4 notas cromáticas (PDF "Ligados cromáticos", hoja 3): ida hammer-on, vuelta pull-off
// slide: la primera nota llega deslizando desde la posición anterior
const subeH = (strings, from, slide = false) => strings.map((s, i) => `${slide && !i ? '/' : ''}${s}-${from} h${s}-${from + 1} h${s}-${from + 2} h${s}-${from + 3}`);
const bajaP = (strings) => strings.map((s, i) => `${i ? '' : '/'}${s}-5 p${s}-4 p${s}-3 p${s}-2`);

// Ligados 3-1-3 (PDF "Ligados 3-1-3", escala mayor de Do con tónica en 5ta cuerda):
// [cifrado, cuerda 5 (3 notas), cuerda 4, cuerda 3 (3 notas), cuerda 2, cuerda 1 (3 notas)]
const L313 = [
  ['Cmaj7', [3, 5, 7], 5, [4, 5, 7], 5, [3, 5, 7]],
  ['Dm7', [5, 7, 8], 7, [5, 7, 9], 6, [5, 7, 8]],
  ['Em7', [7, 8, 10], 9, [7, 9, 10], 8, [7, 8, 10]],
  ['Fmaj7', [8, 10, 12], 10, [9, 10, 12], 10, [8, 10, 12]],
  ['G7', [10, 12, 14], 12, [10, 12, 14], 12, [10, 12, 13]],
  ['Am7', [12, 14, 15], 14, [12, 14, 16], 13, [12, 13, 15]],
  ['Bm7(b5)', [14, 15, 17], 15, [14, 16, 17], 15, [13, 15, 17]],
];
// "Descensos" en la hoja: de la 5ta a la 1ra cuerda con hammer-on; púa ⊓ ⊓ V ⊓ V como marca el PDF
const l313Desc = () => L313.map(([ch, g5, s4, g3, s2, g1]) =>
  `!=${ch} 5-${g5[0]}D h5-${g5[1]} h5-${g5[2]} 4-${s4}D 3-${g3[0]}U h3-${g3[1]} h3-${g3[2]} 2-${s2}D 1-${g1[0]}U h1-${g1[1]} h1-${g1[2]}`).join(' | ');
// "Ascensos" en la hoja: el camino inverso con pull-off; púa ⊓ V ⊓ V ⊓
const l313Asc = () => L313.map(([ch, g5, s4, g3, s2, g1]) =>
  `!=${ch} 1-${g1[2]}D p1-${g1[1]} p1-${g1[0]} 2-${s2}U 3-${g3[2]}D p3-${g3[1]} p3-${g3[0]} 4-${s4}U 5-${g5[2]}D p5-${g5[1]} p5-${g5[0]}`).join(' | ');

// Sweep en cuerdas 1 y 2 (PDF "Sweep picking - Tríadas, cuerdas 1 y 2"): por grupo V (pull-off) ⊓ ⊓
const sw = (a, b, c) => `1-${a}U p1-${b} 2-${c}D 1-${b}D`;
const sweepProg = (list, end) => `${bars(list.flatMap(([ch, a, b, c]) => [`!=${ch} ${sw(a, b, c)}`, sw(a, b, c)]), 4)} | ${end}`;

// ---------------------------------------------------------------- material del autor (nombres de archivo)
const M = {
  aire: 'ejercicios-1-mano-derecha-cuerdas-al-aire',
  acordes: 'ejercicios-1-mano-derecha-salto-de-cuerda-acordes',
  crom: 'ejercicios-2-mano-izquierda-1-patrones-cromaticos-patrones-cromaticos',
  escala: [
    'ejercicios-2-mano-izquierda-2-ejercicios-con-escala-mayor-1-ejercicio-escala-mayor-tonica-en-sexta',
    'ejercicios-2-mano-izquierda-2-ejercicios-con-escala-mayor-2-ejercicio-escala-mayor-tonica-en-quinta-1',
    'ejercicios-2-mano-izquierda-2-ejercicios-con-escala-mayor-3-ejercicio-escala-mayor-tonica-en-quinta-2',
    'ejercicios-2-mano-izquierda-2-ejercicios-con-escala-mayor-4-ascensos-y-descensos-tonica-en-quinta',
    'ejercicios-2-mano-izquierda-2-ejercicios-con-escala-mayor-5-ascensos-y-descensos-con-salto-tonica-en-quinta',
    'ejercicios-2-mano-izquierda-2-ejercicios-con-escala-mayor-6-ascensos-y-descensos-con-salto-de-cuerda-y-pos',
  ],
  ligCrom: 'ejercicios-3-ligados-0-ligados-cromaticos',
  l313: [
    'ejercicios-3-ligados-1-tonica-en-quinta-descensos',
    'ejercicios-3-ligados-2-tonica-en-quinta-ascensos',
    'ejercicios-3-ligados-3-tonica-en-sexta-descensos',
    'ejercicios-3-ligados-4-tonica-en-sexta-ascensos',
    'ejercicios-3-ligados-5-ascensos-y-descensos',
    'ejercicios-3-ligados-6-patterns',
  ],
  sweep1: 'ejercicios-4-sweep-picking-1-triadas-cuerda-1-y-2',
  sweep56: ['ejercicios-4-sweep-picking-2-triadas-cueradas-5-y-6', 'ejercicios-4-sweep-picking-3-tetradas-cuerdas-5-y-6'],
  sweepSec: 'ejercicios-4-sweep-picking-4-secuencias',
  vel: ['ejercicios-5-velocidad-en-escalas-escala-por-cuerda-1', 'ejercicios-5-velocidad-en-escalas-escala-por-cuerda-2'],
  // Hojas de otros pilares que trabajan lo mismo que piden los incisos
  penta: [
    'ejercicios-1-pentatonica-mayor-1-posiciones',
    'ejercicios-2-pentatonica-menor-1-posiciones',
    'ejercicios-1-pentatonica-mayor-2-ejercicios-de-combinacion',
    'ejercicios-2-pentatonica-menor-2-ejercicios-de-combinacion',
    'ejercicios-1-pentatonica-mayor-3-combinacion-con-salto-de-cuerda',
    'ejercicios-2-pentatonica-menor-4-combinacion-con-salto-de-cuerda',
  ],
  arpegios: [
    'ejercicios-arpegios-triadas-y-dominante-1-arpegios-triadas-en-sexta',
    'ejercicios-arpegios-triadas-y-dominante-2-arpegios-triadas-en-quinta',
    'ejercicios-arpegios-triadas-y-dominante-4-articulando-registros',
    'ejercicios-arpegios-con-septima-1-arpegios-septima-en-quinta',
    'ejercicios-arpegios-con-septima-2-arpegios-septima-en-sexta-hoja-1',
    'ejercicios-arpegios-con-septima-2-arpegios-septima-en-sexta-hoja-2',
    'ejercicios-arpegios-con-septima-3-articulando-registros-hoja-1',
    'ejercicios-arpegios-con-septima-3-articulando-registros-hoja-2',
  ],
};

const NOTA_MINUTO = 'Todos estos ejercicios los vamos a trabajar durante periodos de 1 minuto, intentando mantener el volumen y la velocidad lo más parejos posible.';
const POR_POSICION = 'Ascender y descender por posición comenzando y terminando en la tónica mayor y/o menor.';
const ALTERNANDO = 'Ascender y descender alternando posiciones. Por ej., subo por la posición 1 y bajo por la 3, etc.';
const CON_SALTO = 'Ascender y descender usando salto de cuerda.';
const IDA_VUELTA = 'Ida hammer-on, vuelta pull-off.';

export const EXERCISES = [
  // ---------------------------------------------------------------- mano derecha
  {
    id: 'cuerdas-al-aire', group: 'derecha', name: 'Ejercicios de cuerda al aire', sub: 1,
    desc: 'Siguiendo un metrónomo, tocar las cuerdas al aire con distintas subdivisiones del pulso.',
    steps: [
      'Cada cuerda al aire una vez por pulso (negras).',
      'Dos veces cada cuerda al aire (corcheas o 2 notas por pulso).',
      '4 veces cada cuerda al aire (semicorcheas o 4 notas por pulso).',
      '3 veces cada cuerda al aire (tresillos de corcheas, valor irregular).',
      '6 veces por cuerda al aire (seisillos de corcheas, valor irregular).',
    ],
    varLabel: 'Subdivisión', variants: subVariants(AIRE),
    material: [M.aire],
  },
  {
    id: 'salto-de-cuerda', group: 'derecha', name: 'Cuerdas al aire con salto de cuerda', sub: 1,
    desc: 'Ejercicios de cuerdas al aire pero con salto de cuerda. Orden de cuerdas: 6-4-5-3-4-2-3-1.',
    steps: ['Repetir cada inciso anterior (negras, corcheas, semicorcheas, tresillos y seisillos) pero aplicando salto.'],
    varLabel: 'Subdivisión', variants: subVariants(SALTO),
    material: [M.aire],
  },
  {
    id: 'ostinato', group: 'derecha', name: 'Trabajo de “ostinato”', sub: 2,
    desc: 'Siempre vamos a comenzar y repetir las cuerdas extremas, la sexta y la primera.',
    steps: ['Comenzamos en cuerda 6 y pasamos a la 5, volvemos a la 6 y tocamos la 4, y así sucesivamente, quedando el siguiente orden: 6-5, 6-4, 6-3, 6-2, 6-1, 6-2, 6-3, 6-4, 6-5.'],
    tab: ostinato(),
    material: [M.aire],
  },
  {
    id: 'resistencia', group: 'derecha', name: 'Trabajo de “resistencia”', sub: 1, minutes: 1,
    desc: 'Vamos a tocar solo una cuerda manteniendo el volumen y el ritmo lo más preciso posible durante una cantidad de tiempo, por ejemplo 1 minuto.',
    steps: ['Tenemos que hacer énfasis en el movimiento de muñeca, no de rotación sino de control de peso.'],
  },
  {
    id: 'acorde-mayor-menor', group: 'derecha', name: 'Trabajo sobre acorde mayor y menor con tónica en sexta cuerda', sub: 2, subs: true,
    desc: 'Desplazar la figura por el diapasón sin una combinación armónica preestablecida.',
    steps: [
      'Por ejemplo: puedo mover el acorde un semitono para adelante o atrás, después puedo moverlo 2 tonos en la dirección opuesta, etc.',
      'Podemos establecer de antemano una subdivisión del pulso y mantenerla a lo largo del ejercicio.',
    ],
    // PDF "Salto de cuerda en acorde mayor y menor": cada acorde sube y baja con salto de cuerda
    varLabel: 'Acorde',
    variants: [
      { id: 'mayor', label: 'Acorde mayor', tab: '!=A 6-5D 4-7U 5-7D 3-6U 4-7D 2-5U 3-6D 1-5U | 1-9D 3-6U 2-5D 4-7U 3-6D 5-7U 4-7D 6-5U | !=Bb 6-6D 4-8U 5-8D 3-7U 4-8D 2-6U 3-7D 1-6U | 1-10D 3-7U 2-6D 4-8U 3-7D 5-8U 4-8D 6-6U | !=G 6-3D 4-5U 5-5D 3-4U 4-5D 2-3U 3-4D 1-3U | 1-7D 3-4U 2-3D 4-5U 3-4D 5-5U 4-5D 6-3U' },
      { id: 'menor', label: 'Acorde menor', tab: '!=Am 6-5D 4-7U 5-7D 3-5U 4-7D 2-5U 3-5D 1-5U | 1-8D 3-5U 2-5D 4-7U 3-5D 5-7U 4-7D 6-5U | !=Bbm 6-6D 4-8U 5-8D 3-6U 4-8D 2-6U 3-6D 1-6U | 1-9D 3-6U 2-6D 4-8U 3-6D 5-8U 4-8D 6-6U | !=Gm 6-3D 4-5U 5-5D 3-3U 4-5D 2-3U 3-3D 1-3U | 1-6D 3-3U 2-3D 4-5U 3-3D 5-5U 4-5D 6-3U' },
    ],
    material: [M.acordes],
  },

  // ---------------------------------------------------------------- mano izquierda y púa alternada
  {
    id: 'patrones-cromaticos', group: 'izquierda', name: 'Trabajo con patrones cromáticos', sub: 2, subs: true,
    desc: 'Patrones de 2 y 4 notas por cuerda, patrones verticales, patrón Fripp y dedos fijos.',
    steps: [
      'Patrones de 2 notas por cuerda ascendente y descendente.',
      'Variar aplicando salto de cuerda.',
      'Patrones de 4 notas por cuerda ascendente y descendente.',
      'Variar aplicando salto de cuerda.',
      'Patrón vertical con desplazamiento hacia la derecha (y de vuelta a la primera posición).',
      'Patrón vertical en forma de acorde.',
      'Patrón Fripp 1234-1324, etc.',
      'Dedos fijos.',
    ],
    // Transcripto del PDF "Patrones cromáticos" (el traste coincide con el dedo, salvo donde se indica)
    varLabel: 'Patrón',
    variants: [
      { id: '2n-12', label: '2 notas (dedos 1-2)', tab: bars(per(AIRE, [1, 2]), 8) },
      { id: '2n-23', label: '2 notas (dedos 2-3)', tab: bars(per(AIRE, [2, 3]), 8) },
      // Así figura en el PDF: trastes 4-5 en las cuerdas 6, 2 y 1 y 3-4 en las cuerdas 5, 4 y 3
      { id: '2n-34', label: '2 notas (dedos 3-4)', tab: bars([...per([6], [4, 5]), ...per([5, 4, 3], [3, 4]), ...per([2, 1], [4, 5])], 8) },
      { id: '2n-13', label: '2 notas (dedos 1-3)', tab: bars(per(AIRE, [1, 3]), 8) },
      { id: '2n-24', label: '2 notas (dedos 2-4)', tab: bars(per(AIRE, [2, 4]), 8) },
      { id: '4n', label: '4 notas por cuerda', tab: bars(alt(per(AIRE, [1, 2, 3, 4])), 8) },
      { id: '4n-salto', label: '4 notas con salto de cuerda', tab: bars(alt(per(SALTO, [1, 2, 3, 4])), 8) },
      // Así figura en el PDF: en el último compás, la cuerda 4 de vuelta está en el traste 6
      { id: 'vertical', label: 'Vertical con desplazamiento', tab: '6-1D 5-2U 4-3D 3-4U 3-1D 4-2U 5-3D 6-4U | 6-2D 5-3U 4-4D 3-5U 3-2D 4-3U 5-4D 6-5U | 6-3D 5-4U 4-5D 3-6U 3-3D 4-4U 5-5D 6-6U | 6-4D 5-5U 4-6D 3-7U 3-4D 4-6U 5-6D 6-7U' },
      // "Misma digitación y forma de acorde". Así figura en el PDF: el 3er acorde tiene la cuerda 2 en el traste 3
      { id: 'acorde', label: 'Vertical en forma de acorde', sub: 1, tab: '[1-4,2-3,3-2,4-1] [1-1,2-2,3-3,4-4] [1-5,2-3,3-3,4-2] [1-2,2-3,3-4,4-5] | [1-6,2-5,3-4,4-3] [1-3,2-4,3-5,4-6] [1-7,2-6,3-5,4-4] [1-4,2-5,3-6,4-7]' },
      { id: 'fripp', label: 'Fripp 1234-1324', tab: '6-1D 6-2U 6-3D 6-4U 5-1D 5-2U 5-4D 5-3U | 4-1D 4-3U 4-2D 4-4U 3-1D 3-3U 3-4D 3-2U | 2-1D 2-4U 2-2D 2-3U 1-1D 1-4U 1-3D 1-2U' },
    ],
    material: [M.crom],
  },
  {
    id: 'pentatonica', group: 'izquierda', name: 'Trabajo con pentatónica mayor y menor', sub: 2, subs: true,
    desc: 'Por posición, alternando posiciones, con salto de cuerda y en grupos de 3 cuerdas.',
    steps: [POR_POSICION, ALTERNANDO, CON_SALTO, 'Patrón de velocidad en grupos de 3 cuerdas sobre pentatónica menor. Típico pattern.'],
    material: M.penta,
  },
  {
    id: 'escala-mayor-menor', group: 'izquierda', name: 'Trabajo con escala mayor y menor', sub: 2, subs: true,
    desc: 'Por posición, alternando posiciones y con salto de cuerda.',
    steps: [POR_POSICION, ALTERNANDO, CON_SALTO],
    material: M.escala,
  },
  {
    id: 'arpegios', group: 'izquierda', name: 'Trabajo con arpegios mayores y menores', sub: 2, subs: true,
    desc: 'Tocar todos los arpegios de los acordes que se forman en distintas escalas; por ejemplo, podemos comenzar con la tonalidad de Do mayor y seguir el círculo de quintas.',
    steps: [
      'Subir y bajar por cada arpegio con tónica en 5ta cuerda.',
      'Subir y bajar por cada arpegio con tónica en 6ta cuerda.',
      'Subir y bajar por el mismo arpegio articulando registros.',
      'Subir y bajar alternando arpegios con tónica en 5ta y 6ta cuerda.',
    ],
    notes: ['Esto podemos hacerlo primero con arpegios tríadas y luego con arpegios tétradas.'],
    material: M.arpegios,
  },

  // ---------------------------------------------------------------- velocidad por cuerdas
  {
    id: 'escalas-por-cuerda', group: 'velocidad', name: 'Escalas por cuerdas', sub: 4,
    desc: 'Cada cuerda debe ser tocada en ascenso y descenso manteniendo la subdivisión de notas y la claridad.',
    steps: ['Ascender y descender por cada cuerda en grupos de 6 notas.', 'Desde la primera hasta la sexta cuerda.'],
    // PDF "Escalas por cuerdas": La menor en la cuerda 1 y Do mayor en la cuerda 2, en semicorcheas
    varLabel: 'Cuerda',
    variants: [
      { id: 'c1-asc', label: 'Cuerda 1 · ascenso', tab: '!=Am ' + bars(cuerda(1, '5 7 8 5 7 8 7 8 10 7 8 10 8 10 12 8 10 12 10 12 13 10 12 13 12 13 15 12 13 15 13 15 17 13 15 17 15 17 19 15 17 19 17 19 20 17 19 20'), 16) },
      { id: 'c1-desc', label: 'Cuerda 1 · descenso', tab: '!=Am ' + bars(cuerda(1, '20 19 17 20 19 17 19 17 15 19 17 15 17 15 13 17 15 13 15 13 12 15 13 12 13 12 10 13 12 10 12 10 8 12 10 8 10 8 7 10 8 7 8 7 5 8 7 5'), 16) },
      { id: 'c2-asc', label: 'Cuerda 2 · ascenso', tab: '!=C ' + bars(cuerda(2, '1 3 5 1 3 5 3 5 6 3 5 6 5 6 8 5 6 8 6 8 10 6 8 10 8 10 12 8 10 12 10 12 13 10 12 13 12 13 15 12 13 15 13 15 17 13 15 17'), 16) },
      { id: 'c2-desc', label: 'Cuerda 2 · descenso', tab: '!=C ' + bars(cuerda(2, '17 15 13 17 15 13 15 13 12 15 13 12 13 12 10 13 12 10 12 10 8 12 10 8 10 8 6 10 8 6 8 6 5 8 6 5 6 5 3 6 5 3 5 3 1 5 3 1'), 16) },
    ],
    material: M.vel,
  },

  // ---------------------------------------------------------------- ligado
  {
    id: 'ligados-cromaticos', group: 'ligado', name: 'Grupos de 4 ligados cromáticos', sub: 4, minutes: 1,
    desc: 'Grupos de 4 ligados cromáticos combinando todos los dedos de la mano izquierda. Por ejemplo, índice y mayor, índice y anular, índice y meñique, etc.',
    steps: ['4 ligados por combinación y cambiamos a la siguiente.'],
    notes: [NOTA_MINUTO],
    // PDF "Ligados cromáticos - Combinaciones de dedos de mano izquierda"
    varLabel: 'Dedos',
    variants: [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]].map(([a, b]) => ({ id: `${a}${b}`, label: `${a}-${b}`, tab: ligadoPar(a, b) })),
    material: [M.ligCrom],
  },
  {
    id: 'combinaciones-3-notas', group: 'ligado', name: 'Combinaciones de 3 notas frecuentes en posiciones', sub: 1, minutes: 1,
    desc: 'Combinaciones de 3 notas frecuentes en las posiciones, con su digitación.',
    steps: [
      'Combinación tono, tono con digitación 1-2-4 o 1-3-4.',
      'Combinación tono, semitono con digitación 1-3-4.',
      'Combinación semitono, tono con digitación 1-2-4.',
    ],
    notes: [NOTA_MINUTO],
  },
  {
    id: 'ligados-cromaticos-4', group: 'ligado', name: 'Patrones cromáticos: 4 notas por cuerda', sub: 4,
    desc: 'Patrones cromáticos de 4 notas por cuerda. Púa en la primera nota y variaciones.',
    steps: [IDA_VUELTA],
    // PDF "Ligados cromáticos", hoja "Grupos de 4 notas cromáticas" (/ = deslizar al cambiar de posición)
    varLabel: 'Patrón',
    variants: [
      { id: '1234', label: 'Dedos 1-2-3-4', tab: bars([...subeH(AIRE, 1), ...bajaP(AIRE.slice().reverse()), ...subeH(AIRE, 3, true)], 4) },
      { id: '1234-salto', label: 'Dedos 1-2-3-4 y salto', tab: bars([...subeH(SALTO, 1), ...bajaP(SALTO.slice().reverse())], 4) },
    ],
    material: [M.ligCrom],
  },
  {
    id: 'ligados-modos', group: 'ligado', name: 'Modos mayores y menores de 3 notas por cuerda', sub: 1,
    desc: 'Modos mayores y menores de 3 notas por cuerda.',
    steps: [IDA_VUELTA],
  },

  // ---------------------------------------------------------------- sweep picking
  {
    id: 'sweep-cuerdas-2-1', group: 'sweep', name: 'Figuras tríadas en cuerdas 2 y 1', sub: 4,
    desc: 'Figuras tríadas en las cuerdas 2 y 1.',
    steps: ['Pasar por todos los acordes de la escala mayor hasta el traste 21.', 'Ídem desde las cuerdas 3-2-1.'],
    // PDF "Sweep picking - Tríadas, cuerdas 1 y 2". Así figura en el PDF: el primer Do empieza en el traste 7 (Si)
    varLabel: 'Secuencia',
    variants: [
      { id: 'mayor', label: 'C – B7 – Em – E7 – Am – G7 – C', tab: sweepProg([['C', 7, 3, 5], ['B7', 11, 7, 10], ['Em', 12, 7, 8], ['E7', 10, 7, 9], ['Am', 8, 5, 5], ['G7', 7, 3, 6]], '!=C 1-8') },
      { id: 'menor', label: 'Am – G#° – Am – Em7 – C – E7 – Am', tab: sweepProg([['Am', 8, 5, 5], ['G#°', 7, 4, 6], ['Am', 8, 5, 5], ['Em7', 10, 7, 8], ['C', 12, 8, 8], ['E7', 10, 7, 9]], '!=Am 2-10D') },
    ],
    material: [M.sweep1],
  },
  {
    id: 'sweep-diapason', group: 'sweep', name: 'Todo el diapasón con tríadas y tétradas', sub: 1,
    desc: 'Repasar todo el diapasón (en una escala) con arpegios tríadas y tétradas.',
    steps: [],
  },
  {
    id: 'sweep-secuencias', group: 'sweep', name: 'Secuencias armónicas', sub: 1,
    desc: 'Crear algunas secuencias armónicas para usar estos grupos.',
    steps: [],
    material: [M.sweepSec],
  },
  {
    id: 'sweep-completos', group: 'sweep', name: 'Arpegios tríadas y tétradas completos', sub: 1,
    desc: 'Arpegios tríadas y tétradas completos con tónica en 5ta y 6ta cuerda.',
    steps: [],
    material: M.sweep56,
  },

  // ---------------------------------------------------------------- ligados 3-1-3
  {
    id: 'ligados-3-1-3', group: 'ligados-313', name: 'Ligados 3-1-3', sub: 4,
    desc: 'Para estos ejercicios vamos a usar figuras de arpegios con 7ma que nos darán la “forma” del ejercicio.',
    steps: [],
    notes: [
      'Tenemos que tener en cuenta que, como parte de la visualización, también estaremos tocando dentro de la posición del acorde correspondiente.',
      'Haciendo esto lo que escucharemos serán algunas extensiones como la 9na, 11na y/o 13na.',
      'Esto nos dará un sonido de escala pero también de arpegio. Este balance de notas hará que lo que toquemos suene correcto y sin impedimentos.',
    ],
    // PDF "Ligados 3-1-3 - Escala mayor de C en 5ta cuerda" (hojas de descensos y ascensos)
    varLabel: 'Hoja',
    variants: [
      { id: 'quinta-desc', label: 'Tónica en 5ta · descensos', tab: l313Desc() },
      { id: 'quinta-asc', label: 'Tónica en 5ta · ascensos', tab: l313Asc() },
    ],
    material: M.l313,
  },
];
