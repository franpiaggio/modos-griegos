// Verificaciones sin dependencias ni acceso a la red. Ejecutar con Node 22.7 o posterior.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lessons } from './lecciones.js';
import { CHAPTERS, infoItems } from './logros.js';
import { build, midiOf, notePc, parseNote, pcOf, ROOT_PCS } from './theory.js';
import { prefs, store } from './ui.js';
import { instrument } from './arte.js';
import { fretboardRounds } from './taller.js';
import { MATERIAL } from './material.js';

globalThis.window = { addEventListener() {} };
globalThis.matchMedia = () => ({ matches:false });
const { catalog } = await import('./buscar.js');
const { sectionHtml } = await import('./pilares-view.js');
const { hojaOf, hojaHref } = await import('./hoja.js');
const search = new Map(catalog().map(x=>[x.href, x]));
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
