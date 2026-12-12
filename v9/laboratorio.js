// Práctica de la lección. Las series de oído usan el piano. Las tablaturas
// y las progresiones se toman directamente del catálogo y del programa.
import { ICON, prefs, esc, store } from './ui.js';
import { OPEN_MIDI, PREF, notePc, noteName, transpose, parseNote, chordById, ivSemis } from './theory.js';
import { EXERCISES } from './tecnica-ejercicios.js';
import { parseTab } from './tecnica-tab.js';
import { createMetronome } from './tecnica-metro.js';
import { PILARES } from './pilares.js';
import { parseChord, chordSym } from './pilares-view.js';
import * as audio from './audio.js';

const name = n => noteName(n, prefs.notation);
const pc = n => (n % 12 + 12) % 12;
const major = ['1','2','3','4','5','6','7'];
const fifths = Array.from({length: 12}, (_,i) => PREF[pc(i * 7)]);
const chord = (base, minor = false) => [base, base + (minor ? 3 : 4), base + 7];
const dominant = base => [...chord(base),base + 10];
const reference = n => 48 + notePc(n);
const spots = (n, fn) => Array.from({length:n}, (_, i) => fn(i)).join('');

export function mountExercise(el, chapterId, sectionIndex, onComplete) {
  let done = false;
  const complete = () => {
    if (done) return;
    done = true;
    onComplete?.();
  };
  const lab = document.createElement('div');
  lab.className = 'ear-lab';
  el.replaceChildren(lab);
  const cleanup = chapterId === 'p3' ? circle(lab, sectionIndex, complete) : playAlong(lab, chapterId === 'p5', sectionIndex, complete);
  const dispose = () => { cleanup(); lab.remove(); };
  dispose.pause = cleanup.pause || audio.hush;
  return dispose;
}

// Las teclas se escriben según la tonalidad de la consigna, incluso en las enarmonías.
function question(section, i) {
  const tonic = parseNote(['C','G','F','D','Bb','A','Eb'][i % 7]);
  const scale = major.map(iv => transpose(tonic,iv));
  const key = name(tonic), base = reference(tonic);
  const add = (ask, answer, clue, explain, sample, solution) =>
    ({ask, answer, clue, explain, sample, solution, scale});
  if (section === 0) {
    const deg = i % 2 ? 7 : 4, answer = scale[deg-1];
    const midis = major.map(iv => base + ivSemis(iv));
    return add(`A la pentatónica mayor de ${key} le falta el ${deg}.º grado. ¿Qué nota es?`,
      answer, deg === 4 ? 'Subí medio tono desde la tercera.' : 'Bajá medio tono desde la tónica.',
      `Al sumar ${name(scale[3])} y ${name(scale[6])} obtenés la escala mayor completa.`,
      [0,1,2,4,5].map(j=>midis[j]), [...midis, base+12]);
  }
  if (section === 1) {
    const tone = i % 2 === 0;
    const answer = scale[tone ? 6 : 3];
    return add(`¿Qué nota del acorde de ${name(scale[4])}7 ${tone ? 'sube medio tono hasta la tónica' : 'baja medio tono hasta la tercera'} de ${key} mayor?`,
      answer, tone ? 'Buscá el séptimo grado de la escala.' : 'Buscá el cuarto grado de la escala.',
      `${name(answer)} se mueve a ${name(scale[tone ? 0 : 2])} cuando el V7 resuelve en el I.`,
      [dominant(base-5)], [base + (tone ? 11 : 5), base + (tone ? 12 : 4), chord(base)]);
  }
  if (section === 2) {
    const minor = i % 2 === 1;
    const target = minor ? scale[5] : tonic;
    const root = transpose(target, '5'), midi = reference(target);
    return add(`¿Cuál es la tónica de reposo si ${name(root)}7 es el quinto grado de una tonalidad ${minor ? 'menor' : 'mayor'}?`,
      target, 'Desde la raíz del dominante, retrocedé un lugar en el círculo.',
      `${name(root)}7 resuelve en ${name(target)} ${minor ? 'menor' : 'mayor'}. Escuchá el paso de tensión a reposo.`,
      [dominant(midi - 5)], [dominant(midi - 5), chord(midi,minor)]);
  }
  if (section === 3) {
    const forward = i % 2 === 0;
    const answer = scale[forward ? 4 : 3];
    return add(`Desde ${key} mayor, avanzá un lugar en sentido ${forward ? 'horario' : 'antihorario'}. ¿Adónde llegás?`,
      answer, forward ? 'Buscá una quinta justa ascendente, siete semitonos.' : 'Buscá una cuarta justa ascendente, cinco semitonos.',
      `${key} y ${name(answer)} comparten seis notas. La nueva tonalidad es ${name(answer)} mayor.`,
      [chord(base)], [chord(base), chord(base + (forward ? -5 : 5))]);
  }
  // Dominantes de los grados II, VI, III y V en Do mayor.
  const [degree, symbol] = [['II','Dm'],['VI','Am'],['III','Em'],['V','G']][i % 4];
  const target = parseChord(symbol), answer = transpose(target.root,'5'), midi = reference(target.root);
  return {...add(`En ${name(parseNote('C'))} mayor, ¿cuál es la raíz del dominante secundario que va a ${chordSym(symbol)}?`,
    answer, 'Desde la raíz del acorde de llegada, subí una quinta justa.',
    `${name(answer)}7 es el V/${degree}. Escuchá cómo resuelve en ${chordSym(symbol)}.`,
    [chord(midi,target.type === 'menor')], [dominant(midi - 5),chord(midi,target.type === 'menor')]),
    scale: major.map(iv => transpose(parseNote('C'),iv))};
}

function circle(lab,section,complete) {
  let i = 0, q, solved = false;
  const get = selector => lab.querySelector(selector);
  function render() {
    solved = false;
    q = question(section,i);
    const labels = fifths.map(n => q.scale.find(s=>notePc(s)===notePc(n)) || n);
    const steps = i%3;
    lab.innerHTML = `<div class="ear-cycle">
      <div class="ear-question">
        <p class="ear-sub">Círculo de quintas · ${steps+1} de 3</p>
        <h3 tabindex="-1">${q.ask}</h3>
        <p class="ear-status" role="status">Elegí una nota del círculo. El botón central reproduce la referencia.</p>
        <div class="ear-actions">
          <button data-hint>Pista</button><button class="ear-next" disabled>${steps === 2 ? 'Otra serie' : 'Siguiente'} ${ICON.next}</button>
        </div>
      </div>
      <div class="ear-ring" role="group" aria-label="Círculo de quintas">
        <svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="122" stroke="#535459" stroke-width="2" fill="none"/>
          ${spots(12,k=>`<path d="M150 59v15" stroke="#55565b" stroke-width="2" transform="rotate(${k*30} 150 150)"/>`)}
        </svg>
        <button class="ear-hear">${ICON.sound}<span>Escuchar</span></button>
        ${labels.map((n,k)=>`<button data-key="${notePc(n)}" style="left:${50+40.7*Math.sin(k*Math.PI/6)}%;top:${50-40.7*Math.cos(k*Math.PI/6)}%">${name(n)}</button>`).join('')}
      </div></div>`;
  }
  render();
  lab.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const status = get('.ear-status');
    if (b.matches('.ear-next')) {
      audio.hush();
      i++; render(); get('h3').focus({preventScroll:true});
    } else if (b.matches('.ear-hear')) {
      audio.pianoSeq(solved ? q.solution : q.sample, {step: section === 0 ? .32 : .75});
    } else if (b.matches('[data-hint]')) {
      status.textContent = q.clue;
    } else if (b.matches('[data-key]')) {
      const answer = Number(b.dataset.key);
      if (solved) { audio.pianoSeq([60+answer]); return; }
      get('.ear-miss')?.classList.remove('ear-miss');
      if (answer !== notePc(q.answer)) {
        audio.pianoSeq([60+answer]);
        b.classList.add('ear-miss');
        status.textContent = `Probá otra vez. ${q.clue}`;
        return;
      }
      solved = true;
      b.classList.add('ear-hit');
      get('.ear-next').disabled = false;
      get('[data-hint]').hidden = true;
      get('.ear-hear span').textContent = 'Repetir';
      status.textContent = `${i%3===2 ? 'Serie completa.' : '¡Bien!'} ${q.explain}`;
      audio.pianoSeq(q.solution, {step: section === 0 ? .32 : .75});
      if (i%3===2) complete();
    }
  };
  return () => { audio.hush(); lab.onclick = null; };
}

const patterns = [
  ['salto-de-cuerda','Salto de cuerdas','Alterná la púa. Buscá el mismo volumen en cada ataque sobre las cuerdas al aire.'],
  ['patrones-cromaticos','Cromatismo en dos trastes','Alterná índice y medio. Levantá el dedo justo antes de cambiar de cuerda.'],
  ['escalas-por-cuerda','Una sola cuerda','Alterná la púa entre los trastes 5, 7 y 8. Evitá acentuar el cambio de dedo.'],
  ['ligados-cromaticos','Ligado cromático','Atacá solo la primera nota de cada cuerda. Igualá el volumen de los ligados.'],
  ['sweep-cuerdas-2-1','Barrido de dos cuerdas','Uní los dos golpes hacia abajo en un barrido. Apagá cada nota al pasar a la siguiente.'],
  ['ligados-3-1-3','Tres, una y tres','Tocá el primer grupo de siete notas y dejá en silencio el último paso.'],
];
function fragment(section) {
  const [id,title,tips] = patterns[section];
  const ex = EXERCISES.find(x=>x.id===id);
  const source = parseTab(ex.tab || ex.variants[0].tab).filter(ev=>!ev.bar);
  const notes = source.slice(0,section === 5 ? 7 : 8).map((ev,i)=>{
    const {s,f} = ev.notes[0];
    const attack = ev.tech ? ev.tech.toUpperCase() : ev.mark ? (ev.mark === 'D' ? '↓':'↑') : (i%2?'↑':'↓');
    return {s,f,attack, midi:OPEN_MIDI[s]+f};
  });
  if (section === 5) notes.push({rest:true});
  return {id,title,tips,notes};
}
function strings(notes) {
  const sign = {H:'ligado ascendente',P:'ligado descendente','↓':'púa hacia abajo','↑':'púa hacia arriba'};
  return `<div class="ear-strings" role="group" aria-label="Tablatura. Dos notas por pulso.">
    <div class="ear-tuning">${spots(6,i=>`<span>${i+1}ª</span>`)}</div>
    ${notes.map((n,i)=>`<button data-step-lab="${i}" aria-label="${i+1}. ${n.rest?'Silencio':`Cuerda ${n.s}, traste ${n.f}, ${sign[n.attack]}`}">
      <small>${n.rest?'·':n.attack}</small>
      ${spots(6,j=>`<span>${n.s===j+1?`<b>${n.f}</b>`:''}</span>`)}
      <small>${i%2 ? '+' : i/2+1}</small>
    </button>`).join('')}
  </div>`;
}

// En la guía de improvisación, la tercera distingue al acorde mayor del menor.
function chordInfo(symbol) {
  const {root,type} = parseChord(symbol);
  const intervals = chordById(type).intervals;
  const midi = reference(root);
  const notes = intervals.map(iv=>transpose(root,iv));
  return {symbol:chordSym(symbol), notes, midis: intervals.map(iv => midi + ivSemis(iv))};
}
function backingTracks() {
  const blocks = id => PILARES.find(p=>p.id===id).secs.flatMap(s=>s.blocks);
  const cadences = blocks('p3').filter(b=>b.t==='seq');
  const blues = blocks('p2').filter(b=>b.t==='blues');
  return [cadences[0],cadences[5],...blues].map((b,i)=>({
    name: `${i<2?'Progresión':'Blues'} en ${chordSym(i===1?'Am':b.ch[0])} · ${b.ch.length} compases`,
    chords: b.ch.map(chordInfo),
  }));
}
function playAlong(lab,technique,section,complete) {
  const tab = technique && fragment(section);
  const tracks = !technique && backingTracks();
  let harmony = tracks && tracks[0].chords;
  let bar = 0, finished = false;
  const get = selector => lab.querySelector(selector);
  const bpm = Math.min(160,Math.max(40,Number(store.get('lab.tempo',80))||80));
  lab.innerHTML = `<div class="ear-title">
    <h3>${tab ? tab.title : 'Improvisá sobre la base'}</h3>
    ${tab ? `<a href="#/tecnica/ejercicios/${tab.id}">Ejercicio completo ${ICON.next}</a>` :
      `<select aria-label="Base armónica">${tracks.map((t,i)=>`<option value="${i}">${esc(t.name)}</option>`).join('')}</select>`}
    </div>
    <p class="ear-tip">${tab ? tab.tips : 'Al cambiar de acorde, aterrizá en su tercera. Después, probá unir las terceras con una frase propia.'}</p>
    ${tab ? strings(tab.notes) : '<div class="ear-bars" role="group" aria-label="Progresión armónica"></div>'}
    <div class="ear-legend">${tab ? '↓ ↑ púa · H ligado ascendente · P ligado descendente' : 'Tocá un compás para escuchar el acorde. La tercera está en naranja.'}</div>
    <div class="ear-live"></div>
    <div class="ear-playback">
      <button class="ear-start">${ICON.play} ${tab?'Practicar':'Tocar base'}</button>
      <div class="ear-pulse" aria-hidden="true">${spots(4,()=>'<i></i>')}</div>
      <label class="ear-tempo"><input type="range" min="40" max="160" step="1" value="${bpm}" aria-label="Tempo en pulsos por minuto"><span><output>${bpm}</output> bpm</span></label>
    </div>
    <p class="ear-status" role="status">${tab ? 'Cuatro pulsos de entrada. Tocá una vuelta con la guía y otra solo con el metrónomo.' : 'Cuatro pulsos de entrada y dos vueltas sobre la progresión.'}</p>
    <button class="ear-signed" hidden>${ICON.check} ${tab ? 'Toqué el patrón' : 'Improvisé sobre la base'}</button>`;
  const status = get('.ear-status'), control = get('.ear-start'), confirm = get('.ear-signed');
  const pulse = [...lab.querySelectorAll('.ear-pulse i')];
  const setStep = i => lab.querySelectorAll('[data-step-lab]').forEach(b=>b.classList.toggle('ear-current', Number(b.dataset.stepLab)===i));
  function noteAt(i) {
    const n = tab.notes[i];
    setStep(i);
    get('.ear-live').textContent = n.rest ? 'Silencio' : `${name(PREF[n.midi%12])} · cuerda ${n.s} · ${n.f?'traste '+n.f:'al aire'}`;
  }
  function showBar(i) {
    bar = i;
    setStep(i);
    const ch = harmony[i];
    const f = pc(notePc(ch.notes[1]) - OPEN_MIDI[2]);
    get('.ear-live').innerHTML = `<b>${ch.symbol}</b>${ch.notes.map((n,j)=>
      `<button data-tone-lab="${j}" class="${j===1?'ear-third':''}" aria-label="Escuchar ${name(n)}">${name(n)}</button>`).join('')}<small>3ª en cuerda 2 · ${f?'traste '+f:'al aire'}</small>`;
  }
  function pattern() {
    if (tab) return noteAt(0);
    get('.ear-bars').innerHTML = harmony.map((ch,j)=>`<button data-step-lab="${j}"><small>${j+1}</small>${ch.symbol}</button>`).join('');
    showBar(0);
  }
  pattern();
  const sources = [];
  const stopSources = () => {
    sources.splice(0).forEach(s=>{try{s.stop()}catch{}});
    audio.hush();
  };
  const count = () => tab ? 1 : harmony.length;
  const metro = createMetronome({
    onBeat(beat,sub,measure,when,duration) {
      if (measure > count()*2) return;
      if (!sub) sources.push(audio.clickAt(when,beat?'beat':'accent',.42));
      if (!measure) return;
      if (tab && measure === 1) {
        const n=tab.notes[beat*2+sub];
        if (!n.rest) {
          const src = audio.noteAt(n.midi,when,duration/8);
          const gain = audio.getCtx().createGain();
          // El ejemplo usa corcheas cortas. Apagamos antes del ataque siguiente.
          gain.gain.setValueAtTime(.75,when);
          gain.gain.setTargetAtTime(0,when+duration/8-.04,.009);
          src.disconnect();
          src.connect(gain).connect(audio.out());
          src.stop(when+duration/8);
          sources.push(src);
        }
      } else if (!tab && !beat && !sub) {
        const ch=harmony[(measure-1)%count()];
        audio.pianoChordAt(ch.midis,when,duration-.06);
      }
    },
    onVisual(beat,sub,measure) {
      if (measure > 2*count()) { stop(true); return; }
      pulse.forEach((p,i)=>p.classList.toggle('lit',i===beat));
      if (!measure) {
        status.textContent = `Entrada · ${4-beat}`;
      } else if (tab) {
        if (!beat && !sub) status.textContent = measure===1?'Vuelta 1 de 2 · Tocá con la guía.':'Vuelta 2 de 2 · Ahora seguí el pulso sin la guía.';
        noteAt(beat*2+sub);
      } else if (!beat) {
        const i=(measure-1)%count();
        status.textContent = `Vuelta ${measure>count()?2:1} de 2 · Compás ${i+1} de ${count()}`;
        showBar(i);
      }
    },
  });
  metro.set({bpm, sub:tab?2:1,click:false});
  function stop(end=false) {
    metro.stop();
    stopSources();
    pulse.forEach(p=>p.classList.remove('lit'));
    control.innerHTML = ICON.play + ' Repetir';
    status.textContent = !end ? 'Reproducción detenida.' : tab ? '¿Mantuviste el pulso sin la guía? Podés bajar el tempo y repetir.' : '¿Lograste seguir los cambios de acorde? Probá otra frase sobre la misma base.';
    confirm.hidden = !end || finished;
  }
  lab.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b === control) {
      if (metro.running) { stop(); return; }
      stopSources();
      confirm.hidden=true;
      control.innerHTML = ICON.stop + ' Detener';
      status.textContent='Prepará la guitarra.';
      setStep(-1);
      if (!tab) showBar(0);
      metro.start();
    } else if (b === confirm) {
      b.hidden=true; finished=true;
      status.textContent = 'Práctica registrada.';
      complete();
    } else if (b.matches('[data-step-lab]')) {
      if (metro.running) stop();
      const i = Number(b.dataset.stepLab);
      if (tab) {
        noteAt(i);
        if (!tab.notes[i].rest) audio.pluck(tab.notes[i].midi);
      } else {
        showBar(i); audio.pianoChord(harmony[i].midis);
      }
    } else if (b.matches('[data-tone-lab]')) {
      const n = harmony[bar].notes[Number(b.dataset.toneLab)];
      audio.pluck(OPEN_MIDI[2]+pc(notePc(n)-OPEN_MIDI[2]));
    }
  };
  get('input').oninput = e => {
    const value = Number(e.target.value);
    get('output').textContent = value;
    store.set('lab.tempo',value);
    metro.set({bpm:value});
  };
  if (!tab) get('select').onchange = e => {
    stop();
    harmony = tracks[Number(e.target.value)].chords;
    status.textContent='Cuatro pulsos de entrada y dos vueltas sobre la progresión.';
    control.innerHTML=ICON.play+' Tocar base';
    pattern();
  };
  const cleanup = () => { metro.stop(); stopSources(); lab.onclick = null; };
  cleanup.pause = () => { if (metro.running) stop(); else stopSources(); };
  return cleanup;
}
