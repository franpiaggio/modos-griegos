// Talleres del diapasón. Las respuestas se comprueban por cuerda y traste
// sobre las posiciones del programa, no por el nombre de la nota solamente.
import { ICON, prefs, esc } from './ui.js';
import { midiOf, parseNote, notePc, noteName, transpose, ivSemis, scaleById, chordById } from './theory.js';
import { posMarks, modePos, arpMarks, chordShape, chordFret, chordName } from './figuras.js';
import { PILARES } from './pilares.js';
import { attachNeck, neckButton } from './mastil.js';
import * as audio from './audio.js';

const nn = note => noteName(note, prefs.notation);
const mod = n => (n % 12 + 12) % 12;
const pretty = iv => iv.replace(/b/g, '♭').replace('#', '♯');
const chord = ([r, type]) => chordName(parseNote(r), type);
const voicing = ([r, type], s) => {
  const f = chordFret(parseNote(r), type, s);
  return chordShape(type, s)[0].flatMap((x, i) => x == null ? [] : [midiOf(6-i, f+x)]);
};

// Una ronda recorre parte de una octava a partir de la tónica indicada.
// La figura completa queda disponible para experimentar después de resolverla.
function round({ root, type, s, marks, steps, title, goal, why, base, color, scale }) {
  const tonic = parseNote(root);
  const formula = (scale ? scaleById(type) : chordById(type)).intervals;
  const points = marks.map(({ s, f }) => {
    const midi = midiOf(s, f);
    const iv = formula.find(x => ivSemis(x) === mod(midi-notePc(tonic)));
    return { s, f, midi, iv, name: nn(transpose(tonic, iv)), color: iv === color };
  }).sort((a,b) => a.midi-b.midi);
  const start = points.find(p => p.s === s && p.iv === '1').midi;
  const path = steps.map(i => points.find(p => p.midi === start + (i === formula.length ? 12 : ivSemis(formula[i]))));
  return { points, path, title, goal, why, base: chord(base), backing: voicing(base,s) };
}

const pentaKey = { 'penta-menor':'penta', 'penta-mayor':'penta', blues:'blues', 'blues-mayor':'mixo' };
function penta(key, type, s, steps, goal, why) {
  const [major, minor] = key;
  const maj = type === 'penta-mayor';
  const root = maj ? major : minor;
  const i = maj ? (s===6 ? 2 : 0) : (s===6 ? 1 : 4);
  const marks = posMarks(pentaKey[type], i, { rel:notePc(parseNote(major)) });
  const title = scaleById(type).name + ' de ' + nn(parseNote(root));
  const color = type === 'blues' ? 'b5' : type === 'blues-mayor' ? '3' : '';
  return round({ root, type, s, marks, steps, title, goal, why, scale:true, color,
    base:[root, maj ? 'mayor' : type === 'blues-mayor' ? '7' : 'menor'] });
}

function arpeggio(root, type, s, steps, goal, why, base = [root, type], fret = null) {
  const label = chord([root,type]);
  const over = chord(base) !== label;
  const title = over ? label + ' sobre ' + chord(base) : 'Arpegio de ' + label;
  return round({ root, type, s, marks:arpMarks(parseNote(root),type,s,{fret}), steps, title, goal, why, base });
}

const keys = [['C','A'], ['G','E'], ['A','F#'], ['F','D']];
function pentatonics(i, v) {
  const key = keys[v%keys.length];
  const pent = (type, s, ...args) => penta(key, type, s, ...args);
  const major = (s,...args) => pent('penta-mayor',s,...args);
  const minor = (s,...args) => pent('penta-menor',s,...args);
  const degree = nn(parseNote(key[0])), relative = nn(parseNote(key[1]));
  if (i===1) {
    const [r, m] = [key[0], ['D','A','B','G'][v%4]];
    return [
      arpeggio(r,'mayor',6,[0,2,3],'Uní la tónica, la quinta y la octava.','La quinta está una cuerda más arriba y dos trastes adelante.'),
      arpeggio(m,'menor',5,[0,1,2],'Desde la 5.ª cuerda, sumá la tercera menor y la quinta.','El acorde menor tiene tres semitonos entre la tónica y la tercera.'),
      arpeggio(r,'7',5,[0,1,2,3],'Buscá la tercera mayor y llegá a la séptima menor.','Al sumar la séptima menor a la tríada mayor se forma el acorde dominante.'),
    ];
  }
  if (i===2) return [
    major(6,[0,1,2,3,4,5],'Tocá una octava de la pentatónica mayor.','La escala mayor pierde los grados 4 y 7. Quedan cinco notas.'),
    minor(6,[0,1,2,3,4,5],'Con las mismas notas, empezá y terminá en '+relative+'.',degree+' mayor y '+relative+' menor comparten las notas. Cambia el centro de reposo.'),
    minor(5,[5,4,3,2,1,0],'Volvé a la tónica por la figura con raíz en la 5.ª cuerda.','La figura cambió de lugar. La pentatónica menor sigue sonando igual.'),
  ];
  if (i===3 || i===4) {
    const blues = i===3;
    const extra = blues ? 'blues' : 'blues-mayor';
    const name = nn(transpose(parseNote(key[1]), blues ? 'b5' : '3'));
    return [
      minor(6,blues?[0,2,3]:[0,1,2],blues?'Saltá de la cuarta a la quinta.':'Saltá de la tercera menor a la cuarta.','Escuchá el salto. En la próxima figura vas a completar el traste del medio.'),
      pent(extra,6,blues?[0,2,3,4]:[0,1,2,3], 'Pasá por '+name+' para llenar ese espacio.',
        blues ? 'La quinta disminuida conecta la cuarta y la quinta justa.' : 'La tercera menor y la mayor quedan a un traste de distancia.'),
      pent(extra,5,[0,1,2,3,4,5,6],'Sumá la nota nueva en la figura con tónica en la 5.ª cuerda.',
        blues ? 'La blue note agrega tensión a la pentatónica menor.' : 'Escuchá las dos terceras sobre el acorde dominante.'),
    ];
  }
  if (i===5) return [
    minor(6,[0,5],'Uní dos tónicas de la misma figura.','La misma nota reaparece una octava más aguda.'),
    minor(6,[0,1,2,4,5],'Construí una frase que repose en '+relative+'.','Escuchá cómo el último sonido coincide con la raíz del acorde menor.'),
    major(6,[0,2,4,3,5],'Ahora cerrá otra frase en '+degree+'.','El punto de llegada lleva la misma colección de notas a la relativa mayor.'),
  ];
  if (i===6) return [
    minor(6,[0,1,2,3,4,5],'Subí una octava en la posición de sexta.','Probá repetir el recorrido en tu guitarra sin mirar la pantalla.'),
    minor(5,[5,4,3,2,1,0],'Bajá una octava en la posición de quinta.','Los cinco sonidos se conservan al cambiar de posición.'),
    major(5,[0,1,2,3,4,5,4,3,2,1,0],'Subí y bajá sin repetir la nota más aguda.','Para ganar fluidez, ensayá la misma figura a pulso constante.'),
  ];
  return [
    minor(6,[0,1,2],'Empezá por las tres notas más graves de esta posición.','La primera nota de la figura es la tónica. Escuchala junto al acorde.'),
    minor(6,[0,1,2,3,4],'Tocá las cinco notas distintas en orden ascendente.','Ningún par de notas consecutivas de esta escala está separado por un solo traste.'),
    minor(6,[0,1,2,3,4,5],'Completá la octava repitiendo '+relative+' en el registro agudo.','Son cinco notas distintas. La última repite la tónica una octava más arriba.'),
  ];
}

function chords(i,v) {
  const s = v%2 ? 6 : 5, t = 11-s;
  const triad=[0,1,2], octave=[...triad,3];
  if(i===0) return ['C','D','F'].map((r,k) => arpeggio(r, v%2 ? 'menor':'mayor',5,triad,
    ['Tocá la tríada desde la 5.ª cuerda.','Corré la figura dos trastes hacia el puente.','Desplazá la figura tres trastes más.'][k],
    'Al transportar la figura, cambiás las alturas y mantenés sus intervalos.'));
  if(i===1) return [
    arpeggio('C','maj7',s,octave,'Agregá la séptima mayor a la tríada.','La séptima mayor está a un semitono de la octava.'),
    arpeggio('D','m7',s,octave,'Buscá la tercera y la séptima menores.','La tercera menor cambia el carácter del acorde.'),
    arpeggio('B','m7b5',t,octave,'Ubicá la quinta disminuida en el semidisminuido.','La quinta baja un semitono respecto de la del acorde menor con séptima.'),
  ];
  if(i===2) return [
    arpeggio('C','mayor',6,triad,'Tocá una tríada mayor desde la 6.ª cuerda.','Los grados 1, 3 y 5 forman la tríada mayor.'),
    arpeggio('C','mayor',5,octave,'Repetí la tríada desde la 5.ª y completá la octava.','La cuerda de partida cambia la digitación.'),
    arpeggio(v%2?'A':'D','menor',s,[3,2,1,0],'Recorré la tríada menor en sentido descendente.','En el descenso encontraste primero la quinta y después la tercera menor.'),
  ];
  if(i===4) return [
    penta(keys[0],'penta-menor',s,[0,1,3,4,5],'Elegí los sonidos de '+chord(['A','m7'])+' en la pentatónica.','La cuarta queda afuera del arpegio menor con séptima.'),
    arpeggio('D','menor',s,triad,'Pasá al arpegio del IV grado de este blues menor.','Tocar las notas del acorde deja oír el cambio de armonía.'),
    penta(keys[1],'blues-mayor',t,[0,1,2,4,5],'Combiná las dos terceras sobre el V dominante.','La tercera mayor del dominante conduce a la tónica menor del blues.'),
  ];
  const seq = PILARES.find(p=>p.id==='p2').secs[3].blocks.filter(b=>b.t==='seq')[v%2];
  return seq.ch.slice(0,3).map((x,k)=>arpeggio(x[0],x.endsWith('m')?'menor':'mayor',k===1?t:s,octave,
    'Escuchá el acorde y tocá el arpegio del compás '+(k+1)+'.',
    'Secuencia del programa · '+seq.ch.join(' → ')+'.'));
}

const modes = ['jonico','dorico','frigio','lidio','mixolidio','eolico','locrio'];
const roots = ['C','D','E','F','G','A','B'];
const colors = ['7','6','b2','#4','b7','b6','b5'];
const roles = ['séptima mayor','sexta mayor','segunda menor','cuarta aumentada','séptima menor','sexta menor','quinta disminuida'];
function modal(i,v) {
  const set = [
    [0,1,2],[1,2,3],[1,1,4],[0,4,6],[1,3,4],[3,4,1],
  ][i];
  return set.map((x,k)=>{
    const j = (x + (i===5 ? 3 : 2)*v) % 7;
    const id = modes[j], root = i===5?'C':roots[j], sc = scaleById(id);
    const s = (k+v)%2 ? 5:6;
    const color = colors[j], c = sc.intervals.indexOf(color);
    const alias = nn(transpose(parseNote(root),color));
    if(i===3) return arpeggio(root,sc.chord,s,[0,1,2,3], 'Tocá el acorde de '+sc.name.toLowerCase()+' nota por nota.', 'El arpegio se construye con los grados 1, 3, 5 y 7 del modo.');
    const {i:pos,parent} = modePos(id, parseNote(root),s);
    const marks = posMarks('mayor',pos,{rel:parent});
    const [steps,goal,why] = [
      [[0,1,2,3,4,5,6,7],'Recorré las notas de '+nn(parseNote('C'))+' mayor desde '+nn(parseNote(root))+'.','Al mover la tónica cambia el orden de los tonos y semitonos.'],
      [[0,c,7],'Tocá la tónica, la '+roles[j]+' y la octava.',alias+' es la '+roles[j]+' de este modo.'],
      [[0,1,2,3,4,5,6,7],'Subí desde la tónica en la cuerda '+s+'.','La tónica de partida coincide con el dedo índice en esta posición.'],
      [],
      [[0,2,4,6,7],'Separá el arpegio de séptima del resto de la escala.','Cada dos notas de la escala aparece una nota del arpegio.'],
      [[0,2,c,7],'Conservá la tónica y buscá la '+roles[j]+'.','Sobre la misma tónica, '+alias+' aporta el color de la '+roles[j]+'.'],
    ][i];
    return round({root,type:id,marks,s,steps,title:nn(parseNote(root))+' '+sc.name.toLowerCase(),goal,why,base:[root,sc.chord],scale:true,color});
  });
}

// La superposición se toma de las mismas tablas que ve el alumno al leer.
// Se oye el arpegio superior en el diapasón sobre el voicing de la base.
function extensions(i,v) {
  const pl = PILARES.find(p=>p.id==='p6');
  const tables = j=>pl.secs[j].blocks.filter(b=>b.t==='ext');
  const ex = tables(i);
  const choices = [
    [[tables(1)[0],0],[tables(1)[0],1],[tables(2)[0],0]],
    [[ex[0],-1],[ex[0],0],[ex[0],1]],
    [[ex[0],-1],[ex[0],0],[ex[0],1]],
    [[ex[0],0],[ex[0],1],[ex[1],1]],
    [[tables(3)[1],1],[ex[0],1],[ex[0],0]],
    [[ex[0],1],[ex[1],0],[ex[2],1]],
    [[ex[0],0],[ex[0],1],[ex[1],v%2?1:0]],
  ][i];
  return choices.map(([b,u],k)=>{
    const [r,t] = u<0? b.base:b.over[u];
    const fromBase = iv=> {
      const d = mod(notePc(parseNote(r))+ivSemis(iv)-notePc(parseNote(b.base[0])));
      return ['1','b9','9','b3','3','11','#11','5','b13','13','b7','7'][d];
    };
    const degrees = chordById(t).intervals.map(fromBase);
    const tension = b.base[1]==='maj7' && degrees.includes('11');
    const over = degrees.filter(d=>d.includes('9')||d.includes('11')).map(pretty);
    const extra = over.length===2 ? over.join(' y ') : over[0];
    const why = u<0 ? 'Este es el acorde de base. Las próximas figuras le suman notas.'
      : tension ? 'La 11 natural forma un tritono con la séptima mayor del acorde de reposo.'
      : 'Respecto de '+chord(b.base)+', este arpegio aporta '+extra+'.';
    const goal = u<0 ? 'Empezá por las cuatro notas del acorde de base.' : 'Tocá el arpegio del '+(u===0?'III':'V')+' sobre el acorde de base.';
    // Buscamos una posición por encima del bajo. Si ambas raíces caen
    // demasiado graves, desplazamos la posición de quinta una octava.
    const low = [5,6].map(string=>voicing(b.base,string)).sort((a,b)=>a[0]-b[0])[0];
    const valid = [6,5].filter(s => midiOf(s,chordFret(parseNote(r),t,s)) >= low[0]);
    const string = valid.length ? valid[(v+k)%valid.length] : 5;
    const fret = chordFret(parseNote(r),t,string) + (valid.length ? 0 : 12);
    const descending = v%2;
    const task = arpeggio(r,t,string,descending?[3,2,1,0]:[0,1,2,3],goal+(descending?' Bajá desde la séptima.':''),why,b.base,fret);
    task.backing=low;
    task.degrees=task.path.map(p=>fromBase(p.iv));
    task.points.forEach(p=>{
      p.fromBase=fromBase(p.iv);
      p.color=over.includes(pretty(p.fromBase));
    });
    return task;
  });
}

const generators = { p1:pentatonics, p2:chords, p4:modal, p6:extensions };
export const fretboardRounds = (id, section, variation = 0) => generators[id](section, variation);
const repeat = (n, fn) => Array.from({length:n}, (_,k)=>fn(k)).join('');
const position = p => 'cuerda '+p.s+', traste '+p.f;
const dot = p => p.iv === '1' ? 'root' : p.color ? 'color' : '';
const hint = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18v-1c0-3-4-4-4-8a7 7 0 1 1 14 0c0 4-4 5-4 8v1zm1 3h4"/></svg>';

function neck(r) {
  const frets = r.points.map(p=>p.f);
  const lo = Math.min(...frets), hi = Math.max(...frets);
  const n = Math.max(4, hi-lo+1);
  const x = f => 100*(f-lo+.5)/n;
  const y = s => 100*(s-.5)/6;
  const wires = repeat(6, s=>`<line x1="0" y1="${y(s+1)}%" x2="100%" y2="${y(s+1)}%" stroke-width="${1+s*.25}"/>`);
  const labels = repeat(6,s=>`<span style="top:${y(s+1)}%">${s+1}</span>`);
  const lines = repeat(n+1,k=>`<line x1="${100*k/n}%" y1="0" x2="${100*k/n}%" y2="100%" stroke-width="${lo+k===1?4:2}"/>`);
  const fretnos = repeat(n,k=>`<span style="left:${x(lo+k)}%">${k+lo||'Aire'}</span>`);
  const inlays = repeat(n,k=>{
    const f = lo+k;
    if (!f || ![3,5,7,9,12,15,17].includes(f)) return '';
    return (f===12 ? [33.33,66.66]:[50]).map(v=>`<circle cx="${x(f)}%" cy="${v}%" r="4"/>`).join('');
  });
  const path = r.path.slice(1).map((p,i)=>{
    const prev = r.path[i];
    return `<line x1="${x(prev.f)}%" y1="${y(prev.s)}%" x2="${x(p.f)}%" y2="${y(p.s)}%"/>`;
  }).join('');
  const notes = r.points.map((p,i)=>`<button type="button" data-point="${i}" class="wk-point ${dot(p)}" style="left:${x(p.f)}%;top:${y(p.s)}%" aria-label="${p.name}, ${position(p)}"><span>${p.name}</span></button>`).join('');
  return `<div class="wk-neck" role="group" aria-label="Diapasón de seis cuerdas, primera cuerda arriba">
    <div class="wk-strings" aria-hidden="true">${labels}</div>
    <svg width="100%" height="100%" aria-hidden="true">
      <g stroke="#48484e">${lines}</g><g fill="#414146">${inlays}</g><g stroke="#77767a">${wires}</g>
      <g class="wk-trace">${path}</g>
    </svg>${notes}
    <div class="wk-frets" aria-hidden="true">${fretnos}</div>
  </div>`;
}

export function mountExercise(el, chapterId, sectionIndex, onComplete) {
  let variation=0, rounds=fretboardRounds(chapterId,sectionIndex), number=0, cursor=0;
  let spatial, root, board, sequence, status, transport, replay, next, help, trace;
  let guided=true, labels='notes', done=false, marked=false, playing=false;
  const timers=[], sources=[];
  const get = sel=>root.querySelector(sel);
  const current = ()=> rounds[number];
  const pointButton = p=> board[current().points.indexOf(p)];
  const schedule = (fn,ms)=>timers.push(setTimeout(fn,ms));

  function stop() {
    playing=false;
    spatial?.set({active:[]});
    for(const id of timers.splice(0)) clearTimeout(id);
    for(const src of sources.splice(0)) { try { src.stop(); } catch {} }
    if (!transport) return;
    transport.innerHTML=ICON.play+'Escuchar';
    transport.setAttribute('aria-pressed','false');
    root.querySelectorAll('.is-sounding').forEach(x=>x.classList.remove('is-sounding'));
  }
  function sound() {
    const was=playing;
    stop();
    if (was) return;
    const r=current();
    const now=audio.getCtx().currentTime+.06;
    const step=.46;
    playing=true;
    transport.innerHTML=ICON.stop+'Parar';
    transport.setAttribute('aria-pressed','true');
    if(r.degrees) sources.push(...audio.chordAt(r.backing,now,step*r.path.length,.02,.37));
    r.path.forEach((p,i)=>{
      const delay=step*i+(r.degrees ? .35 : 0);
      sources.push(audio.noteAt(p.midi,now+delay,.34,.75));
      schedule(()=> {
        root.querySelectorAll('.is-sounding').forEach(x=>x.classList.remove('is-sounding'));
        trace.slice(0,i).forEach(line=>line.classList.add('is-sounding'));
        pointButton(p).classList.add('is-sounding');
        spatial?.set({active:[r.points.indexOf(p)]});
        sequence[i].classList.add('is-sounding');
      },delay*1000+60);
    });
    schedule(stop,(r.path.length*step+.85)*1000);
  }
  function update() {
    const r=current(), target=r.path[cursor];
    const touched=new Set(r.path.slice(0,cursor));
    r.points.forEach((p,i)=>{
      const b=board[i];
      b.classList.toggle('is-guided',p===target && guided);
      b.classList.toggle('is-hit',touched.has(p));
      b.querySelector('span').textContent=labels==='degrees'?pretty(p.fromBase || p.iv):labels==='hidden' && !done && !touched.has(p)?'·':p.name;
    });
    spatial?.set({
      points:r.points.map((p,i)=>({s:p.s, f:p.f, name:p.name, label:board[i].querySelector('span').textContent, role:dot(p)||'normal'})),
      guide:guided && target?[r.points.indexOf(target)]:[],
      hit:[...touched].map(p=>r.points.indexOf(p)), miss:[],
      active:r.points.flatMap((_,i)=>board[i].classList.contains('is-sounding')?[i]:[])
    });
    trace.forEach((line,i)=>{
      line.classList.toggle('is-hit',i<cursor-1);
      line.classList.toggle('is-guided',guided && i===cursor-1);
    });
    sequence.forEach((b,i)=>{
      b.classList.toggle('is-hit',i<cursor);
      b.classList.toggle('is-goal',i===cursor);
    });
    help.setAttribute('aria-pressed',String(guided));
    help.hidden=done;
    next.hidden=!done;
    replay.hidden=cursor===0;
    get('.wk-meter').textContent=done?'Ronda completa':`${cursor} de ${r.path.length} notas`;
    get('.wk-meter').classList.toggle('is-done',done);
    root.querySelectorAll('[data-label]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.label===labels)));
    const msg=done ? r.why : 'Tocá '+target.name+' en la cuerda '+target.s+(guided?', traste '+target.f:'')+'.';
    status.textContent=msg;
    status.classList.toggle('is-done',done);
    status.classList.remove('is-error');
  }
  function select(i) {
    if(playing) stop();
    const r=current(), p=r.points[i], target=r.path[cursor];
    audio.pluck(p.midi);
    root.querySelectorAll('.is-miss').forEach(x=>x.classList.remove('is-miss'));
    if(done) {
      spatial?.set({active:[i],miss:[]});
      status.textContent=p.name+' · '+position(p)+' · grado '+pretty(p.fromBase || p.iv);
      return;
    }
    if(p!==target) {
      board[i].classList.add('is-miss');
      spatial?.set({miss:[i],active:[]});
      status.textContent='Sonó '+p.name+'. Buscá '+target.name+' en la cuerda '+target.s+', '+(p.midi<target.midi?'más agudo.':'más grave.');
      status.classList.add('is-error');
      return;
    }
    cursor++;
    done=cursor===r.path.length;
    update();
    if(done && number===rounds.length-1 && !marked) {
      marked=true;
      onComplete?.();
    }
  }
  function show() {
    stop();
    spatial?.destroy(); spatial=null;
    const r=current();
    cursor=0; done=false; guided=number===0; labels=number===2?'hidden':'notes';
    const steps=r.path.map((p,i)=>`<li><b>${p.name}</b>${r.degrees?`<small>${pretty(r.degrees[i])}</small>`:''}</li>`).join('');
    const last=number===rounds.length-1;
    el.innerHTML=`<div class="wk">
      <div class="wk-head"><h3>${esc(r.title)}</h3><span>Ronda ${number+1} de ${rounds.length}</span></div>
      <p class="wk-goal">${r.goal}</p>
      <div class="wk-bar">
        <button type="button" data-act="listen" aria-pressed="false">${ICON.play}Escuchar</button>
        <button type="button" data-act="base" aria-label="Escuchar el acorde de ${r.base}">${ICON.sound}Acorde ${r.base}</button>
        <button type="button" data-act="hint">${hint}Guía</button>
        ${neckButton}
      </div>
      <ol class="wk-path" aria-label="Secuencia de notas">${steps}</ol>
      ${r.degrees?`<p class="wk-extra">Los grados se miden desde ${r.base}.</p>`:''}
      ${neck(r)}
      <div class="wk-key">
        <span><i></i>${r.degrees?'Raíz del arpegio':'Tónica'}</span>
        ${r.points.some(p=>p.color)?`<span><i></i>${r.degrees?'Extensión':'Nota característica'}</span>`:''}
        <div role="group" aria-label="Etiquetas del diapasón">
          <button type="button" data-label="notes">Notas</button><button type="button" data-label="degrees">Grados</button><button type="button" data-label="hidden">Ocultar</button>
        </div>
      </div>
      <div class="wk-response">
        <div role="status" aria-live="polite"><b class="wk-meter"></b><span class="wk-feedback"></span></div>
        <div class="wk-buttons">
          <button type="button" data-act="reset" title="Repetir ronda" aria-label="Repetir ronda">${ICON.undo}</button>
          <button type="button" data-act="next">${last?'Otra variante':'Siguiente ronda'}${ICON.next}</button>
        </div>
      </div>
    </div>`;
    root=el.firstElementChild;
    board=[...root.querySelectorAll('[data-point]')];
    trace=[...root.querySelectorAll('.wk-trace line')];
    sequence=[...root.querySelectorAll('.wk-path li')];
    status=get('.wk-feedback');
    transport=get('[data-act="listen"]');
    replay=get('[data-act="reset"]');
    next=get('[data-act="next"]');
    help=get('[data-act="hint"]');
    spatial=attachNeck({button:get('[data-neck3d]'),flat:get('.wk-neck'),scope:'guided',points:r.points,onPick:select});
    update();
  }
  function handle(e) {
    const b=e.target.closest('button');
    if(!b || !root.contains(b)) return;
    if(b.dataset.point!=null) return select(Number(b.dataset.point));
    if(b.dataset.label) { labels=b.dataset.label; update(); return; }
    switch(b.dataset.act) {
      case 'listen': sound(); break;
      case 'base': stop(); sources.push(...audio.playChord(current().backing)); break;
      case 'hint': guided=!guided; update(); break;
      case 'reset': show(); transport.focus({preventScroll:true}); break;
      case 'next':
        number++;
        if(number===rounds.length) { rounds=fretboardRounds(chapterId,sectionIndex,++variation); number=0; }
        show();
        transport.focus({preventScroll:true});
        if(root.getBoundingClientRect().top<75) root.scrollIntoView({block:'start'});
        break;
    }
  }
  show();
  el.addEventListener('click',handle);
  const dispose = ()=>{ stop(); spatial?.destroy(); el.removeEventListener('click',handle); root.remove(); };
  dispose.pause = stop;
  return dispose;
}
