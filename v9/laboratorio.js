// Práctica de la lección. Las series de oído usan el piano. Las tablaturas
// y las progresiones se toman directamente del catálogo y del programa.
import { ICON, prefs, esc, store } from './ui.js';
import { OPEN_MIDI, PREF, notePc, noteName, transpose, parseNote, chordById, ivSemis } from './theory.js';
import { EXERCISES } from './tecnica-ejercicios.js';
import { parseTab } from './tecnica-tab.js';
import { createMetronome, tapper } from './tecnica-metro.js';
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

// Las flechas permiten recorrer el instrumento sin disparar una respuesta.
function keyNavigation(lab, selector, columns = 1) {
  lab.onkeydown = e => {
    if (e.altKey || e.metaKey || e.ctrlKey || !e.target.matches(selector)) return;
    const keys = [...lab.querySelectorAll(selector)];
    const i = keys.indexOf(e.target);
    const next = {ArrowRight:i+1, ArrowLeft:i-1, ArrowUp:i-columns, ArrowDown:i+columns,
      Home:0, End:keys.length-1}[e.key];
    if (next == null) return;
    e.preventDefault();
    keys[(next+keys.length)%keys.length].focus();
  };
}

const loopButton = '<button class="ear-loop" aria-pressed="false" title="Repetir sin límite"><b aria-hidden="true">∞</b> Bucle</button>';

function circle(lab,section,complete) {
  let i = 0, q, solved = false, looping = false, timer;
  const get = selector => lab.querySelector(selector);
  const prompt = 'Elegí una nota del círculo. El botón central reproduce la referencia.';
  function mark(button, active) {
    if (!button) return;
    button.classList.toggle('ear-playing', active);
    if (button.matches('[data-key]')) return;
    const title = button.matches('[data-sample]') ? 'Referencia' : solved ? 'Respuesta' : 'Escuchar';
    button.innerHTML = (active ? ICON.stop : ICON.sound) + `<span>${active ? 'Detener' : title}</span>`;
  }
  function silence() {
    clearTimeout(timer);
    audio.hush();
    mark(get('.ear-playing'),false);
  }
  function play(button, notes) {
    silence();
    const seconds = audio.pianoSeq(notes, {step: section === 0 ? .32 : .75});
    mark(button,true);
    timer = setTimeout(() => {
      mark(button,false);
      if (!looping) return;
      if (button.matches('[data-key]')) play(get('.ear-hear'),solved ? q.solution : q.sample);
      else play(button, notes);
    }, (seconds + .35)*1000);
  }
  function render() {
    solved = false;
    q = question(section,i);
    const labels = fifths.map(n => q.scale.find(s=>notePc(s)===notePc(n)) || n);
    const steps = i%3;
    lab.innerHTML = `<div class="ear-cycle">
      <div class="ear-question">
        <div class="ear-series">
          <p class="ear-sub">Círculo de quintas · ${steps+1} de 3</p>
          ${loopButton}
        </div>
        <h3 tabindex="-1">${q.ask}</h3>
      </div>
      <div class="ear-ring" role="group" aria-label="Círculo de quintas">
        <svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="122" stroke="#535459" stroke-width="2" fill="none"/>
          ${spots(12,k=>`<path d="M150 59v15" stroke="#55565b" stroke-width="2" transform="rotate(${k*30} 150 150)"/>`)}
        </svg>
        <button class="ear-hear">${ICON.sound}<span>Escuchar</span></button>
        ${labels.map((n,k)=>`<button data-key="${notePc(n)}" style="left:${50+40.7*Math.sin(k*Math.PI/6)}%;top:${50-40.7*Math.cos(k*Math.PI/6)}%">${name(n)}</button>`).join('')}
      </div>
      <div class="ear-feedback">
        <p class="ear-status" role="status">${prompt}</p>
        <div class="ear-actions">
          <button data-retry title="Reiniciar la serie" aria-label="Reiniciar la serie">${ICON.undo}</button>
          <button data-hint aria-pressed="false">Pista</button>
          <button data-sample hidden>${ICON.sound} Referencia</button>
          <button class="ear-next" disabled>${steps === 2 ? 'Otra serie' : 'Siguiente'} ${ICON.next}</button>
        </div>
      </div></div>`;
    get('.ear-loop').setAttribute('aria-pressed',String(looping));
  }
  render();
  keyNavigation(lab,'[data-key]');
  lab.onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const status = get('.ear-status');
    const hint = get('[data-hint]');
    if (b.matches('.ear-next, [data-retry]')) {
      silence();
      i = b.matches('.ear-next') ? i+1 : i-i%3;
      render();
      get('h3').focus({preventScroll:true});
    } else if (b.matches('.ear-loop')) {
      looping = !looping;
      b.setAttribute('aria-pressed',String(looping));
      if (!looping) silence();
      else if (!get('.ear-playing')) play(get('.ear-hear'),solved ? q.solution : q.sample);
    } else if (b.matches('.ear-hear, [data-sample]')) {
      if (b.classList.contains('ear-playing')) silence();
      else play(b, solved && b.matches('.ear-hear') ? q.solution : q.sample);
    } else if (b === hint) {
      const active = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(active));
      status.textContent = active ? q.clue : prompt;
    } else if (b.matches('[data-key]')) {
      const answer = Number(b.dataset.key);
      if (solved) { play(b,[60+answer]); return; }
      get('.ear-miss')?.classList.remove('ear-miss');
      if (answer !== notePc(q.answer)) {
        play(b,[60+answer]);
        b.classList.add('ear-miss');
        hint.setAttribute('aria-pressed','true');
        status.textContent = `${b.textContent} · Probá otra vez. ${q.clue}`;
        return;
      }
      solved = true;
      b.classList.add('ear-hit');
      const next = get('.ear-next');
      next.disabled = false;
      hint.hidden = true;
      get('[data-sample]').hidden = false;
      status.textContent = `${i%3===2 ? 'Serie completa.' : '¡Bien!'} ${q.explain}`;
      play(get('.ear-hear'),q.solution);
      if (e.detail === 0) next.focus({preventScroll:true});
      if (i%3===2) complete();
    }
  };
  const cleanup = () => { silence(); lab.onclick = lab.onkeydown = null; };
  cleanup.pause = silence;
  return cleanup;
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
  let bar = 0, finished = false, looping = false, solo = false;
  let lastMeasure = 0, lastAllowed = 0;
  const get = selector => lab.querySelector(selector);
  const limit = n => Math.min(160,Math.max(40,Math.round(n)));
  const bpm = limit(Number(store.get('lab.tempo',80))||80);
  const intro = tab ? 'Cuatro pulsos de entrada. Tocá una vuelta con la guía y otra solo con el metrónomo.' : 'Cuatro pulsos de entrada y dos vueltas sobre la progresión.';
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
      <div class="ear-transport">
        <button class="ear-start"></button>
        ${loopButton}
        <button class="ear-solo" aria-pressed="false"></button>
      </div>
      <div class="ear-tempo" role="group" aria-label="Tempo">
        <button data-nudge="-1" aria-label="Bajar un pulso por minuto">${ICON.minus}</button>
        <input type="range" min="40" max="160" step="1" value="${bpm}" aria-label="Tempo en pulsos por minuto">
        <button data-nudge="1" aria-label="Subir un pulso por minuto">${ICON.plus}</button>
        <span><output>${bpm}</output> bpm</span>
        <button data-tap title="Tocá varias veces para marcar el tempo" aria-label="Tap, marcar el tempo con varios toques">Tap</button>
      </div>
    </div>
    <div class="ear-follow">
      <div class="ear-pulse" aria-hidden="true">${spots(4,()=>'<i></i>')}</div>
      <p class="ear-status" role="status">${intro}</p>
    </div>
    <button class="ear-signed" hidden>${ICON.check} ${tab ? 'Toqué el patrón' : 'Improvisé sobre la base'}</button>`;
  const status = get('.ear-status'), control = get('.ear-start'), confirm = get('.ear-signed');
  const loop = get('.ear-loop'), slider = get('input'), tap = get('[data-tap]');
  const isolate = get('.ear-solo');
  const pulse = [...lab.querySelectorAll('.ear-pulse i')];
  const setStep = i => lab.querySelectorAll('[data-step-lab]').forEach(b=>{
    const current = Number(b.dataset.stepLab)===i;
    b.classList.toggle('ear-current', current);
    if (current) b.setAttribute('aria-current','true');
    else b.removeAttribute('aria-current');
  });
  function noteAt(i) {
    const n = tab.notes[i];
    setStep(i);
    get('.ear-live').textContent = n.rest ? 'Silencio' : `${name(PREF[n.midi%12])} · cuerda ${n.s} · ${n.f?'traste '+n.f:'al aire'}`;
  }
  function showBar(i) {
    bar = i;
    setStep(i);
    const ch = harmony[i];
    const focus = document.activeElement?.dataset?.toneLab;
    const f = pc(notePc(ch.notes[1]) - OPEN_MIDI[2]);
    get('.ear-live').innerHTML = `<b>${ch.symbol}</b>${ch.notes.map((n,j)=>
      `<button data-tone-lab="${j}" class="${j===1?'ear-third':''}" aria-label="Escuchar ${name(n)}${j===1?', tercera del acorde':''}">${name(n)}</button>`).join('')}<small>3ª en cuerda 2 · ${f?'traste '+f:'al aire'}</small>`;
    if (focus != null) get(`[data-tone-lab="${focus}"]`)?.focus({preventScroll:true});
    updateLoop();
  }
  function updateLoop() {
    loop.setAttribute('aria-pressed',String(looping));
    isolate.setAttribute('aria-pressed',String(solo));
    isolate.title = tab ? 'Repetir solo la guía' : `Repetir solo el compás ${bar+1}`;
    isolate.textContent = tab ? 'Solo guía' : `Solo compás ${bar+1}`;
  }
  function pattern() {
    if (tab) return noteAt(0);
    get('.ear-bars').innerHTML = harmony.map((ch,j)=>`<button data-step-lab="${j}" aria-label="Compás ${j+1}, ${ch.symbol}"><small>${j+1}</small>${ch.symbol}</button>`).join('');
    showBar(0);
  }
  keyNavigation(lab,'[data-step-lab]',tab ? 1 : 4);

  // En bucles largos conservamos solo las fuentes de audio que siguen activas.
  const sources = new Set();
  function track(src) {
    sources.add(src);
    src.onended = () => sources.delete(src);
  }
  function stopSources() {
    sources.forEach(s=>{try{s.stop()}catch{}});
    sources.clear();
    audio.hush();
  }
  const count = () => tab ? 1 : harmony.length;
  const ended = measure => !looping && measure > lastAllowed;
  const currentBar = measure => solo ? bar : (measure-1)%count();
  const metro = createMetronome({
    onBeat(beat,sub,measure,when,duration) {
      if (ended(measure)) return;
      if (!sub) track(audio.clickAt(when,beat?'beat':'accent',.42));
      if (!solo && !measure) return;
      if (tab && (solo || measure%2 === 1)) {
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
          track(src);
        }
      } else if (!tab && !beat && !sub) {
        const ch=harmony[currentBar(measure)];
        audio.pianoChordAt(ch.midis,when,duration-.06);
      }
    },
    onVisual(beat,sub,measure) {
      if (ended(measure)) { stop(true); return; }
      pulse.forEach((p,i)=>p.classList.toggle('lit',i===beat));
      lastMeasure = measure;
      if (!solo && !measure) {
        if (!sub) status.textContent = `Entrada · ${4-beat}`;
        return;
      }
      if (!solo && !beat && !sub) {
        const turn = Math.ceil(measure/count());
        const label = `Vuelta ${turn}${looping ? '' : ' de '+lastAllowed/count()}`;
        if (tab) status.textContent = label + (measure%2 ? ' · Tocá con la guía.' : ' · Ahora seguí el pulso sin la guía.');
        else {
          showBar(currentBar(measure));
          status.textContent = `${label} · Compás ${bar+1} de ${count()}`;
        }
      }
      if (tab) noteAt(beat*2+sub);
    },
  });
  metro.set({bpm, sub:tab?2:1,click:false});
  const normalLabel = ICON.play + (tab ? ' Practicar' : ' Tocar base');
  function stop(end=false) {
    metro.stop();
    stopSources();
    pulse.forEach(p=>p.classList.remove('lit'));
    control.innerHTML = solo ? ICON.play + ' Tocar' : normalLabel;
    updateLoop();
    status.textContent = !end ? readyLabel() : tab ? '¿Mantuviste el pulso sin la guía? Podés bajar el tempo y repetir.' : '¿Lograste seguir los cambios de acorde? Probá otra frase sobre la misma base.';
    confirm.hidden = !end || finished;
  }
  function readyLabel() {
    if (solo) return tab ? 'Tocá con la guía en cada vuelta.' :
      `Compás ${bar+1} en bucle · Tocá otro compás para cambiar.`;
    if (!looping) return intro;
    return tab ? 'Cuatro pulsos de entrada. Alterná una vuelta con guía y otra solo con el metrónomo.' :
      'Cuatro pulsos de entrada y la progresión en bucle.';
  }
  function start() {
    // El ensayo aislado comienza en el primer pulso. La secuencia completa
    // conserva una sola entrada incluso cuando se repite indefinidamente.
    metro.stop();
    stopSources();
    lastMeasure = 0;
    lastAllowed = 2*count();
    confirm.hidden = true;
    pulse.forEach(p=>p.classList.remove('lit'));
    control.innerHTML = ICON.stop + ' Detener';
    if (tab) noteAt(0);
    else if (!solo) showBar(0);
    updateLoop();
    status.textContent = solo ? readyLabel() : 'Prepará la guitarra.';
    metro.start();
  }
  function setTempo(n) {
    const value = limit(n);
    slider.value = value;
    get('output').textContent = value;
    get('[data-nudge="-1"]').disabled = value===40;
    get('[data-nudge="1"]').disabled = value===160;
    store.set('lab.tempo',value);
    metro.set({bpm:value});
  }
  let tapTempo = tapper(), flash;
  slider.oninput = () => { tapTempo = tapper(); setTempo(Number(slider.value)); };
  lab.onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b === control) {
      if (metro.running) stop(!solo && lastMeasure>2*count());
      else start();
    } else if (b === loop) {
      looping = !looping;
      if (solo) {
        solo = false;
        if (metro.running) start();
        else control.innerHTML = normalLabel;
      } else if (!looping && metro.running) {
        // Sin reiniciar el pulso, terminamos la vuelta en curso y respetamos
        // las dos vueltas mínimas de la consigna.
        lastAllowed = Math.max(2,Math.ceil(lastMeasure/count()))*count();
      }
      if (!metro.running && confirm.hidden) status.textContent = readyLabel();
      updateLoop();
    } else if (b === isolate) {
      solo = !solo;
      looping = solo;
      if (solo || metro.running) start();
      else stop();
    } else if (b === confirm && !b.hidden) {
      b.hidden=true; finished=true;
      status.textContent = 'Práctica registrada.';
      complete();
    } else if (b.matches('[data-nudge]')) {
      tapTempo = tapper();
      setTempo(Number(slider.value) + Number(b.dataset.nudge));
    } else if (b === tap) {
      const value = tapTempo();
      if (value) setTempo(value);
      clearTimeout(flash);
      tap.classList.add('ear-playing');
      flash = setTimeout(()=>tap.classList.remove('ear-playing'),170);
    } else if (b.matches('[data-step-lab]')) {
      const i = Number(b.dataset.stepLab);
      if (!tab && solo) {
        showBar(i);
        start();
        return;
      }
      if (metro.running) stop();
      else stopSources();
      if (tab) {
        noteAt(i);
        if (!tab.notes[i].rest) track(audio.noteAt(tab.notes[i].midi,audio.getCtx().currentTime+.01,.4,.85));
      } else {
        showBar(i); audio.pianoChord(harmony[i].midis);
      }
    } else if (b.matches('[data-tone-lab]')) {
      const n = harmony[bar].notes[Number(b.dataset.toneLab)];
      track(audio.noteAt(OPEN_MIDI[2]+pc(notePc(n)-OPEN_MIDI[2]),audio.getCtx().currentTime+.01,.4,.85));
    }
  };
  if (!tab) get('select').onchange = e => {
    if (solo) looping = solo = false;
    stop();
    harmony = tracks[Number(e.target.value)].chords;
    pattern();
  };
  pattern();
  stop();
  setTempo(bpm);
  const cleanup = () => { clearTimeout(flash); metro.stop(); stopSources(); lab.onclick = lab.onkeydown = null; };
  cleanup.pause = () => { if (metro.running) stop(); else stopSources(); };
  return cleanup;
}
