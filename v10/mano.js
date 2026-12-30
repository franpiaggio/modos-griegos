import {store, prefs} from './ui.js';
import {PREF, noteName, OPEN_MIDI} from './theory.js';
import {fingerings, hasWrittenFingers, scoreArpeggios} from './digitacion.js';

import {planHands} from './apoyos.js';

export const handPath=`<path d="M7.5 12V5.6a1.6 1.6 0 0 1 3.2 0V11 3.7a1.65 1.65 0 0 1 3.3 0v7.4-6a1.55 1.55 0 0 1 3.1 0v7.1-4.3a1.45 1.45 0 0 1 2.9 0v6.4c0 5-2.3 7.4-6.7 7.4-3.1 0-4.7-1.3-6.1-3.4L3.7 13c-1.1-1.8.9-3.4 2.3-2l1.5 1.6Z"/>`;
export const handButton = `<button type="button" class="hand-toggle" data-hand aria-label="Mostrar mano 3D" title="Ver la mano sobre las cuerdas" aria-pressed="false"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${handPath}</svg><span>Mano</span></button>`;

function digitAt(event,i) {
  const n=event.notes[i];
  const d=+(event.fingers?.[i]??n.d??n.finger);
  return d>=1&&d<=4?d:0;
}
// La digitación se calcula al abrir la vista y al cambiar la secuencia,
// nunca en cada fotograma. Cada renglón respeta sus indicaciones.
export function suggest(events,options={}){
  events=scoreArpeggios(events,options);
  const plan=[];
  const append=(seq,opts)=>{
    const prescribed=hasWrittenFingers(seq,opts);
    const digits=fingerings(seq,opts);
    for(const [i,ds] of digits.entries()) {
      const inferred=seq[i].notes?.some((n,j)=>n.f>0 && !digitAt(seq[i],j) && !(ds.length===1 && prescribed));
      plan.push({ds,inferred});
    }
  };
  // No cortar un ligado o una célula de seis porque continúe en otra línea.
  if(!options.rows || /velocidad-en-escalas|ligados-5-ascensos-y-descensos/.test(options.exercise)){
    append(events,options);
  }else{
    let k=0,heading='';
    options.rows.forEach(row=>{
      const seq=events.slice(k,k+row.length);
      k+=row.length;
      heading=row.heading || heading;
      append(seq,{...options,heading});
    });
  }
  const postures=planHands(events,plan.map(p=>p.ds),options);
  return plan.map((p,i)=>({...p,posture:postures[i]}));
}
export function bindHand(button,events=[],options={}){

  const flag='fingers.visible';
  let current=0, suggested=null, latest=-1,prevKey='',active=false;
  let preparing=false;
  // lead > 0 anticipa el movimiento sin adelantar la nota visible.
  // lead = 0 fija el contacto con el ataque. Sin lead se recorre a mano.
  function paint(value=current,lead){
    if(!active)return;
    const object=typeof value==='object'&&value!=null;
    let index=object?events.indexOf(value):value;
    if(object && index<0 && value.notes?.length===1) {
      const p=value.notes[0];
      let distance=Infinity;
      events.forEach((item,k)=>{
        if(item.notes.length===1 && item.notes[0].s===p.s&&item.notes[0].f===p.f && Math.abs(latest-k)<distance){
          distance=Math.abs(latest-k);index=k;
        }
      });
    }
    const event=object?value:events[index];
    const notes=event?.notes||[];
    if(index>=0&&!(lead>0))latest=index;
    if(!suggested){
      suggested=suggest(events,options);
      options.onFingering?.(suggested);
    }
    const fingers=notes.map((p,j)=>p.f>0?(digitAt(event,j)||suggested[index]?.ds[j]||fingerings([event])[0]?.[j]||1):0);
    const inferred=object ? notes.some((p,j)=>p.f>0&&!digitAt(event,j)) : suggested[index]?.inferred;
    // En el explorador las intersecciones del mapa no son una frase.
    const plan=object?undefined:suggested[index]?.posture;
    const key=JSON.stringify([index,!!plan,notes.map(p=>[p.s,p.f,p.name]),fingers,prefs.notation,inferred]);
    if(key===prevKey && !preparing)return;
    const neck=options.neck?.();
    if(!neck)return;
    const positions=notes.map((p,i)=>({...p,d:fingers[i],name:p.name||(p.f==null?'':noteName(PREF[(OPEN_MIDI[p.s]+p.f)%12],prefs.notation))}));
    const ok=neck.hand({notes:positions,plan,chordName:event?.chordName,inferred:!!inferred,rest:event?.rest},exit,lead);
    if(ok===false){exit();return;}
    preparing=lead>0;
    if(!preparing)prevKey=key;
  }
  function visible(state){
    active=state;preparing=false;prevKey='';
    button.setAttribute('aria-pressed',String(active));
    const label=(state?'Ocultar':'Mostrar')+' mano 3D';
    button.setAttribute('aria-label',label);
    button.title=label;
    if(state){
      options.reveal?.();
      paint();
    }else options.neck?.()?.hand(null);
  }
  function exit(){
    visible(false);
    store.set(flag,false);
  }
  function toggle(){
    visible(!active);
    store.set(flag,active);
  }
  button.addEventListener('click',toggle);
  visible(!!store.get(flag,new URLSearchParams(globalThis.location?.search||'').get('mano')==='1'));
  return {
    show(value,attack=false){current=value;paint(value,attack?0:undefined);},
    prepare(index,ms){if(active&&ms>0&&events[index])paint(index,ms);},
    cancel(){if(preparing)paint(current,0);},
    setEvents(value){events=value;current=0;suggested=null;latest=-1;prevKey='';paint();},
    destroy(){button.removeEventListener('click',toggle);}
  };
}
