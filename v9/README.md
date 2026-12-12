# Pilares · v9 · Astra 6.3

[Abrir la versión 9](https://franpiaggio.github.io/modos-griegos/v9/)

El recorrido sigue el programa de Sebastián «Teté» Gallardo. Las 37 lecciones abren en una práctica guiada. Se puede consultar el texto original en **Apuntes** y volver a la misma ronda. **Actividades** agrupa las consignas y hojas de la lección cuando las hay.

La práctica sobre el diapasón compara la cuerda y el traste. En las tablaturas y la improvisación, quien toca la guitarra confirma si pudo seguir el ejercicio. La aplicación no usa el micrófono. Completar prácticas y aprobar un pilar se registran por separado. Los desafíos se aprueban con 80 %. El pilar de técnica y el proyecto final se completan con sus tareas.

## Controles de práctica

- Activá **∞ Bucle** y dale a **Escuchar** para repetir el ejercicio. También podés activarlo mientras suena. Usá **Parar** o **Pausar** para silenciarlo en el momento.
- Todas las tablaturas usan el mismo reproductor, desde las prácticas cortas hasta los ejercicios completos de Técnica y las hojas del programa. Tocá un número para empezar ahí. Arrastrá el control de posición para recorrer el ejercicio nota por nota.
- Seleccioná **A–B** y tocá la primera y la última nota del tramo. Para volver a la tablatura entera, desactivá **A–B**. Regulá los bpm o marcá el tempo con varios toques en **Tap**. **Clic** activa el metrónomo.
- **Alternar guía** da cuatro pulsos de entrada, una vuelta con guitarra y otra con el pulso. Con **Bucle** podés seguir alternando indefinidamente. **Con guía** toca la guitarra en todas las vueltas. **Solo pulso** deja el metrónomo y el avance visual.
- **Ampliar** (tecla F) oculta el índice. Esc regresa a la vista completa. **Ensayo libre** te deja explorar sin avanzar en la ronda.
- **Buscar** (⌘ K o Ctrl K) filtra lecciones, tablaturas, ejercicios y contenidos de la biblioteca.
- [Probar sin guardar](https://franpiaggio.github.io/modos-griegos/v9/?prueba=1#/capitulos) abre el programa con un progreso temporal en memoria. Al salir o recargar, se descartan los cambios de esa sesión.

## Diapasón y apariencia

Desde la portada, **Diapasón 3D** abre un instrumento de seis cuerdas y 24 trastes. Para cambiar de zona, tocá el mapa inferior o usá los controles del rango. Arrastrá el instrumento para girarlo. El botón **3D** de las prácticas de diapasón, la Biblioteca y las tablaturas mantiene las notas del gráfico plano. La vista sigue la reproducción y se puede invertir para zurdos.

**Mano** abre una guía ilustrada sincronizada con cada posición. En las tablaturas, la fila inferior anticipa los dedos que siguen. Tocá una de sus cifras para oír ese paso y ver su posición en pausa. Señala el dedo que pisa, la cuerda y el traste, también con el mástil 3D y en modo zurdo. Las cifras del 1 al 4 corresponden al índice, medio, anular y meñique. El 0 indica cuerda al aire. La guía prioriza las indicaciones del programa. Cuando estima el dedo a partir de la frase, lo identifica como **Digitación sugerida**.

[Probar la mano en un ejercicio de cromatismo](https://franpiaggio.github.io/modos-griegos/v9/?prueba=1&mano=1#/capitulos/p5/s2/practica) · [Referencia de numeración de los dedos](https://www.classicalguitarcorner.com/guitar-finger-numbers/)

El botón de la barra alterna los temas claro y oscuro. En Configuración, **Sistema** sigue la apariencia del dispositivo. El cambio de tema mantiene la práctica abierta.

## Actualizar la web

Al editar JavaScript o CSS, ejecutá `node v9/versionar.mjs` antes de publicar. Actualiza las rutas del HTML con el hash de cada recurso. El comando `node v9/versionar.mjs --check` verifica que estén al día sin cambiar archivos.

## Uso local

Desde la raíz del repositorio, iniciá un servidor local y abrí [Pilares](http://localhost:8080/v9/).

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

La versión modular reutiliza las muestras de `v8/samples/`. Los originales de `v8/material/` se consultan en localhost y quedan fuera de Git. Cada navegador y origen guarda el progreso bajo `v9-astra-6.3.`. Si el navegador restringe el almacenamiento, el estado dura hasta recargar la página.

## Archivo autónomo

Con Node.js 22.7 o posterior y esbuild disponible en el PATH o en la variable ESBUILD_BINARY_PATH, ejecutá desde la raíz del repositorio lo siguiente.

```sh
node v9/portable.mjs ../Pilares-astra-6.3.html
node v9/verificar.mjs ../Pilares-astra-6.3.html
```

El HTML se abre con doble clic. Incluye las transcripciones de las 66 hojas y las 80 muestras de guitarra de MusyngKite vía [midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts) bajo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Usa fuentes del sistema y piano sintetizado. Los enlaces externos requieren conexión. Los PDF originales se conservan en la versión modular local.

## Mantenimiento

- `pilares.js`, `hojas.js` y `figuras.js` contienen el programa, las transcripciones y las digitaciones.
- `lecciones.js` define los títulos y objetivos compartidos por la portada, la navegación y la búsqueda.
- `diapason.js` proyecta la geometría del mástil, `mastil.js` sincroniza sus notas y `explorar.js` abre la práctica libre.
- `hoja.js` reúne la reproducción y el marcado de las tablaturas. `mano.js` muestra la ilustración común y `digitacion.js` resuelve las digitaciones por frase.
- `capitulos.js` organiza cada lección. `taller.js` genera las rondas del diapasón. `laboratorio.js` controla el círculo de quintas, las tablaturas y las bases.
- `node v9/verificar.mjs` comprueba sin navegador la correspondencia de lecciones, digitaciones, rondas y materiales. Si se incluye la ruta del HTML, comprueba también las muestras integradas.
