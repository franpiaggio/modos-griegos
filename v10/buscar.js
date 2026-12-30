import { lessons } from './lecciones.js';
import { $, esc } from './ui.js';
import { icon } from './icons.js';
import { CHAPTERS, infoItems } from './logros.js';
import { EXERCISES } from './tecnica-ejercicios.js';
import { MATERIAL } from './material.js';
import { hojaHref } from './hoja.js';
import { EXERCISES as topics } from './teoria-gen.js';

const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function catalog() {
  const items = [];
  function add(title, category, href, ico, extra = '') {
    items.push({title, category, href, ico, terms:normalize([title, category, extra].join(' '))});
  }
  for (const [id, title] of [['metronomo', 'Metrónomo'], ['ejercicios', 'Ejercicios técnicos'], ['v-i','Relaciones V – I'], ['acorde-escalas','Escalas sobre un acorde'], ['acorde-arpegios','Arpegios sobre un acorde']])
    add(title,'Técnica', '#/tecnica/' + id, id);
  for (const c of CHAPTERS) {
    const title = c.check && !c.parallel ? 'Proyecto final' : 'Pilar ' + c.n;
    const url = '#/capitulos/' + c.id;
    add(c.short, title, url, 'capitulos', c.title);
    for (const m of infoItems(c)) add(m.name, 'Biblioteca · ' + m.kind, `#/info/${m.kind}/0/${m.id}`, 'info', m.id);
    c.pl.secs.forEach((s, i) => {
      const [name, summary] = lessons[c.id][i];
      add(name, title + ' · ' + (i+1), url + '/s' + (i+1), 'capitulos', [s.title, c.short, summary].join(' '));
    });
    if (c.challenge) add('Desafío de ' + c.short.toLowerCase(), title, url + '/desafio', 'trofeo');
  }
  for (const id of new Set(CHAPTERS.flatMap(c => c.lessons))) {
    add(topics[id].title, 'Teoría', '#/teoria/'+id, 'teoria');
    add(topics[id].title, 'Prueba rápida', '#/teoria/'+id+'/rapida', 'ejercicios', 'tres preguntas');
    add(topics[id].title, 'Práctica', '#/teoria/'+id+'/practica', 'ejercicios');
  }
  for (const x of EXERCISES) add(x.name,'Técnica · ejercicio','#/tecnica/ejercicios/'+x.id, 'tecnica');
  for (const x of MATERIAL) add(x.group + ' · ' + x.title,'Tablatura · Pilar ' + x.cap.slice(1),hojaHref(x), 'info', 'tab ' + CHAPTERS.find(c => c.id === x.cap)?.short);
  return items;
}
const scopes = [
  ['todo','Todo', () => true],
  ['lecciones','Lecciones',x=>/^#\/capitulos\/[^/]+\/s\d+$/.test(x.href)],
  ['tabs','Tablaturas',x=>x.category.startsWith('Tablatura')],
  ['ejercicios','Ejercicios',x=>x.category.includes('ejercicio') || x.category==='Práctica' || x.category==='Prueba rápida' || x.ico==='trofeo'],
  ['escalas','Biblioteca',x=>x.category.startsWith('Biblioteca')],
];
export function results(items,scope,query,pillar='') {
  const filter = (scopes.find(([id])=>id===scope) || scopes[0])[2];
  const q=normalize(query.trim()), terms=q.split(/\s+/);
  if (!q && scope==='todo') return items.slice(0,6);
  return items.filter(x=>filter(x) && (!pillar || x.href.startsWith('#/capitulos/'+pillar+'/')) && terms.every(t=>x.terms.includes(t)))
    .sort((a,b)=>Number(b.terms.startsWith(q))-Number(a.terms.startsWith(q)));
}
export function initSearch() {
  const modal=$('finder'), input=$('query'), list=$('findResults'), filters=$('findScopes'), pillar=$('findPillar');
  let all,scope;
  filters.innerHTML=scopes.map(([id,name])=>`<button data-scope="${id}">${name}</button>`).join('');
  function render() {
    all ||= catalog();
    const hits=results(all,scope,input.value,pillar.value);
    $('findCount').textContent = !input.value.trim() && scope==='todo' ? 'Accesos rápidos' : hits.length + (hits.length===1?' resultado':' resultados');
    list.innerHTML = hits.length ? hits.map(x=>`<a href="${esc(x.href)}">${icon(x.ico)}<span>${esc(x.title)}<small>${esc(x.category)}</small></span></a>`).join('') : '<p>Sin resultados. Probá con otra palabra.</p>';
    list.scrollTop = 0;
  }
  function select(id) {
    scope=id;
    filters.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scope===id)));
    pillar.hidden = !['tabs','lecciones'].includes(scope);
    const groups=scope==='tabs'?CHAPTERS.filter(c=>MATERIAL.some(m=>m.cap===c.id)):CHAPTERS;
    pillar.innerHTML='<option value="">Todos los pilares</option>'+groups.map(c=>`<option value="${c.id}">${esc(c.short)}</option>`).join('');
    pillar.value='';
    render();
  }
  function open(id='todo') {
    input.value='';
    select(id);
    // Si la persona pidió el catálogo, que el teclado virtual no tape la lista.
    input.autofocus=id==='todo';
    filters.querySelectorAll('button').forEach(b=>b.autofocus=id!=='todo' && b.dataset.scope===id);
    modal.showModal();
    if(id==='todo') input.focus();
    else filters.querySelector('[aria-pressed="true"]')?.focus();
  }
  $('searchBtn').onclick=()=>open();
  document.addEventListener('click', e=>{
    const trigger=e.target.closest('[data-find]');
    if (trigger) open(trigger.dataset.find);
  });
  filters.onclick=e=>{ const b=e.target.closest('[data-scope]'); if(b) select(b.dataset.scope); };
  pillar.onchange=render;
  input.oninput=render;
  modal.onclick=e=>{if (e.target.closest('a, [data-dismiss]') || e.target===modal) modal.close();};
  window.addEventListener('keydown',e=>{
    if(modal.open) {
      e.stopImmediatePropagation();
      if(e.target===pillar)return;
      if(e.key==='ArrowDown' || e.key==='ArrowUp') {
        e.preventDefault();
        const link=e.target.closest('#findResults a');
        if(e.key==='ArrowUp') (link?.previousElementSibling || input).focus();
        else (link ? link.nextElementSibling : list.querySelector('a'))?.focus();
      }
      if(e.key==='Enter' && e.target===input) list.querySelector('a')?.click();
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==='k' && !document.querySelector('dialog[open], .vz:not([hidden]), #focus:not([hidden]), #settings:not([hidden])')) {
      e.preventDefault(); open();
    }
  },true);
}
