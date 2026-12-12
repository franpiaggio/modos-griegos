// Una sola proyección para explorar, resolver la práctica y escuchar tablaturas.
// Los puntos son los mismos que en 2D. Solo se crea el lienzo al elegir 3D.
import { geometry, drawNeck, fret, clamp } from './diapason.js';
import { store, toast } from './ui.js';

const icon = d => '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>';
export const cube = icon('M12 2 21 7v10l-9 5-9-5V7ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5');
const mirror = icon('M12 3v18M3 18l5-11v11zM21 18 16 7v11Z');
const reset = icon('M3 5v5h5M3.8 9a8.5 8.5 0 1 1 .6 7');
const orbit = icon('M18 5h-5v5M13.5 5.4C18.7 5.8 22 8 22 11s-4.4 5.5-10 5.5S2 14 2 11c0-2.7 3-4.8 7-5.4M12 13v7');
export const neckButton = '<button class="neck-toggle" type="button" data-neck3d aria-label="Diapasón 3D" aria-pressed="false" title="Ver en 3D">'+cube+'3D</button>';

const defaults = {angle:.54,turn:-.18};
const frets = Array.from({length:25},(_,i)=>i);
const miniX = f => 100*(fret(f)+24)/(fret(24)+24);
const normalize = points => points.map((p,i)=>({ ...p, f:Number(p.f), s:Number(p.s), index:i }))
  .filter(p=>Number.isInteger(p.f) && p.f>=0 && Number.isInteger(p.s) && p.s>=1 && p.s<=6);

// Mostrar completa la posición. En las tablaturas largas la ventana se desplaza
// al salir la nota del área visible y permanece quieta durante el resto del pasaje.
export function windowFor(points, active, current, limit=8) {
  const all=points.map(p=>p.f);
  if (!all.length) return {low:0, high:4};
  const first=Math.min(...all), last=Math.max(...all), cap=Math.max(24,last);
  const count=clamp(last-first+1,4,limit);
  const bound = start => {
    const low=clamp(start,0,cap-count+1);
    return {low,high:low+count-1};
  };
  if(last-first<count) return bound(first-Math.floor((count-(last-first+1))/2));
  const playing=points.filter(p=>active.includes(p.index)).map(p=>p.f);
  if(current && current.high-current.low+1===count && current.low<=last && current.high>=first &&
     playing.every(f=>f>=current.low&&f<=current.high)) return current;
  if(!playing.length)return bound(first);
  const min=Math.min(...playing),max=Math.max(...playing);
  if(max-min+1>count) return {low:min,high:max};
  return bound(clamp(Math.floor((min+max-count+1)/2),first,last-count+1));
}

export function createScene({host,after,points=[],onPick,onFret,compact=false}) {
  const root=document.createElement('div');
  root.className='neck-scene'+(compact?' neck-compact':'');
  root.innerHTML=`<div class="nd-surface" role="group" aria-label="Diapasón 3D. Arrastrá para girar.">
    <canvas aria-hidden="true"></canvas><div class="nd-points"></div>
  </div>
  <div class="nd-row">
    <div class="nd-map" aria-hidden="true">
      <div class="nd-position"></div>
      <svg width="100%" height="100%" aria-hidden="true">
        ${[1,2,3,4,5,6].map(s=>`<line x1="0%" x2="100%" y1="${s*100/7}%" y2="${s*100/7}%"/>`).join('')}
        ${frets.map(f=>`<line x1="${miniX(f)}%" x2="${miniX(f)}%" y1="0" y2="100%" stroke-width="${f===0?3:1}"/>`).join('')}
        ${[3,5,7,9,12,15,17,19,21,24].map(f=>(f%12===0?[33,67]:[50]).map(y=>`<circle cx="${(miniX(f-1)+miniX(f))/2}%" cy="${y}%" r="1.6"/>`).join('')).join('')}
      </svg><div class="nd-lights"></div>
    </div>
    <div class="nd-controls">
      <button type="button" data-view3="angle" title="Vista frontal" aria-label="Vista frontal" aria-pressed="false">${orbit}<span>Frente</span></button>
      <button type="button" data-view3="left" title="Guitarra para zurdos" aria-label="Guitarra para zurdos">${mirror}<span>Zurdo</span></button>
      <button type="button" data-view3="reset" title="Restablecer ángulo" aria-label="Restablecer ángulo">${reset}</button>
    </div>
  </div>`;
  if (after) after.after(root); else host.append(root);
  const get=s=>root.querySelector(s);
  const plane=get('.nd-surface'), layer=get('.nd-points'), canvas=get('canvas');
  const map=get('.nd-map'), zone=get('.nd-position'), lights=get('.nd-lights');
  const angleButton=get('[data-view3="angle"]'), leftButton=get('[data-view3="left"]');
  const ctx=canvas.getContext('2d',{alpha:false});
  if (!ctx) { root.remove(); throw Error('Canvas no disponible'); }
  let view={...defaults}, left=!!store.get('neck.left',false), current=null, down, mapFinger, suppress=false;
  let state={points,active:[],hit:[],guide:[],miss:[]};
  let plotted=normalize(points), markers=[], disposed=false, frame=0, lastKey='', lastMarks='', viewRange=null;
  function request() {
    if (!disposed && !frame) frame=requestAnimationFrame(()=>{frame=0; render();});
  }
  function rotate(angle,turn) {
    view.angle=clamp(angle,0,.81);
    view.turn=clamp(turn,-.50,.50);
    request();
  }
  function resetView() { rotate(defaults.angle,defaults.turn); }
  function paint() {
    map.classList.toggle('can-move',!!onFret || !!wide());
    const visible=plotted.filter(p=>p.f>=current.low && p.f<=current.high);
    const ids=visible.map(p=>p.index+'-'+p.s+'-'+p.f).join(',');
    if(lastMarks!==ids) {
      lastMarks=ids;
      markers=visible.map(({index})=>{
        const button=document.createElement('button');
        button.setAttribute('type','button');
        button.dataset.spot=String(index);
        button.onclick=e=>{
          if (e.detail && suppress) return;
          onPick?.(index);
        };
        const tag=document.createElement('span');
        button.append(tag);
        return {button,tag};
      });
      layer.replaceChildren(...markers.map(m=>m.button));
    }
    visible.forEach((p,k)=>{
      const {button,tag}=markers[k];
      const [x,y]=viewRange.point(p.s,p.f), on=state.active.includes(p.index), guide=state.guide.includes(p.index);
      const [nx,ny]=viewRange.point(p.s===6?5:p.s+1,p.f);
      const size=Math.hypot(nx-x,ny-y);
      const dia=clamp(Math.min(size*.86,viewRange.sx*(fret(p.f)-fret(p.f-1))*.81),15,compact?25:34);
      const label=String(p.label || p.name || '');
      const classes=['nd-spot',p.role||'normal',on?'sounding':'',state.hit.includes(p.index)?'played':'',
         guide?'guided':'',state.miss.includes(p.index)?'miss':'',p.shape==='sq'?'square':''];
      button.className=classes.join(' ');
      button.style.left=x+'px';button.style.top=y+'px';
      button.style.setProperty('--d',dia+'px');
      button.style.setProperty('--tap',clamp(size*.98,dia,42)+'px');
      button.style.setProperty('--fs',clamp(dia*(label.length>3 ? .32 : label.length>2 ? .405 : .49),9,14)+'px');
      const desc=(p.name||label)+' · '+p.s+'.ª cuerda · '+(p.f?'traste '+p.f:'al aire');
      button.setAttribute('aria-label',desc);
      button.title=desc;
      tag.textContent=label;
    });
    const start=miniX(current.low-1),end=miniX(current.high);
    zone.style.left=start+'%';zone.style.width=(end-start)+'%';
    map.classList.toggle('is-left',left);
    leftButton.setAttribute('aria-pressed',String(left));
    angleButton.setAttribute('aria-pressed',String(view.angle===0 && view.turn===0));
    const glow=plotted.filter(p=>state.active.includes(p.index)||state.guide.includes(p.index));
    lights.innerHTML=glow.map(p=>`<i style="left:${(miniX(p.f-1)+miniX(p.f))/2}%;top:${p.s*100/7}%"></i>`).join('');
  }
  function render() {
    const width=plane.clientWidth, height=plane.clientHeight;
    if(disposed || !width || !height) return;
    const light=document.documentElement.dataset.theme==='light';
    const ratio=Math.min(2.5,window.devicePixelRatio||1);
    const n=windowFor(plotted,state.active.length ? state.active : state.guide,current,width<520?6:8);
    current=n;
    const key=[width,height,ratio,n.low,n.high,view.angle,view.turn,left,light].join('|');
    if(key!==lastKey){
      lastKey=key;
      const w=Math.round(width*ratio), h=Math.round(height*ratio);
      if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
      ctx.setTransform(ratio,0,0,ratio,0,0);
      viewRange=geometry({width,height,...n,...view,left});
      drawNeck(ctx,viewRange,light);
    }
    paint();
  }
  function set(change) {
    if(change.points && change.points!==state.points) {
      const next=normalize(change.points);
      if(next.length!==plotted.length || next.some((p,i)=>p.f!==plotted[i].f || p.s!==plotted[i].s)) {
        current=null;
        state.active=[];state.hit=[];state.guide=[];state.miss=[];
      }
      plotted=next;
    }
    Object.assign(state,change);
    request();
  }
  plane.onpointerdown=e=>{
    if(down || e.button!==0)return;
    suppress=false;
    down={id:e.pointerId,x:e.clientX,y:e.clientY,...view};
  };
  plane.onpointermove=e=>{
    if(!down || down.id!==e.pointerId)return;
    const dx=e.clientX-down.x,dy=e.clientY-down.y;
    if(!suppress && Math.hypot(dx,dy)<5)return;
    if(!suppress) {suppress=true;plane.setPointerCapture?.(e.pointerId);plane.classList.add('rotating');}
    rotate(down.angle+dy/165,down.turn+dx*(left?-1:1)/Math.max(266,plane.clientWidth*.65));
  };
  plane.onpointerup=plane.onpointercancel=plane.onlostpointercapture=e=>{
    if(down?.id===e.pointerId){down=null;plane.classList.remove('rotating');}
  };
  plane.onpointerleave=e=>{ if(!suppress && e.pointerType==='mouse')down=null; };
  plane.ondblclick=e=>{if(!e.target.closest('button'))resetView();};
  angleButton.onclick=()=>view.angle===0 && view.turn===0?resetView():rotate(0,0);
  leftButton.onclick=()=>{
    left=!left;
    store.set('neck.left',left);
    request();
  };
  get('[data-view3="reset"]').onclick=resetView;
  root.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    const dx=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
    const dy=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0;
    rotate(view.angle+.08*dy,view.turn+.06*dx*(left?-1:1));
  };
  const wide=()=>plotted.length && Math.max(...plotted.map(p=>p.f))-Math.min(...plotted.map(p=>p.f))>= (plane.clientWidth<520?6:8);
  const seek=e=>{
    const r=map.getBoundingClientRect();
    let x=(e.clientX-r.left)/r.width;
    if(left)x=1-x;
    const f=frets.find(n=>miniX(n)>=x*100)??24;
    if(onFret) onFret(f);
    else if(current && wide()){
      const span=current.high-current.low;
      const low=clamp(f-Math.floor(span*.5),0,24-span);
      current={low,high:low+span};
      state.active=[];
      request();
    }
  };
  map.onpointerdown=e=>{
    if(e.button!==0||(!onFret&&!wide()))return;
    mapFinger=e.pointerId;
    map.setPointerCapture?.(e.pointerId);
    seek(e);
  };
  map.onpointermove=e=>{if(mapFinger===e.pointerId)seek(e);};
  map.onpointerup=map.onpointercancel=map.onlostpointercapture=()=>{mapFinger=null;};
  const resize=typeof ResizeObserver==='function'?new ResizeObserver(request):null;
  resize?.observe(plane);
  const theme=new MutationObserver(request);
  theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  window.addEventListener('resize',request);
  function refresh(){
    left=!!store.get('neck.left',false);
    if(plane.clientWidth)render();else request();
  }
  refresh();
  return {set,refresh,destroy(){
    disposed=true;
    resize?.disconnect();theme.disconnect();
    window.removeEventListener('resize',request);
    if(frame)cancelAnimationFrame(frame);
    root.remove();
  }};
}

export function attachNeck({button,flat,scope,points,onPick,compact=false}){
  const key='diapason.'+scope;
  let scene=null;
  const data={points};
  function change(on){
    if(on && !scene){
      try {
        scene=createScene({after:flat,points:data.points,onPick,compact});
        scene.set(data);
      } catch (error) {
        console.error(error);
        toast('No se pudo activar la vista 3D.');
        on=false;
      }
    } else if(!on&&scene){scene.destroy();scene=null;}
    flat.hidden=on;
    button.setAttribute('aria-pressed',String(on));
    button.title=on?'Volver al diapasón plano':'Ver en 3D';
    store.set(key,on);
  }
  function toggle(){change(!scene);}
  button.addEventListener('click',toggle);
  if(store.get(key,false))change(true);
  return {
    set(update){
      if(update.points && data.points!==update.points) {
        data.active=[];data.hit=[];data.guide=[];data.miss=[];
      }
      Object.assign(data,update);
      scene?.set(update);
    },
    refresh(){scene?.refresh();},
    destroy(){
      button.removeEventListener('click',toggle);
      scene?.destroy();scene=null;flat.hidden=false;
    }
  };
}
