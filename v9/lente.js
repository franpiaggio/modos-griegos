// Capas del instrumento. La mano y la ventana de la guitarra completa usan
// el cursor musical del reproductor. No tienen reloj de reproducción propio.
import {placement,blendPose} from './postura.js';
import {drawHand} from './volumen.js';
import {drawPanorama} from './panorama.js';
import {esc,store} from './ui.js';
import {clamp} from './diapason.js';
const finger=['Al aire','Índice','Medio','Anular','Meñique'];
const url=new URLSearchParams(globalThis.location?.search||'');
export const lenses=`<button type="button" data-view3="panorama" title="Ver la guitarra completa" aria-label="Guitarra completa" aria-pressed="false">
<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m14 8 5-5 2 2-5 5M8 9c-3-1-5 1-5 3s3 2 3 5 4 5 6 2c1-2 0-3 2-4 3-1 4-3 2-5l-2-2c-2-2-3-1-4 0s-1 1-2 1ZM18 3l2-2 3 3-2 2"/><circle cx="10.5" cy="12" r="1.7"/></svg><span>Guitarra</span></button>
<select class="nd-camera" aria-label="Vista de la guitarra" hidden>
  <option value="tab">Como la tab</option><option value="frente">De frente</option><option value="angulo">En ángulo</option><option value="plano">Sin inclinación</option><option value="rayos">Rayos X</option>
</select>`;
const cameras={tab:[.37,-.14,false],frente:[.36,-.17,true],angulo:[.62,.29,true],plano:[0,0,false],rayos:[.32,.16,true]};
function caption(e){
  if(e.rest || !e.notes.length)return 'Silencio';
  if(e.chordName){
    const index=e.notes.filter(n=>n.d===1);
    const bar=index.length>1?' · Cejilla en el traste '+index[0].f:'';
    return 'Acorde de '+esc(e.chordName)+bar;
  }
  const single=e.notes.length===1;
  const names=e.notes.map(({s,f,d,name})=>{
    if(f==null)return 'Apagada · '+s+'ª';
    const label=f===0?'Al aire':single?finger[d]:s+'ª';
    const note=single?' · '+esc(name)+' · '+s+'ª':'';
    return (d?'<b>'+d+'</b> ':'')+label+note+(f>0?' · '+(single?'traste ':'')+f:'');
  });
  const held=e.plan?.supports||[];
  const bar=e.plan?.base&&e.plan.chord&&e.plan.guide.filter(p=>p.d===1).length>=2;
  const resting=[...new Set(held.map(p=>p.d))].filter(d=>!e.notes.some(n=>n.d===d)).sort();
  const info=bar?'Cejilla '+e.plan.base:resting.length?'Apoyo '+resting.join(' · '):'';
  const label=info?'<span class="nd-resting">'+info+'</span>':'';
  return names.join('  /  ')+label+(e.inferred?' <small title="Digitación sugerida">Sugerida</small>':'');
}
export function createLens(root,{request,goTo,reset}){
  const get=s=>root.querySelector(s);
  const mesh=get('.nd-hand'),guitar=get('.nd-guitar'),readout=get('.nd-caption');
  const selector=get('.nd-camera'),pan=get('[data-view3="panorama"]');
  const camera=url.get('vista')||store.get('mano.vista','frente');
  selector.value=Object.hasOwn(cameras,camera)?camera:'frente';
  let overview=false,event=null,from=null,to=null,last=null,t0=0,duration=0,art=null,lastArt='',dirty=true;
  let target=null,deadline;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function toggle(value){
    overview=value;
    pan.setAttribute('aria-pressed',String(value));
    pan.title=value?'Ocultar guitarra completa':'Ver la guitarra completa';
    guitar.hidden=!value;
    lastArt='';
    request();
  }
  pan.onclick=()=>toggle(!overview);
  guitar.onclick=e=>{
    if(!art)return;
    const r=guitar.getBoundingClientRect(),f=art.pick(e.clientX-r.left,e.clientY-r.top);
    if(f!==null)goTo(f);
  };
  selector.onchange=()=>{
    store.set('mano.vista',selector.value);
    reset();
  };
  function hand(value,lead) {
    if(lead>0 && (!event||reduce))return true;
    target=value;
    deadline=lead==null ? null : performance.now()+lead;
    dirty=true;
    request();
    if(lead>0)return true;
    const first=!!value!==!!event;
    event=value;
    root.classList.toggle('with-hand',!!value);
    mesh.hidden=selector.hidden=readout.hidden=!value;
    get('[data-view3="angle"]').hidden=!!value;
    if(value)readout.innerHTML=caption(value);
    if(first){last=to=from=null;duration=0;reset();}
    return true;
  }
  function draw({geometry:g,active,light,ratio,moved,manual}) {
    const {w,h,low,high,left}=g;
    const pressed=event?.notes.filter(n=>n.f!==null)??active;
    const cropped=manual&&pressed.length&&!pressed.some(n=>n.f>=low&&n.f<=high);
    if(overview && guitar.clientWidth && guitar.clientHeight){
      const width=guitar.clientWidth,height=guitar.clientHeight;
      const key=[width,height,ratio,left,g.front,low,high,light,...pressed.map(p=>p.s+'-'+p.f)].join('|');
      if(lastArt!==key){
        lastArt=key;
        const ctx=guitar.getContext('2d');
        const W=Math.round(width*ratio),H=Math.round(height*ratio);
        if(guitar.width!==W ||guitar.height!==H){guitar.width=W;guitar.height=H;}
        ctx.setTransform(ratio,0,0,ratio,0,0);
        art=drawPanorama(ctx,{width,height,low,high,left,front:g.front,active:pressed,light});
      }
    }
    if(!event)return;
    mesh.hidden=Boolean(cropped);
    if(cropped)return;
    const now=performance.now();
    const changing=dirty;
    if(changing){
      dirty=false;
      from=last;
      to=placement(target.notes,low,target.plan);
      if(!to.down.some(Boolean)&&from&&!target.plan?.guide.length) {
        to.root=from.root;
        to.keys=from.keys.map(([x,y,z])=>[x,y,Math.max(6.6,z)]);
      }
      const travel=from?Math.abs(to.root[0]-from.root[0]):0;
      duration=!from||reduce||travel>135 ? 0 : deadline==null ?
        118+Math.min(80,travel*.75) : Math.max(0,deadline-now);
      t0=now;
    }
    if(!changing&&!moved&&!duration)return;
    const delta=duration?clamp((now-t0+7)/duration,0,1):1;
    if(delta<1){
      last=blendPose(from,to,delta);
      // La nota resaltada y el contador pertenecen al reloj del audio.
      if(target!==event)last={...last,hot:from.hot,pressure:from.pressure};
      request();
    }else{
      last=target!==event&&from?{...to,hot:from.hot,pressure:from.pressure}:to;
      duration=0;
    }
    const scale=Math.min(Math.max(1.15,ratio),1.84,Math.sqrt(510000/(w*h)));
    const W=Math.round(w*scale),H=Math.round(h*scale);
    if(mesh.width!==W||mesh.height!==H){mesh.width=W;mesh.height=H;}
    drawHand(mesh.getContext('2d'),g,last,scale,light,selector.value==='rayos');
  }
  if(url.get('guitarra')==='1')toggle(true);
  return {hand,draw, get event(){return event;},get camera(){
    const [angle,turn,front]=cameras[selector.value]||cameras.frente;
    return {angle,turn,front,rays:selector.value==='rayos'};
  }};
}
