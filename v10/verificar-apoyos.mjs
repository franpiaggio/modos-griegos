// Pruebas de la mano que pisa. Usar con node v10/verificar-apoyos.mjs o importar desde verificar.mjs.
import assert from 'node:assert/strict';
import { planHands } from './apoyos.js';
import { fingerings } from './digitacion.js';
import { parseTab } from './tecnica-tab.js';
import { EXERCISES } from './tecnica-ejercicios.js';
import { HOJAS } from './hojas.js';

const phrase = tab => parseTab(tab).filter(e => !e.bar);
const contacts = notes => notes.map(({s,f,d}) => [s,f,d]).sort((a,b) => b[0]-a[0] || a[1]-b[1]);
const held = step => step.supports.map(p => p.d).sort().join('');
const digit = step => step.played[0].d;
function plan(events, options = {}, digits = fingerings(events, options)) {
  const before = JSON.stringify([events,digits]);
  const steps = planHands(events,digits,options);
  assert.equal(JSON.stringify([events,digits]),before,'El plan no puede modificar la tab ni agregar notas al audio');
  assert.equal(steps.length,events.length);
  steps.forEach(({played,supports},i) => {
    const expected = events[i].notes.map(({s,f},j) => ({s,f,d:digits[i][j]})).filter(n => n.f>0);
    assert.deepEqual(contacts(played),contacts(expected));
    const all = [...played,...supports];
    assert.equal(new Set(all.map(p => p.s+'-'+p.f)).size,all.length,'Contacto duplicado');
    for (const p of supports) {
      assert.ok(p.d>=1 && p.d<=4 && p.f>0);
      assert.ok(all.every(q => q.d!==p.d || q.f===p.f),'Un dedo no puede pisar dos trastes');
    }
  });
  return steps;
}
function technique(id,variantId) {
  const exercise = EXERCISES.find(x => x.id===id);
  const variant = exercise.variants.find(x => x.id===variantId);
  return plan(phrase(variant.tab),{exercise,variant});
}

// Las primeras ocho notas son el fragmento guiado del pilar 5. Soltar al cambiar de cuerda.
const pairs = technique('patrones-cromaticos','2n-12');
assert.deepEqual(pairs.slice(0,8).map(held),['','1','','1','','1','','1']);
const four = technique('patrones-cromaticos','4n');
assert.deepEqual(four.slice(0,5).map(held),['','1','12','123','']);
assert.ok(four.every(p => !p.hammer && !p.pull),'Púa alternada, sin ligados');
assert.ok(technique('patrones-cromaticos','acorde').every(p => p.chord && p.played.length===4));

// La ida usa hammer-ons. Al deslizar el meñique ya hay que preparar el descenso 4–3–2–1.
const legato = technique('ligados-cromaticos-4','1234');
assert.deepEqual(legato.slice(1,4).map(p => p.hammer),[2,3,4]);
assert.equal(legato[24].slide,4);
assert.deepEqual(legato.slice(24,28).map(held),['123','12','1','']);
assert.deepEqual(legato.slice(25,28).map(p => p.pull),[4,3,2]);
assert.equal(legato[48].slide,1);
const slides = plan(phrase('1-5 /1-8 \\1-6'));
for (const step of slides.slice(1)) {
  assert.equal(step.slide,digit(slides[0]));
  assert.ok(!step.pull && !step.hammer && !step.supports.length);
}
const repeat = plan(phrase('2-5 h2-7 2-7 p2-5 !Otra 2-7'));
assert.deepEqual(repeat[1].supports,repeat[2].supports);
assert.equal(held(repeat[2]),String(digit(repeat[0])));
assert.ok(!repeat[2].hammer && !repeat[2].pull);
assert.equal(digit(repeat[0]),digit(repeat[3]));
assert.equal(held(repeat[4]),'');
const release = plan([...phrase('2-5 h2-7 p2-0 2-X'),{rest:true,notes:[]},...phrase('2-9')]);
assert.equal(release[2].pull,digit(release[1]));
for (const step of release.slice(2,5)) {
  assert.ok(!step.played.length && !step.supports.length);
  assert.equal(step.base,release[1].base);
  assert.deepEqual(step.guide,release[1].guide);
}
assert.equal(held(release[5]),'');

// Los primeros siete ataques de 3-1-3 van seguidos de un silencio en la práctica guiada.
const groups = technique('ligados-3-1-3','quinta-desc').slice(0,7);
assert.deepEqual(groups.map(t => !!t.hammer),[false,true,true,false,false,true,true]);
assert.deepEqual([held(groups[3]),held(groups[4])],['','']);

// En el barrido de Lam se transfiere el peso del índice entre cuerdas contiguas.
const sweep = technique('sweep-cuerdas-2-1','menor');
assert.equal(sweep[1].pull,4);
assert.deepEqual(sweep.slice(2,4).map(p => p.roll),[1,1]);
assert.ok(!plan(phrase('1-5 3-5'))[1].roll,'Un salto de cuerda no es un barrido');
for (const variant of ['c1-asc','c1-desc','c2-asc','c2-desc']) {
  const scale = technique('escalas-por-cuerda',variant);
  for (let i=0; i<scale.length; i+=6) {
    assert.deepEqual(scale.slice(i,i+3).map(digit),scale.slice(i+3,i+6).map(digit));
  }
}

// El meñique deja la cuarta para extender la prima. La cejilla queda armada debajo.
const jumps = ['mayor','menor'].flatMap(variant => technique('acorde-mayor-menor',variant));
for (const [offset,third,high] of [[0,[3,6,2],9],[48,[3,5,1],8]]) {
  const shape = [[6,5,1],[5,7,3],[4,7,4],third,[2,5,1],[1,5,1]];
  jumps.slice(offset,offset+16).forEach((step,i) => {
    assert.ok(step.chord && step.base===5);
    assert.deepEqual(contacts(step.guide),shape);
    if (i===8) {
      assert.deepEqual(contacts(step.played),[[1,high,4]]);
      assert.deepEqual(contacts(step.supports),shape.filter(([s]) => s!==4));
    } else assert.deepEqual(contacts([...step.played,...step.supports]),shape);
  });
}

// Se digita por renglón, pero la postura puede atravesar un salto de línea o página.
let sheets = 0;
for (const [exercise,h] of Object.entries(HOJAS)) {
  if (!h.pages) continue;
  const events = [], digits = [];
  let heading = '';
  for (const row of h.pages.flat()) {
    heading = row.h || heading;
    const seq = phrase(row.tab);
    events.push(...seq);
    digits.push(...fingerings(seq,{exercise,heading}));
  }
  const steps = plan(events,{exercise},digits);
  if (exercise.includes('salto-de-cuerda-acordes')) assert.deepEqual(steps,jumps);
  if (exercise.endsWith('ligados-cromaticos')) {
    assert.equal(steps[49].hammer,3,'La marca p de la hoja asciende del traste 1 al 3');
    assert.equal(steps[50].pull,3);
  }
  sheets++;
}
assert.equal(sheets,54);
console.log('Apoyos, ligados, barridos, deslizamientos y acordes verificados en Técnica y',sheets,'hojas con tablatura.');

// Las yemas libres siguen la palma en los traslados rápidos. Muestrear
// también entre ataques, donde dos dedos se podían atravesar.
import { suggest } from './mano.js';
import { placement, blendPose, solvePose } from './postura.js';
import { contact } from './diapason.js';
const pose=p=>placement(p.played,1,p);
const distance=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));
const one=pose(pairs[0]),two=pose(pairs[1]),three=pose(pairs[2]);
assert.deepEqual(one.root,two.root);
assert.deepEqual(one.keys[0],two.keys[0]);
assert.ok(one.keys[1][2]-two.keys[1][2]<5);
assert.deepEqual(two.down,[1,1,0,0]);
assert.deepEqual(three.down,[1,0,0,0]);
for(const i of [0,2,3])assert.deepEqual(one.keys[i],two.keys[i]);
for(let k=0;k<=20;k++) {
  assert.deepEqual(blendPose(one,two,k/20).keys[0],one.keys[0]);
  assert.ok(blendPose(one,two,k/20).keys[1][2]<=one.keys[1][2]+.001);
}
const heldChord=pose(jumps[0]);
for(const step of jumps.slice(0,16)){
  const p=pose(step);
  assert.equal(p.bar,1);
  assert.deepEqual(heldChord.root,p.root);
  for(const i of [0,1,2])assert.deepEqual(heldChord.keys[i],p.keys[i]);
  if(step!==jumps[8])assert.deepEqual(heldChord.keys[3],p.keys[3]);
}
// La parte inferior del índice debe atravesar la línea de todas las cuerdas.
// Medir la distancia a la superficie de sus falanges, no al hueso central.
import { fingerIds } from './postura.js';
for(const step of [jumps[0],jumps[16],jumps[32]]) {
  const {xyz}=solvePose(pose(step));
  for(let s=1;s<=6;s++){
    const target=contact(s,step.base);
    let near=Infinity;
    for(let i=0;i<fingerIds.length;i++)if(fingerIds[i][0]===1){
      near=Math.min(near,distance(target,xyz.subarray(i*3,i*3+3)));
    }
    assert.ok(near<3);
  }
}
const pivots=plan(phrase('!D [4-0,3-2,2-3,1-2] !Dsus4 [4-0,3-2,2-3,1-3] !D [4-0,3-2,2-3,1-2]')).map(pose);
for(const d of [0,2]){
  assert.deepEqual(pivots[0].keys[d],pivots[1].keys[d]);
  assert.deepEqual(pivots[1].keys[d],pivots[2].keys[d]);
}
let motions=0,marks=0;
function checkMotion(events,opts){
  const steps=suggest(events,opts).map(p=>p.posture);
  let before;
  for(const [k,t] of steps.entries()){
    const after=pose(t);
    if(before){
      motions++;
      if(t.pull||t.slide||t.hammer)marks++;
      if(t.pull && t.played.length){
        const {s,f,d}=t.played[0];
        assert.ok(steps[k-1].supports.some(p=>p.d===d&&p.f===f&&p.s===s),
          'Falta apoyo antes del ligado de '+(opts.exercise.id||opts.exercise)+' en '+k);
      }
      for(let u=0;u<=20;u++){
        const frame=blendPose(before,after,u/20);
        for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
          assert.ok(distance(frame.keys[i],frame.keys[j])>10,'Cruce en '+(opts.exercise.id||opts.exercise)+' '+k+' '+i+'-'+j+' t='+u/20);
        }
      }
    }
    before=after;
  }
}
for(const exercise of EXERCISES)for(const variant of exercise.variants||[exercise]){
  if(variant.tab)checkMotion(phrase(variant.tab),{exercise,variant});
}
for(const [exercise,h] of Object.entries(HOJAS)){
  if(!h.pages)continue;
  const rows=[],events=[];
  for(const row of h.pages.flat()){
    const notes=phrase(row.tab);
    rows.push({length:notes.length,heading:row.h});
    events.push(...notes);
  }
  checkMotion(events,{exercise,rows});
}
console.log(motions,'transiciones de mano verificadas en 21 instantes cada una, incluidos',marks,'ligados y deslizamientos.');

// La punta del medio queda junto a la cuarta mientras el apoyo pasa a
// tercera y segunda. Al bajar, se recorre la misma cara en sentido inverso.
const triad=plan(phrase('5-3 5-7 4-5 3-5 2-5 1-3 1-8 1-8 1-3 2-5 3-5 4-5 5-7 5-3'),{exercise:'arpegio'});
const frames=triad.map(pose);
const rollFrames=frames.slice(2,5);
assert.deepEqual(rollFrames.map(p=>p.depth[1]),[0,1,2]);
assert.deepEqual(frames.slice(9,12).map(p=>p.depth[1]),[2,1,0]);
const knuckles=rollFrames.map(p=>solvePose(p).joints);
assert.ok(distance(knuckles[0][10],knuckles[2][10])<9,'La punta se arrastró por las tres cuerdas');
assert.ok(distance(knuckles[0][20],knuckles[2][20])<6,'El pulgar acompaña sin copiar la travesía');
for(const [i,p] of rollFrames.entries()){
  assert.deepEqual(p.pressure[1],[contact(4-i,5)[1]]);
  assert.deepEqual(p.down,[0,1,0,0]);
  assert.equal(p.root[0],frames[0].root[0]);
  const back=frames[11-i];
  assert.deepEqual(solvePose(back).joints[10],knuckles[i][10]);
  if(i===0)continue;
  for(let u=0;u<=10;u++){
    const q=blendPose(rollFrames[i-1],p,u/10);
    const {xyz}=solvePose(q);
    let near=Infinity;
    for(let k=0;k<fingerIds.length;k++)if(fingerIds[k][0]===2)
      near=Math.min(near,distance(q.keys[1],xyz.subarray(3*k,3*k+3)));
    assert.ok(near<3.2,'El medio perdió contacto durante el balanceo');
  }
}
assert.ok(distance(frames[4].keys[0],contact(1,3))<7,'El índice debe estar preparado para la prima');
assert.ok(frames[6].root[0]-frames[5].root[0]>10,'La extensión 3–8 requiere un traslado');
assert.equal(frames[6].down[0],0,'No forzar la extensión del índice');
const common=plan(phrase('!Am [5-0,4-2,3-2,2-1,1-0] !C [5-3,4-2,3-0,2-1,1-0]')).map(pose);
assert.deepEqual(common[0].keys.slice(0,2),common[1].keys.slice(0,2));
assert.ok(distance(common[0].root,common[1].root)<4);
const scale=plan(phrase('6-5 6-7 6-8 5-5 5-7 5-8 4-5 4-7 4-9')).map(pose);
assert.ok(scale.every(p=>p.root[0]===scale[0].root[0]));
assert.equal(scale[3].down.reduce((a,b)=>a+b),1);
console.log('Balanceo de ida y vuelta, anticipación, cambios de posición y pivotes verificados.');
