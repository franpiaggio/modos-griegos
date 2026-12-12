// Vista de referencia completa. Las medidas se expresan en mm. El mástil
// comparte el tiro de 648 y la distribución de trastes de la vista de detalle.
const NUT=186, SCALE=648, BRIDGE=NUT+SCALE;
const fret=n=>n<0 ? NUT-21 : NUT+SCALE*(1-2**(-n/12));
const middle=n=>(fret(n-1)+fret(n))*.5;
const string=(s,x)=>(s-3.5)*(7.22+.00512*(x-NUT));
const cache=new WeakMap();

function paint(c) {
  let seed=31492;
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
  const grad=(x,y,u,v,...colors)=>{
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));
    return g;
  };
  const vertical=(a,b,...cols)=>grad(0,a,0,b,...cols);
  const horizontal=(a,b,...cols)=>grad(a,0,b,0,...cols);
  const shine=(a,b)=>vertical(a,b,'#38383c','#eef3ed','#9c9c9d','#e6e0d2','#393334','#fff4dd','#817a71');
  const silver=(a,b)=>horizontal(a,b,'#897e6e','#fffbf3','#a5a4a0','#504e4c','#e0ded2','#645b56');
  function fill(path,color,border,w=1) {
    if(color){c.fillStyle=color;c.fill(path);}
    if(border){c.strokeStyle=border;c.lineWidth=w;c.stroke(path);}
  }
  const shape=(path,...style)=>fill(new Path2D(path),...style);
  const box=(x,y,w,h,r,...style)=>{
    const p=new Path2D();p.roundRect(x,y,w,h,r);fill(p,...style);
  };
  const dot=(x,y,r,...style)=>{
    const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);fill(p,...style);
  };
  const line=(x,y,u,v,col,w=1)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke();
  };
  function screw(x,y,r=2) {
    dot(x,y,r+.35,'#282124');
    dot(x,y-.25,r,shine(y-r,y+r));
    const a=rnd()*Math.PI,dx=.75*r*Math.sin(a),dy=.75*r*Math.cos(a);
    line(x-dx,y-dy,x+dx,y+dy,'#322a25',r*.45);
  }
  c.lineCap='round';
  c.lineJoin='round';
  // Los dos cutaways despejan los últimos trastes. El canto de arce recorre
  // el contorno y las sombras de la laca siguen la talla de la tapa.
  const contour='M651 -27 C683 -30 693 -57 663 -67 C638 -75 608 -57 570 -66 C539 -73 525 -99 548 -116 C574 -135 623 -124 662 -112 C713 -95 743 -89 795 -115 C847 -141 882 -157 930 -146 C1000 -132 1027 -67 1026 1 C1025 83 989 138 920 150 C863 160 818 126 766 105 C714 84 676 118 640 115 C614 114 590 99 604 80 C620 57 647 80 668 56 C682 42 675 27 657 26';
  const crown='L171 23 C146 22 149 43 122 41 L38 33 Q17 32 12 13 Q4 4 5 -1 L12 -13 Q17 -32 38 -33 L122 -41 C149 -43 146 -22 171 -23';
  const body=new Path2D(contour+'Z'),head=new Path2D('M196 23 '+crown+' L196 -23Z');
  const silhouette=new Path2D(contour+' '+crown+'Z');
  for(let i=22;i>=0;i--){
    c.save();c.translate(1.3+i*.16,6+i*.28);
    fill(silhouette,'#0f05040c','#0f050405',1+i*.97);
    c.restore();
  }
  c.save();c.translate(0,6);
  fill(body,vertical(-145,156,'#a95720','#261110','#863319','#24110d'),'#24150f',1.8);
  c.restore();
  fill(body,vertical(-152,154,'#fff9d6','#edcb91','#bc8b54','#6f452a'),'#3c1c15',2.1);
  c.save();
  c.clip(body);
  const burst=c.createRadialGradient(774,-1,38,780,4,252);
  burst.addColorStop(0,'#f1b960');burst.addColorStop(.43,'#df8236');burst.addColorStop(.75,'#a53a19');burst.addColorStop(1,'#421617');
  fill(body,burst);
  // Dos mitades de la misma lámina de arce flameado, con vetas especulares
  // y densidad variable. Una semilla constante evita que la textura parpadee.
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    for(let k=0;k<190;k++){
      const x=522+2.8*k+Math.sin(k*.42)*3+Math.cos(k*.12)*12, w=2.0+1.3*Math.cos(k*.89);
      c.beginPath();
      for(let y=0;y<=166;y+=6) {
        const xx=x+Math.sin(.038*y+x*.031)*4.1+Math.sin(.107*y+x*.026)*2
          +Math.sin(.071*x+y*.051)*3+y*Math.cos(x*.05)*.044+Math.sin(y*.51+x*.84)*.59;
        if(!y)c.moveTo(xx,y);else c.lineTo(xx,y);
      }
      c.lineWidth=w;
      c.strokeStyle=k%4===0?'#5d140d35':k%4===1?'#54170d17':k%4===2?'#ffedab2a':'#fee5a91a';
      c.stroke();
    }
    for(let k=0;k<190;k++){
      const x=510+470*rnd(),y=151*rnd(), d=1+rnd()*2;
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+30,y-d,x+85,y+d,x+147,y+d);
      c.lineWidth=.35+rnd()*.8;
      c.strokeStyle=rnd()<.53?'#61230226':'#ffdf831b';c.stroke();
    }
    c.restore();
  }
  line(553,0,1025,0,'#52221048',.85);
  for(let k=23;k>0;k--)fill(body,null,k>11?'#7f0b0011':'#1e0b0b36',1.4+k*5.4);
  fill(body,null,vertical(-150,150,'#ffcf835b','#2c10115f','#19090591','#cf581936'),20);
  fill(body,null,vertical(-145,145,'#fffbe4','#c7945d','#a16e38'),6);
  fill(body,null,vertical(-145,145,'#fffbdbe6','#603013b4','#2a1c17c9'),2.1);
  shape('M530 -144H1030V-116 C942 -129 906 -77 817 -69 Q612 -61 539 -91 Z',vertical(-148,-61,'#fffcec49','#e8f1fe03'));
  shape('M566 -117 C614 -133 675 -95 713 -95 Q746 -95 781 -107 C688 -56 620 -126 566 -117Z','#ffe4b146');
  shape('M857 -141 Q982 -177 1012 -51 Q981 -152 857 -141Z','#fff7d975');
  shape('M922 144 Q972 133 998 85 Q985 130 922 144Z','#ffd7a04d');
  shape('M730 82 C780 79 821 146 935 125 Q881 149 773 101Z','#ef99312c');
  c.restore();
  // Botones de correa, con un pequeño resalte de níquel.
  box(1023,-5,9,10,2,shine(-5,5),'#302925');
  box(1028,-7,4,14,1,shine(-7,7),'#302925');
  box(528,-100,10,11,2,shine(-100,-89),'#302925');
  box(526,-101,4,13,1,shine(-101,-88),'#302925');

  // Pastillas dobles, marcos de marfil, tapas cepilladas y seis polos.
  for(const x of [711,789]){
    box(x-23,-44,52,98,5.5,'#390e0a88');
    box(x-25,-46,50,92,4.8,grad(x-19,-47,x+22,44,'#fff4d6','#b49566','#ffe7b7','#c3a481'),'#451d0e',1.3);
    box(x-21.5,-37,43,74,4,'#251e1a');
    box(x-19,-35,38,70,4,grad(x-14,-35,x+13,35,'#6a5e50','#fff9e7','#adada8','#747678','#f5ebd9','#716254','#c5b69b'),'#756554');
    box(x-17,-33,34,66,3,null,'#fffefa73',1.15);
    for(let i=0;i<48;i++) {
      const u=x-15.5+rnd()*31;
      line(u,-31,u,31,'#fafaed1b',rnd()*.9);
    }
    for(const s of [-1,1]) {
      screw(x,41*s,2.5);screw(x-20,41*s);screw(x+20,41*s);
    }
    for(let s=1;s<=6;s++)screw(x+(x<750?-9:9),string(s,x),3.1);
  }
  // Puente de selletas independientes y cordal fijo.
  for(const [x,w] of [[BRIDGE,17],[885,20]]) {
    box(x-w/2+2,-35,w+2,80,7,'#41160cb2');
    for(const y of [-34,34])dot(x+1,y+2,10,'#421b0fc7');
    box(x-w/2,-40,w,80,6,silver(x-w/2,x+w/2),'#443425',1.25);
    for(const y of [-34,34])screw(x,y,6.1);
    if(x===BRIDGE)box(x-6.4,-30,12.8,60,1,'#3e3938');
    else box(x-6,-28,12,56,2,silver(x-6,x+6));
    for(let s=1;s<=6;s++){
      const y=string(s,BRIDGE), u=x+.75*(s-3.5);
      if(x===BRIDGE) {
        box(u-3.7,y-4.3,7.5,8.6,1,silver(u-4,u+4),'#211b18',.65);
        line(u+3,y,u+11,y,shine(y-1.3,y+1.3),2.5);
      } else dot(x-5,y,2.55,'#1d1c1c','#d8c6a2');
    }
  }
  // Volumen y tono con cúpulas de ámbar. Selector de tres posiciones.
  for(const [x,y] of [[831,68],[883,97]]){
    dot(x+4,y+5,15.5,'#320e0995');
    dot(x,y,15,'#6a330e','#281607',1.4);
    for(let a=0;a<32;a++)line(x+12*Math.cos(a*.19635),y+12*Math.sin(a*.19635),x+14*Math.cos(a*.19635),y+14*Math.sin(a*.19635),'#fde6bd',.75);
    dot(x,y,11.7,grad(x-11,y-11,x+11,y+11,'#ffde82','#89500d','#29150b','#b15d0b'),'#4d2609',1);
    dot(x,y,8,shine(y-8,y+8),'#322218');
    line(x+1,y-10,x+4,y-13,'#fffaf1',1.6);
  }
  dot(937,68,12.5,'#38170982');
  dot(934,65,10,shine(55,75),'#4d251a');
  dot(934,65,6,'#282425');
  line(934,65,923,59,'#322312',6);
  line(934,64,923,58,'#e4cca3',4);
  dot(923,58,4.5,'#ffedc0','#8b6034');
  // Clavijero 3+3. Cada cuerda termina en su propio poste.
  for(const side of [-1,1])for(let j=0;j<3;j++){
    c.save();c.scale(1,side);c.translate(131-41*j,37-j*3);c.rotate(-.084);
    box(-3,0,6,14,1,silver(-3,3),'#312b26');
    shape('M-10 12 Q0 15 10 12 C16 12 16 25 10 25 Q0 22 -10 25 C-16 25 -16 12 -10 12Z',shine(11,25),'#332f29',1);
    c.restore();
  }
  c.save();c.translate(0,4);fill(head,'#854118','#2c170b',1.3);c.restore();
  fill(head,vertical(-40,42,'#49423b','#171616','#0d0c0e','#41311f'),'#ebcd9b',2.4);
  c.save();c.clip(head);
  shape('M3 -30H161Q130 12 6 11Z',vertical(-39,3,'#fffaf52b','#fff8ed04'));
  c.restore();
  // Roseta geométrica de nácar original.
  shape('M39 0L66 -6L77 0L66 6ZM83 0L94 -5L119 0L94 5Z',shine(-6,6),'#fff7d2',.7);
  shape('M148 0Q155 -5 181 -7V7Q155 5 148 0Z','#0c0a09','#9e8874');
  screw(154,0,1.5);
  const posts=[];
  for(let s=1;s<=6;s++){
    const j=Math.min(s-1,6-s);
    const x=131-41*j,y=(s<4?-1:1)*(23-2.2*j);
    posts.push([x,y]);
    dot(x+1,y+2,10,'#0b0909c4');
    dot(x,y,9.2,shine(y-9,y+9),'#b9b1a2',.7);
    dot(x,y,6.8,silver(x-7,x+7),'#2f2d2a');
    dot(x,y,4,'#171618');
  }
  // Diapasón de palo rosa con filete fino y trastes coronados.
  const board=new Path2D('M186 -22L680 -29L680 29L186 22Z');
  c.save();c.translate(0,4);fill(board,'#5f2d15','#32180b',2);c.restore();
  fill(board,vertical(-28,28,'#826554','#432a1f','#261710','#472c20','#261914'),'#dfb778',3.4);
  c.save();c.clip(board);
  for(let i=0;i<275;i++){
    const u=181+rnd()*468,y=-30+rnd()*60;
    line(u,y,u+70+130*rnd(),y+rnd()-.75,rnd()<.5?'#0a05045b':'#ffc68426',.18+rnd()*.95);
  }
  c.restore();
  for(const f of [3,5,7,9,12,15,17,19,21,24]) {
    const x=middle(f);
    for(const y of f%12?[0]:[-11,11]) dot(x,y,3.7,shine(y-5,y+5),'#faedcd',.8);
  }
  for(let f=1;f<=24;f++){
    const x=fret(f),y=21.6+.014*(x-NUT);
    line(x+1,-y,x+1,y,'#150e09',3);
    line(x,-y,x,y,silver(x-1.4,x+1.4),2.6);
    line(x-.48,-y,x-.48,y,'#ffffffaf',.78);
  }
  box(NUT-5,-22.5,5,45,1,horizontal(NUT-5,NUT,'#cda979','#ffefcf','#c19e76'),'#60371b',.7);
  for(let s=1;s<=6;s++){
    const [x,y]=posts[s-1],u=string(s,NUT),v=string(s,BRIDGE),d=.56+(s-1)*.145;
    for(const [offset,width,color] of [[1.45,d+.85,'#180c0769'],[0,d,'#afaaa1'],[-.2,d*.61,'#fffeed']]){
      c.beginPath();c.moveTo(x,y+offset);c.lineTo(NUT,u+offset);c.lineTo(BRIDGE,v+offset);c.lineTo(880,v+offset);
      c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    dot(x,y,3.8,shine(y-4,y+4),'#1d1915',.65);
  }
}

// El instrumento y los herrajes son estáticos. Entre ataques solo se dibujan
// el recorte del mástil y los puntos de las notas activas.
function instrument(c,w,h,light) {
  const cw=c.canvas.width,ch=c.canvas.height;
  const key=[w,h,cw,ch,light].join('/');
  let layer=cache.get(c.canvas);
  if(layer?.key===key)return layer;
  const buffer=typeof OffscreenCanvas==='function'?new OffscreenCanvas(cw,ch):c.canvas.ownerDocument?.createElement('canvas');
  if(buffer&&buffer.width!==cw)buffer.width=cw;
  if(buffer&&buffer.height!==ch)buffer.height=ch;
  const ctx=buffer?.getContext('2d')||c;
  const board=ctx===c?null:buffer;
  const scale=Math.min((w-14)/1040,(h-8)/324),ox=(w-1040*scale)/2,oy=h*.49;
  ctx.save();
  if(board)ctx.scale(cw/w,ch/h);
  const bg=ctx.createRadialGradient(w*.55,h*.46,0,w*.55,h*.46,w*.57);
  bg.addColorStop(0,light?'#faf8f4':'#2b2929');bg.addColorStop(1,light?'#e9e7e2':'#161619');
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  ctx.translate(ox,oy);ctx.scale(scale,scale);
  paint(ctx);
  ctx.restore();
  layer={key,board,scale,ox,oy};
  if(board)cache.set(c.canvas,layer);
  return layer;
}

export function drawPanorama(ctx,{width:w,height:h,light=false,left=false,front=false,low=0,high=24,active=[]}){
  if(!(w>14 && h>8))return {pick:()=>null,point:()=>[0,0]};
  ctx.save();
  if(front){ctx.translate(w,h);ctx.scale(-1,-1);}
  if(left){ctx.translate(w,0);ctx.scale(-1,1);}
  const {board,scale,ox,oy}=instrument(ctx,w,h,!!light);
  if(board)ctx.drawImage(board,0,0,w,h);
  const x=f=>ox+scale*fret(f);
  const spot=(s,f)=>{
    const a=middle(f),v=ox+scale*a;
    return [left?w-v:v,oy+scale*string(s,a)];
  };
  const point=(s,f)=>{
    const [u,v]=spot(s,f);
    return front?[w-u,h-v]:[u,v];
  };
  const first=Math.min(24,Math.max(0,low)),last=Math.max(first,Math.min(24,high));
  const a=x(first-1),b=x(last),y=Math.max(12,scale*36);
  ctx.beginPath();ctx.roundRect(a,oy-y,b-a,2*y,Math.min(4,(b-a)/3));
  ctx.fillStyle='#ff853e30';ctx.fill();
  ctx.lineWidth=3;ctx.strokeStyle='#1e0e0985';ctx.stroke();
  ctx.lineWidth=1.6;ctx.strokeStyle=light?'#c94712':'#ff995a';ctx.stroke();
  for(const {s,f} of active){
    if(!(s>=1&&s<=6&&f!=null&&f>=0&&f<=24))continue;
    const [u,v]=spot(s,f),cx=left?w-u:u;
    const chord=active.length>1;
    const r=chord?Math.max(1.1,scale*3):Math.max(2.3,scale*4.5);
    ctx.beginPath();ctx.arc(cx,v,r,0,2*Math.PI);ctx.fillStyle='#ff8647';ctx.fill();
    ctx.strokeStyle='#27140d';ctx.lineWidth=chord?1.3:2.5;ctx.stroke();
    ctx.strokeStyle='#fff4df';ctx.lineWidth=chord ? .6 : 1.1;ctx.stroke();
  }
  ctx.restore();
  return {point,pick(u,v){
    if(!Number.isFinite(u)||!Number.isFinite(v))return null;
    if(front){u=w-u;v=h-v;}
    if(left)u=w-u;
    if(Math.abs(v-oy)>Math.max(y+7,25)||u<x(-1)-8||u>x(24)+6)return null;
    if(u<=x(0))return 0;
    for(let f=1;f<24;f++)if(u<=x(f))return f;
    return 24;
  }};
}
