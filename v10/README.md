# Pilares · v10

[Abrir la versión 10](https://franpiaggio.github.io/modos-griegos/v10/)

El contenido y las funciones de la v9 (lecciones, prácticas guiadas, tablaturas corregidas, mano 3D, biblioteca, buscador) con el aspecto de la v8: fondo gris, tarjetas blancas, títulos en Oswald y pestañas arriba. Lo elegido va en negro. El carmín queda para la tónica, lo que suena y el botón Escuchar.

El uso de cada herramienta está explicado en el [README de la v9](../v9/README.md). Acá va solo lo que cambia.

## Diferencias con la v9

- La portada vuelve al recorrido numerado de la v8, con las lecciones de cada pilar, el avance y las herramientas de la v9.
- Solo tema claro.
- Arpegios: sin la tríada disminuida. Ya no estaba en la Biblioteca; ahora tampoco en Técnica, Sobre un acorde fijo. En Teoría sigue como contenido (el VII grado).
- Teoría: cada ejemplo suena como pidió el autor (tabla de abajo) y el piano es grabado.
- Las escalas, los modos y las tríadas de los textos tienen botón Escuchar. Todas las preguntas tienen su ejemplo al corregir.
- La primera vez que se abre copia el progreso y las preferencias de la v9 del mismo navegador. Después cada versión guarda lo suyo, bajo `v10.`.

## Qué suena en Teoría

| Ejemplo | Sonido | Función en `audio.js` |
| --- | --- | --- |
| Escala, intervalo o arpegio | Notas de piano sin pedal | `pianoSeq` |
| Acorde | Notas de piano sin pedal | `pianoChord`, `pianoSeq` |
| Improvisar sobre un acorde | El acorde como pad y las notas a piano | `overPad` |
| Base | Metrónomo en cada tiempo y cada acorde a piano | `base` |

`verificar-sonido.mjs` controla la tabla: genera cientos de preguntas de cada tema y revisa qué se programa y cuándo se suelta cada tecla. Las prácticas sobre el diapasón, las tablaturas, la Biblioteca y Técnica usan guitarra.

El piano es [Salamander Grand Piano V3](https://github.com/sfzinstruments/SalamanderGrandPiano), de Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/): 17 muestras recortadas y pasadas a MP3 en `samples/piano/`, una cada tres semitonos de Do2 a Do6. La guitarra sigue en `v8/samples/`.

## Dónde está cada cosa

- `tema.css` y `tema-estudio.css`: colores y tamaños generales.
- `aspecto.css`: la última hoja que se carga. Todo lo que hace que se vea como la v8.
- `portada.js`: el recorrido. `illus.js`: las ilustraciones de la v8.
- `capitulos.js`: la lección y el índice lateral.

## Actualizar

Después de editar JavaScript o CSS, desde la raíz del repositorio:

```sh
node v10/versionar.mjs
node v10/verificar.mjs
```

El primero actualiza en `index.html` el hash de cada archivo, así el navegador no usa copias viejas. El segundo revisa contenido, digitaciones, sonido y progreso.

## Archivo único

Con Node 22.7 o posterior y esbuild en el PATH (o en `ESBUILD_BINARY_PATH`):

```sh
node v10/portable.mjs ../Pilares-v10.html
node v10/verificar.mjs ../Pilares-v10.html
```

El HTML se abre con doble clic, sin conexión. Lleva adentro las 97 muestras de sonido y las fuentes de `fuentes/` ([licencia OFL](fuentes/OFL.txt)).
