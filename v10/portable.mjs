// Requiere Node.js y esbuild en PATH (o ESBUILD_BINARY_PATH).
// Ejecutar: node portable.mjs /ruta/Pilares-v10.html
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const dir = fileURLToPath(new URL('.', import.meta.url));
const output = process.argv[2];
if (!output?.endsWith('.html') || resolve(output) === resolve(dir, 'index.html')) {
  throw new Error('Indicá un archivo HTML de destino distinto de index.html.');
}

const read = (file, encoding = 'utf8') => readFileSync(resolve(dir, file), encoding);
const samples = {};
for (const inst of ['nylon', 'acero']) {
  for (let midi = 40; midi <= 79; midi++) {
    const key = `${inst}/${midi}`;
    samples[key] = 'data:audio/mpeg;base64,' + read(`../v8/samples/${key}.mp3`, 'base64');
  }
}

// Piano: Salamander Grand Piano V3, de Alexander Holm (CC BY 3.0)
for (let midi = 36; midi <= 84; midi += 3) {
  samples[`piano/${midi}`] = 'data:audio/mpeg;base64,' + read(`samples/piano/${midi}.mp3`, 'base64');
}

// La web toma las fuentes de Google. Acá van adentro, para que sin conexión se vea igual.
const fonts = [['Inter', 'inter', '100 900'], ['Oswald', 'oswald', '200 700'], ['Comfortaa', 'comfortaa', '400'], ['Questrial', 'questrial', '400']]
  .map(([family, file, weight]) => `@font-face{font-family:'${family}';font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${read(`fuentes/${file}.woff2`, 'base64')}) format('woff2')}`)
  .join('\n');

// Al resolver también los import() dinámicos, el navegador no necesita servir módulos por HTTP.
const js = execFileSync(process.env.ESBUILD_BINARY_PATH || 'esbuild', [
  'main.js', '--bundle', '--format=esm', '--target=es2020', '--minify', '--charset=utf8',
], { cwd: dir, encoding: 'utf8', maxBuffer: 8 << 20 });

const html = read('index.html')
  .replace(/<script type="importmap">[\s\S]*?<\/script>/,'')
  .replace(/(href="[^"]+\.css|src="main\.js)\?v=\w+"/g,'$1"')
  .replace(/<link [^>]*href="https?:[^>]+>|<script [^>]*src="https?:[^>]+><\/script>/g, '')
  .replace('<link rel="stylesheet" href="app.css">', (link) => `<style>\n${fonts}\n</style>\n${link}`)
  .replace(/<link rel="stylesheet" href="([^"]+\.css)">/g, (_, css) => `<style>\n${read(css)}\n</style>`)
  .replace('<script type="module" src="main.js"></script>', () =>
    `<script>globalThis.PILARES_SAMPLES=${JSON.stringify(samples)}</script>\n` +
    `<script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script>`);
if (!html.includes('globalThis.PILARES_SAMPLES=')) throw new Error('No se encontró el módulo principal en index.html.');
writeFileSync(output, html);
console.log(`${output} · ${Object.keys(samples).length} muestras · ${(Buffer.byteLength(html) / 1048576).toFixed(2)} MiB`);
