// Talleres del diapasón. Las respuestas se comprueban por cuerda y traste
// sobre las posiciones del programa, no por el nombre de la nota solamente.
import { ICON, prefs, esc, store } from './ui.js';
import { midiOf, parseNote, notePc, noteName, transpose, ivSemis, scaleById, chordById } from './theory.js';
import { posMarks, modePos, arpMarks, chordShape, chordFret, chordName } from './figuras.js';
import { PILARES } from './pilares.js';
import { attachNeck, neckButton } from './mastil.js';
import { handButton, bindHand } from './mano.js';
import { fingerings } from './digitacion.js';
import * as audio from './audio.js';

const nn = note => noteName(note, prefs.notation);
const mod = n => (n % 12 + 12) % 12;
const pretty = iv => iv.replace(/b/g, '♭').replace('#', '♯');
const chord = ([r, type]) => chordName(parseNote(r), type);
const voicing = ([r, type], s) => {
  const f = chordFret(parseNote(r), type, s);
  const [frets, fingers] = chordShape(type, s);
  const grip = frets.flatMap((x, i) => x == null ? [] :
    [{s:6-i, f:f+x, d:fingers[i], midi:midiOf(6-i, f+x)}]);
  return {grip, backing:grip.map(p=>p.midi)};
};

// Una ronda recorre parte de una octava a partir de la tónica indicada.
// La figura completa queda disponible para experimentar después de resolverla.
function round({ root, type, s, marks, steps, title, goal, why, base, color, scale }) {
  const tonic = parseNote(root);
  const formula = (scale ? scaleById(type) : chordById(type)).intervals;
  const points = marks.map(({ s, f, d }) => {
    const midi = midiOf(s, f);
    const iv = formula.find(x => ivSemis(x) === mod(midi-notePc(tonic)));
    return { s, f, d: f === 0 ? 0 : d, midi, iv, name: nn(transpose(tonic, iv)), color: iv === color };
  }).sort((a,b) => a.midi-b.midi);
  if (!scale) {
    // La ronda a veces pide solo tres notas. Resolver antes la figura
    // completa conserva el dedo que se usará al añadir la siguiente cuerda.
    const digits = fingerings(points.map(p => ({notes:[p]})), {exercise:'arpegio'});
    points.forEach((p,i) => { p.suggestedFinger = digits[i][0]; });
  }
  const start = points.find(p => p.s === s && p.iv === '1').midi;
  const path = steps.map(i => points.find(p => p.midi === start + (i === formula.length ? 12 : ivSemis(formula[i]))));
  return { points, path, title, goal, why, base: chord(base), ...voicing(base,s) };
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
    const low = [5,6].map(string=>voicing(b.base,string)).sort((a,b)=>a.backing[0]-b.backing[0])[0];
    const valid = [6,5].filter(s => midiOf(s,chordFret(parseNote(r),t,s)) >= low.backing[0]);
    const string = valid.length ? valid[(v+k)%valid.length] : 5;
    const fret = chordFret(parseNote(r),t,string) + (valid.length ? 0 : 12);
    const descending = v%2;
    const task = arpeggio(r,t,string,descending?[3,2,1,0]:[0,1,2,3],goal+(descending?' Bajá desde la séptima.':''),why,b.base,fret);
    Object.assign(task,low);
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
const position = p => 'cuerda '+p.s+(p.f?', traste '+p.f:' al aire');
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

const speeds = [.5,.75,1,1.25,1.5];
const describe = p => p.name+' · '+position(p)+' · grado '+pretty(p.fromBase || p.iv);
const handStep = ({s, f, d, name, suggestedFinger}) => ({notes:[{s, f, d, name, suggestedFinger}]});
const repeatIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5v6h6M3 11a9 9 0 1 1 3 8"/></svg>';

export function mountExercise(el, chapterId, sectionIndex, onComplete) {
  let variation=0, rounds=fretboardRounds(chapterId,sectionIndex), number=0, cursor=0;
  let spatial, hand, root, board, sequence, status, transport, replay, next, help, trace, practice;
  let guided=true, labels='notes', done=false, marked=false, free=false;
  let playing=false, looping=false, audition=-1, picked=null, playingChord=false;
  let speed=store.get('taller.speed',1);
  if (!speeds.includes(speed)) speed=1;
  const timers=new Set(), sources=new Set();
  const get = sel=>root.querySelector(sel);
  const current = ()=> rounds[number];
  const schedule = (fn,ms)=>{
    const id=setTimeout(()=>{ timers.delete(id); fn(); },ms);
    timers.add(id);
  };
  function track(...nodes) {
    for(const src of nodes) {
      sources.add(src);
      src.onended=()=>sources.delete(src);
    }
  }

  function stop() {
    const refresh = playing || playingChord || audition!==-1 || picked;
    hand?.cancel();
    playing=false; playingChord=false; audition=-1; picked=null;
    for(const id of timers) clearTimeout(id);
    timers.clear();
    for(const src of sources) { try { src.stop(); } catch {} }
    sources.clear();
    if (refresh && transport) {
      transport.innerHTML=ICON.play+'Escuchar';
      transport.setAttribute('aria-pressed','false');
      update();
    }
  }

  function sound(start=0) {
    stop();
    const r=current(), step=.46/speed;
    const ctx=audio.getCtx();
    playing=true;
    transport.innerHTML=ICON.stop+'Parar';
    transport.setAttribute('aria-pressed','true');
    // Programar una vuelta por vez en el reloj del audio. El índice de
    // escucha nunca mueve el cursor de las respuestas del alumno.
    function pass(when,index=0,intro=0) {
      const lead=Math.min(.06,when-ctx.currentTime);
      const duration=(r.path.length-index)*step+intro;
      if(r.degrees) track(...audio.chordAt(r.backing,when,duration,.02,.37));
      r.path.slice(index).forEach((p,i)=>{
        const delay=step*i+intro;
        track(audio.noteAt(p.midi,when+delay,.34,.75));
        schedule(()=>hand.prepare(index+i,(when+delay-ctx.currentTime)*1000),(delay+lead-audio.preparation(step))*1000);
        schedule(()=>{ audition=index+i; update(); },(delay+lead)*1000);
      });
      schedule(()=>{
        if(looping) pass(Math.max(when+duration,ctx.currentTime+.01));
        else schedule(()=>looping ? pass(ctx.currentTime+.06) : stop(),500);
      },(duration+lead-.06)*1000);
    }
    pass(ctx.currentTime+.06,start,r.degrees && !start ? .35 : 0);
  }

  // Una escucha aislada señala la posición sin enviar una respuesta a la ronda.
  function preview(i) {
    stop();
    audition=i;
    track(audio.noteAt(current().path[i].midi,audio.getCtx().currentTime+.01,.4,.8));
    update();
    schedule(stop,1200);
  }

  function update() {
    const r=current(), sample=r.path[audition];
    const target=free || sample ? null : r.path[cursor];
    const miss=picked && !done && !free ? picked : null;
    const active=sample || (!miss && picked);
    // Al escuchar seguimos el audio. Sin guía queda visible la última nota tocada.
    if (playingChord) hand.show({notes:r.grip,chordName:r.base});
    else if (sample) hand.show(audition,playing);
    else if (picked) hand.show(handStep(picked));
    else hand.show(guided && target ? cursor : Math.max(0, cursor-1));
    const touched=new Set(r.path.slice(0,cursor));
    r.points.forEach((p,i)=>{
      const b=board[i];
      b.classList.toggle('is-guided',p===target && guided);
      b.classList.toggle('is-hit',!free && touched.has(p));
      b.classList.toggle('is-miss',p===miss);
      b.classList.toggle('is-sounding',p===active);
      const hidden=labels==='hidden' && !done && !touched.has(p) && p!==active;
      b.querySelector('span').textContent=labels==='degrees'?pretty(p.fromBase || p.iv):hidden?'·':p.name;
    });
    spatial?.set(playingChord ? {
      points:r.grip.map(p=>({...p,label:String(p.d)})), active:r.grip.map((_,i)=>i),
      guide:[],hit:[],miss:[]
    } : {
      points:r.points.map((p,i)=>({s:p.s, f:p.f, name:p.name, label:board[i].querySelector('span').textContent, role:dot(p)||'normal'})),
      guide:guided && target?[r.points.indexOf(target)]:[],
      hit:free?[]:[...touched].map(p=>r.points.indexOf(p)),
      miss:miss?[r.points.indexOf(miss)]:[],
      active:active?[r.points.indexOf(active)]:[]
    });
    trace.forEach((line,i)=>{
      line.classList.toggle('is-hit',!free && !sample && i<cursor-1);
      line.classList.toggle('is-guided',!!target && guided && i===cursor-1);
      line.classList.toggle('is-sounding',playing && i<audition);
    });
    sequence.forEach((b,i)=>{
      b.classList.toggle('is-hit',i<cursor);
      b.classList.toggle('is-goal',!!target && i===cursor);
      b.classList.toggle('is-sounding',i===audition);
      b.setAttribute('aria-current',target && i===cursor?'step':'false');
    });
    help.setAttribute('aria-pressed',String(guided && !free && !done));
    help.disabled=free || done;
    practice.setAttribute('aria-pressed',String(free));
    practice.textContent=free?'Retomar':'Ensayo libre';
    practice.title=free?'Volver al mismo paso de la ronda':'Tocar sin avanzar en la ronda';
    next.hidden=!done || free;
    replay.disabled=free || (!cursor && !miss);
    // Evitar una cola de avisos de voz en cada vuelta automática.
    get('.wk-status').setAttribute('aria-live',playing?'off':'polite');
    const count=`${cursor} de ${r.path.length} notas`;
    const meter=get('.wk-meter');
    meter.textContent=sample?`Escuchando · ${audition+1} de ${r.path.length}`
      : free?'Ensayo libre · '+count : done?'Ronda completa':count;
    meter.classList.toggle('is-done',done && !free && !sample);
    root.querySelectorAll('[data-label]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.label===labels)));
    let message;
    if(playingChord) message='Acorde de '+r.base;
    else if(active) message=describe(active);
    else if(free) message='Tocá cualquier nota del diapasón.';
    else if(done) message=r.why;
    else if(miss) {
      const direction=miss.midi===target.midi?'':miss.midi<target.midi?', más agudo':', más grave';
      message=`Sonó ${miss.name}. Buscá ${target.name} en la cuerda ${target.s}${direction}.`;
    } else message='Tocá '+target.name+' en la '+(guided?position(target):'cuerda '+target.s)+'.';
    status.textContent=message;
    status.classList.toggle('is-done',done && !free && !active);
    status.classList.toggle('is-error',!!miss);
  }

  function select(i) {
    if(playing || playingChord || audition!==-1) stop();
    const r=current(), p=r.points[i];
    audio.pluck(p.midi);
    if(free || done || p!==r.path[cursor]) {
      picked=p;
      update();
      return;
    }
    picked=null;
    cursor++;
    done=cursor===r.path.length;
    update();
    if(done && number===rounds.length-1 && !marked) {
      marked=true;
      onComplete?.();
    }
  }

  function show() {
    spatial?.destroy(); spatial=null;
    hand?.destroy();
    const r=current();
    cursor=0; done=false; free=false; looping=false; guided=number===0; labels=number===2?'hidden':'notes';
    const steps=r.path.map((p,i)=>{
      const label=esc(`Escuchar paso ${i+1}, ${describe(p)}`);
      return `<li><button type="button" data-step="${i}" aria-label="${label}" title="${label}"><b>${p.name}</b>${r.degrees?`<small>${pretty(r.degrees[i])}</small>`:''}</button></li>`;
    }).join('');
    const last=number===rounds.length-1;
    el.innerHTML=`<div class="wk">
      <div class="wk-head"><h3>${esc(r.title)}</h3><span>Ronda ${number+1} de ${rounds.length}</span></div>
      <p class="wk-goal">${r.goal}</p>
      <div class="wk-bar">
        <div class="wk-audio" role="group" aria-label="Reproducción">
          <button type="button" data-act="listen" aria-pressed="false">${ICON.play}Escuchar</button>
          <button type="button" data-act="loop" aria-pressed="false" title="Repetir la secuencia hasta parar"><span aria-hidden="true">∞</span> Bucle</button>
          <select data-speed aria-label="Velocidad de reproducción" title="Velocidad de reproducción">
            ${speeds.map(v=>`<option value="${v}"${v===speed?' selected':''}>${String(v).replace('.',',')}×</option>`).join('')}
          </select>
          <button type="button" data-act="base" aria-label="Escuchar el acorde de ${r.base}">${ICON.sound}<span>Acorde</span> ${r.base}</button>
        </div>
        <div class="wk-options" role="group" aria-label="Opciones de práctica">
          <button type="button" data-act="free" aria-pressed="false">Ensayo libre</button>
          <button type="button" data-act="hint" title="Señalar la próxima nota">${hint}Guía</button>
          ${neckButton}${handButton}
        </div>
      </div>
      <ol class="wk-path" data-length="${r.path.length}" aria-label="Escuchá cada paso de la secuencia">${steps}</ol>
      ${r.degrees?`<p class="wk-extra">Los grados se miden desde ${r.base}.</p>`:''}
      <div class="wk-response">
        <div class="wk-status" role="status" aria-live="polite" aria-atomic="true"><b class="wk-meter"></b><span class="wk-feedback"></span></div>
        <div class="wk-buttons">
          <button type="button" data-act="reset" title="Reiniciar ronda" aria-label="Reiniciar ronda">${repeatIcon}<span>Reiniciar</span></button>
          <button type="button" data-act="next">${last?'Otra variante':'Siguiente ronda'}${ICON.next}</button>
        </div>
      </div>
      ${neck(r)}
      <div class="wk-key">
        <span><i></i>${r.degrees?'Raíz del arpegio':'Tónica'}</span>
        ${r.points.some(p=>p.color)?`<span><i></i>${r.degrees?'Extensión':'Nota característica'}</span>`:''}
        <div role="group" aria-label="Etiquetas del diapasón">
          <button type="button" data-label="notes">Notas</button><button type="button" data-label="degrees">Grados</button><button type="button" data-label="hidden">Ocultar</button>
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
    practice=get('[data-act="free"]');
    get('[data-speed]').onchange=e=>{
      speed=Number(e.target.value);
      store.set('taller.speed',speed);
      if(playing) sound(Math.max(audition,0));
    };
    spatial=attachNeck({button:get('[data-neck3d]'),flat:get('.wk-neck'),scope:'guided',points:r.points,onPick(i){
      if(playingChord)audio.pluck(r.grip[i].midi);
      else select(i);
    }});
    hand=bindHand(get('[data-hand]'),r.path.map(handStep),{neck:()=>spatial});
    update();
  }

  function handle(e) {
    const b=e.target.closest('button');
    if(!b || !root.contains(b) || b.disabled) return;
    if(b.dataset.neck3d!=null) return;
    if(b.dataset.point!=null) return select(Number(b.dataset.point));
    if(b.dataset.step!=null) return preview(Number(b.dataset.step));
    if(b.dataset.label) { labels=b.dataset.label; update(); return; }
    switch(b.dataset.act) {
      case 'listen': playing?stop():sound(); break;
      case 'loop':
        looping=!looping;
        b.setAttribute('aria-pressed',String(looping));
        if(!looping && playing) stop();
        break;
      case 'base':
        stop();
        track(...audio.playChord(current().backing));
        if(get('[data-hand]').getAttribute('aria-pressed')==='true'){
          playingChord=true;
          update();
          // La forma acompaña al rasgueo sin cambiar el paso de la ronda.
          schedule(()=>{ playingChord=false; update(); },1900);
        }
        break;
      case 'hint':
        guided=!guided;
        if(guided) picked=null;
        update();
        break;
      case 'free': stop(); free=!free; update(); break;
      case 'reset':
        stop(); cursor=0; done=false; update();
        transport.focus({preventScroll:true});
        break;
      case 'next':
        stop();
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
  const onVisibility=()=>{ if(document.hidden) stop(); };
  globalThis.document?.addEventListener('visibilitychange',onVisibility);
  globalThis.window?.addEventListener('pagehide',stop);
  const dispose = ()=>{
    stop();
    spatial?.destroy();
    hand?.destroy();
    el.removeEventListener('click',handle);
    globalThis.document?.removeEventListener('visibilitychange',onVisibility);
    globalThis.window?.removeEventListener('pagehide',stop);
    root.remove();
  };
  dispose.pause = stop;
  return dispose;
}
