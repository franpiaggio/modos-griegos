// Verificaciones sin dependencias ni acceso a la red. Ejecutar con Node 22.7 o posterior.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lessons } from './lecciones.js';
import { CHAPTERS, infoItems } from './logros.js';
import { build, midiOf, notePc, parseNote, pcOf, ROOT_PCS } from './theory.js';
import { prefs, store } from './ui.js';
import { instrument } from './arte.js';
import { fretboardRounds } from './taller.js';
import { geometry, fret } from './diapason.js';
import { windowFor } from './mastil.js';
import { MATERIAL } from './material.js';

globalThis.window = { addEventListener() {} };
globalThis.matchMedia = () => ({ matches:false });
const { catalog, results } = await import('./buscar.js');
const { sectionHtml } = await import('./pilares-view.js');
const { hojaOf, hojaHref } = await import('./hoja.js');
const search = new Map(catalog().map(x=>[x.href, x]));
const items=catalog();
assert.equal(results(items,'lecciones','').length,37);
assert.equal(results(items,'tabs','').length,66);
assert.equal(results(items,'ejercicios','prueba rapida').length,10);
assert(results(items,'todo','pentatonica').length>2);
for(const {id} of CHAPTERS) {
  const expected=MATERIAL.filter(x=>x.cap===id).map(hojaHref);
  assert.deepEqual(results(items,'tabs','',id).map(x=>x.href),expected);
}
const strings = [...instrument().matchAll(/data-string="(\d+)"/g)].map(m=>+m[1]);
assert.deepEqual(strings, [6,5,4,3,2,1]);
store.set('prueba', { nota:'Re' });
assert.equal(store.get('prueba').nota, 'Re');

let total = 0, rounds = 0, positions = 0, notes = 0;
for (const c of CHAPTERS) {
  assert.equal(c.pl.secs.length, lessons[c.id].length);
  for (const [i,section] of c.pl.secs.entries()) {
    total++;
    const route = '#/capitulos/' + c.id + '/s' + (i+1);
    assert.equal(search.get(route)?.title, lessons[c.id][i][0], route);
    assert.doesNotMatch(sectionHtml(c.pl, section, i), /undefined|NaN/);
    if (['p3','p5','final'].includes(c.id)) continue;
    for (const name of ['latin','english']) {
      prefs.notation = name;
      for (let v=0; v<14; v++) {
        const tasks = fretboardRounds(c.id, i, v);
        assert.equal(tasks.length, 3);
        for (const t of tasks) {
          rounds++;
          assert.doesNotMatch([t.title,t.goal,t.why].join(' '), /undefined|NaN/);
          assert.ok(t.path.length && t.path.every(p=>t.points.includes(p)));
          assert.equal(t.points.length, new Set(t.points.map(p=>p.s+'-'+p.f)).size);
          for (const p of t.points) {
            assert.ok(p.s>=1 && p.s<=6 && p.f>=0);
            assert.equal(p.midi, midiOf(p.s,p.f));
            assert.equal(p.midi%12, notePc(parseNote(p.name)));
          }
        }
      }
    }
    prefs.notation = 'latin';
  }
  for (const {kind,id} of infoItems(c)) for (const pc of ROOT_PCS) {
    const sheet = build(kind,pc,id);
    assert.equal(sheet.meta.id, id);
    for (const pos of sheet.positions) {
      positions++;
      for (const [s,f] of pos.notes) {
        notes++;
        assert.ok(sheet.spelled.has(pcOf(s,f)));
      }
    }
  }
}
assert.equal(total,37);
assert.equal(MATERIAL.length,66);
for (const m of MATERIAL) {
  assert.ok(hojaOf(m),m.id);
  assert.ok(search.has(hojaHref(m)),m.id);
}
console.log(total,'lecciones,', rounds,'rondas,',MATERIAL.length,'hojas,', positions,'posiciones y', notes,'notas verificadas.');

// Comprobar 0, 12 y 24, la proyección a ambas manos y el seguimiento de
// una tablatura con más trastes que la ventana móvil.
assert.equal(fret(12),324);
assert.equal(fret(24),486);
for (const [width,height] of [[274,201],[350,254],[760,320],[992,238]]) {
  for (const turn of [-.5,-.18,0,.5]) for(const angle of [0,.54,.81]) {
    for (let low=0;low<=20;low++) {
      const options={width,height,low,high:low+4,turn,angle};
      const normal=geometry(options), mirror=geometry({...options,left:true});
      for(let f=low;f<=low+4;f++) for(let s=1;s<=6;s++) {
        const [x,y]=normal.point(s,f);
        const [mx,my]=mirror.point(s,f);
        assert.ok(x>8 && x<width-8 && y>8 && y<height-8);
        assert.ok(Math.abs(x+mx-width)<1e-6 && y===my);
        if (s!==6) assert.ok(normal.point(s+1,f)[1]>y+12);
        if (f<low+4) assert.ok(normal.point(s,f+1)[0]>x);
      }
    }
  }
}
const points=Array.from({length:25},(_,index)=>({s:1,f:index,index}));
let range=null;
for (const i of [7,8,22,11,0,19,24,16,4]) {
  const next=windowFor(points,[i],range,6);
  assert.ok(next.low<=i && next.high>=i && next.high-next.low===5);
  if(range && range.low<=i && i<=range.high) assert.deepEqual(range,next);
  range=next;
}
console.log('Proyección, orientación y seguimiento del diapasón verificados.');

if (process.argv[2]) {
  const html = readFileSync(process.argv[2], 'utf8');
  assert.doesNotMatch(html, /<link rel="stylesheet"|<script [^>]*src=/i);
  const samples = JSON.parse(html.match(/globalThis\.PILARES_SAMPLES=(\{[^<]+\})<\/script>/)[1]);
  assert.equal(Object.keys(samples).length, 80);
  for (const [key, uri] of Object.entries(samples)) {
    const source = readFileSync(new URL('../v8/samples/'+key+'.mp3', import.meta.url));
    assert.equal(uri,'data:audio/mpeg;base64,' + source.toString('base64'),key);
  }
  console.log('HTML autónomo con 80 muestras de audio idénticas a las originales.');
}

// Una sesión de prueba no puede leer ni sobrescribir el progreso real.
globalThis.location = new URL('https://example.org/v9/?prueba=1#/capitulos');
let writes=0;
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>key.endsWith('appearance')?'"dark"':'{"p1-0":true}',
  setItem:()=>writes++,
}});
const demo=await import('./ui.js?test-trial');
assert(demo.trial);
assert.equal(demo.store.get('appearance'),'dark');
assert.deepEqual(demo.store.get('lab.done',{}),{});
demo.store.set('lab.done',{'p1-1':true});
assert.deepEqual(demo.store.get('lab.done'),{'p1-1':true});
demo.setPref('notation','english');
assert.equal(writes,0);
console.log('Buscador, filtros por pilar y aislamiento de la sesión de prueba verificados.');
