import { MATERIAL } from './material.js';
import { lessons } from './lecciones.js';
import { CHAPTERS, chapterById, isChapterDone, doneCount, nextChapter, taskTotal, chapterTaskCount, LOGROS, earned } from './logros.js';
import { esc, prefs, store, ICON, trial } from './ui.js';
import { OPEN_MIDI, PREF, noteName } from './theory.js';
import { createMetronome, tapper } from './tecnica-metro.js';
import { icon } from './icons.js';
import { openExplorer } from './explorar.js';
import { cube } from './mastil.js';
import { instrument, cover } from './arte.js';
import * as audio from './audio.js';

let showInstrument = new URLSearchParams(globalThis.location?.search || '').get('instrumento') === '1';
const arrow = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
const sound = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 10v4M6 6v12M10 3v18M14 8v8M18 5v14M22 10v4"/></svg>';
const expand = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M7 5h12v12"/></svg>';
const samples = {
  p1:[45,48,50,52,55,57,55,52,50,48,45],
  p2:[48,52,55,60,55,52,48],
  p3:[48,50,52,53,55,57,59,60],
  p4:[50,52,53,55,57,59,60,62],
  p5:[40,41,42,43,44,45,46,47,48],
  p6:[48,52,55,59,62,65,69],
  final:[45,48,50,51,52,55,57,60,57,55,52,51,50,48,45],
};
const examples = ['Pentatónica menor','Arpegio mayor','Escala mayor','Dórico','Cromatismo','Arpegio con extensiones','Escala de blues'];
const chapterName = c => c.n === 1 ? c.title : c.short;
const part = c => c.id === 'final' ? 'Proyecto final' : 'Pilar ' + String(c.n).padStart(2, '0');
export const readState = (c,i) => !!store.get('lab.done', {})[c.id+'-'+i];
export function saveLab(c,i) {
  const done = store.get('lab.done', {});
  done[c.id+'-'+i] = true;
  store.set('lab.done',done);
}
export function sectionURL(c, i, view='') {
  return '#/capitulos/' + c.id + (i >= c.pl.secs.length ? '/cierre' : '/s' + (i+1) + (view ? '/' + view : ''));
}

function track(c, active) {
  const n = c.pl.secs.length, done = isChapterDone(c.id);
  const tasks = chapterTaskCount(c), labs = c.pl.secs.filter((_,i)=>readState(c,i)).length;
  return `<li class="track${active?' selected':''}">
    <div class="track-line">
      <button class="track-open track-more" aria-controls="list-${c.id}" aria-expanded="false" title="Ver lecciones de ${esc(c.short)}">
        <span class="track-no">${done?icon('check'):String(c.n).padStart(2,'0')}</span>
        ${cover(c.n)}
        <span class="track-copy"><strong>${esc(chapterName(c))}</strong>
        <small>${done?'Completado':labs ? labs+' de '+n+' prácticas' : n+(n===1?' lección':' lecciones')}<i></i>${tasks?tasks+'/':''}${taskTotal(c)} ${c.id==='p5'?'ejercicios':c.id==='final'?'tareas':'actividades'}</small></span>
        ${ICON.next}
      </button>
      <a class="open-lab" href="${sectionURL(c,Math.max(0,c.pl.secs.findIndex((_,i)=>!readState(c,i))),'practica')}" aria-label="Practicar ${esc(c.short)}" title="Abrir práctica guiada"><span>Practicar</span>${ICON.play}</a>

    </div>
    <ol id="list-${c.id}" class="tracks-inner" hidden>
      ${c.pl.secs.map((s,i)=>`<li><a href="${sectionURL(c,i)}"><span>${readState(c,i)?icon('check'):i+1}</span>${esc(lessons[c.id][i][0])}</a><a class="jump-notes" href="${sectionURL(c,i,'apuntes')}" aria-label="Apuntes de ${esc(lessons[c.id][i][0])}">${icon('capitulos')} Apuntes</a></li>`).join('')}
      <li><a href="#/capitulos/${c.id}/cierre"><span>${icon('trofeo')}</span>${c.check ? c.parallel ? 'Mi rutina' : 'Entrega' : 'Desafío'}${arrow}</a></li>
    </ol>
  </li>`;
}

function metronome() {
  return `<section class="mini-metro" aria-label="Metrónomo">
    <div class="mini-head"><h3>${icon('metronomo')} Metrónomo</h3><a href="#/tecnica/metronomo" aria-label="Metrónomo completo" title="Abrir metrónomo completo">${expand}</a></div>
    <div class="tempo"><button data-tempo="-1" aria-label="Bajar tempo">${ICON.minus}</button>
       <div><output id="tempoVal" for="tempoSlider"></output><small>BPM</small></div>
       <button data-tempo="1" aria-label="Subir tempo">${ICON.plus}</button></div>
    <input type="range" id="tempoSlider" min="20" max="300" step="1" aria-label="Tempo en pulsos por minuto">
    <div class="metro-foot"><button class="metro-toggle" aria-label="Iniciar metrónomo">${ICON.play}</button>
       <div class="beats" aria-label="Cuatro pulsos"><i></i><i></i><i></i><i></i></div>
       <button class="tap" title="Tocá varias veces para marcar el tempo">Tap</button>
    </div>
  </section>`;
}
function bindMetro(box) {
  const range = box.querySelector('input'), val = box.querySelector('output'), toggle = box.querySelector('.metro-toggle');
  const beats = [...box.querySelectorAll('.beats i')];
  const tap = tapper();
  const light = beat => beats.forEach((b,i)=>b.classList.toggle('lit',beat===i));
  const metro = createMetronome({ onVisual:light, onStop:()=>light(-1) });
  function tempo(bpm, save=true) {
    bpm = Math.min(300,Math.max(20,bpm));
    if (save) store.set('tec.metro',{...store.get('tec.metro',{}),bpm});
    metro.set({bpm});
    val.value = bpm;
    range.value = bpm;
    range.style.setProperty('--at', (bpm-20)/2.8+'%');
  }
  tempo(store.get('tec.metro',{}).bpm || 80, false);
  range.oninput = () => tempo(+range.value);
  box.querySelectorAll('[data-tempo]').forEach(b=>b.onclick=()=>tempo(+range.value + Number(b.dataset.tempo)));
  box.querySelector('.tap').onclick = e => {
    const bpm = tap();
    if (bpm) tempo(bpm);
    e.currentTarget.classList.add('tapped');
    setTimeout(()=>box.querySelector('.tap')?.classList.remove('tapped'),160);
  };
  toggle.onclick = () => {
    metro.toggle();
    toggle.setAttribute('aria-label',metro.running?'Parar metrónomo':'Iniciar metrónomo');
    toggle.innerHTML = metro.running ? ICON.stop : ICON.play;
  };
  return () => metro.stop();
}
function awards() {
  const got = earned();
  return `<details class="awards"><summary>${icon('trofeo')} Logros <span>${LOGROS.filter(l=>got[l.id]).length} de ${LOGROS.length}</span>${ICON.next}</summary>
  <ul>${LOGROS.map(l=>`<li class="${got[l.id]?'earned':''}">${icon(got[l.id]?'check':'lock')}<div>${l.title}<small>${l.desc}</small></div></li>`).join('')}</ul></details>`;
}

export function showHome(root) {
  const last = store.get('pl.last',null), saved = chapterById(last?.id);
  const c = (saved && !isChapterDone(saved.id) ? saved : nextChapter()) || saved || CHAPTERS[0];
  const resume = c===saved || store.get('pl.pos',{})[c.id] != null;
  const done = doneCount(), current = store.get('pl.pos',{})[c.id] || 0;
  const count = c.pl.secs.length;
  const subtitle = resume && current < count ? lessons[c.id][current][0] : c.desc;
  root.innerHTML = `<div class="dashboard">
    <section class="feature" aria-labelledby="featured">
      <div class="intro">
        <div class="feature-meta"><b>${part(c)}</b><i></i>${resume ? (current<count ? 'Lección '+(current+1)+' de '+count : c.check?'Cierre':'Desafío') : count + (count===1?' lección':' lecciones')}</div>
        <h1 id="featured">${esc(chapterName(c))}</h1>
        <p>${esc(subtitle)}</p>
        <div class="hero-actions">
          <a class="begin" href="#/capitulos/${c.id}">${resume?'Continuar':c.id==='final'?'Empezar proyecto':'Empezar pilar'}${arrow}</a>
          <button class="listen" title="${examples[c.n-1]}" aria-pressed="false">${sound}<span>Escuchar</span></button>
          <button class="sample-loop" aria-label="Repetir ejemplo en bucle" aria-pressed="false" title="Repetir ejemplo en bucle">∞</button>
        </div>
      </div>
      <div class="record">${instrument()}<output class="heard" aria-live="polite" hidden></output><button type="button" class="open-explorer" aria-haspopup="dialog">${cube}Diapasón 3D</button></div>
    </section>
    <nav class="jump-bar" aria-label="Accesos rápidos">
      <button data-find="tabs" aria-haspopup="dialog">${icon('info')}Tablaturas <small>${MATERIAL.length}</small></button>
      <a href="#/tecnica/ejercicios">${icon('ejercicios')}Ejercicios técnicos</a>
      <a href="#/teoria/oido-funcional/rapida">${icon('oido-funcional')}Prueba de oído</a>
      ${trial?'<a href="#/info/escala/9/penta-menor">'+icon('escalas')+'Escalas y arpegios</a>':'<a href="?prueba=1#/capitulos" title="Recorré el curso sin modificar tu avance">'+icon('play')+'Probar sin guardar</a>'}
    </nav>
    <div class="studio">
      <section class="course">
        <header class="course-head"><h2>Tu recorrido</h2>
        <div class="completion"><div class="segments" aria-hidden="true">${CHAPTERS.map(x=>`<i class="${isChapterDone(x.id)?'full':''}"></i>`).join('')}</div>${done} de 7 completados</div></header>
        <ol class="track-list">${CHAPTERS.map(x=>track(x,c===x)).join('')}</ol>
      </section>
      <aside class="quick"><h2>Práctica rápida</h2>
        ${metronome()}
        <div class="quick-list">
          <a href="#/teoria/oido-funcional/practica">${icon('oido-funcional')}Entrenar el oído${ICON.next}</a>
          <a href="#/info/escala/9/penta-menor">${icon('info')}Explorar el diapasón${ICON.next}</a>
          <button data-find="lecciones" aria-haspopup="dialog">${icon('capitulos')}Índice de lecciones${ICON.next}</button>
        </div>
        ${awards()}
      </aside>
    </div>
    <footer class="credit">Pilares · Visualización del diapasón <span>Sebastián «Teté» Gallardo</span></footer>
  </div>`;
  const page = root.firstElementChild;
  const previewLink=page.querySelector('.jump-bar a[href^="?prueba"]');
  if(previewLink){
    const url=new URL(location.href);
    url.searchParams.set('prueba','1');
    previewLink.href=url.href;
  }
  const stopMetro = bindMetro(page.querySelector('.mini-metro'));
  const listen = page.querySelector('.listen'), message=page.querySelector('.heard');
  const loop=page.querySelector('.sample-loop');
  const looping=()=>loop.getAttribute('aria-pressed')==='true';
  loop.onclick=()=>loop.setAttribute('aria-pressed',String(!looping()));
  const strings = [...page.querySelectorAll('[data-string]')];
  const note = midi => noteName(PREF[midi%12], prefs.notation);
  let clear;
  function reset() {
    clearTimeout(clear);
    message.hidden = true;
    listen.setAttribute('aria-pressed','false');
    listen.innerHTML = sound + '<span>Escuchar</span>';
    strings.forEach(g=>g.classList.remove('plucked'));
  }
  function pluck(g) {
    audio.stop(); reset();
    const s = +g.dataset.string;
    audio.pluck(OPEN_MIDI[s]);
    g.classList.add('plucked');
    message.hidden = false;
    message.textContent = s+'ª cuerda · '+note(OPEN_MIDI[s]);
    clear = setTimeout(reset,1200);
  }
  let closeExplorer;
  page.querySelector('.open-explorer').onclick = () => {
    audio.stop();
    reset();
    closeExplorer = openExplorer();
  };
  if(showInstrument){
    showInstrument=false;
    page.querySelector('.open-explorer').click();
  }
  strings.forEach(g=>{
    g.addEventListener('click',()=>pluck(g));
    g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pluck(g);}});
  });
  listen.onclick = () => {
    const playing = listen.getAttribute('aria-pressed')==='true';
    audio.stop(); reset();
    if(playing) return;
    const seq=samples[c.id].map(midi=>({midi,key:midi}));
    listen.setAttribute('aria-pressed','true');
    listen.innerHTML=ICON.stop+'<span>Detener</span>';
    audio.play(seq,{loop:looping,bpm:()=>+page.querySelector('#tempoSlider').value,onNote:midi=>{
      if(midi==null)return;
      message.hidden=false;
      message.textContent=examples[c.n-1]+' · '+note(midi);
    },onEnd:reset});
  };
  page.querySelectorAll('.track-more').forEach(b=>b.onclick=()=>{
    const list = page.querySelector('#'+b.getAttribute('aria-controls'));
    list.hidden = !list.hidden;
    b.setAttribute('aria-expanded',String(!list.hidden));
  });
  return () => {closeExplorer?.();stopMetro(); clearTimeout(clear);audio.stop();};
}
