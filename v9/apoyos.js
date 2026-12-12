// Una digitación describe qué suena. El plan también conserva los contactos
// silenciosos y las posiciones de espera. Todo se calcula por frase, para
// que recorrer la tab en pausa produzca la misma postura que escucharla.
import {fret} from './diapason.js';

const id=x=>String(x?.id??x??'');
const single=notes=>notes?.length===1 ? notes[0] : null;
const slide=e=>e?.tech==='/' || e?.tech==='\\';
const starts=e=>e?.ann && !/^(simile|≈)$/i.test(e.ann) && !slide(e) && !['h','p'].includes(e.tech);
const span=120; // Separación máxima de apoyos simultáneos del modelo (mm).
const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];

// En los saltos sobre forma de Mi, la mano derecha recorre un acorde que
// sigue armado durante la ida y la vuelta. La extensión de la prima pide
// el meñique que estaba en la cuarta. La figura puede cruzar un renglón.
function chordShapes(steps) {
  for(let i=0;i<steps.length;){
    const first=single(steps[i].played);
    if(first?.s!==6 || first.d!==1){i++;continue;}
    const group=steps.slice(i,i+16);
    const third=group.find(t=>single(t.played)?.s===3)?.played[0];
    const f=first.f;
    if(!third || (third.f!==f && third.f!==f+1)){i++;continue;}
    const shape=[{s:6,f,d:1},{s:5,f:f+2,d:3},{s:4,f:f+2,d:4},
      {s:3,f:third.f,d:third.f===f?1:2},{s:2,f,d:1},{s:1,f,d:1}];
    for(const item of group){
      const n=single(item.played);
      if(!n || n.s===6 && n.f!==f)break;
      const extension=n.s===1 && n.f>f && n.d===4;
      if(!extension && !shape.some(p=>p.s===n.s&&p.f===n.f&&p.d===n.d))break;
      item.supports=shape.filter(p=>p.s!==n.s && !(extension&&p.d===4));
      // Incluso al extender el meñique, la cejilla no se acorta.
      if(extension)item.supports.push(shape[5]);
      item.chord=true;
      item.base=f;
      item.guide=shape;
    }
    i+=group.length;
  }
}
export function planHands(events,digits,options={}) {
  const exercise=id(options.exercise);
  const steps=events.map((event,k)=>{
    const played=(event.notes||[]).map(({s,f},i)=>({s,f,d:digits[k][i]})).filter(n=>n.f>0&&n.d);
    return {played,supports:[],guide:played,chord:played.length>1};
  });
  if(exercise==='acorde-mayor-menor'||exercise.includes('salto-de-cuerda-acordes'))chordShapes(steps);
  // En un cambio de acorde anticipar el espacio de un dedo vecino en
  // el mismo traste. El dedo común mantiene el sitio exacto de la yema.
  const pivots=new Map();
  for(const step of steps){
    if(!step.chord || step.base){pivots.clear();continue;}
    const keys=new Set();
    for(const n of step.played){
      const key=n.s+'-'+n.f+'-'+n.d;
      keys.add(key);
      if(!pivots.has(key))pivots.set(key,[]);
      const run=pivots.get(key);
      run.push(step);
      const count=a=>a.filter(p=>p.f===n.f&&p.d!==n.d&&Math.abs(p.s-n.s)<=2).length;
      const best=run[0].grip?.[n.d-1]||run[0].played;
      const grip=count(step.played)>count(best)?step.played:best;
      for(const s of grip===best?[step]:run){
        s.grip??=[];
        s.grip[n.d-1]=grip;
      }
    }
    for(const k of pivots.keys())if(!keys.has(k))pivots.delete(k);
  }
  const line=k=>!steps[k]?.chord && single(steps[k]?.played);
  const legato=exercise.includes('ligado');
  for(let i=0;i<steps.length;) {
    const first=line(i);
    if(!first){i++;continue;}
    // Una posición por grupo de dedos sobre una misma cuerda. Cambiar de
    // digitación, deslizar o estirar demasiado inicia otra posición.
    const guide=[];
    let end=i;
    for(;end<steps.length;end++){
      const p=line(end);
      if(!p||p.s!==first.s||end>i&&(starts(events[end])||slide(events[end])))break;
      if(guide.some(n=>n.d===p.d && n.f===p.f))continue;
      if(guide.some(n=>(n.f-p.f)*(n.d-p.d)<=0 || Math.abs(fret(n.f)-fret(p.f))>span))break;
      guide.push(p);
    }
    const base=Math.max(1,median(guide.map(n=>n.f-n.d+1)));
    for(let k=i;k<end;k++){
      const item=steps[k], n=line(k);
      item.base=base;
      item.guide=guide;
      const add=p=>{
        if(p.d>=n.d||p.f>=n.f||item.supports.some(q=>p.d===q.d))return;
        // No obligar a sostener dos extremos de una extensión larga.
        if(fret(n.f)-fret(p.f)>span)return;
        item.supports.push(p);
      };
      // Al ascender se descarga el dedo anterior sin levantarlo. Al bajar
      // se prepara la nota de destino antes de que salga el dedo superior.
      if(k>i){
        const before=steps[k-1];
        [before.played[0],...before.supports].forEach(add);
      }
      for(let j=k+1;j<end;j++){
        const p=line(j);
        if(p.f>line(j-1).f)break;
        add(p);
      }
    }
    i=end;
  }
  steps.forEach((step,i)=>{
    const n=line(i), prev=line(i-1);
    if(n&&prev && !starts(events[i])) {
      if(n.s===prev.s){
        if((slide(events[i])||legato) && n.d===prev.d && n.f!==prev.f)step.slide=n.d;
        else if(['p','h'].includes(events[i].tech)||legato) {
          if(n.f<prev.f && prev.d>n.d && fret(prev.f)-fret(n.f)<=span){
            step.pull=prev.d;
            // Si las tres notas exigen demasiada apertura, el índice llega
            // con la nota intermedia, una vez que el meñique quedó libre.
            const source=steps[i-1];
            if(!source.supports.some(p=>p.d===n.d)){
              source.supports=source.supports.filter(p=>p.f!==n.f && (p.d-n.d)*(p.f-n.f)>0);
              source.supports.push(n);
              source.guide=[prev,...source.supports];
              source.base=Math.max(1,n.f-n.d+1);
            }
          }
          if(n.f>prev.f && prev.d<n.d)step.hammer=n.d;
        }
      }else if(n.f===prev.f && n.d===prev.d && Math.abs(n.s-prev.s)===1){
        // En un barrido la presión pasa de una cuerda a la vecina.
        step.roll=n.d;
        const direction=Math.sign(n.s-prev.s);
        steps[i-1].rock??={d:n.d,amount:-direction};
        step.rock={d:n.d,amount:direction};
      }
    }else if(prev && events[i].tech==='p' && events[i].notes?.[0]?.f===0 && events[i].notes[0].s===prev.s){
      step.pull=prev.d;
    }
    if(!step.played.length){
      // Una cuerda al aire o un silencio libera las yemas sin enviar la
      // mano a la cejuela. No arrastrar apoyos hasta la próxima frase.
      const ref=steps[i-1]?.guide.length?steps[i-1]:steps[i+1];
      step.guide=ref?.guide||[];
      step.base=ref?.base;
    }
  });
  return steps;
}
