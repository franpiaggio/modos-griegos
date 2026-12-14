# Diapasón

[Probar la guitarra 3D](https://franpiaggio.github.io/modos-griegos/showcase/)

Elegí una tónica y una posición para escuchar arpegios, escalas o acordes. Podés arrastrar la guitarra, cambiar de cámara, mirar la digitación para zurdos y alternar entre tab y partitura sin detener la reproducción. La barra espaciadora inicia y pausa. Las flechas recorren las notas.

## Estructura

- `musica.js` construye una secuencia común para las vistas, el reloj de audio y la mano. En acordes distingue la forma que queda pisada de las cuerdas que suenan.
- `partitura.js` traza el pentagrama y la tablatura en SVG. Usa la [clave de sol octava baja](https://lilypond.org/doc/v2.23/Documentation/notation/common-notation-for-fretted-strings.es.html) y las [convenciones de plicas y barras en tablatura](https://www.steinberg.help/r/dorico-pro/6.2/en/dorico/topics/notation_reference/notation_reference_tablature/notation_reference_tablature_rhythms_c.html). Las duraciones se agrupan en 4/4. La armadura sigue la escala de referencia y las alteraciones accidentales se recuerdan por octava y compás.
- `escena.js` usa el motor de la mano articulada de `../v9`. El reproductor usa muestras de `../v8/samples/nylon`. No hay dependencias externas en tiempo de ejecución.

## Pruebas y versión portátil

Para probar el sitio, serví la raíz del repositorio por HTTP y abrí `/showcase/`. En esta carpeta, con Node 22 o posterior, ejecutá `node verificar.mjs` para recorrer todas las posiciones y comprobar notas, duración, digitación y proyección de la malla.

Con esbuild en el PATH, `node generar.mjs /tmp/Diapason.html` produce un archivo que se puede abrir sin servidor ni conexión. Incluye código, muestras, tipografía, símbolos y licencias.

## Créditos

- Posiciones adaptadas de [Acordate](https://github.com/franpiaggio/acordate). Las medias cejillas se sustituyen por digitaciones independientes cuando la postura lo requiere.
- Malla derivada de [WebXR Input Profiles](https://github.com/immersive-web/webxr-input-profiles), MIT.
- Guitarra de nylon de MusyngKite, vía [midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Se ajusta la afinación durante la reproducción.
- Contornos de [Bravura](https://github.com/steinbergmedia/bravura), Steinberg, y [Inter](https://rsms.me/inter/), SIL OFL 1.1. Avisos en `simbolos.js` e `Inter-LICENSE.txt`.
