import assert from 'node:assert/strict';
import { fingerings, scoreArpeggios } from './digitacion.js';
import { suggest } from './mano.js';
import { HOJAS } from './hojas.js';
import { EXERCISES } from './tecnica-ejercicios.js';
import { parseTab } from './tecnica-tab.js';
import { fretboardRounds } from './taller.js';

const phrase = tab => parseTab(tab).filter(e => !e.bar);
const digits = seq => seq.map(p => p.ds[0]).join('');
const plans = new Map();
let written = 0, shifts = 0;
for (const [exercise, source] of Object.entries(HOJAS)) {
  if (!/arpegios|sweep/.test(exercise)) continue;
  const rows = [], events = [];
  for (const row of source.pages.flat()) {
    const notes = phrase(row.tab);
    rows.push({ heading:row.h, length:notes.length });
    events.push(...notes);
  }
  const before = JSON.stringify(events), options = {exercise,rows};
  const score = scoreArpeggios(events,options), plan = suggest(events,options);
  assert.equal(JSON.stringify(events),before,'La mano no modifica la tab original');
  score.forEach((e,i) => {
    if (e.fingers) {
      assert.deepEqual(plan[i].ds,e.fingers);
      assert.equal(plan[i].inferred,false);
      written++;
    }
    if (e.tech === '/' || e.tech === '\\') {
      assert.equal(plan[i].ds[0],plan[i-1].ds[0]);
      assert.equal(plan[i].posture.slide,plan[i].ds[0]);
      shifts++;
    }
  });
  plans.set(exercise,plan);
}
assert.equal(written,990);
assert.equal(shifts,40);
const sheet = suffix => plans.get([...plans.keys()].find(id => id.endsWith(suffix)));

// Una misma figura en la práctica corta, la ida y vuelta de la hoja y
// el enlace a otro registro. Cambiar el final no debe alterar el inicio.
const fromSixth = sheet('1-arpegios-triadas-en-sexta');
const fromFifth = sheet('2-arpegios-triadas-en-quinta');
const registers = sheet('triadas-y-dominante-4-articulando-registros');
assert.equal(digits(fromSixth.slice(0,16)), '1433211441123341');
assert.equal(digits(fromFifth.slice(0,14)), '14222144122241');
assert.equal(digits(registers.slice(0,6)), digits(fromFifth.slice(0,6)));
assert.ok(fromFifth.slice(70,84).every(p => p.inferred),'La figura de Am repite los trastes de G');
assert.equal(registers[7].posture.slide,4,'El enlace a la otra posición se hace con el meñique');
assert.deepEqual(fromFifth.slice(3,5).map(p => p.posture.roll), [2,2]);
assert.deepEqual(fromFifth.slice(10,12).map(p => p.posture.roll), [2,2]);
const [sixth, fifth, minor] = fretboardRounds('p2',2);
function round(r) {
  const result = suggest(r.path.map(p => ({notes:[p]})));
  assert.ok(result.every(p => p.inferred), 'La sugerencia no es una indicación del autor');
  return digits(result);
}
assert.equal(round(sixth), digits(fromSixth.slice(0,3)));
assert.equal(round(fifth), digits(fromFifth.slice(0,4)));
assert.equal(round(minor), '3341');
for (const r of fretboardRounds('p2',0)) assert.equal(round(r), '142');
for (const [v, suffix] of ['1-arpegios-septima-en-quinta','2-arpegios-septima-en-sexta-hoja-1'].entries()) {
  const [major, minor] = fretboardRounds('p2',1,v);
  const seventh = sheet(suffix), offset = v ? 20 : 16;
  assert.equal(round(major), digits(seventh.slice(0,4)));
  assert.equal(round(minor), digits(seventh.slice(offset,offset+4)));
}

// Los doce barridos en primera y segunda son células de cuatro notas
// repetidas dos veces, tanto en Técnica como en la hoja de Pilares.
const exercise = EXERCISES.find(e => e.id === 'sweep-cuerdas-2-1');
const sweeps = sheet('sweep-picking-1-triadas-cuerda-1-y-2');
for (const [k, variant] of exercise.variants.entries()) {
  const plan = suggest(phrase(variant.tab), {exercise, variant});
  const offset = k * plan.length;
  const written = sweeps.slice(offset,offset + plan.length);
  assert.equal(digits(plan),digits(written));
  assert.deepEqual(plan.map(p => p.posture.pull), written.map(p => p.posture.pull));
  for (let i = 0; i < 48; i += 8) {
    assert.equal(digits(plan.slice(i,i+4)),digits(plan.slice(i+4,i+8)));
  }
}
assert.equal(digits(sweeps.slice(16,24)), '41214121');
const explicit = phrase('5-3 5-7 4-5 3-5 2-5 1-3 1-8');
explicit[2].notes[0].d = 3;
explicit[3].notes[0].finger = 3;
explicit[4].fingers = [3];
assert.deepEqual(fingerings(explicit,{exercise:'arpegio'}).flat().slice(2,5), [3,3,3]);
console.log('Digitaciones de tríadas, séptimas y barridos verificadas en las hojas y la práctica.');
