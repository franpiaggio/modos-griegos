// Uso desde esta carpeta: node generar.mjs /ruta/Diapason.html
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const read=file=>readFileSync(file,'utf8')
const base64=file=>readFileSync(file).toString('base64')
const css=read('estilo.css').replace('url(inter.woff2)','url(data:font/woff2;base64,'+base64('inter.woff2')+')')
const samples=Object.fromEntries([40,44,48,52,56,60,64,68,72,76,79].map(midi=>
  [midi,'data:audio/mpeg;base64,'+base64('../v8/samples/nylon/'+midi+'.mp3')]))
const js=execFileSync(process.env.ESBUILD||'esbuild',['app.js','--bundle','--legal-comments=inline','--charset=utf8','--format=iife','--target=es2020'],{encoding:'utf8'})
const pattern=/["']\.\.\/v8\/samples\/nylon\/["']\s*\+\s*midi\s*\+\s*["']\.mp3["']/
if(!pattern.test(js))throw Error('No se encontraron las muestras')
const code='const nylon='+JSON.stringify(samples)+';\n'+js.replace(pattern,'nylon[midi]')
const html=read('index.html')
  .replace(/<link rel="stylesheet" href="estilo.css[^"]*">/,()=>'<style>/* '+read('Inter-LICENSE.txt')+' */\n'+css+'</style>')
  .replace(/<script type="module" src="app.js[^"]*"><\/script>/,()=>'<script>\n'+code+'\n</script>')
writeFileSync(process.argv[2]||'Diapason.html',html)
