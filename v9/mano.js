import {store, prefs, onOrientation} from './ui.js';
import {PREF, noteName, OPEN_MIDI} from './theory.js';
import {fingerings, hasWrittenFingers} from './digitacion.js';

export const handPath=`<path d="M7.5 12V5.6a1.6 1.6 0 0 1 3.2 0V11 3.7a1.65 1.65 0 0 1 3.3 0v7.4-6a1.55 1.55 0 0 1 3.1 0v7.1-4.3a1.45 1.45 0 0 1 2.9 0v6.4c0 5-2.3 7.4-6.7 7.4-3.1 0-4.7-1.3-6.1-3.4L3.7 13c-1.1-1.8.9-3.4 2.3-2l1.5 1.6Z"/>`;
export const handButton = `<button type="button" class="hand-toggle" data-hand aria-label="Mostrar digitación de la mano" title="Ver digitación de la mano" aria-pressed="false"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${handPath}</svg><span>Mano</span></button>`;

// Ilustración vectorial original. Palma de la mano que pisa, con pulgar y
// cuatro dedos independientes. Es estable al tocar, solo cambian las marcas.
const outline='M93 266 C93 237 83 228 67 213 Q49 197 39 178 L25 153 C20 144 9 139 10 131 C11 122 22 121 31 126 Q44 132 54 148 C64 162 74 158 72 141 L66 108 Q63 95 63 84 L59 46 C58 35 63 28 72 28 C80 28 85 35 86 46 L92 86 Q95 102 98 113 C99 117 104 116 104 110 L103 72 L103 26 C103 15 109 9 117 9 Q131 9 132 26 L133 78 Q134 99 135 110 C136 115 140 114 141 109 L145 70 L149 39 C150 27 156 23 164 24 C174 25 178 34 176 46 L172 86 Q171 103 168 124 C167 131 171 133 174 126 L186 96 L194 74 C198 64 206 60 213 63 Q224 67 218 84 L208 120 Q206 130 200 149 L197 176 C196 205 181 221 177 242 L177 266 Z';
const fingers=[
  [73,47,'M53 20H93L102 114Q85 108 68 121Z'],
  [117.5,29,'M100 5H136L138 113Q120 106 100 114Z'],
  [162,43,'M145 15H185L170 125Q153 112 138 116Z'],
  [206,80,'M193 57H232L202 151Q189 136 172 135Z']
];
const names=['Al aire','Índice','Medio','Anular','Meñique'];
let serial=0;
function illustration(id){
  return `<svg class="finger-art" viewBox="0 0 233 267" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <clipPath id="${id}"><path d="${outline}"/></clipPath>
      <pattern id="${id}-ink" width="4.2" height="4.2" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><path d="M0 0v5" stroke="currentColor" stroke-width="1.25"/></pattern>
    </defs>
    <g class="palm">
      <path d="${outline}" fill="var(--hand-fill)"/>
      <g clip-path="url(#${id})">
        <path fill="url(#${id}-ink)" opacity=".52" d="M5 118C17 143 33 136 46 162Q69 207 121 225Q97 211 90 181C100 211 126 227 145 226C183 223 189 188 190 146L211 92L213 53L236 66L199 256L193 266H165L167 238Q130 246 99 232L106 266H79L0 165ZM76 25L82 84Q85 120 102 129L89 38ZM121 5L124 87Q128 114 139 128L137 6ZM169 20L161 103Q160 117 172 136L183 21Z"/>
        ${fingers.map(([, ,path],i)=>`<path data-pad="${i+1}" d="${path}"/>`).join('')}
      </g>
      <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
        <path d="${outline}" stroke-width="2.7"/>
        <g stroke-width="1.9" opacity=".83">
          <path d="M70 69q6-4 13-2M69 91q8-6 17-3m-15 3q7-2 14-1M109 52q7-3 16 0M110 77q9-4 17 0m-17 3q7-3 14 0M153 65q8-2 15 2M151 89q7-2 14 2m-13 1 11 2M193 100q7 0 12 5M187 118q7 0 13 5M31 153q3-6 9-7M46 176q7-9 13-10"/>
          <path d="M77 125q11-5 20 0m12-3q12-4 23-1m11 5q10-1 19 5m12 8 14 7M101 242q32 6 65 0"/>
          <path d="M70 158C93 149 121 170 130 213M80 164C107 135 145 161 165 180M102 135Q151 131 186 157M143 221Q166 210 180 184"/>
        </g>
        <path opacity=".55" stroke-width="1.35" d="M83 172q18-17 34-16m-19 12q21 15 25 43m36-20 10-7M104 249l35 4m-4-31q-8-27 4-51M53 176q0 6 7 15M74 117l12-4m26-5 15-2m20 5 13 4"/>
      </g>
      ${fingers.map(([x,y],i)=>`<g class="finger-tag" data-digit="${i+1}"><circle cx="${x}" cy="${y}" r="17"/><text x="${x}" y="${y+8}" text-anchor="middle">${i+1}</text></g>`).join('')}
    </g>
  </svg>`;
}
function digitAt(event,i) {
  const n=event.notes[i];
  const d=+(event.fingers?.[i]??n.d??n.finger);
  return d>=1&&d<=4?d:0;
}
// La digitación se calcula al abrir la vista y al cambiar la secuencia,
// nunca en cada fotograma. Cada renglón respeta sus indicaciones.
function suggest(events,options){
  const plan=[];
  const append=(seq,opts)=>{
    const prescribed=hasWrittenFingers(seq,opts);
    const digits=fingerings(seq,opts);
    for(const [i,ds] of digits.entries()) {
      const inferred=seq[i].notes?.some((n,j)=>n.f>0 && !digitAt(seq[i],j) && !(ds.length===1 && prescribed));
      plan.push({ds,inferred});
    }
  };
  if(!options.rows){append(events,options);return plan;}
  let k=0,heading='';
  options.rows.forEach(row=>{
    const seq=events.slice(k,k+row.length);
    k+=row.length;
    heading=row.heading || heading;
    append(seq,{...options,heading});
  });
  return plan;
}
export function bindHand(button,before,events=[],options={}){
  const id='fingering-'+(++serial);
  const panel=document.createElement('div');
  panel.className='finger-guide';
  panel.hidden=true;
  panel.setAttribute('id',id);
  before.before(panel);
  button.setAttribute('aria-controls',id);
  const flag='fingers.visible';
  let current=0, suggested=null, latest=-1, prevKey='', digits=[],pads=[],list,tag,caption;
  function paint(){
    if(panel.hidden)return;
    if(!list){
      panel.innerHTML=`<div class="finger-inner">${illustration(id+'-clip')}
        <div class="finger-copy"><span class="finger-kicker"></span><div class="finger-where"></div><div class="finger-caption"></div></div></div>`;
      digits=[...panel.querySelectorAll('[data-digit]')];
      pads=[...panel.querySelectorAll('[data-pad]')];
      list=panel.querySelector('.finger-where');tag=panel.querySelector('.finger-kicker');caption=panel.querySelector('.finger-caption');
    }
    const mirrored=!!store.get('neck.left',false);
    panel.classList.toggle('hand-right',mirrored);
    const object=typeof current==='object'&&current!=null;
    let index=object?events.indexOf(current):current;
    if(object && index<0 && current.notes?.length) {
      const p=current.notes[0];
      let distance=Infinity;
      events.forEach((item,k)=>{
        if(item.notes.length===1 && item.notes[0].s===p.s&&item.notes[0].f===p.f && Math.abs(latest-k)<distance){
          distance=Math.abs(latest-k);index=k;
        }
      });
    }
    const event=object?current:events[index];
    const notes=event?.notes||[];
    if(index>=0)latest=index;
    if(!suggested){
      suggested=suggest(events,options);
      options.onFingering?.(suggested);
    }
    const fingers=notes.map((p,j)=>p.f>0?(digitAt(event,j)||suggested[index]?.ds[j]||fingerings([event])[0]?.[j]||1):0);
    const inferred=object ? notes.some((p,j)=>p.f>0&&!digitAt(event,j)) : suggested[index]?.inferred;
    const key=JSON.stringify([notes.map(p=>[p.s,p.f,p.name]),fingers,mirrored,prefs.notation,inferred]);
    if(key===prevKey)return;
    prevKey=key;
    const isOpen=notes.length&&notes.every(n=>n.f===0);
    digits.forEach((el,i)=>{
      el.classList.toggle('on',fingers.includes(i+1));
      pads[i].classList.toggle('on',fingers.includes(i+1));
    });
    tag.textContent=inferred?'Digitación sugerida':mirrored?'Mano derecha':'Mano izquierda';
    list.classList.toggle('chord',notes.length>1);
    list.innerHTML=notes.map(({s,f},i)=>{
      const d=fingers[i];
      const action=f==null?'Apagada':!f?'Al aire':names[d];
      return `<div class="finger-line"><b>${f==null?'×':d}</b><strong>${action}</strong><span>${s}ª${f>0?' · '+f:''}</span></div>`;
    }).join('')||'<strong>Silencio</strong>';
    const n=notes[0];
    if(!n)caption.textContent=event?.rest?'Dejá pasar este paso.':'Elegí una nota.';
    else if(notes.length>1)caption.textContent='Cuerda · traste';
    else {
      const pitch=n.f==null?'':n.name||noteName(PREF[(OPEN_MIDI[n.s]+n.f)%12],prefs.notation);
      caption.textContent=n.f==null?`Cuerda ${n.s}`:isOpen?`${pitch} · ${n.s}ª cuerda al aire`:`${pitch} · ${n.s}ª cuerda · traste ${n.f}`;
    }
  }
  function visible(state){
    panel.hidden=!state;
    button.setAttribute('aria-pressed',String(state));
    const label=(state?'Ocultar':'Mostrar')+' digitación de la mano';
    button.setAttribute('aria-label',label);
    button.title=label;
    paint();
  }
  function toggle(){
    visible(panel.hidden);
    store.set(flag,!panel.hidden);
  }
  const stopOrientation=onOrientation(paint);
  button.addEventListener('click',toggle);
  visible(!!store.get(flag,new URLSearchParams(globalThis.location?.search||'').get('mano')==='1'));
  return {
    show(value){ current=value;paint(); },
    setEvents(value){events=value;current=0;suggested=null;latest=-1;prevKey='';paint();},
    destroy(){button.removeEventListener('click',toggle);stopOrientation();panel.remove();}
  };
}
