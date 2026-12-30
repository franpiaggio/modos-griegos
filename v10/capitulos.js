// Una lección por pantalla. Cada material conserva el orden original del programa.
import { esc, ICON, onPrefs, prefs, store, toast } from './ui.js';
import { icon } from './icons.js';
import { Session } from './teoria-engine.js';
import { EXERCISES } from './teoria-gen.js';
import { CHAPTERS, chapterById, isChapterDone, doneCount, recordChallenge, tries, PASS, chapterTaskCount, taskTotal } from './logros.js';
import { sectionHtml, bind as bindPilar, stopBase } from './pilares-view.js';
import { renderHoja, stopHoja } from './hoja.js';
import { showHome, sectionURL, saveLab, readState, endLabel, chapterState, illustration } from './portada.js';
import { lessons } from './lecciones.js';
import { mountExercise as fretboard } from './taller.js';
import { mountExercise as ear } from './laboratorio.js';
import * as audio from './audio.js';

let root = null, session = null, current = '', dispose = null;
let lesson = null;
let wide = false;
export function mount(el) {
  root = el;
  window.addEventListener('keydown', onKey);
  onPrefs(k => {
    if (document.body.dataset.sec !== 'capitulos' || k !== 'notation') return;
    if (session) session.render();
    else if (current) { lesson = null; route(current); }
  });
}
export function leave() {
  session?.stopAudio?.();
  session = null; lesson = null;
  dispose?.(); dispose = null;
  stopHoja(); stopBase(); audio.stop();
}

const saved = c => store.get('pl.pos', {})[c.id] ?? 0;
const key = c => c.id === 'final' ? c.short : 'Pilar ' + c.n + ' · ' + c.short;
const taskTypes = new Set(['tasks','links','mat','track','tecex']);
const views = [['practica','Práctica guiada','guitarra'],['apuntes','Apuntes','capitulos'],['actividades','Actividades','ejercicios']];
export function route(sub) {
  current = sub || '';
  const [id, mode, view] = current.split('/');
  const c = chapterById(id);
  if (!c || mode==='hoja' || mode==='desafio') { leave(); window.scrollTo(0,0); }
  if (!c) { wide=false; dispose = showHome(root); return; }
  document.title = key(c) + ' · Pilares';
  if (mode === 'hoja' && view) return renderHoja(root, view);
  if (mode === 'desafio' && c.challenge) return renderChallenge(c);
  const len = c.pl.secs.length;
  const i = Math.min(len, Math.max(0, /^s\d+$/.test(mode) ? Number(mode.slice(1))-1 : mode==='cierre' ? len : saved(c)));
  const last = store.get('pl.last', {});
  const go = view || (!mode && last?.id===id && last.i===i ? last.view : '') || 'practica';
  store.set('pl.pos', {...store.get('pl.pos', {}), [id]:i});
  store.set('pl.last',{id,i,view:go});
  if (lesson && lesson.c===c && lesson.i===i) return lesson.switchView(go);
  leave();
  window.scrollTo(0,0);
  renderLesson(c, i, go);
}

function head(title, back='#/capitulos', label='Programa') {
  return `<header class="t-head"><a class="ib" href="${back}" aria-label="Volver a ${esc(label)}">${ICON.back}</a><div class="t-title"><h1>${title}</h1></div></header>`;
}
// Índice lateral (escritorio): todos los pilares y las lecciones de este
function rail(c, i) {
  const links = [...lessons[c.id].map(x=>x[0]),endLabel(c)];
  const done = k => k === c.pl.secs.length ? isChapterDone(c.id) : readState(c,k);
  const mark = k => done(k) ? icon('check') : k===links.length-1 ? icon('trofeo') : k+1;
  return `<aside class="lesson-nav pl-rail" aria-label="Navegación del pilar">
    <nav class="pr-block" aria-label="Pilares"><p class="pr-h"><a href="#/capitulos">Programa</a></p><ol class="pr-pilares">${CHAPTERS.map(x=>{
      const st = chapterState(x), on = x===c;
      return `<li><a href="#/capitulos/${x.id}" class="pr-pl ${st}${on?' on':''}" ${on?'aria-current="page"':''}><span class="pr-n">${x.id==='final'?'★':x.n}</span><span class="pr-t">${esc(x.short)}</span>${st==='done'?icon('check'):''}</a></li>`;
    }).join('')}</ol></nav>
    <nav class="pr-block" aria-label="Lecciones de este pilar"><p class="pr-h">En este pilar</p><ol class="pr-secs">${links.map((t,k)=>`<li><a href="${sectionURL(c,k)}" data-link="${k}" ${i===k?'class="on" aria-current="step"':''}><span class="pr-n${done(k)?' passed':''}">${mark(k)}</span><span class="pr-t">${esc(t)}</span></a></li>`).join('')}</ol></nav>
  </aside>`;
}

const expandView = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg>';
const shrinkView = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h6V4m4 0v6h6m0 4h-6v6m-4 0v-6H4"/></svg>';
function mobilePicker(c,i) {
  const label = c.id==='final' ? 'Proyecto final' : 'Pilar '+c.n;
  const count=c.pl.secs.length;
  return `<label class="mobile-picker">
    <span>${label} · ${i===count?endLabel(c):(i+1)+' de '+count}</span>${ICON.next}
    <span class="picker-done" role="img" aria-label="Práctica hecha" ${readState(c,i)?'':'hidden'}>${icon('check')}</span>
    <select data-switch aria-label="Cambiar de pilar o lección">${CHAPTERS.map(ch=>{
      const names=[...lessons[ch.id].map(a=>a[0]),endLabel(ch)];
      return `<optgroup label="${esc(key(ch))}">${names.map((t,k)=>
        `<option value="${sectionURL(ch,k)}"${ch===c&&k===i?' selected':''}>${k+1}. ${esc(t)}</option>`).join('')}</optgroup>`;
    }).join('')}</select>
  </label>`;
}
function renderLesson(c, i, go) {
  const s = c.pl.secs[i];
  const len = c.pl.secs.length;
  const completed = readState(c,i);
  const assets = s?.blocks.filter(b => taskTypes.has(b.t)) || [];
  const tabs = views.filter(([k]) => k!=='actividades' || assets.length);
  const end = !s;
  const [title,summary] = end ? [endLabel(c),c.desc] : lessons[c.id][i];
  const forward = end ? CHAPTERS[c.n] ? '#/capitulos/'+CHAPTERS[c.n].id : '#/capitulos' : sectionURL(c,i+1);
  const label = end ? (CHAPTERS[c.n]?.short || 'Volver al programa') : i===len-1 ? endLabel(c) : 'Siguiente lección';
  const back = i>0 ? sectionURL(c,i-1) : '#/capitulos';
  document.title = title+' · '+key(c)+' · Pilares';
  root.innerHTML = `<div class="lesson-layout pl-body">
    ${rail(c,i)}
    <div class="lesson-main">
      <header class="lesson-head">
        <div class="lesson-ill" aria-hidden="true">${illustration(c)}</div>
        <div class="lesson-toolbar">
         ${mobilePicker(c,i)}
         <div class="lesson-at">${end?esc(key(c)):(c.id==='final'?'Proyecto final':'Pilar '+c.n)+' · Lección '+(i+1)+' de '+len}
          ${end?'':`<span class="lesson-done" ${completed?'':'hidden'}>${icon('check')} Práctica hecha</span>`}</div>
         ${end?'':`<div class="lesson-tools">
           <button type="button" data-wide aria-keyshortcuts="F"></button>
           <a href="${back}" title="${i?'Lección anterior':'Volver al programa'}" aria-label="${i?'Lección anterior':'Volver al programa'}">${ICON.back}</a>
           <a href="${forward}" title="${esc(label)}" aria-label="${esc(label)}">${ICON.next}</a>
         </div>`}
        </div>
        <div class="lesson-name">
          <h1>${esc(title)}</h1>
          ${end?'':`<button data-about aria-label="Ver consigna de la lección" aria-controls="lesson-summary" aria-expanded="false" title="Consigna de la lección"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.7v.2"/></svg></button>`}
        </div>
        <p id="lesson-summary">${esc(summary)}</p>
      </header>
      ${end ? closeHtml(c) : `
      <nav class="lesson-tabs" aria-label="Contenido de la lección">
        ${tabs.map(([id,name,ic])=>`<a href="${sectionURL(c,i,id)}" data-view="${id}">${icon(ic)}<span>${name}</span></a>`).join('')}
      </nav>
      <div class="lesson-content guided" hidden></div><div class="lesson-content reading" hidden></div>`}
      <nav class="lesson-foot" aria-label="Avanzar por el programa">
        <a class="prev-lesson" data-prev href="${back}">${ICON.back}${i?'Anterior':'Programa'}</a>
        <a class="next-lesson" data-next-lesson href="${forward}">${esc(label)}${ICON.next}</a>
      </nav>
    </div>
  </div>`;
  const page = root.firstElementChild;
  page.querySelectorAll('[data-switch]').forEach(el=>el.onchange=()=>location.hash=el.value);
  if (end) return;
  const lab = page.querySelector('.guided');
  const article = page.querySelector('.reading');
  const about=page.querySelector('[data-about]');
  about.onclick=()=>{
    const open=about.getAttribute('aria-expanded')!=='true';
    about.setAttribute('aria-expanded',String(open));
    about.setAttribute('aria-label',(open?'Ocultar':'Ver')+' consigna de la lección');
    page.classList.toggle('show-about',open);
  };
  const expand=page.querySelector('[data-wide]');
  function showWide(value,scroll=true) {
    wide=value;
    page.classList.toggle('wide',value);
    const label=wide?'Restaurar':'Ampliar';
    expand.innerHTML=(wide?shrinkView:expandView)+'<span>'+label+'</span>';
    expand.title=label+' la lección (F)';
    expand.setAttribute('aria-label',label+' la lección');
    expand.setAttribute('aria-pressed',String(wide));
    if(scroll && !lab.hidden) window.scrollTo(0,0);
  }
  expand.onclick=()=>showWide(!wide);
  showWide(wide,false);
  let activeTab;
  const offsets=new Map();
  // Mantener el ejercicio en el DOM permite consultar el texto sin perder el recorrido.
  function switchView(request) {
    const tab = tabs.find(([k])=>k===request)?.[0] || 'practica';
    if(activeTab===tab)return;
    if(activeTab) offsets.set(activeTab, window.scrollY || 0);
    activeTab=tab;
    page.dataset.tab=tab;
    page.querySelectorAll('[data-view]').forEach(a=>{
      if (tab===a.dataset.view) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    stopHoja(); stopBase();
    lab.hidden = tab!=='practica';
    article.hidden = !lab.hidden;
    if (!lab.hidden) {
      article.replaceChildren();
      if (dispose) { window.scrollTo(0,offsets.get(tab)||0); return; }
      const start = ['p3','p5','final'].includes(c.id) ? ear : fretboard;
      dispose = start(lab,c.id,i,()=>{
        saveLab(c,i);
        const node = page.querySelector(`[data-link="${i}"] span`);
        node.classList.add('passed'); node.innerHTML = icon('check');
        page.querySelector('.lesson-done').hidden = false;
        page.querySelector('.picker-done').hidden = false;
      });
    } else {
      dispose?.pause?.();
      const src = tab==='apuntes' ? s : {title:'Actividades y material de práctica', blocks:assets};
      article.innerHTML = sectionHtml(c.pl,src,i);
      bindPilar(article.firstElementChild,{onTask:r=>{
        if (r.newLogros.length) toast('Nuevo logro · '+r.newLogros.map(x=>x.title).join(', '));
        else if (r.firstPass) toast(c.parallel?'Rutina completa':'Proyecto final completado');
      }});
    }
    window.scrollTo(0,offsets.get(tab)||0);
  }
  lesson = { c, i, switchView,showWide };
  switchView(go);
}
function closeHtml(c) {
  const t = tries(c.id), n = chapterTaskCount(c), total = taskTotal(c);
  const count = c.pl.secs.filter((_,i)=>readState(c,i)).length;
  const links = c.pl.secs.map((s,i)=>s.blocks.some(b=>taskTypes.has(b.t)) ? `<a class="pl-link" href="${sectionURL(c,i,'actividades')}">${esc(lessons[c.id][i][0])}</a>`:'').join('');
  return `<div class="cap-chal">
    <h2>${isChapterDone(c.id) ? 'Completado' : c.check?'Tareas del programa':'¿Listo para el desafío?'}</h2>
    <p>${count} de ${c.pl.secs.length} prácticas guiadas · ${n} de ${total} ${c.parallel?'ejercicios':'actividades'}</p>
    ${c.challenge ? `<p>Respondé 10 preguntas sobre este pilar. Con un ${PASS} % de aciertos lo completás.</p>
      ${t?`<p>Mejor resultado <b>${t.best} %</b> · ${t.n} ${t.n===1?'intento':'intentos'}</p>`:''}
      <a class="primary" href="#/capitulos/${c.id}/desafio">${t?'Repetir':'Empezar'} desafío ${ICON.next}</a>
      <h3>Repasar por tema</h3><div class="pl-links">${c.lessons.map(id=>`<a class="pl-link" href="#/teoria/${id}/practica">${esc(EXERCISES[id].title)}</a>`).join('')}</div>`
      : `<p>${c.parallel?'Agregá a tu rutina todos los ejercicios de las seis lecciones.':'Marcá las tareas de la última lección cuando tengas listo el proyecto.'}</p>`}
    <h3>Actividades de las lecciones</h3><div class="pl-links">${links}</div></div>`;
}
function mixGen(c) {
  const gens = c.challenge.map(([id, cfg]) => EXERCISES[id].make({ ...EXERCISES[id].defaults, ...cfg }));
  return () => gens[Math.floor(Math.random() * gens.length)]();
}
function renderChallenge(c) {
  root.innerHTML = `<div class="t-wrap narrow cap-wrap">${head(`<small class="cap-kicker">Desafío · Pilar ${c.n}</small>${c.title}`, `#/capitulos/${c.id}`, c.title)}<div class="q-area"></div></div>`;
  session = new Session(root.querySelector('.q-area'), {
    id: 'cap-' + c.id, title: c.title, gen: mixGen(c), count: 10, exitLabel: 'Volver al pilar',
    onExit: () => { location.hash = `#/capitulos/${c.id}`; },
    onFinish: (pct, s) => resultHtml(c, recordChallenge(c.id, pct, s.bestStreak)),
  });
  session.afterSummary = (el) => celebrate(el);
}
function resultHtml(c, r) {
  const out = [];
  if (r.passed) {
    out.push(`<div class="cap-res ok">${icon('check')}<div><b>${r.firstPass ? (doneCount() === CHAPTERS.length ? '¡Programa completo!' : c.id === 'final' ? 'Proyecto final entregado.' : `¡Pilar ${c.n} completado!`) : c.check ? 'Pilar completo.' : 'Desafío superado.'}</b>${r.unlocked ? `<span>Se desbloqueó el <a href="#/capitulos/${r.unlocked.id}">${r.unlocked.id === 'final' ? 'proyecto final' : `Pilar ${r.unlocked.n}: ${r.unlocked.title}`}</a>.</span>` : ''}</div></div>`);
  } else if (!c.check) {
    out.push(`<div class="cap-res">${icon('lock')}<div><b>Te falta poco: necesitás ${PASS}%.</b><span>Repasá el <a href="#/capitulos/${c.id}">pilar</a> o practicá en <a href="#/teoria/${c.lessons[0]}/practica">${EXERCISES[c.lessons[0]].title}</a> y volvé a intentarlo.</span></div></div>`);
  }
  if (r.newLogros.length) {
    out.push(`<ul class="cap-new">${r.newLogros.map((l) => `<li>${icon('trofeo')}<span><b>Logro: ${l.title}</b><small>${l.desc}</small></span></li>`).join('')}</ul>`);
    setTimeout(() => toast(`Nuevo logro: ${r.newLogros.map((l) => l.title).join(', ')}`), 600);
  }
  return out.join('');
}
function celebrate(el) {
  const gs = !matchMedia('(prefers-reduced-motion: reduce)').matches && window.gsap;
  if (!gs) return;
  const items = el.querySelectorAll('.cap-res.ok, .cap-new li');
  if (!items.length) return;
  gs.fromTo(items, { autoAlpha: 0, y: 10, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.6, ease: 'back.out(2)', stagger: 0.12, delay: 0.35, clearProps: 'transform,opacity,visibility' });
}


function onKey(e) {
  if (document.body.dataset.sec !== 'capitulos' || e.metaKey || e.ctrlKey || e.altKey || !document.getElementById('settings').hidden) return;
  if (e.target.closest('input, select, textarea, [role=slider]')) return;
  if (session) {
    if (e.key === 'Enter' && e.target.closest('button, a') && !e.target.matches('[data-next], [data-again]')) return;
    session.key(e);
    return;
  }
  if(lesson && !e.defaultPrevented && !e.repeat && !document.querySelector('dialog[open], .vz:not([hidden])') && !e.target.isContentEditable) {
    if(e.key.toLowerCase()==='f' || (e.key==='Escape' && wide)) { e.preventDefault(); lesson.showWide(!wide); return; }
  }
  if (prefs.mano !== 'on' || e.target.closest('button,[role=button]')) return;
  const next = ['ArrowRight','ArrowDown','PageDown'].includes(e.key);
  const prev = ['ArrowLeft','ArrowUp','PageUp'].includes(e.key);
  if (!next && !prev) return;
  const link = root.querySelector(next?'[data-next-lesson]':'[data-prev]');
  if (link) { e.preventDefault(); link.click(); }
}
export const _session = () => session;
