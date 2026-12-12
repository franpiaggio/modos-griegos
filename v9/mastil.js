// Una sola proyección para explorar, resolver la práctica y escuchar tablaturas.
// Los puntos son los mismos que en 2D. Solo se crea el lienzo al elegir 3D.
import { createLens,lenses } from './lente.js';
import { geometry, handGeometry, drawNeck, fret, clamp } from './diapason.js';
import { prefs, store, toast, onOrientation, setOrientation } from './ui.js';
import { noteName, PREF, OPEN_PC } from './theory.js';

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

export function createScene({host,after,points=[],onPick,onFret,compact=false,glide=false}) {
  const root=document.createElement('div');
  root.className='neck-scene'+(compact?' neck-compact':'');
  root.innerHTML=`<canvas class="nd-guitar" aria-label="Guitarra completa. Elegí una zona del mástil." hidden></canvas>
  <div class="nd-surface" role="group">
    <canvas aria-hidden="true"></canvas>
    <canvas class="nd-hand" aria-hidden="true" hidden></canvas>
    <div class="nd-strings" aria-hidden="true">${[1,2,3,4,5,6].map(s=>`<span><b>${s}</b><i></i></span>`).join('')}</div>
    <div class="nd-points"></div>
  </div>
  <div class="nd-row">
    <div class="nd-caption" hidden></div>
    <div class="nd-map" aria-hidden="true">
      <div class="nd-position"></div>
      <svg width="100%" height="100%" aria-hidden="true">
        ${[1,2,3,4,5,6].map(s=>`<line x1="0%" x2="100%" y1="${s*100/7}%" y2="${s*100/7}%"/>`).join('')}
        ${frets.map(f=>`<line x1="${miniX(f)}%" x2="${miniX(f)}%" y1="0" y2="100%" stroke-width="${f===0?3:1}"/>`).join('')}
        ${[3,5,7,9,12,15,17,19,21,24].map(f=>(f%12===0?[33,67]:[50]).map(y=>`<circle cx="${(miniX(f-1)+miniX(f))/2}%" cy="${y}%" r="1.6"/>`).join('')).join('')}
      </svg><div class="nd-lights"></div>
      <div class="nd-ruler" aria-hidden="true">${[0,3,5,7,9,12,15,17,19,21,24].map(f=>`<span style="left:${(miniX(f-1)+miniX(f))/2}%">${f}</span>`).join('')}</div>
    </div>
    <div class="nd-controls">
      ${lenses}
      <button type="button" data-view3="angle" title="Vista frontal" aria-label="Vista frontal" aria-pressed="false">${orbit}<span>Frente</span></button>
      <button type="button" data-view3="left" title="Guitarra para zurdos" aria-label="Guitarra para zurdos">${mirror}<span>Zurdo</span></button>
      <button type="button" data-view3="reset" title="Restablecer ángulo" aria-label="Restablecer ángulo">${reset}</button>
    </div>
  </div>`;
  if (after) after.after(root); else host.append(root);
  const get=s=>root.querySelector(s);
  const plane=get('.nd-surface'), layer=get('.nd-points'), canvas=get('.nd-surface canvas');
  const strings=root.querySelectorAll('.nd-strings span');
  let notation=null;
  const map=get('.nd-map'), zone=get('.nd-position'), lights=get('.nd-lights');
  const angleButton=get('[data-view3="angle"]'), leftButton=get('[data-view3="left"]');
  const hint=glide ? 'Tocá o deslizá sobre las notas. Arrastrá el fondo para girar.' : 'Arrastrá para girar.';
  plane.setAttribute('aria-label','Diapasón 3D. '+hint+' Flechas para recorrer las notas. Mayús y flechas para girar.');
  plane.title=hint+(glide ? ' Usá las teclas del 1 al 6 para tocar cada cuerda.' : '');
  const ctx=canvas.getContext('2d',{alpha:false});
  if (!ctx) { root.remove(); throw Error('Canvas no disponible'); }
  let view={...defaults}, left=!!store.get('neck.left',false), current=null, down, mapFinger, suppress=false;
  let cursor=null, manual=false;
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
  function resetView() {
    const before=lens.event?lens.camera:defaults;
    view={...before};
    request();
  }
  // Desde la silueta se elige un traste de la escala o el paso del ejercicio
  // más cercano. El cursor, el sonido y la mano siempre avanzan juntos.
  function goTo(f) {
    if(onFret){onFret(f);return;}
    const prev=plotted[state.active[0]??state.guide[0]??0];
    const score=p=>Math.abs(p.f-f)*10+Math.abs(p.s-(prev?.s||6));
    const best=plotted.reduce((a,p)=>!a||score(p)<score(a)?p:a,null);
    if(best)onPick?.(best.index);
  }
  const lens=createLens(root,{request,goTo,reset:resetView});
  function pointCursor(index, focus=false) {
    const target=markers.find(m=>m.p.index===index);
    if(!target)return;
    if(cursor!==index || target.button.tabIndex!==0) {
      cursor=index;
      for(const m of markers)m.button.tabIndex=m===target ? 0 : -1;
    }
    if(focus && document.activeElement!==target.button)target.button.focus({preventScroll:true});
  }
  function paint() {
    const visible=plotted.filter(p=>p.f>=current.low && p.f<=current.high);
    // Los botones se conservan al cambiar de posición para no perder el foco.
    const ids=visible.map(p=>p.index).join(',');
    if(lastMarks!==ids) {
      lastMarks=ids;
      markers=visible.map(({index})=>{
        const button=document.createElement('button');
        button.setAttribute('type','button');
        button.tabIndex=-1;
        button.dataset.spot=String(index);
        button.onfocus=()=>pointCursor(index);
        button.onclick=e=>{
          if(e.detail && suppress)return;
          pointCursor(index);
          onPick?.(index);
        };
        const tag=document.createElement('span');
        button.append(tag);
        return {button,tag};
      });
      layer.replaceChildren(...markers.map(m=>m.button));
    }
    visible.forEach((p,k)=>{
      const item=markers[k], {button,tag}=item;
      const on=state.active.includes(p.index), guide=state.guide.includes(p.index);
      const contact=lens.event?.notes.find(n=>n.s===p.s&&n.f===p.f);
      const plan=lens.event?.plan;
      const resting=plan?.supports.find(n=>n.s===p.s&&n.f===p.f&&
        !plan.played.some(q=>q.d===n.d)&&!plan.supports.some(q=>q.d===n.d&&q.s>n.s));
      const text=contact?String(contact.d||0):resting?String(resting.d):String(p.label||p.name||'');
      if(tag.textContent!==text)tag.textContent=text;
      const classes=['nd-spot',contact?'touching':resting?'resting':'',p.role||'normal',on?'sounding':'',state.hit.includes(p.index)?'played':'',
         guide?'guided':'',state.miss.includes(p.index)?'miss':'',p.shape==='sq'?'square':''].join(' ');
      const style=classes+(item.size<18?' tight':'');
      if(button.className!==style)button.className=style;
      // Tocar una nota no recalcula las dimensiones de todo el instrumento.
      if(item.p===p && item.layout===viewRange)return;
      const [x,y]=viewRange.point(p.s,p.f);
      const [nx,ny]=viewRange.point(p.s===6?5:p.s+1,p.f);
      const size=Math.hypot(nx-x,ny-y);
      const cell=viewRange.sx*(fret(p.f)-fret(p.f-1));
      Object.assign(item,{p,x,y,size,cell,layout:viewRange});
      const dia=lens.event?clamp(Math.min(size-3,cell*.76),10,compact?21:26):
        clamp(Math.min(size*.86,cell*.81),15,compact?25:34);
      const label=String(p.label || p.name || '');
      button.style.left=x+'px';button.style.top=y+'px';
      button.style.setProperty('--d',dia+'px');
      button.style.setProperty('--tap',clamp(size*.98,dia,42)+'px');
      button.classList.toggle('tight',size<18);
      button.style.setProperty('--tap-x',clamp(cell*.89,dia,glide?54:42)+'px');
      button.style.setProperty('--fs',clamp(dia*(label.length>3 ? .32 : label.length>2 ? .405 : .49),9,14)+'px');
      const desc=(p.name||label)+' · '+p.s+'.ª cuerda · '+(p.f?'traste '+p.f:'al aire');
      button.setAttribute('aria-label',desc);
      button.title=desc;

    });
    if(visible.length)pointCursor(visible.find(p=>p.index===cursor)?.index ??
      visible.find(p=>state.guide.includes(p.index))?.index ??
      visible.find(p=>p.role!=='quiet')?.index ?? visible[0].index);
    const glow=plotted.filter(p=>state.active.includes(p.index)||state.guide.includes(p.index)||
      lens.event?.notes.some(n=>n.s===p.s&&n.f===p.f));
    if(notation!==prefs.notation){
      notation=prefs.notation;
      strings.forEach((tag,i)=>tag.querySelector('i').textContent=noteName(PREF[OPEN_PC[i+1]],notation));
    }
    strings.forEach((tag,i)=>{
      const [x,y]=viewRange.stringLabel(i+1);
      tag.style.left=x+'px';tag.style.top=clamp(y,11,viewRange.h-11)+'px';
      tag.classList.toggle('on',glow.some(p=>p.s===i+1));
    });
    const start=miniX(current.low-1),end=miniX(current.high);
    zone.style.left=start+'%';zone.style.width=(end-start)+'%';
    map.classList.toggle('is-left',!!left!==!!view.front);
    const movable=!!onFret||wide();
    map.classList.toggle('can-move',movable);
    if(movable)map.tabIndex=0;else map.removeAttribute('tabindex');
    map.setAttribute('aria-hidden',String(!movable));
    if(movable){
      map.setAttribute('role','slider');
      map.title='Arrastrá para cambiar de traste';
      map.setAttribute('aria-label','Trastes visibles');
      const {min,max}=limits();
      map.setAttribute('aria-valuemin',min);
      map.setAttribute('aria-valuemax',max);
      map.setAttribute('aria-valuenow',current.low);
      map.setAttribute('aria-valuetext','Trastes '+current.low+' a '+current.high);
    } else {
      map.removeAttribute('role');
      map.removeAttribute('title');
    }
    leftButton.setAttribute('aria-pressed',String(left));
    angleButton.setAttribute('aria-pressed',String(view.angle===0 && view.turn===0));
    lights.innerHTML=glow.map(p=>`<i style="left:${(miniX(p.f-1)+miniX(p.f))/2}%;top:${(view.front?7-p.s:p.s)*100/7}%"></i>`).join('');
  }
  function render() {
    const width=plane.clientWidth, height=plane.clientHeight;
    if(disposed || !width || !height) return;
    const light=document.documentElement.dataset.theme==='light';
    const ratio=Math.min(2.5,window.devicePixelRatio||1);
    const hand=!!lens.event;
    const contacts=hand ? lens.event.notes.concat(lens.event.plan?.supports||[]) : [];
    const targets=hand ? plotted.filter(p=>contacts.some(n=>n.f===p.f&&n.s===p.s)).map(p=>p.index) : [];
    const indices=targets.length?targets:state.active.length?state.active:state.guide;
    const n=windowFor(plotted,manual ? [] : indices,current,viewLimit());
    // Si no hay cuerdas al aire, dedicar esa columna al meñique.
    if(hand&&!manual&&n.low===0&&plotted.length&&plotted.every(p=>p.f>0)){
      n.low=1;n.high++;
    }
    current=n;
    const key=[width,height,ratio,n.low,n.high,view.angle,view.turn,view.front,view.rays,left,light,hand].join('|');
    const moved=key!==lastKey;
    if(moved){
      lastKey=key;
      const w=Math.round(width*ratio), h=Math.round(height*ratio);
      if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
      ctx.setTransform(ratio,0,0,ratio,0,0);
      viewRange=(hand?handGeometry:geometry)({width,height,...n,...view,left});
      drawNeck(ctx,viewRange,light);
    }
    lens.draw({geometry:viewRange,active:indices.map(i=>plotted[i]).filter(Boolean),light,ratio,moved,manual});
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
    if(change.points||change.guide||change.active)manual=false;
    Object.assign(state,change);
    request();
  }
  function strike(index) {
    down.index=index;
    pointCursor(index);
    onPick?.(index);
  }
  // Se conserva el gesto con el que empezó el contacto. Al cruzar espacios
  // vacíos entre trastes un barrido nunca se convierte en un giro.
  function sweep(e) {
    const rect=plane.getBoundingClientRect();
    if(!rect.width||!rect.height||!viewRange)return;
    const x=(e.clientX-rect.left)*viewRange.w/rect.width;
    const y=(e.clientY-rect.top)*viewRange.h/rect.height;
    const dx=x-down.x,dy=y-down.y;
    const steps=clamp(Math.ceil(Math.hypot(dx,dy)/10),1,48);
    // Muestrear también entre dos eventos permite rasguear las seis cuerdas
    // aunque el navegador agrupe movimientos rápidos. El margen evita rebotes.
    for(let i=1;i<=steps;i++) {
      const px=down.x+dx*i/steps,py=down.y+dy*i/steps;
      let best, distance=1;
      for(const m of markers) {
        const ux=(px-m.x)/m.cell,uy=(py-m.y)/m.size;
        if(Math.abs(ux)>.75 || Math.abs(uy)>.8)continue;
        const d=ux*ux+uy*uy-(down.index===m.p.index ? .15 : 0);
        if(d<distance){distance=d;best=m;}
      }
      if(best && best.p.index!==down.index)strike(best.p.index);
    }
    down.x=x;down.y=y;
  }
  plane.onpointerdown=e=>{
    if(down || mapFinger || e.button!==0)return;
    const button=e.target.closest('.nd-spot');
    if(glide && button) {
      e.preventDefault();
      const marker=markers.find(m=>m.button===button);
      if(!marker)return;
      down={id:e.pointerId,x:marker.x,y:marker.y,playing:true};
      suppress=true;
      plane.setPointerCapture?.(e.pointerId);
      plane.classList.add('strumming');
      if(e.pointerType==='mouse')button.focus({preventScroll:true});
      strike(marker.p.index);
      return;
    }
    suppress=false;
    down={id:e.pointerId,x:e.clientX,y:e.clientY,...view};
  };
  plane.onpointermove=e=>{
    if(!down || down.id!==e.pointerId)return;
    if(down.playing){sweep(e);return;}
    const dx=e.clientX-down.x,dy=e.clientY-down.y;
    if(!suppress && Math.hypot(dx,dy)<5)return;
    if(!suppress) {suppress=true;plane.setPointerCapture?.(e.pointerId);plane.classList.add('rotating');}
    rotate(down.angle+dy/165,down.turn+dx*(left?-1:1)/Math.max(266,plane.clientWidth*.65));
  };
  plane.onpointerup=plane.onpointercancel=plane.onlostpointercapture=e=>{
    if(e.type==='lostpointercapture' && e.target!==plane)return;
    if(down?.id!==e.pointerId)return;
    if(down.playing && e.type==='pointerup' && e.pointerType==='mouse')pointCursor(down.index,true);
    down=null;
    plane.classList.remove('rotating','strumming');
  };
  plane.onpointerleave=e=>{ if(!suppress && e.pointerType==='mouse')down=null; };
  plane.ondblclick=e=>{if(!suppress && !e.target.closest('button'))resetView();};
  angleButton.onclick=()=>view.angle===0 && view.turn===0?resetView():rotate(0,0);
  const stopOrientation=onOrientation(value=>{ left=value;request(); });
  leftButton.onclick=()=>setOrientation(!left);
  get('[data-view3="reset"]').onclick=resetView;

  function viewLimit(){
    const width=plane.clientWidth;
    return lens.event?(width<540?5:7):width<520?6:8;
  }
  function wide() {
    const fs=plotted.map(p=>p.f);
    return Math.max(...fs)-Math.min(...fs)>=viewLimit();
  }
  function limits(){
    const span=current.high-current.low;
    const fs=plotted.map(p=>p.f);
    return {span,min:onFret ? 0 : Math.min(...fs),max:(onFret ? 24 : Math.max(...fs))-span};
  }
  function seek(start,{span,min,max},step=0) {
    const low=clamp(start,min,max);
    if(onFret)onFret(low+Math.floor(span/2),step);
    else {
      current={low,high:low+span};
      manual=true;
      state.active=[];
      request();
    }
  }
  function mapFret(e) {
    const r=map.getBoundingClientRect();
    const x=(e.clientX-r.left)/r.width;
    return frets.find(n=>miniX(n)>=(!!left!==!!view.front?1-x:x)*100)??24;
  }
  map.onpointerdown=e=>{
    if(down||mapFinger||e.button!==0||!current||(!onFret&&!wide()))return;
    const f=mapFret(e), bounds=limits();
    const inside=f>=current.low && f<=current.high;
    const offset=inside ? f-current.low : Math.floor(bounds.span/2);
    mapFinger={id:e.pointerId,offset,bounds,f};
    map.setPointerCapture?.(e.pointerId);
    map.classList.add('dragging');
    if(!inside)seek(f-offset,bounds);
  };
  map.onpointermove=e=>{
    if(mapFinger?.id!==e.pointerId)return;
    const f=mapFret(e);
    if(f===mapFinger.f)return;
    mapFinger.f=f;
    seek(f-mapFinger.offset,mapFinger.bounds);
  };
  map.onpointerup=map.onpointercancel=map.onlostpointercapture=e=>{
    if(e.type==='lostpointercapture' && e.target!==map)return;
    if(mapFinger?.id!==e.pointerId)return;
    mapFinger=null;
    map.classList.remove('dragging');
  };

  function navigate(marker,df,ds){
    const {s,f}=marker.p;
    const candidates=markers.filter(({p})=>ds ? (p.s-s)*ds>0 : p.s===s && (p.f-f)*df>0);
    const score=p=>Math.abs(p.s-s)*25+Math.abs(p.f-f);
    candidates.sort((a,b)=>score(a.p)-score(b.p));
    const target=candidates[0];
    if(target){
      pointCursor(target.p.index,true);
      if(glide)onPick?.(target.p.index);
    } else if(glide && onFret && df && f+df>=0 && f+df<=24){
      // En el borde se desplaza un solo traste. La misma tecla conserva
      // tanto la cuerda como el foco en la nueva ventana.
      seek(current.low+df,limits());
      if(current===null)render();
      pointCursor(marker.p.index,true);
      onPick?.(marker.p.index);
    }
  }
  root.onkeydown=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||!current||e.target.closest?.('select'))return;
    const dx=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
    const dy=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0;
    const df=dx*(left?-1:1);
    if(map.contains(e.target) && (onFret||wide())) {
      const bounds=limits(), span=bounds.span+1;
      const jump={Home:bounds.min,End:bounds.max,PageUp:current.low-span,PageDown:current.low+span};
      if(!dx && !dy && !Object.hasOwn(jump,e.key))return;
      e.preventDefault();e.stopPropagation();
      const step=(view.front?-df:df)-dy;
      seek(jump[e.key]??(current.low+step),bounds,step);
      return;
    }
    if(!dx && !dy)return;
    e.preventDefault();e.stopPropagation();
    const marker=markers.find(m=>m.button===e.target);
    if(!e.shiftKey && marker)navigate(marker,view.front?-df:df,view.front?-dy:dy);
    else rotate(view.angle+.08*dy,view.turn+.06*df);
  };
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
  return {set,refresh,hand:lens.hand,destroy(){
    disposed=true;
    stopOrientation();
    resize?.disconnect();theme.disconnect();
    window.removeEventListener('resize',request);
    if(frame)cancelAnimationFrame(frame);
    root.remove();
  }};
}

export function attachNeck({button,flat,scope,points,onPick,onFret,compact=false}){
  const key='diapason.'+scope;
  let scene=null;
  const data={points};
  let exitHand;
  function change(on){
    if(on && !scene){
      try {
        scene=createScene({after:flat,points:data.points,onPick,onFret,compact});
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
  function toggle(){if(scene&&exitHand)exitHand();change(!scene);}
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
    hand(value,exit,lead){
      exitHand=value?exit:null;
      if(value&&!scene)change(true);
      if(!scene)return !value;
      return scene.hand(value,lead);
    },
    refresh(){scene?.refresh();},
    destroy(){
      button.removeEventListener('click',toggle);
      scene?.destroy();scene=null;flat.hidden=false;
    }
  };
}
