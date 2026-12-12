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
    add(topics[id].title, 'Práctica', '#/teoria/'+id+'/practica', 'ejercicios');
  }
  for (const x of EXERCISES) add(x.name,'Técnica · ejercicio','#/tecnica/ejercicios/'+x.id, 'tecnica');
  for (const x of MATERIAL) add(x.group + ' · ' + x.title,'Tablatura · Pilar ' + x.cap.slice(1),hojaHref(x), 'info');
  return items;
}
export function initSearch() {
  const modal = $('finder'), input = $('query'), list = $('findResults');
  let all;
  function render() {
    all ||= catalog();
    const q = normalize(input.value.trim()), terms = q.split(/\s+/);
    const hits = q ? all.filter(x=>terms.every(t=>x.terms.includes(t))).sort((a,b)=>Number(b.terms.startsWith(q))-Number(a.terms.startsWith(q))) : all.slice(0,6);
    list.innerHTML = hits.length ? hits.map(x=>`<a href="${esc(x.href)}">${icon(x.ico)}<span>${esc(x.title)}<small>${esc(x.category)}</small></span></a>`).join('') : '<p>Sin resultados. Probá con otra palabra.</p>';
    list.scrollTop = 0;
  }
  function open() { input.value = ''; render(); modal.showModal(); input.focus(); }
  $('searchBtn').onclick = open;
  input.oninput = render;
  modal.onclick = e => {
    if (e.target.closest('a, [data-dismiss]') || e.target === modal) modal.close();
  };
  window.addEventListener('keydown', e => {
    if (modal.open) {
      e.stopImmediatePropagation();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (e.key === 'ArrowUp') (e.target.previousElementSibling?.closest('a') || input).focus();
        else (e.target === input ? list.firstElementChild?.closest('a') : e.target.nextElementSibling)?.focus();
      }
      if (e.key === 'Enter' && e.target === input) list.querySelector('a')?.click();
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !document.querySelector('#neckExplorer[open], .vz:not([hidden]), #focus:not([hidden]), #settings:not([hidden])')) {
      e.preventDefault(); open();
    }
  }, true);
}
