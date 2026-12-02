// Contenido del programa "Pilares" (Sebastián "Teté" Gallardo): seis pilares y el proyecto final.
// El texto sigue los documentos del autor (solo se corrigieron erratas); las figuras se dibujan en el mástil
// con la convención de sus hojas (dedos, tónica mayor en círculo, tónica menor en cuadrado).
// Bloques: p (párrafo), note (nota), ul (lista), h (subtítulo), fig (figura), table, seq (secuencia armónica),
// blues (12 compases), tasks (actividad o ejercitación que se marca como hecha), mat (hojas PDF), track (base), links.

const p = (x) => ({ t: 'p', x });
const note = (x, label = 'Nota') => ({ t: 'note', x, label });
const ul = (items) => ({ t: 'ul', items });
const h = (x) => ({ t: 'h', x });
const fig = (k, o = {}) => ({ t: 'fig', k, ...o });
const table = (head, rows, o = {}) => ({ t: 'table', head, rows, ...o });
const seq = (title, ch, o = {}) => ({ t: 'seq', title, ch, ...o });
const tasks = (id, title, items) => ({ t: 'tasks', id, title, items });
const mat = (...ids) => ({ t: 'mat', ids });
const track = (x) => ({ t: 'track', x });
const links = (...items) => ({ t: 'links', items });
const E = (id, label) => ['escala', id, label];
const A = (id, label) => ['arpegio', id, label];
const K = (id, label) => ['tecnica', id, label];
const T = (id, label) => ['teoria', id, label];

export const PILARES = [
  // ================================================================ PILAR 1
  {
    id: 'p1', n: 1, short: 'Pentatónicas', title: 'Escalas pentatónicas',
    desc: 'Las cuatro pentatónicas, la visualización desde las figuras de acordes y las cinco posiciones.',
    secs: [
      {
        n: '1', title: 'Característica de la escala pentatónica',
        blocks: [
          p('La escala pentatónica es una de las escalas más usadas en la música occidental y se caracteriza por tener cinco notas y una sonoridad muy estable, ya que no posee semitonos, lo que hace que sea muy fácil entenderla y luego reinterpretarla.'),
          p('A mí particularmente me gusta pensarla como una escala natural para nuestro oído, ya que sus melodías suelen ser sumamente cantables. Incluso cuando intentamos cantar una melodía, lo más probable es que cantemos una pentatónica, y ahí está lo que le da valor.'),
          p('Existen 4 tipos de escalas pentatónicas:'),
          ul(['Escala pentatónica mayor', 'Escala pentatónica menor', 'Escala pentatónica menor con blue note o escala de blues', 'Escala pentatónica mayor/menor o escala pentatónica mixolidia']),
          links(E('penta-mayor', 'Pentatónica mayor'), E('penta-menor', 'Pentatónica menor'), E('blues', 'Escala de blues'), E('blues-mayor', 'Pentatónica mixolidia')),
        ],
      },
      {
        n: '2', title: 'Visualización del diapasón',
        blocks: [
          p('Existen muchas maneras de visualizar el diapasón, pero la que más me sirvió consiste en relacionar la figura de un acorde con su arpegio y su “escala”. Si bien un acorde se puede tocar de varias maneras, pondremos el foco en las típicas figuras con tónica en dedo 1 que aprendemos cuando nos iniciamos y que usamos durante toda nuestra vida musical. Los acordes con “cejilla” (cejuela o barra) son figuras de acordes denominados “de quintas”, con voicing en dedo 1. Los “voicings” son disposiciones o figuras de dedos y sus nombres se dan según la distancia entre la nota más grave y la siguiente. Los acordes “de quinta” obtienen ese nombre porque la distancia entre el dedo 1 y el dedo 3 es de cinco notas. Estas distancias también las conocemos como “intervalos”.'),
          note('Más adelante seguiremos profundizando sobre intervalos, distancias y voicings.'),
          h('Acordes modelo'),
          p('La visualización y las distintas sonoridades las tomaremos de los tres acordes base (mayor, menor y dominante) con tónica en 6ta y 5ta cuerda.'),
          fig('chords', { items: [['C', 'mayor', 6], ['Dm', 'menor', 6], ['C7', '7', 6], ['C', 'mayor', 5], ['Dm', 'menor', 5], ['C7', '7', 5]], cap: 'Mayor, menor y dominante con tónica en dedo 1, en 6ta y en 5ta cuerda. El dominante se usa desde el próximo pilar.' }),
          p('A partir de estas figuras de acordes mayores y menores vamos a trabajar la visualización del diapasón para cualquier escala que necesitemos.'),
        ],
      },
      {
        n: '3', title: 'Escala pentatónica mayor y escala pentatónica menor relativa',
        blocks: [
          p('La escala pentatónica mayor se caracteriza por la ausencia de la cuarta y la séptima nota de una escala natural. Si tomamos la escala natural de Do mayor (Do - Re - Mi - Fa - Sol - La - Si) y le quitamos las notas Fa y Si, obtendremos la escala pentatónica mayor de Do.'),
          fig('steps', { root: 'C', scale: 'penta-mayor', cap: 'Do pentatónica mayor: Do - Re - Mi - Sol - La.' }),
          p('Si estas mismas notas las ordenamos desde la nota La, obtendremos la escala pentatónica de La menor. Esto sucede al tratarse de escalas relativas, contenido que ampliaremos más adelante.'),
          fig('steps', { root: 'A', scale: 'penta-menor', cap: 'La pentatónica menor: La - Do - Re - Mi - Sol.' }),
          note('¿Por qué existen 5 posiciones? Existen 5 posiciones porque estamos comenzando desde cada una de las notas que forman la escala.'),
          p('Comúnmente utilizamos la posición de La menor pentatónica para improvisar en bases que estén en la órbita de Do mayor o La menor, así que tomaremos las 2 posiciones que comienzan con la nota La en la sexta y en la quinta cuerda.'),
          fig('pos', { kind: 'penta', list: [1, 4], legend: ['maj', 'min'], cap: 'Las dos posiciones que comienzan en La: en la 6ta cuerda (traste 5) y en la 5ta cuerda (traste 12).' }),
          p('Improvisamos sobre este vamp en Am usando estas dos figuras de la escala.'),
          track('One Chord Backing Track - Pop - A Minor - 80 bpm'),
          p('Ahora, si la escala de La menor y la de Do mayor son equivalentes, este mismo concepto lo llevaremos a las posiciones que comienzan con la nota Do. De esta forma podremos visualizar “a simple vista” 4 de las 5 posiciones que forman esta escala.'),
          fig('pos', { kind: 'penta', list: [2, 0], legend: ['maj', 'min'], cap: 'Las dos posiciones que comienzan en Do: en la 6ta cuerda (traste 8) y en la 5ta cuerda (traste 3).' }),
          note('Estas posiciones las tenemos que relacionar con las figuras de acordes mayores y menores que ya conocemos.'),
          fig('chords', { items: [['A', 'menor', 6], ['A', 'menor', 5], ['C', 'mayor', 6], ['C', 'mayor', 5]], cap: 'Las figuras de Am y C con tónica en 6ta y 5ta cuerda: cada una cae sobre una de las cuatro posiciones.' }),
          p('Repetimos lo mismo, pero esta vez sobre un Do mayor.'),
          track('One Chord Backing Track - Pop - C Major - 80 bpm'),
          tasks('p1-pent-act', 'Actividad', ['Repetir el concepto con las posiciones menores sobre un blues en Em, en Dm y en F#m', 'Repetir el mismo concepto visto en mayor, pero sobre bases en G, F y A']),
          h('Las cinco posiciones'),
          p('Esta es la escala pentatónica de Do mayor y La menor con sus cinco posiciones.'),
          fig('posAll', { kind: 'penta', legend: ['maj', 'min'] }),
          tasks('p1-pent-ej', 'Ejercitación', ['Improvisar sobre el mismo backing track en C/Am usando todas las posiciones', 'Transportar las posiciones a las tonalidades de G/Em y A/F#m', 'Improvisar sobre las tonalidades de Em y F#m usando todas las posiciones']),
          mat('posiciones-de-escalas-1-escala-pentatonica-posiciones', 'ejercicios-1-pentatonica-mayor-1-posiciones', 'ejercicios-2-pentatonica-menor-1-posiciones'),
        ],
      },
      {
        n: '4', title: 'Escala pentatónica menor con blue note (escala de blues)',
        blocks: [
          p('La escala de blues es una variación de la escala menor, ya que suma una nueva nota: la “blue note”. Esta nota genera una “tensión” extra, ya que se trata de la quinta bemol del acorde de tónica. En el caso de la escala de La menor, la blue note sería la nota Mi bemol.'),
          fig('steps', { root: 'A', scale: 'blues', mark: [3], cap: 'Escala de blues de La: la pentatónica menor más la blue note (Mib).' }),
          note('Lo que vamos a pensar es usar las mismas 2 figuras de la escala pentatónica menor de La.'),
          fig('pos', { kind: 'blues', list: [1, 4], legend: ['min', 'blue'], cap: 'Las dos figuras de La menor con la blue note.' }),
          tasks('p1-blues-ej', 'Ejercitación', ['Improvisar sobre este backing track en C/Am', 'Transportar las posiciones a las tonalidades de G/Em y A/F#m', 'Improvisar sobre las tonalidades de Em y F#m']),
          tasks('p1-blues-act', 'Actividad', ['Jugar con las posiciones menores sobre un blues en Am, en Em y en Dm']),
          p('Esta es la escala pentatónica de blues en La menor con sus cinco posiciones.'),
          fig('posAll', { kind: 'blues', legend: ['min', 'blue'] }),
          mat('posiciones-de-escalas-2-escala-de-blues-posiciones', 'ejercicios-3-pentatonica-blue-note-1-posiciones'),
        ],
      },
      {
        n: '5', title: 'Escala pentatónica menor/mayor o pentatónica mixolidia',
        blocks: [
          p('La escala pentatónica mixolidia es una escala “ambigua”, ya que contiene la tercera menor y la tercera mayor del acorde. Posee un sonido “bluesy” o rockero y funciona muy bien para improvisar sobre un blues mayor o sobre acordes dominantes.'),
          fig('steps', { root: 'A', scale: 'blues-mayor', mark: [2], cap: 'Pentatónica mixolidia de La: la pentatónica menor más la 3ra mayor (Do#).' }),
          note('Lo que vamos a pensar es usar las mismas figuras de la escala pentatónica menor de La (junto a las posiciones de Do mayor, por ser relativas) y agregaremos la tercera mayor.'),
          note('La tercera nota del acorde es la que le da el “color” mayor o menor.', 'Nota 2'),
          p('Vamos a volver a usar las mismas dos posiciones de Am con tónica en 6ta y 5ta cuerda, pero ahora sumando la nota particular de esta escala.'),
          fig('pos', { kind: 'mixo', list: [1, 4], legend: ['min', 'mixo'], cap: 'Las dos figuras de La menor con la 3ra mayor.' }),
          tasks('p1-mixo-act', 'Actividad', ['Jugar con las posiciones menores sobre un blues en Am, en Em y en Dm', 'Jugar con las posiciones menores sobre un blues en A7, en G7 y en F7']),
          p('Aquí están todas las posiciones de la escala pentatónica “mixolidia” o “menor/mayor”.'),
          fig('posAll', { kind: 'mixo', legend: ['min', 'mixo'] }),
          tasks('p1-mixo-ej', 'Ejercitación', ['Improvisar sobre este backing track en C/Am', 'Transportar las posiciones a las tonalidades de G/Em y A/F#m', 'Improvisar sobre las tonalidades de Em y F#m']),
          mat('posiciones-de-escalas-3-escala-pentatonica-mixolidia-posiciones', 'ejercicios-4-pentatonica-mixolidia-1-posiciones'),
        ],
      },
      {
        n: '', title: 'Reflexión final',
        blocks: [
          p('Para poder encontrar la musicalidad de la escala, es importante partir y reposar en algunas de las “tónicas” de la posición. Esto le dirá al oído que la sonoridad es esta o aquella. No es algo excluyente, pero sí es importante para encontrarle la “melodía” a la improvisación.'),
          p('Una de las claves para memorizar el diapasón es poder ver las “tónicas” de la misma manera en la que vemos, por ejemplo, un acorde. Para memorizar todas estas escalas tenemos que comenzar afianzando nuestra escala “base”, que será la pentatónica menor con su relativa mayor, y luego ir agregando las notas extras que surgen de la escala de blues y de la pentatónica mixolidia.'),
          fig('full', { scale: 'penta-menor', tonic: 'A', maj: 'C', min: 'A', cap: 'La pentatónica de La menor / Do mayor en todo el diapasón: las tónicas a la vista, como en un acorde.' }),
        ],
      },
      {
        n: '6', title: 'Ejercicios para trabajar la visualización y la fluidez',
        blocks: [
          tasks('p1-fluidez', 'Ejercicios', ['Bajar y subir por las posiciones menores', 'Bajar y subir por las posiciones mayores', 'Bajar y subir por cada posición (solo las 4)', 'Bajar y subir por posiciones consecutivas', 'Bajar y subir alternando posiciones (dejando una en el medio)']),
          note('Lo ideal es trabajar con un metrónomo y subdividir el pulso en grupos de 2 o 4 notas por pulso.', 'Nota 1'),
          note('Intentar descansar siempre en una tónica para que la oreja se acostumbre a la sonoridad del “reposo”.', 'Nota 2'),
          links(K('metronomo', 'Metrónomo')),
          mat('ejercicios-1-pentatonica-mayor-2-ejercicios-de-combinacion', 'ejercicios-1-pentatonica-mayor-3-combinacion-con-salto-de-cuerda',
            'ejercicios-2-pentatonica-menor-2-ejercicios-de-combinacion', 'ejercicios-2-pentatonica-menor-3-combinacion-con-salto', 'ejercicios-2-pentatonica-menor-4-combinacion-con-salto-de-cuerda',
            'ejercicios-3-pentatonica-blue-note-2-ejercicios-de-combinacion', 'ejercicios-3-pentatonica-blue-note-3-combinacion-con-salto', 'ejercicios-3-pentatonica-blue-note-4-combinacion-con-salto-de-cuerda',
            'ejercicios-4-pentatonica-mixolidia-2-ejercicios-de-combinacion', 'ejercicios-4-pentatonica-mixolidia-3-combinacion-con-salto', 'ejercicios-4-pentatonica-mixolidia-4-combinacion-con-salto-de-cuerda'),
        ],
      },
    ],
  },

  // ================================================================ PILAR 2
  {
    id: 'p2', n: 2, short: 'Acorde, arpegio y escala', title: 'Visualización de los acordes y la relación acorde, arpegio, escala',
    desc: 'Figuras de acordes con un solo voicing, arpegios tríadas y su relación con la pentatónica sobre un blues.',
    secs: [
      {
        n: '1', title: 'Análisis del diapasón y características del instrumento',
        blocks: [
          p('La guitarra, como todo instrumento armónico y melódico, tiene la capacidad de transportar un conjunto de notas a distintos registros (octavas) o bien transportar esas mismas notas, en esas mismas alturas, hacia otra disposición. Esto quiere decir que podemos tocar las mismas notas en distintos lugares de la guitarra.'),
          p('Lo importante que tenemos que tener en cuenta es que la guitarra, a diferencia del piano, se maneja con “esquemas”. Estos esquemas podemos usarlos para memorizar figuras de acordes o de escalas. Por ejemplo, si tomamos como referencia el acorde de Do mayor con tónica en dedo índice en quinta cuerda (acorde con cejilla) y lo movemos hacia cualquier traste de la misma cuerda, obtendremos siempre el mismo resultado, es decir, un acorde mayor. Lo único que va a cambiar es la tónica. Esto es clave para conocer mejor el instrumento y el potencial que tiene para tocar a lo largo y ancho del diapasón.'),
          h('Ejemplos de acordes mayores y menores en la quinta cuerda'),
          fig('chords', { items: [['C', 'mayor', 5], ['D', 'mayor', 5], ['F', 'mayor', 5], ['Cm', 'menor', 5], ['Dm', 'menor', 5], ['Fm', 'menor', 5]] }),
          h('Ejemplos de acordes mayores y menores en la sexta cuerda'),
          fig('chords', { items: [['C', 'mayor', 6], ['D', 'mayor', 6], ['F', 'mayor', 6], ['Cm', 'menor', 6], ['Dm', 'menor', 6], ['Fm', 'menor', 6]] }),
          h('Ejemplos de acordes dominantes en quinta y sexta cuerda'),
          fig('chords', { items: [['C7', '7', 5], ['D7', '7', 5], ['F7', '7', 5], ['C7', '7', 6], ['D7', '7', 6], ['F7', '7', 6]] }),
        ],
      },
      {
        n: '2', title: 'Figuras de acordes mayores y menores: tríadas, con séptima, dominantes y semidisminuidos',
        blocks: [
          p('Voy a enfocar este programa en aprender y desarrollar la memoria de la mayor cantidad de acordes posibles siguiendo un solo voicing. Para este programa vamos a usar el dedo índice para marcar la tónica.'),
          note('Los acordes disminuidos y semidisminuidos serán una excepción, ya que los voicings más comunes comienzan con el dedo mayor (dedo 2).'),
          p('Voicing implica una disposición de notas. En la guitarra los voicings se traducen en figuras de acordes, así que para facilitar el entendimiento de este programa llamaremos “figura” a los voicings.'),
          h('Acordes tríadas de la escala de C y/o Am'),
          fig('chords', { items: [['C', 'mayor', 6], ['Dm', 'menor', 6], ['Em', 'menor', 6], ['F', 'mayor', 6], ['G7', '7', 6], ['Am', 'menor', 6], ['Bm7b5', 'm7b5', 6]], cap: 'Con tónica en 6ta cuerda.' }),
          fig('chords', { items: [['C', 'mayor', 5], ['Dm', 'menor', 5], ['Em', 'menor', 5], ['F', 'mayor', 5], ['G7', '7', 5], ['Am', 'menor', 5], ['Bm7b5', 'm7b5', 5]], cap: 'Con tónica en 5ta cuerda.' }),
          h('Acordes con séptima de la escala de C'),
          fig('chords', { items: [['C7M', 'maj7', 6], ['Dm7', 'm7', 6], ['Em7', 'm7', 6], ['F7M', 'maj7', 6], ['G7', '7', 6], ['G#dim', 'dim7', 6], ['Am7', 'm7', 6], ['Bm7b5', 'm7b5', 6]], cap: 'Con tónica en 6ta cuerda.' }),
          fig('chords', { items: [['C7M', 'maj7', 5], ['Dm7', 'm7', 5], ['Em7', 'm7', 5], ['F7M', 'maj7', 5], ['G7', '7', 5], ['G#dim', 'dim7', 5], ['Am7', 'm7', 5], ['Bm7b5', 'm7b5', 5]], cap: 'Con tónica en 5ta cuerda. El G#dim es el acorde de séptimo grado de La menor armónica (Pilar 3).' }),
          links(A('mayor', 'Arpegio mayor'), A('menor', 'Arpegio menor'), A('7', 'Arpegio dominante'), A('m7b5', 'Arpegio semidisminuido')),
        ],
      },
      {
        n: '3', title: 'Arpegios tríadas de C',
        blocks: [
          h('Con tónica en sexta cuerda'),
          fig('arps', { items: [['C', 'mayor'], ['Dm', 'menor'], ['Em', 'menor'], ['F', 'mayor'], ['G', 'mayor'], ['Am', 'menor'], ['Bm7b5', 'm7b5']], string: 6 }),
          h('Con tónica en quinta cuerda'),
          fig('arps', { items: [['C', 'mayor'], ['Dm', 'menor'], ['Em', 'menor'], ['F', 'mayor'], ['G', 'mayor'], ['Am', 'menor'], ['Bm7b5', 'm7b5']], string: 5 }),
          note('Todos los arpegios con 7ma los vamos a trabajar en el siguiente capítulo.'),
          mat('ejercicios-arpegios-triadas-y-dominante-1-arpegios-triadas-en-sexta', 'ejercicios-arpegios-triadas-y-dominante-2-arpegios-triadas-en-quinta', 'ejercicios-arpegios-triadas-y-dominante-3-arpegios-dominantes', 'ejercicios-arpegios-triadas-y-dominante-4-articulando-registros'),
        ],
      },
      {
        n: '4', title: 'Relación de la figura de un acorde con su arpegio',
        blocks: [
          p('Un elemento clave en la visualización será relacionar cualquier figura de acorde con su arpegio. De esa manera trabajaremos el eje armónico (acorde) con el eje melódico (melodía). Esto agrega dinamismo a la sonoridad del acorde e independencia en los dedos, ya que la figura del acorde posee algunas diferencias con la figura de su arpegio.'),
          p('Un ejercicio básico que haremos será tocar cada acorde con su arpegio. Ambos con tónica en dedo 1 (con tónica en 6ta y 5ta cuerda).'),
          fig('chordArp', { items: [['C', 'mayor', 6], ['Am', 'menor', 5]] }),
          h('Ejercicio'),
          p('Interpretar las siguientes secuencias armónicas utilizando:'),
          ul(['Solo los acordes', 'Solo los arpegios']),
          seq('Secuencia 1', ['Am', 'G', 'F', 'C']),
          seq('Secuencia 2', ['C', 'Em', 'Dm', 'G']),
          tasks('p2-secuencias', 'Ejercicio', ['Secuencia 1 solo con acordes', 'Secuencia 1 solo con arpegios', 'Secuencia 2 solo con acordes', 'Secuencia 2 solo con arpegios']),
          note('Es muy importante tocar marcando un pulso y subdividiendo en una, dos o cuatro notas por pulso.'),
          links(K('acorde-arpegios', 'Sobre un acorde fijo: arpegios'), K('metronomo', 'Metrónomo')),
        ],
      },
      {
        n: '5', title: 'Relación de la figura de un acorde con su arpegio y la escala pentatónica',
        blocks: [
          p('Ahora agregaremos un último elemento: integrar la escala pentatónica al acorde y al arpegio. En esta instancia vamos a utilizar un blues en Am y solo tocaremos la escala en la tónica. Para el resto de los acordes (Dm y Em) tocaremos solo los arpegios tríadas.'),
          { t: 'blues', title: 'Estructura básica de blues de 12 compases: blues en Am', ch: ['Am', 'Am', 'Am', 'Am', 'Dm', 'Dm', 'Am', 'Am', 'Em', 'Dm', 'Am', 'E7'] },
          h('¿Qué tocar sobre cada acorde?'),
          table(['Acorde', 'Qué tocar'], [['Am', 'Arpegio, escala pentatónica menor y/o escala pentatónica de blues'], ['Dm', 'Arpegio'], ['Em', 'Arpegio'], ['E7', 'Pentatónica de Am']]),
          p('Una vez practicado, vamos a expandir un poco el vocabulario del blues: sobre un acorde menor va una pentatónica menor y sobre un acorde con 7 va la pentatónica mixolidia.'),
          table(['Acorde', 'Qué tocar'], [['Am', 'Arpegio, escala pentatónica menor y/o escala pentatónica de blues'], ['Dm', 'Arpegio y escala pentatónica menor'], ['Em', 'Arpegio y escala pentatónica menor'], ['E7', 'Arpegio y escala pentatónica menor/mayor de E7']]),
          note('Es muy importante tocar primero algunas vueltas de la base solo con acordes para generar time feel.'),
          p('El <b>time feel</b> hace alusión a generar una imagen de la sección musical en la cabeza para que la memoria actúe anticipándose, por ejemplo, a un cambio de acorde. De esa manera nuestras frases podrán tener un inicio y un destino estipulados, dando como resultado un evento “más musical” o melódico.'),
          h('Expandir este ejercicio a los siguientes blues'),
          { t: 'blues', title: 'Blues en Em', ch: ['Em', 'Em', 'Em', 'Em', 'Am', 'Am', 'Em', 'Em', 'Bm', 'Am', 'Em', 'B7'] },
          { t: 'blues', title: 'Blues en Dm', ch: ['Dm', 'Dm', 'Dm', 'Dm', 'Gm', 'Gm', 'Dm', 'Dm', 'Am', 'Gm', 'Dm', 'A7'] },
          note('La interpretación la vamos a hacer siguiendo los criterios del blues en Am.'),
          tasks('p2-blues', 'Ejercitación', ['Blues en Am: tónica con escala, Dm y Em con arpegios', 'Blues en Am con el vocabulario expandido', 'Blues en Em', 'Blues en Dm']),
          links(K('acorde-escalas', 'Sobre un acorde fijo: escalas'), E('penta-menor', 'Pentatónica menor'), E('blues-mayor', 'Pentatónica mixolidia')),
        ],
      },
    ],
  },

  // ================================================================ PILAR 3
  {
    id: 'p3', n: 3, short: 'Sistema tonal', title: 'Sistema tonal: escala mayor, escala menor y círculo de quintas',
    desc: 'Escala mayor y sus grados, armonía funcional, menor natural y armónica, círculo de quintas y dominantes secundarios.',
    secs: [
      {
        n: '1', title: 'Diferencias entre la escala mayor y la escala pentatónica',
        blocks: [
          p('La escala mayor es la escala más utilizada en la música occidental, ya que a partir de ella se configuran las funciones armónicas, que son las encargadas de generar tensión y resolución en la música. Las funciones son el rol que cumple cada grado dentro de la escala, determinado por la posición o el lugar que ocupa en ella.'),
          h('¿Por qué hablar de grados y no de acordes?'),
          p('La diferencia entre grado y acorde es que el grado posee una función específica dentro de una frase musical, ya sea la de llevar tranquilidad o dramatismo. En cambio, el acorde por sí solo no es más que un elemento aislado, sin una identidad o un rol específico.'),
          note('Más adelante en este capítulo desarrollaremos los conceptos de funciones armónicas.'),
          p('Si hablamos de notas, la escala mayor posee 7, a diferencia de la pentatónica, que posee 5. Esto nos lleva a pensar el uso de la escala mayor como elemento de composición de frases armónicas, dejando a la escala pentatónica como elemento de improvisación. La escala pentatónica, al no tener tensión, hace que sea más difícil tocar notas erróneas en una improvisación.'),
        ],
      },
      {
        n: '2', title: 'Escala mayor, sus grados y el uso de la tensión',
        blocks: [
          p('A continuación presentamos las notas de la escala mayor de Do, resaltando las dos notas que la diferencian de la escala pentatónica.'),
          fig('steps', { root: 'C', scale: 'jonico', mark: [3, 6], cap: 'Do mayor: la pentatónica más Fa y Si.' }),
          p('No debemos confundir la escala con sus notas, sino con la diferencia entre cada una de ellas. Esa diferencia forma un esquema de distancias que hace que podamos memorizar, esquematizar y transportar esas distancias hacia las distintas <b>tonalidades</b> que existen. Vamos a remarcar la palabra tonalidad para ordenarnos y armarnos de criterios para aprehender lo que es la escala mayor y sus posibilidades.'),
          h('Esquema de la escala mayor'),
          p('Tono – Tono – Semitono – Tono – Tono – Tono – Semitono.'),
          h('Armonizando la escala mayor con sus acordes'),
          p('Aquí me voy a desviar brevemente para hablar de la construcción de los acordes. Cualquier acorde se forma mínimamente por 3 notas, a intervalos o distancias de 3 notas entre sí. Por ejemplo, si tomamos como base la nota Do y le superponemos 2 notas más a distancia de 3 notas entre sí, nos quedará que el acorde de Do está compuesto por las notas Do - Mi y Sol. Si hacemos lo mismo a partir de la nota Re, el acorde de Re está formado por las notas Re - Fa y La. Por lo tanto, un acorde es igual a nota 1 (tónica) - 3 y 5.'),
          p('Ahora debemos saber cuándo un acorde es mayor, cuándo es menor y cuándo es disminuido:'),
          ul([
            'Para que un acorde sea <b>mayor</b>, la distancia entre la nota 1 y la 3 debe ser de dos tonos. En el caso de Do, la nota Mi se encuentra a esa distancia, porque de Do a Re tenemos 1 tono y de Re a Mi tenemos otro tono.',
            'Para que un acorde sea <b>menor</b>, la distancia entre la nota 1 y la 3 debe ser de un tono y medio. En el caso de Re, la nota Fa se encuentra a esa distancia, ya que de Re a Mi tenemos 1 tono y de Mi a Fa, medio tono.',
            'Para que un acorde sea <b>disminuido</b>, no solo tiene que ser menor entre las notas 1 y 3: también la distancia entre la nota 3 y la 5 debe ser de un tono y medio. En el caso del acorde de Si, la nota Re se encuentra a un tono y medio, y luego también de Re a Fa.',
          ]),
          fig('stacks', { items: [['C', 'mayor'], ['D', 'menor'], ['B', 'dim']] }),
          p('Es muy importante tener en cuenta que los acordes se forman con las mismas notas de la escala a la que pertenecen. Por lo tanto, a partir de cada nota de la escala de Do mayor vamos a formar su acorde, con este resultado:'),
          table(['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'], [['5', 'Sol', 'La', 'Si', 'Do', 'Re', 'Mi', 'Fa'], ['3', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do', 'Re'], ['1', 'Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'], ['Tipo', 'Mayor', 'menor', 'menor', 'Mayor', 'Mayor', 'menor', 'disminuido']], { cls: 'grid', firstCol: true }),
          h('Armonizando la escala mayor con las séptimas'),
          ul([
            '<b>Séptima mayor:</b> se forma cuando la distancia entre la tónica y la 7ma es de 5 tonos y medio. Otra manera es medir la distancia entre la 7ma y la tónica: entre Si y Do hay medio tono. Cuando esa distancia es de medio tono, la distancia entre Do y Si será la mencionada.',
            '<b>Séptima menor:</b> se forma cuando la distancia entre la tónica y la 7ma es de 5 tonos. Si invertimos esa distancia y medimos de Do a Re, tendremos como resultado un tono.',
            '<b>Séptima de dominante:</b> se construye solo sobre el quinto grado, y su característica es que resulta de la conjunción de un acorde mayor con séptima menor.',
            '<b>Séptima disminuida:</b> corresponde a una distancia de medio tono por detrás de una séptima menor. Si la séptima menor está a 5 tonos, la disminuida estará a 4 tonos y medio. La característica de este acorde es que está compuesto por distancias de un tono y medio y se lo llama acorde “simétrico”: si desplazo ese acorde en distancias de terceras menores obtendré una inversión del mismo acorde.',
          ]),
          table(['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'], [['7', 'Si', 'Do', 'Re', 'Mi', 'Fa', 'Sol', 'La'], ['5', 'Sol', 'La', 'Si', 'Do', 'Re', 'Mi', 'Fa'], ['3', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do', 'Re'], ['1', 'Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'], ['Tipo', '7M', 'm7', 'm7', '7M', '7', 'm7', 'm7b5']], { cls: 'grid', firstCol: true }),
          h('Diapasón completo con la escala mayor'),
          p('Referencia: tónica mayor en círculo y tónica menor en cuadrado.'),
          fig('full', { scale: 'jonico', tonic: 'C', maj: 'C', min: 'A' }),
          h('Posiciones de la escala mayor'),
          fig('posAll', { kind: 'mayor', legend: ['maj', 'min'] }),
          mat('1-posiciones-de-escala-mayor-y-menor-escala-mayor-y-menor', '1-posiciones-de-escala-mayor-y-menor-escala-mayor-posicion1', '1-posiciones-de-escala-mayor-y-menor-escala-mayor-posicion2', '1-posiciones-de-escala-mayor-y-menor-escala-mayor-posicion3', '1-posiciones-de-escala-mayor-y-menor-escala-mayor-posicion4', '1-posiciones-de-escala-mayor-y-menor-escala-mayor-posicion5', '1-posiciones-de-escala-mayor-y-menor-escala-mayor-posicion6', '1-posiciones-de-escala-mayor-y-menor-escala-mayor-posicion7'),
          h('El uso de la tensión'),
          p('Esto es muy importante porque es la diferencia clave entre la escala mayor y la pentatónica. Las dos notas que agregamos (Fa y Si) se denominan sensibles. La nota Fa se llama sensible modal y la nota Si, sensible tonal. Sin adentrarnos demasiado en la armonía funcional, lo que tenemos que saber es que si estas notas se superponen en un mismo acorde, generamos el acorde dominante. La sensible tonal será la nota sensible más importante, al estar a medio tono de distancia de la tónica.'),
          p('En la escala mayor existen dos acordes que poseen esta función, el V y el VII grado, por lo que ahora vamos a agregar una nota más a su acorde, transformándolos en acordes de 4 notas. Esta cuarta nota la agregaremos por encima de la nota 5, quedando los siguientes acordes.'),
          table(['', 'Sol7', 'Sim7b5'], [['7', 'Fa', 'La'], ['5', 'Re', 'Fa'], ['3', 'Si', 'Re'], ['1', 'Sol', 'Si']], { cls: 'grid', firstCol: true, caption: 'Acordes dominantes de la escala mayor de Do' }),
          fig('chords', { items: [['G7', '7', 6], ['Bm7b5', 'm7b5', 6], ['G7', '7', 5], ['Bm7b5', 'm7b5', 5]] }),
        ],
      },
      {
        n: '3', title: 'Relación tensión/reposo desde la armonía funcional',
        blocks: [
          p('Si bien este programa está enfocado en la visualización del diapasón, no podemos dejar de relacionar los contenidos melódicos con los armónicos. Por eso me voy a desviar brevemente para explicar algunos criterios clave que luego nos servirán para entender de una manera más global la relación de los acordes con la melodía.'),
          p('Como dijimos anteriormente, la escala mayor se diferencia de la pentatónica por tener la posibilidad de generar emociones como el drama o la tranquilidad. Estas emociones las podemos generar entendiendo que los grados poseen una función armónica específica. Hago otra vez la aclaración entre los términos “acorde” y “grado”: el acorde es solo una sonoridad aislada, por ejemplo Do mayor; el grado trae consigo una función específica, como la de generar un poco de tensión, por ejemplo Do mayor como V de la escala de Fa.'),
          table(['Reposo', 'Subdominante (algo de tensión)', 'Dominante (tensión)'], [['I', 'II', 'V7'], ['VI', 'IV', 'VII'], ['III', '', '']], { cls: 'fn', caption: 'Funciones armónicas' }),
          table(['Reposo (tranquilidad)', 'Subdominante (algo de tensión)', 'Dominante (tensión)'], [['C', 'Dm', 'G7'], ['Am', 'F', 'Bm7b5'], ['Em', '', '']], { cls: 'fn', chords: true, caption: 'Funciones armónicas en Do mayor' }),
          p('Si recordamos que las dos notas de diferencia entre la escala pentatónica de Do y la escala mayor de Do son Fa y Si, vamos a entender que los acordes de reposo no contienen ninguna de esas dos notas, los acordes subdominantes contienen la nota Fa y los dominantes contienen las dos notas, Fa y Si.'),
          h('Algunas secuencias armónicas para practicar las relaciones de reposo y tensión'),
          seq('Reposo a tensión', ['C', 'Am', 'F', 'G7'], { deg: ['I', 'VI', 'IV', 'V'] }),
          seq('Tensión a reposo', ['Dm', 'G7', 'C', 'C'], { deg: ['', 'V', 'I', 'I'] }),
          seq('Reposo - tensión - reposo', ['C', 'G7', 'Em', 'C'], { deg: ['I', 'V', '', 'I'] }),
          seq('Tensión - reposo - tensión', ['F', 'Em', 'Am', 'Bm7b5'], { deg: ['IV', 'III', 'VI', 'VII'] }),
          note('Un buen ejercicio es tocar todas estas secuencias solo con sus arpegios.'),
          tasks('p3-sec-mayor', 'Secuencias en Do mayor', ['Reposo a tensión', 'Tensión a reposo', 'Reposo - tensión - reposo', 'Tensión - reposo - tensión', 'Las cuatro secuencias solo con arpegios']),
          h('Escala menor relativa'),
          p('La escala menor natural o relativa es una escala diferente a la escala mayor, al tener un esquema de distancias entre sonidos distinto. La manera más fácil de encontrar una escala menor es tomar una escala mayor y formar una nueva escala a partir de la sexta nota. Podemos decir que las escalas menores naturales o relativas son una reconfiguración de las mismas notas de una escala mayor, o un modo que se desprende de ellas. Más adelante en este programa abordaremos los conceptos de los modos griegos.'),
          fig('steps', { root: 'A', scale: 'eolico', cap: 'Notas de la escala menor de La.' }),
          p('La escala menor natural o relativa presenta una limitación armónica importante: carece de tensión. Como vimos, en la escala mayor tenemos una sensible importante, que es la séptima nota de la escala, y es sensible por estar a medio tono de distancia de la tónica. Si bien van a aparecer acordes dominantes como el séptimo grado (Sol7) y el segundo grado (Sim7b5), estos no serán más que los dominantes de Do, y resulta imposible desligarnos de esa tonalidad.'),
          table(['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'], [['7', '', 'La', '', '', '', '', 'Fa'], ['5', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do', 'Re'], ['3', 'Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'], ['1', 'La', 'Si', 'Do', 'Re', 'Mi', 'Fa', 'Sol7'], ['Tipo', 'menor', 'semidisminuido', 'Mayor', 'menor', 'menor', 'Mayor', 'Mayor']], { cls: 'grid', firstCol: true, caption: 'Armonizando la escala menor natural de La' }),
          p('Ahora bien, las funciones armónicas, encargadas de las emociones, seguirán siendo las mismas; por lo tanto tendremos el siguiente cuadro.'),
          table(['Reposo (tranquilidad)', 'Subdominante (algo de tensión)', 'Dominante (tensión)'], [['Am', 'Bm7b5', 'Em'], ['C', 'Dm', 'G7'], ['F', '', '']], { cls: 'fn', chords: true }),
          p('Aquí radica el problema de la escala menor: su quinto grado no es dominante. Un acorde menor nunca va a generar la tensión que necesitamos para acentuar una tonalidad; por eso es tan difícil hacer sonar como reposo a La menor, porque por más que lo intentemos, en realidad vamos a hacer sonar una variación de Do mayor.'),
          h('Escala menor armónica'),
          p('Esta escala surge de la limitación de no contar con un séptimo grado a distancia de medio tono. Al subirlo, obtenemos una nueva escala menor que ahora sí nos garantiza la tensión necesaria para orbitar sobre La menor.'),
          fig('steps', { root: 'A', scale: 'menor-armonica', mark: [6], cap: 'La menor armónica: la 7ma sube a Sol#.' }),
          h('Diapasón completo con la escala menor armónica'),
          fig('full', { scale: 'menor-armonica', tonic: 'A', min: 'A' }),
          h('Posiciones de la escala menor armónica'),
          fig('posAll', { kind: 'armonica', legend: ['min'] }),
          mat('2-posiciones-escala-menor-armonica-escala-menor-armonica'),
          p('Si bien sabemos que los acordes de una escala se forman a partir de sus propias notas, la escala menor armónica surge únicamente cuando queremos reposar en La menor. Mientras no lo hagamos, podemos usar las notas de la escala menor natural, generando de esta forma más elementos para mezclar.'),
          table(['', 'E7', 'G#dim'], [['7', 'Re', 'Fa'], ['5', 'Si', 'Re'], ['3', 'Sol#', 'Si'], ['1', 'Mi', 'Sol#']], { cls: 'grid', firstCol: true, caption: 'Acordes dominantes de la escala menor armónica de La' }),
          fig('chords', { items: [['E7', '7', 6], ['G#dim', 'dim7', 6], ['E7', '7', 5], ['G#dim', 'dim7', 5]] }),
          p('Podríamos extendernos mucho más hablando de la particularidad de los dominantes de la escala menor armónica, pero lo mejor es tener estos conceptos bien afianzados y escuchar cómo tensionan a la escala menor. Ahora tenemos un nuevo acorde, el disminuido. Este acorde tiene la característica de ser simétrico: está compuesto por distancias de un tono y medio entre cada una de sus notas, de modo que si movemos la misma figura de acorde un tono y medio hacia adelante o hacia atrás, obtenemos una inversión del mismo acorde.'),
          fig('dimMove', { root: 'G#' }),
          h('Secuencias para practicar reposo y tensión en la escala menor'),
          seq('Reposo a tensión', ['Am', 'Am', 'F', 'E7'], { deg: ['I', 'I', 'VI', 'V'] }),
          seq('Tensión a reposo', ['Bm7b5', 'E7', 'Am', 'Am'], { deg: ['II', 'V', 'I', 'I'] }),
          seq('Reposo - tensión - reposo', ['Am', 'G#dim', 'Am', 'E7'], { deg: ['I', 'VII', 'I', 'V'] }),
          seq('Tensión - reposo - tensión', ['E7', 'G#dim', 'Am', 'E7'], { deg: ['V', 'VII', 'I', 'V'] }),
          tasks('p3-sec-menor', 'Secuencias en La menor', ['Reposo a tensión', 'Tensión a reposo', 'Reposo - tensión - reposo', 'Tensión - reposo - tensión']),
        ],
      },
      {
        n: '4', title: 'Círculo de quintas y la transposición de la escala mayor a las distintas tonalidades',
        blocks: [
          p('El círculo de quintas, como su nombre lo indica, se mueve en intervalos de 5 notas (quintas justas) y nos permite organizar las 12 tonalidades. Si nos movemos en sentido horario, veremos que se suman sostenidos (#), y si nos movemos en sentido contrario a las agujas del reloj, se suman bemoles (b). Esto nos sirve para visualizar las relaciones entre las tonalidades, encontrar cada una de una manera rápida e identificar tonalidades cercanas, facilitando modulaciones y transposiciones.'),
          fig('circle'),
          p('Antes de comenzar a transportar la escala debemos tener en claro cuáles son todas las notas que existen, y para ello dejo la “escala cromática”. Esta escala no funciona como tal en términos de construcción de acordes o armonías, sino que nos servirá como mapa para saber cuáles son las notas con las que podemos interactuar.'),
          table(['Escala cromática'], [['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'], ['Do', 'Reb', 'Re', 'Mib', 'Mi', 'Fa', 'Solb', 'Sol', 'Lab', 'La', 'Sib', 'Si']], { cls: 'chrom', spanHead: true }),
          h('¿Cómo transportar una escala hacia otra tonalidad?'),
          p('Para hacerlo debemos tomar el esquema de la escala mayor, T – T – S – T – T – T – S, y comenzarlo desde otra nota.'),
          fig('steps', { root: 'G', scale: 'jonico', cap: 'Sol mayor: el mismo esquema desde Sol (aparece Fa#).' }),
          p('Tenemos que recordar que cada escala mayor contiene una escala menor relativa, de la cual nacerá una escala menor armónica. En el caso de la escala de Sol mayor, su escala menor relativa será Mi menor.'),
          h('Conclusión'),
          p('La transposición de la escala mayor no es un acto mecánico de mover notas, sino un ejercicio de comprensión estructural. Transponer implica reconocer que la identidad de la escala no reside en las notas que la componen, sino en la relación interválica (distancias) fija que existe entre sus notas.'),
          fig('pos', { kind: 'mayor', list: [2], rels: [0, 7], cap: 'La misma posición de la escala mayor en Do y en Sol: la figura no cambia, solo se mueve 7 trastes (o 5 hacia atrás).' }),
        ],
      },
      {
        n: '5', title: 'Dominantes secundarios',
        blocks: [
          p('Los dominantes secundarios, tal como lo indica su nombre, son acordes dominantes (es decir, con estructura de acorde tensionante, como G7 o E7) pero que no responden al acorde de tónica de la escala sino al resto de los grados, como el II, III, IV, etc. Su uso enriquece la armonía y diversifica mucho la sonoridad, ya que estos acordes son ajenos a la tonalidad con la que estemos trabajando.'),
          h('¿De dónde surge el dominante secundario?'),
          p('Los dominantes secundarios surgen de la necesidad de movimiento constante de la música. Anteriormente vimos que la escala menor armónica surge de la necesidad de crear tensión hacia un acorde menor. De esa forma tenemos la certeza de que podemos aplicar tensión en el lugar que necesitemos, y no necesariamente a la tónica de la escala. Lo que tenemos que tener claro es la relación V-I, ya que de esta manera podremos articular las tensiones ajenas a la escala.'),
          h('Ordenemos esto en pasos'),
          p('Por ejemplo, si estoy trabajando en C, en algún momento voy a utilizar G7 para volver a C.'),
          seq('VI - II - V - I', ['Am', 'Dm', 'G7', 'C'], { deg: ['VI', 'II', 'V', 'I'] }),
          p('Ahora voy a pensar en generar tensión hacia el Dm. Para ello tengo que pensar en quién es el V de la escala de Dm, y la respuesta es A7 (A7 surge de la escala menor armónica de Dm: recordar que los dominantes de escala menor surgen de la escala menor armónica).'),
          seq('Variante 1: VI - V/II - II - V - I', ['Am A7', 'Dm', 'G7', 'C'], { deg: ['VI V/II', 'II', 'V', 'I'] }),
          seq('Variante 2: V/II - II - V - I', ['A7', 'Dm', 'G7', 'C'], { deg: ['V/II', 'II', 'V', 'I'] }),
          p('Como podemos ver, el A7 funciona tan bien que hasta podría aparecer como un acorde natural de la escala que estamos usando. Los dominantes secundarios se pueden nombrar como el quinto (V) del grado a dominar, por ejemplo del segundo, quedando como V/II, o en algunos casos como el grado natural de la escala en su variante dominante: en este caso, al tratarse de la nota A (sexto grado de C), quedaría como VI7.'),
          p('Esto puede aplicarse sobre los grados II, III, IV y V; así que si, por ejemplo, quiero dominar al IV grado (F), debería usar un C7. Si quiero dominar al III grado (Em), debería usar un B7.'),
          note('Para los grados mayores (IV y V) debemos buscar sus dominantes en sus escalas mayores, y para los grados menores (II y III) debemos buscarlos en sus escalas menores armónicas.', 'Importante'),
          fig('secondary'),
          note('Como vimos anteriormente, los grados que generan tensión son el V y el VII; por lo tanto, también podemos usar como dominantes secundarios a los VII.', 'Importante'),
          seq('Variante 1: VI - VII/II - II - V - I', ['Am C#dim', 'Dm', 'G7', 'C'], { deg: ['VI VII/II', 'II', 'V', 'I'] }),
          seq('Variante 2: VI - VII/II - II - V - I - VII/VI', ['Am C#dim', 'Dm', 'G7', 'C G#dim'], { deg: ['VI VII/II', 'II', 'V', 'I VII/VI'] }),
          h('Ejercitación armónica'),
          tasks('p3-armonica', 'Ejercitación armónica', ['Transposición de tonalidades', 'Transportar la escala mayor a las tonalidades de Fa, La, Mib, Mi, Lab y Si', 'Armonizar con sus acordes', 'Crear secuencias armónicas utilizando la relación V7 - I', 'Detectar la escala relativa menor de cada escala mayor trabajada', 'Virar hacia la escala menor armónica', 'Crear secuencias en modo menor utilizando los dominantes de escala menor', 'Enriquecer las secuencias con dominantes secundarios']),
          h('Ejercitación melódica'),
          tasks('p3-melodica', 'Ejercitación melódica', ['Improvisar sobre secuencias armónicas', 'Improvisar sobre una base en modo mayor de forma libre, usando como referencia la tónica de la escala', 'Improvisar sobre una base en modo menor de forma libre, usando como referencia la tónica de la escala', 'Improvisar sobre modo menor utilizando la escala menor armónica sobre el dominante', 'Así como sucedió en el blues: sobre los dominantes aplicar su arpegio']),
          links(K('v-i', 'Relaciones V – I'), T('secundarios', 'Práctica: dominantes secundarios')),
          mat('ejercicios-arpegios-con-septima-1-arpegios-septima-en-quinta', 'ejercicios-arpegios-con-septima-2-arpegios-septima-en-sexta-hoja-1', 'ejercicios-arpegios-con-septima-2-arpegios-septima-en-sexta-hoja-2', 'ejercicios-arpegios-con-septima-3-articulando-registros-hoja-1', 'ejercicios-arpegios-con-septima-3-articulando-registros-hoja-2', 'ejercicios-arpegios-con-septima-4-descensos-y-ascensos-por-escala-hoja-1', 'ejercicios-arpegios-con-septima-4-descensos-y-ascensos-por-escala-hoja-2'),
        ],
      },
    ],
  },

  // ================================================================ PILAR 4
  {
    id: 'p4', n: 4, short: 'Modos griegos', title: 'Modos griegos',
    desc: 'Los siete modos: carácter, posiciones con tónica en 6ta y 5ta cuerda, arpegios con séptima y armonía y melodía modal.',
    secs: [
      {
        n: '', title: 'Introducción',
        blocks: [
          p('Los modos griegos no son más que las distintas maneras de organizar la escala mayor, partiendo desde las distintas notas que la conforman, tal cual vimos con la escala menor que surge a partir del sexto grado.'),
          p('Cada modo tendrá una sonoridad o identidad particular dependiendo del grado de partida, determinada por la relación entre la tónica y los demás grados, lo que lo convierte en una herramienta fundamental para ampliar el lenguaje armónico y melódico.'),
        ],
      },
      {
        n: '1', title: 'Características de cada modo',
        blocks: [
          { t: 'modes' },
          p('Tenemos que tener en cuenta que cada modo primero responde a un acorde mayor, menor, dominante o disminuido. Una vez que detectemos estos acordes con tónica en 6ta y 5ta cuerda, no haremos más que tocar las posiciones que ya conocemos de la escala mayor, pero cambiando el punto de partida por la nueva tónica.'),
          h('¿Cómo buscar cada modo en las posiciones?'),
          { t: 'steps4', items: ['Detectar las nuevas tónicas en la cuerda 5 y 6', 'Tocar el acorde correspondiente (siempre con tónica en dedo 1)', 'Detectar la posición en la que se encuentran esas tónicas', 'Tocar la nueva escala comenzando y terminando en la nueva tónica'] },
          fig('dorianInMinor'),
        ],
      },
      {
        n: '2', title: 'Posiciones en el diapasón',
        blocks: [
          p('A continuación les presento las 2 posiciones de cada modo, con tónicas en 5ta y 6ta cuerda.'),
          { t: 'modePositions' },
          mat('ejercicios-modos-1-modos-griegos-tonica-en-6ta-hoja-1', 'ejercicios-modos-2-modos-griegos-tonica-en-6ta-hoja-2', 'ejercicios-modos-3-modos-griegos-tonica-en-5ta-hoja-1', 'ejercicios-modos-4-modos-griegos-tonica-en-5ta-hoja-2', 'ejercicios-modos-5-combinacion-de-posiciones-hoja-1', 'ejercicios-modos-6-combinacion-de-posiciones-hoja-2'),
        ],
      },
      {
        n: '3', title: 'Arpegios con séptima',
        blocks: [
          p('Ahora que ya tenemos todas las posiciones de cada modo, lo que tenemos que internalizar es que cada uno de ellos responde a un acorde y a un arpegio. Los modos mayores responden a los arpegios tríadas mayores, los menores a los arpegios tríadas menores y el semidisminuido tendrá su único arpegio. Ahora bien, si sumamos una nota más por encima de la quinta de cada acorde, así como lo hicimos con el dominante, nos quedará la escala mayor de la siguiente manera.'),
          table(['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'], [['7', 'Si', 'Do', 'Re', 'Mi', 'Fa', 'Sol', 'La'], ['5', 'Sol', 'La', 'Si', 'Do', 'Re', 'Mi', 'Fa'], ['3', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do', 'Re'], ['1', 'Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'], ['', 'C7M', 'Dm7', 'Em7', 'F7M', 'G7', 'Am7', 'Bm7b5']], { cls: 'grid', firstCol: true }),
          p('Al agrandar el acorde podemos ver que tenemos 2 grados mayores con 7ma mayor, 3 grados menores con 7ma menor, un dominante y un semidisminuido. Para facilitar la memoria tenemos que saber que el arpegio de séptima mayor será igual sin importar su tónica: así como la figura de un acorde, la figura de un arpegio se mantendrá siempre igual. Por lo tanto, en lugar de memorizar 7 figuras, solo aprenderemos 4: una figura de arpegio mayor con 7ma mayor, una de arpegio menor con 7ma menor, una dominante y una semidisminuida.'),
          fig('arps', { items: [['C7M', 'maj7'], ['Dm7', 'm7'], ['G7', '7'], ['Bm7b5', 'm7b5']], string: 6, cap: 'Las 4 figuras de arpegio con tónica en 6ta cuerda.' }),
          fig('arps', { items: [['C7M', 'maj7'], ['Dm7', 'm7'], ['G7', '7'], ['Bm7b5', 'm7b5']], string: 5, cap: 'Las 4 figuras de arpegio con tónica en 5ta cuerda.' }),
          links(A('maj7', 'Arpegio 7M'), A('m7', 'Arpegio m7'), A('7', 'Arpegio 7'), A('m7b5', 'Arpegio m7b5')),
        ],
      },
      {
        n: '4', title: 'Relación acorde, arpegio, modo',
        blocks: [
          p('Ahora nos queda un último paso: relacionar todos los acordes o grados de una escala mayor con su figura de arpegio y su escala o modo, con tónica en 6ta y 5ta cuerda. Ya estamos en condiciones de leer todo el diapasón con un simple golpe de vista. Todo lo que tenemos que saber es en qué tonalidad se encuentra una base musical y, a partir de ahí, volcar estos criterios en el diapasón.'),
          { t: 'degreeTriad' },
          p('Si bien nuestro objetivo es leer el diapasón, también tenemos que tener en cuenta que no podemos tocar cualquier nota aunque pertenezca a la escala de la base musical. Es decir, podemos llegar a desafinar incluso tocando notas que pertenecen. ¿Entonces cómo podemos saber qué notas tocar?'),
          p('Es muy importante entender que las relaciones entre notas se dan tanto en el plano armónico (acordes) como en el plano melódico (notas de la melodía). Esto quiere decir que tenemos que intentar interpretar el momento musical de los acordes que están sonando: si es un momento tranquilo, introductorio (reposo), si es un momento con un poco más de drama (subdominante) o si contiene carga emotiva (dominante). Dependiendo del momento surgirán los grados o modos que debemos interpretar.'),
          p('Por ejemplo:'),
          ul([
            'Si la frase musical comienza en reposo, partirá desde la tónica de la escala (grado I) y luego podré ir moviéndome entre posiciones, pero siempre concluyendo en esa misma nota para mantener esa sonoridad.',
            'Si mi frase musical comienza desde un grado II o IV, comenzaré mi improvisación desde esa tónica, la del grado que está sonando. Esto quiere decir que improvisaremos usando el modo dórico o lidio.',
            'Si mi frase musical comienza desde un dominante, comenzaré a improvisar desde la tónica del quinto o del séptimo grado.',
          ]),
          note('Esto no es sumamente estricto, ya que depende también del registro en el que comenzamos las improvisaciones. Cuanto más alejado toquemos del bajo del acorde, menos van a chocar los sonidos “ajenos” al acorde.'),
          links(K('acorde-escalas', 'Sobre un acorde fijo: escalas'), K('acorde-arpegios', 'Sobre un acorde fijo: arpegios')),
        ],
      },
      {
        n: '5', title: 'Armonía y melodía modal',
        blocks: [
          p('La armonía modal es una manera de organizar la música que no sigue los cánones tradicionales o clásicos de tensión y reposo como los conocemos. No gira alrededor de la lógica tonal (mayor, menor, dominante que resuelve en tónica), sino que explota una sonoridad o un color distintivo de cada modo. Algunas características: el centro tonal es una nota que funciona como “eje”, pero no manda por atracción armónica sino por repetición, duración o énfasis. Los acordes estáticos (vamp) nos permiten explorar las distintas interpretaciones melódicas del mismo acorde, por ejemplo, tocar los 3 modos menores sobre el mismo acorde. El sonido característico del modo se da explotando alguna característica que le da identidad, como la cuarta aumentada para el lidio, la sexta mayor para el dórico o la segunda menor para el frigio. El V grado no tiene el rol de tensionar para resolver: a veces se evita o se reinterpreta según el modo que estamos usando.'),
          h('Algunos ejemplos de enlaces modales'),
          { t: 'modal', items: [
            { mode: 'jonico', title: 'Jónico (Do jónico)', d: 'Sonoridad mayor estable, pero sin resolución.', seqs: [['C', 'Dm', 'Em', 'Dm'], ['C', 'F', 'C', 'G'], ['C', 'Em', 'F', 'Em']], tip: 'Si aparece G, mejor evitar el G7 para no caer en la tonalidad clásica.' },
            { mode: 'dorico', title: 'Dórico (Do dórico)', d: 'Menor con 6ª mayor (La natural).', seqs: [['Cm', 'F', 'Bb', 'Cm'], ['Cm', 'F', 'Eb', 'F', 'Cm'], ['Cm', 'Dm']], tip: 'El acorde F mayor es clave: contiene la 6ª mayor del modo.' },
            { mode: 'frigio', title: 'Frigio (Do frigio)', d: 'Menor oscuro, con 2ª menor (Re♭).', seqs: [['Cm', 'Db', 'Cm'], ['Cm', 'Db', 'Bbm', 'Cm'], ['Db', 'Cm', 'Db']], tip: 'El movimiento I – ♭II es casi la firma del modo.' },
            { mode: 'lidio', title: 'Lidio (Do lidio)', d: 'Mayor luminoso, con 4ª aumentada (Fa♯).', seqs: [['C', 'D', 'C', 'Am'], ['G', 'D', 'C', 'C'], ['C', 'Bm', 'D', 'C']], tip: 'Es un modo inestable, ya que el tritono (las dos sensibles superpuestas) está en el grado I. Sonido “espacial”.' },
            { mode: 'mixolidio', title: 'Mixolidio (Do mixolidio)', d: 'Mayor con 7ª menor (Si♭).', seqs: [['C', 'Bb', 'F', 'C'], ['C', 'F', 'Bb', 'C'], ['Am', 'F', 'Bb', 'C']], tip: 'El sonido característico es la cadencia del IV al I.' },
            { mode: 'eolico', title: 'Eólico (Do eólico)', d: 'Menor natural, clima melancólico.', seqs: [['Cm', 'Fm', 'D° Gm', 'Cm'], ['Cm', 'Ab', 'Ab Bb', 'Cm'], ['Cm', 'Fm', 'Eb', 'Bb']], tip: 'Tener en cuenta que este modo es la escala menor.' },
            { mode: 'locrio', title: 'Locrio (Do locrio)', d: 'Inestable, con quinta disminuida (Sol♭).', seqs: [['Cm7b5', 'Gb', 'C°', 'Ab Bbm'], ['Cm7b5', 'Bbm', 'Db'], ['Cm7b5', 'Db']], tip: 'Modo inestable por tener el tritono en el grado I, y además por ser un acorde disminuido. Una manera de hacerlo sonar es ir y volver hacia el primer grado (vamp).' },
          ] },
          h('Ejercitación'),
          tasks('p4-armonia', 'Ejercitación', ['Transportar modos a distintas tonalidades', 'Crear secuencias armónicas en modo mayor (jónico, lidio y mixolidio)', 'Crear secuencias armónicas en modo menor (dórico, frigio y locrio)', 'Usar distintas tonalidades para ejercitar el círculo de quintas']),
          note('Siempre es importante partir de la tónica e intentar terminar en la tónica, y será fundamental relacionar el acorde en cuestión con su arpegio y luego con su escala o modo.'),
          h('Melodía modal'),
          p('Así como tenemos la armonía modal, también tenemos que entender que la melodía modal es un gran aliado a la hora de trabajar con solos o motivos melódicos. Algo bueno para tener en cuenta es que, como hablamos anteriormente, un acorde aislado no posee una identidad propia, y por eso hablábamos de grados. Ahora, a ese acorde aislado podemos darle nosotros un carácter dependiendo del modo que usemos sobre él.'),
          p('Tenemos que tener presente que ahora vamos a tener tres posibilidades mayores para interpretar un acorde mayor, tres posibilidades menores para un acorde menor y una posibilidad semidisminuida.'),
          { t: 'modeTable', groups: [['Modos mayores', ['jonico', 'lidio', 'mixolidio']], ['Modos menores', ['dorico', 'frigio', 'eolico']]] },
          p('Algo que tenemos que tener en cuenta es que, tanto en los modos mayores como en los menores, la base de la sonoridad es la escala pentatónica. Las 5 notas de una escala pentatónica mayor o menor están presentes en cualquiera de estos 6 modos, lo que nos facilita encontrar la sonoridad. Luego están las dos notas restantes, que terminan de configurar la identidad de cada modo. Aquí es donde tenemos que articular las técnicas de visualización que vimos anteriormente y empezar a relacionarlas con las figuras de acordes y arpegios.'),
          p('Si extendemos la sonoridad y usamos acordes de 4 notas, las relaciones de los modos quedarán de la siguiente manera:'),
          { t: 'modeTable', groups: [['Modos mayores con séptima mayor (C7M)', ['jonico', 'lidio']], ['Modo mayor con séptima de dominante (C7)', ['mixolidio']], ['Modos menores con séptima menor (Cm7)', ['dorico', 'frigio', 'eolico']]] },
          p('De esta manera vamos a ser más precisos a la hora de reinterpretar modos.'),
          note('Las figuras de los arpegios serán las mismas para los acordes que comparten la misma estructura. Por ejemplo, un C7M y un F7M tendrán la misma figura porque son básicamente el mismo tipo de acorde. Lo que cambia, lógicamente, es la nota donde comenzarlos.'),
          h('Ejercitación con bases'),
          p('Tomando el sonido de un acorde estático, tocar todas las sonoridades posibles de ese acorde.'),
          tasks('p4-pads', 'Ejercitación con bases', ['En el pad de acorde mayor tocar los 3 modos mayores (jónico, lidio y mixolidio)', 'En el pad de acorde menor tocar los 3 modos menores (dórico, frigio y eólico)']),
          note('Siempre es importante partir de la tónica e intentar terminar en la tónica, y será fundamental relacionar el acorde en cuestión con su arpegio y luego con su escala o modo.'),
          links(K('acorde-escalas', 'Sobre un acorde fijo: escalas')),
        ],
      },
    ],
  },

  // ================================================================ PILAR 5 (la práctica vive en Técnica)
  {
    id: 'p5', n: 5, short: 'Ejercicios técnicos', title: 'Ejercicios técnicos', parallel: true, check: true,
    desc: 'Mano derecha, mano izquierda, velocidad por cuerda, ligados y sweep picking.',
    secs: [
      {
        n: '', title: 'Cómo se trabaja este pilar',
        blocks: [
          p('Cada ejercicio está en <a href="#/tecnica/ejercicios">Técnica → Ejercicios técnicos</a>, con su descripción, el metrónomo y las hojas del autor. En la app este pilar queda abierto desde el inicio.'),
          note('Todos estos ejercicios podemos variarlos usando distintas subdivisiones de un mismo pulso, generando así diferentes alternativas y distintos grados de dificultad con un mismo ejercicio.'),
          { t: 'tecnica' },
        ],
      },
    ],
  },

  // ================================================================ PILAR 6
  {
    id: 'p6', n: 6, short: 'Extensiones', title: 'Extensiones de arpegios y escalas',
    desc: 'Más escalas y arpegios sobre el blues menor y mayor, y los arpegios del III y V grado de cada acorde para sumar extensiones.',
    secs: [
      {
        n: '', title: 'Introducción',
        blocks: [p('En este pilar nos vamos a enfocar en aumentar las posibilidades del vocabulario, agregando otras alternativas de escalas y arpegios para enriquecer la improvisación, utilizando el enfoque que venimos usando sobre la visualización.')],
      },
      {
        n: '1', title: 'Otras escalas pentatónicas y arpegios que podemos tocar sobre un blues menor',
        blocks: [
          p('Como sabemos, un blues está compuesto por tres grados, el I, el IV y el V, y en un blues menor por lo general todos los acordes son menores con séptima menor (m7). Por lo tanto vamos a poder agregar el arpegio, la pentatónica menor y el modo dórico en ambos casos.'),
          table(['', 'Am7 (I)', 'Dm7 (IV)', 'Em7 (V)'], [
            ['Arpegios', 'Arpegio de Am7', 'Arpegios de Dm7 - F - Am7', 'Arpegios de Em7 - G - Bm7'],
            ['', 'Arpegio de C', 'Arpegio de F', 'Arpegio de G'],
            ['', 'Arpegio de Em7', 'Arpegio de Am7', 'Arpegio de Bm7'],
            ['Escalas', 'Pentatónica de Am', 'Pentatónica de Dm', 'Pentatónica de Em'],
            ['', 'Pentatónica de C (rel. mayor)', 'Pentatónica de F (rel. mayor)', 'Pentatónica de G (rel. mayor)'],
            ['', 'Escala de blues de Am', 'Escala de blues de Dm', 'Escala de blues de Em'],
            ['', 'Modo eólico', '', ''],
            ['', 'Modo dórico', 'Modo dórico', ''],
            ['', '', '', 'Pentatónica mixolidia (menor/mayor)'],
          ], { cls: 'pl-opts', firstCol: true }),
          p('En el mástil: los arpegios del I grado (Am7) con los de C y Em7 encima.'),
          { t: 'ext', base: ['A', 'm7'], over: [['C', 'mayor'], ['E', 'm7']], key: 'C' },
          note('Un buen trabajo es tocar el blues sin una base musical y de esa forma practicar el time feel.'),
        ],
      },
      {
        n: '2', title: 'Otras escalas pentatónicas y arpegios que podemos tocar sobre un blues mayor',
        blocks: [
          table(['', 'A7 (I)', 'D7 (IV)', 'E7 (V)'], [
            ['Arpegios', 'Arpegio de A7', 'Arpegio de D7', 'Arpegio de E7'],
            ['', 'Arpegio de C#m7b5', 'Arpegio de F#m7b5', 'Arpegio de G#m7b5'],
            ['', 'Arpegio de Em7', 'Arpegio de Am7', 'Arpegio de Bm7'],
            ['Escalas', 'Pentatónica mixolidia de A (menor/mayor)', 'Pentatónica mixolidia de D (menor/mayor)', 'Pentatónica mixolidia de E (menor/mayor)'],
            ['', 'Escala de blues de Am', 'Escala de blues de Dm', 'Escala de blues de Em'],
            ['', '', '', 'Escala menor armónica de Am'],
          ], { cls: 'pl-opts', firstCol: true }),
          p('En el mástil: el arpegio del I grado (A7) con los de C#m7b5 y Em7 encima.'),
          { t: 'ext', base: ['A', '7'], over: [['C#', 'm7b5'], ['E', 'm7']], key: 'A' },
        ],
      },
      {
        n: '3', title: 'Modos y arpegios alternativos al tercer y quinto grado de un acorde mayor',
        blocks: [
          p('Cada vez que nos enfrentamos a la situación de improvisar sobre un acorde “x”, lo más recomendable es comenzar por el arpegio o la escala del mismo acorde (lo que estuvimos trabajando hasta el momento). Ahora, lo que podemos pensar, y que ya vimos en las escalas pentatónicas, es que cada acorde viene con su tríada, y es ahí donde pondremos el foco para expandir el vocabulario.'),
          p('Es muy importante tener en cuenta la situación armónica con la que estamos lidiando, ya que no será lo mismo pensar las extensiones durante un reposo que en una instancia de dominante. Sabemos que los grados mayores con séptima mayor son el I y el IV, por lo tanto:'),
          h('Sobre un IV grado podemos tocar'),
          ul(['Arpegio y modo eólico del III grado (m7)', 'Arpegio y modo jónico del V grado (7M)']),
          p('Por ejemplo, si estamos tocando sobre el acorde de F7M de la tonalidad de C, podremos pensar en los arpegios de Am7 y C7M como sus extensiones.'),
          { t: 'ext', base: ['F', 'maj7'], over: [['A', 'm7'], ['C', 'maj7']], result: 'F7M(#11)', key: 'C' },
          tasks('p6-iv', 'Práctica: sobre un vamp o pad en F', ['Arpegio y modo eólico de Am7', 'Arpegio y modo jónico de C7M']),
          h('Sobre un I grado podemos tocar'),
          ul(['Arpegio y modo frigio del III grado (m7)', 'Arpegio y modo mixolidio del V grado (7)']),
          p('Por ejemplo, si estamos tocando sobre el acorde de C7M de la tonalidad de C, podremos pensar en los arpegios de Em7 y G7 como sus extensiones.'),
          { t: 'ext', base: ['C', 'maj7'], over: [['E', 'm7'], ['G', '7']], result: 'C11M', key: 'C', clash: true },
          p('Aquí surge un problema muy importante: al superponer el arpegio del V grado estamos generando una situación de tensión en un ámbito de reposo o estabilidad. Esto sin duda tenemos que evitarlo.'),
          tasks('p6-i', 'Práctica: sobre un vamp o pad en C', ['Arpegio y modo frigio de Em7', 'Arpegio y modo mixolidio de G7']),
        ],
      },
      {
        n: '4', title: 'Problemática de la extensión del arpegio de tónica mayor al 5to grado y cómo solucionarla',
        blocks: [
          p('La solución a esta problemática se encuentra en repensar ese grado de tónica como un IV grado. Es decir, ese acorde de C deja de ser I de C para pasar a ser IV de G. De esta forma obtendremos el resultado que se ve más abajo.'),
          p('El resultado de esta decisión no es azaroso: surge de la necesidad de romper con el intervalo de 5ta disminuida que se forma entre las notas B y F, y para ello tenemos dos caminos: o bajamos el B un semitono a Bb, o subimos el F un semitono a F#. Si bajáramos el B a Bb ya estaríamos tocando un C7 (V7 de la escala de F); por lo tanto, nos queda como única opción subir el F a F#. Como la nota F# es la única alteración, directamente pensamos en una escala que contenga todas las notas excepto F, y nos queda como resultado la tonalidad mayor de G.'),
          h('Solución: sobre un I grado podemos tocar'),
          ul(['Arpegio y modo eólico del III grado (m7)', 'Arpegio y modo jónico del V grado (7M)']),
          p('Por ejemplo, si estamos tocando sobre el acorde de C7M de la tonalidad de C, podremos pensar en los arpegios de Em7 y G7M como sus extensiones.'),
          { t: 'ext', base: ['C', 'maj7'], over: [['E', 'm7'], ['G', 'maj7']], result: 'C7M(#11)', key: 'G' },
          tasks('p6-i-sol', 'Práctica: sobre un vamp o pad en C', ['Arpegio y modo eólico de Em7', 'Arpegio y modo jónico de G7M']),
        ],
      },
      {
        n: '5', title: 'Modos y arpegios alternativos del tercer y quinto grado de un acorde m7',
        blocks: [
          p('Siguiendo con la misma lógica, estas son las extensiones menores con séptima menor. Aquí también vamos a hacer algunas salvedades.'),
          h('Sobre un II grado podemos tocar'),
          ul(['Arpegio y modo lidio del III grado (7M)', 'Arpegio y modo eólico del V grado (m7)']),
          p('Por ejemplo, si estamos tocando sobre el acorde de Dm7 de la tonalidad de C, podremos pensar en los arpegios de F7M y Am7 como sus extensiones.'),
          { t: 'ext', base: ['D', 'm7'], over: [['F', 'maj7'], ['A', 'm7']], result: 'Dm11', key: 'C' },
          tasks('p6-ii', 'Práctica: sobre un vamp o pad en Dm', ['Arpegio y modo lidio de F7M', 'Arpegio y modo eólico de Am7']),
          h('Sobre un VI grado podemos tocar'),
          ul(['Arpegio y modo jónico del III grado (7M)', 'Arpegio y modo frigio del V grado (m7)']),
          p('Por ejemplo, si estamos tocando sobre el acorde de Am7 de la tonalidad de C, podremos pensar en los arpegios de C7M y Em7 como sus extensiones. Aquí nuevamente estamos ante un problema porque, como veremos, la superposición o sonoridad de un modo frigio en una situación de reposo nos va a “chocar”.'),
          { t: 'ext', base: ['A', 'm7'], over: [['C', 'maj7'], ['E', 'm7']], result: 'Am11', key: 'C', clash: true },
          p('Si bien en el ámbito de los arpegios no hay ningún problema, distinto es si aplicamos el modo frigio (correspondiente al III grado) a Em7. Al tocar la 2da menor, la nota Fa, característica de este modo, nos surgirá una disonancia que vamos a tener que resolver. Para hacerlo usamos la misma lógica que antes: si la nota F es el problema, la subimos medio tono a F# y así reinterpretamos el modo frigio como un modo eólico. Por lo tanto, el VI grado de la escala de C podríamos pensarlo como el II grado de la escala de G.'),
          h('Solución'),
          ul(['Arpegio y modo lidio del III grado (7M)', 'Arpegio y modo eólico del V grado (m7)']),
          tasks('p6-vi', 'Práctica: sobre un vamp o pad en Am', ['Arpegio y modo lidio de C7M', 'Arpegio y modo eólico de Em7']),
          h('El III grado'),
          p('Para interpretar el III grado en una instancia de reposo, lo mejor es reinterpretarlo como modo eólico (VI grado de la escala de G). Esto lo hacemos porque las extensiones del arpegio de Em7 van a contener las dos sensibles de la escala, dándole un color tensionante.'),
          p('¿Por qué lo interpretamos como VI grado? Porque las notas que “chocan” son las sensibles (modal y tonal), y es ahí donde tenemos que buscar la solución. Si bajamos la nota B a Bb tendremos un acorde con quinta disminuida (Em7b5), así que nos queda la opción de cambiar la nota F por F#. De esta forma volvemos a pensar en una tonalidad mayor con todas las notas naturales a excepción de F#, que da como resultado la tonalidad de G.'),
          { t: 'ext', base: ['E', 'm7'], over: [['G', 'maj7'], ['B', 'm7']], result: 'Em11', key: 'G' },
          p('Por lo tanto, sobre un III grado podemos tocar:'),
          ul(['Arpegio y modo jónico del III grado (7M)', 'Arpegio y modo frigio del V grado (m7)']),
          tasks('p6-iii', 'Práctica: sobre un vamp o pad en Em', ['Arpegio y modo jónico de G7M', 'Arpegio y modo frigio de Bm7']),
        ],
      },
      {
        n: '6', title: 'Modos y arpegios alternativos del tercer y quinto grado de un acorde dominante',
        blocks: [
          p('Sobre los acordes de dominante tendremos alternativas dependiendo del acorde al que vamos a resolver. Si nuestro destino es un acorde mayor, usaremos dominantes de escala mayor, y si el acorde es menor, usaremos los dominantes de la escala menor armónica.'),
          h('Resolviendo a un acorde mayor: sobre un V7 podemos tocar'),
          ul(['Arpegio y modo locrio del III grado (m7b5)', 'Arpegio y modo dórico del V grado (m7)']),
          p('Por ejemplo, si estamos tocando sobre el acorde de G7 de la tonalidad de C, podremos pensar en los arpegios de Bm7b5 y Dm7 como sus extensiones.'),
          { t: 'ext', base: ['G', '7'], over: [['B', 'm7b5'], ['D', 'm7']], result: 'G11', key: 'C' },
          h('Resolviendo a un acorde menor: sobre un V7 podemos tocar'),
          ul(['Arpegio disminuido del III grado (G#dim)', 'Escala menor armónica de Am comenzando desde la tónica del acorde, también llamada frigia dominante']),
          p('Por ejemplo, si estamos tocando sobre el acorde de E7 de la tonalidad de Am, podremos pensar en los arpegios de G#dim (con sus extensiones simétricas) y Bm7b5 como sus extensiones. Aquí lo que surge es el dominante natural de la escala menor. El acorde de E7 de la escala de Am solo tiene una alteración, G#. Si tocamos todas las notas naturales y G#, naturalmente surgirá la escala menor armónica. Por eso este recurso funciona casi exclusivamente al interpretar el dominante. Lo complejo de interpretar en modo menor es que podemos usar dos escalas en simultáneo: la escala menor natural y la armónica para el momento de tensión.'),
          note('Como el acorde disminuido es un acorde simétrico, podremos tocar arpegios disminuidos partiendo desde cada nota del acorde.'),
          { t: 'ext', base: ['E', '7'], over: [['G#', 'dim7'], ['B', 'm7b5']], result: 'E7b9/11', key: 'Am' },
          note('También podríamos considerar tocar el B disminuido en lugar del semidisminuido, aunque no variará mucho la sonoridad.'),
          h('Ejercitación'),
          tasks('p6-ej', 'Ejercitación', ['Sobre una secuencia II-V-I en modo mayor, reinterpretar cada grado usando sus extensiones', 'Ídem sobre una secuencia IV-V-I, también en modo mayor', 'Sobre una secuencia II-V-I en modo menor, reinterpretar los grados II y I con sus extensiones en modo menor natural, y el V grado solo con la escala menor armónica', 'Ídem, pero reinterpretar el V por el VII disminuido con sus permutaciones']),
          links(K('v-i', 'Relaciones V – I (II – V – I)'), T('extensiones', 'Práctica: extensiones')),
        ],
      },
    ],
  },

  // ================================================================ PROYECTO FINAL
  {
    id: 'final', n: 7, short: 'Proyecto final', title: 'Proyecto final', check: true,
    desc: 'Articular todo lo visto: un solo propio, guiado por la armonía y libre en el diapasón.',
    secs: [
      {
        n: '', title: 'Proyecto final',
        blocks: [
          p('Para el proyecto final vamos a intentar articular todo lo visto en este programa. La idea más importante es tener la conciencia de querer tocar lo que deseamos, siendo libres para desplazarnos por el diapasón y naturales a la hora de improvisar. Sin buscar llenar de notas, pero tampoco siendo muy estáticos.'),
          p('No será necesario tocar absolutamente todos los contenidos: lo que buscamos es la independencia del toque. Poder guiarnos a través de la armonía y que eso se traduzca en movimientos en el diapasón.'),
          p('La elección será individual: pueden optar por la creación de un solo en algún género en particular o en todos los géneros expuestos.'),
          tasks('final', 'Entrega', ['Elegir un género en particular o todos los géneros expuestos', 'Crear el solo guiándote por la armonía, libre para desplazarte por el diapasón']),
        ],
      },
    ],
  },
];

export const pilarById = (id) => PILARES.find((x) => x.id === id);
// Todas las tareas (actividades y ejercitaciones) de un pilar: [{ id, title, items }]
export const tasksOf = (pl) => pl.secs.flatMap((s) => s.blocks.filter((b) => b.t === 'tasks'));
