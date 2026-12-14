// Verificaciones sin dependencias ni acceso a la red. Ejecutar con Node 22.7 o posterior.
import assert from 'node:assert/strict';
import './verificar-apoyos.mjs';
import './verificar-digitacion.mjs';
import { readFileSync } from 'node:fs';
import { lessons } from './lecciones.js';
import { CHAPTERS, infoItems } from './logros.js';
import { build, midiOf, notePc, parseNote, pcOf, ROOT_PCS } from './theory.js';
import { prefs, store } from './ui.js';
import { instrument } from './arte.js';
import { fretboardRounds } from './taller.js';
import { mesh } from './malla.js';
import { placement,solvePose,fingerIds } from './postura.js';
import { geometry, fret, handGeometry, contact } from './diapason.js';
import { windowFor } from './mastil.js';
import { fingerings } from './digitacion.js';
import { parseTab } from './tecnica-tab.js';
import { EXERCISES } from './tecnica-ejercicios.js';
import { posMarks, POS_COUNT } from './figuras.js';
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

const grips=new Map();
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
          assert.deepEqual(t.grip.map(n=>midiOf(n.s,n.f)),t.backing);
          grips.set(JSON.stringify(t.grip),t.grip);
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
// El botón Acorde muestra cada apoyo de la forma que se escucha,
// incluida la cejilla completa de los acordes con raíz en quinta y sexta.
for(const grip of grips.values()){
  const pose=placement(grip);
  const {xyz}=solvePose(pose);
  for(const {s,f,d} of grip){
    const goal=d===1&&pose.bar?contact(s,f):pose.keys[d-1];
    let closest=Infinity;
    for(const [i,[digit]] of fingerIds.entries())if(digit===d)
      closest=Math.min(closest,Math.hypot(...goal.map((v,j)=>v-xyz[3*i+j])));
    assert.ok(closest<3,'Falta un contacto en el acorde '+JSON.stringify(grip));
  }
}
console.log(grips.size,'formas de acorde verificadas con sus notas de acompañamiento.');
assert.equal(total,37);
assert.equal(MATERIAL.length,66);
for (const m of MATERIAL) {
  assert.ok(hojaOf(m),m.id);
  assert.ok(search.has(hojaHref(m)),m.id);
}
console.log(total,'lecciones,', rounds,'rondas,',MATERIAL.length,'hojas,', positions,'posiciones y', notes,'notas verificadas.');

// Cada nota conserva su cuerda y traste. Solo se sugieren dedos para
// cuerdas pisadas. Una cuerda apagada, al aire o en silencio no usa dedo.
function checkDigits(events,opts) {
  const before=JSON.stringify(events);
  const digits=fingerings(events,opts);
  assert.equal(before,JSON.stringify(events));
  assert.equal(digits.length,events.length);
  for (const [i,event] of events.entries()) {
    assert.equal(digits[i].length,event.notes.length);
    event.notes.forEach((note,j)=>{
      const d=digits[i][j];
      assert.ok(Number.isInteger(d) && (note.f>0 ? d>=1 && d<=4 : d===0));
      if(note.d) assert.equal(d,note.d);
      if(event.fingers?.[j]) assert.equal(d,event.fingers[j]);
    });
  }
  return digits;
}
const phrase=tab=>parseTab(tab).filter(e=>!e.bar);
let variants=0;
for(const exercise of EXERCISES)for(const variant of exercise.variants||[exercise]){
  if(!variant.tab)continue;
  variants++;
  const d=checkDigits(phrase(variant.tab),{exercise,variant});
  if(exercise.id==='patrones-cromaticos' && /^2n-/.test(variant.id))
    assert.equal(d.flat().join(''),variant.id.slice(-2).repeat(6));
}
assert.equal(variants,39);
for(const m of MATERIAL){
  const h=hojaOf(m);
  if(h.pos) {
    const indices=h.i==null ? Array.from({length:POS_COUNT[h.pos]},(_,k)=>k) : [h.i];
    for(const i of indices) checkDigits(posMarks(h.pos,i).map(p=>({notes:[p]})),{exercise:m.id});
  }else {
    let heading='';
    for(const row of h.pages.flat()) {
      heading=row.h||heading;
      checkDigits(phrase(row.tab),{exercise:m.id,heading});
    }
  }
}
assert.deepEqual(checkDigits([...phrase('6-0 6-X'),{rest:true,notes:[]}]),[[0],[0],[]]);
assert.deepEqual(checkDigits([{notes:[{s:2,f:5,d:1}]},{notes:[{s:1,f:7}],fingers:[4]}]),[[1],[4]]);
assert.deepEqual(checkDigits(phrase('1-5 h1-8 p1-5')),[[1],[4],[1]]);
assert.deepEqual(checkDigits(phrase('[6-1,5-3,4-3,3-2,2-1,1-1]')),[[1,3,4,2,1,1]]);
console.log('Digitaciones de las 66 hojas y',variants,'variantes de Técnica verificadas.');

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
// Probar cada dedo en cada cruce de cuerda y traste. La yema activa
// debe quedar a menos de 2 mm de la cuerda, también al invertir el mástil.
assert.equal(mesh.bones.length,25*3);
for(let s=1;s<=6;s++)for(let f=1;f<=24;f++){
  const [x,y,z]=contact(s,f);
  for(let d=1;d<=4;d++){
    const {xyz,joints}=solvePose(placement([{s,f,d}]));
    assert.ok(xyz.every(Number.isFinite) && joints.flat().every(Number.isFinite));
    assert.ok(joints[20][2]<-20);
    let closest=Infinity;
    for(let i=0;i<xyz.length;i+=3){
      const [finger,w]=fingerIds[i/3];
      if(finger===d && w>.5)closest=Math.min(closest,Math.hypot(xyz[i]-x,xyz[i+1]-y,xyz[i+2]-z));
    }
    assert.ok(closest<2,'Contacto del dedo '+d+' en '+s+'ª, traste '+f);
  }
  for(const [width,height] of [[288,224],[800,323]])for(const front of [false,true]){
    const low=Math.min(20,Math.max(0,f-2)),cfg={low,high:low+4,width,height,front};
    const [u,v]=handGeometry(cfg).point(s,f);
    const [mu,mv]=handGeometry({...cfg,left:true}).point(s,f);
    assert.ok(Math.abs(mu+u-width)<1e-6 && mv===v && u>8 && u<width-8 && v>8 && v<height-8);
  }
}
console.log('Mano 3D verificada en 576 posiciones individuales.');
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
