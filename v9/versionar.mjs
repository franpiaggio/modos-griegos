// Mantener la portada y sus dependencias sincronizadas incluso en un navegador
// que conserva los archivos de la versión anterior de GitHub Pages.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const dir = new URL('.',import.meta.url);
const read = path=>readFileSync(new URL(path,dir),'utf8');
const stamp = file=>file+'?v='+createHash('sha256').update(read(file)).digest('hex').slice(0,12);
const imports = {};
for (const name of readdirSync(dir).sort()) {
  if(name.endsWith('.js') && name!=='main.js') imports['./'+name]='./'+stamp(name);
}
const map = '<script type="importmap">\n'+JSON.stringify({imports},null,2)+'\n</script>\n';
const original=read('index.html');
const html=original
  .replace(/<script type="importmap">[\s\S]*?<\/script>\n?/,'')
  .replace(/<link rel="stylesheet" href="([\w.-]+\.css)(?:\?v=\w+)?">/g,
    (_,file)=>`<link rel="stylesheet" href="${stamp(file)}">`)
  .replace(/<script type="module" src="main\.js(?:\?v=\w+)?"><\/script>/,
    ()=>map+`<script type="module" src="${stamp('main.js')}"></script>`);
assert(html.includes(map));
if(process.argv.includes('--check')) {
  if(html!==original) throw Error('Falta ejecutar node versionar.mjs después de editar los archivos.');
} else if(original!==html) writeFileSync(new URL('index.html',dir),html);
console.log('Versiones verificadas para '+(1+Object.keys(imports).length)+' módulos y '+(html.match(/\.css\?v=/g)||[]).length+' estilos.');
