// Mano izquierda WebXR, en milímetros reales y en el mismo espacio de la guitarra.
// Las cuatro cadenas se resuelven con dos segmentos rígidos y un ángulo de
// ataque en la última falange. Los huesos de la palma mantienen su relación.
import {mesh} from './malla.js';
import {fret,clamp,contact} from './diapason.js';
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(v,t)=>[v[0]*t,v[1]*t,v[2]*t];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const len=v=>Math.hypot(...v);
const unit=v=>mul(v,1/(len(v)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const reject=(x,n)=>sub(x,mul(n,dot(x,n)));
const arr=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const read=(p,i)=>p.slice(3*i,3*i+3);
const B=arr(25,i=>read(mesh.bones,i));
const anchor=[-32,-31,14];
const bases=[18,13,8,3];
const ext=[11.1,12.6,11.6,9.6];
const lengths=B.map((p,i)=>i?len(sub(B[i-1],p)):0);
const count=mesh.positions.length/3;
const weights=arr(count,i=>{
  const parts=[];
  for(let k=4*i;k<4*i+4;k++)if(mesh.weights[k]){
    const j=mesh.joints[k], w=mesh.weights[k];
    parts.push({j,w,v:sub(read(mesh.positions,i),B[j])});
  }
  return parts;
});
// Intensidad de la marca de contacto. Se difumina antes de la articulación.
export const fingerIds=weights.map(parts=>{
  const {j}=parts.reduce((a,b)=>b.w>a.w?b:a);
  const d=4-Math.floor(j/5);
  const m=bases[d-1];
  if(!d||j>m)return [0,0];
  const p=add(parts[0].v,B[parts[0].j]);
  const e=unit(sub(B[m-3],B[m-2]));
  return [d,clamp((dot(sub(p,B[m-2]),e)+10)/22,0,1)];
});
function two(a,c,l,r,pole){
  const ac=sub(c,a), d=clamp(len(ac),Math.abs(l-r)+.01,l+r-.01), n=unit(ac);
  const u=(l*l-r*r+d*d)/(2*d), h=Math.sqrt(Math.max(0,l*l-u*u));
  return add(add(a,mul(n,u)),mul(unit(reject(pole,n)),h));
}
function basis(forward,lateral,sign){
  const f=unit(forward),x=unit(reject(lateral,f));
  return [x,f,mul(cross(x,f),sign)];
}
const reference=B.map((p,j)=>j?basis(sub(B[j-1],p),[0,0,1],1):null);
function frame(j,dir,lateral){
  const old=reference[j], next=basis(dir,lateral,-1);
  return [0,1,2].map(i=>add(mul(next[0],old[0][i]),add(mul(next[1],old[1][i]),mul(next[2],old[2][i]))));
}
function apply(m,v){
  return [0,1,2].map(k=>m[0][k]*v[0]+m[1][k]*v[1]+m[2][k]*v[2]);
}
// El pulgar queda al otro lado de la madera. Evitar que rote sobre sí mismo.
function swivel(m,j,dir){
  const a=unit(apply(m,sub(B[j-1],B[j]))),b=unit(dir),k=cross(a,b);
  return m.map(v=>add(v,add(cross(k,v),mul(cross(k,cross(k,v)),1/Math.max(.01,1+dot(a,b))))));
}
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const center=f=>(fret(f-1)+fret(f))*.5;
const neutral=[-1.5,-.5,.5,1.5];
export function placement(notes,low=1){
  const played=notes.filter(n=>n.f>0&&n.d>=1&&n.d<=4);
  const position=played.length?mean(played.map(n=>n.f-n.d+1)):Math.max(1,low);
  const spread=clamp(center(position+2)-center(position+1),18,30);
  const spots=played.map(n=>contact(n.s,n.f));
  const origin=played.length?mean(spots.map(([x],i)=>x-neutral[played[i].d-1]*spread)):center(position+1.5);
  const targetY=played.length?mean(spots.map(p=>p[1])):0;
  const y=clamp(targetY,-20,21);
  const root=[origin,-44+y*.53,6+y*.44];
  const keys=neutral.map((dx,i)=>{
    const k=played.findIndex(n=>n.d===i+1);
    if(k!==-1)return spots[k];
    const dy=[-3,2,1,-5][i];
    const x=origin+dx*spread;
    return [x,targetY+dy,13+[3,0,1,3][i]];
  });
  const hot=neutral.map((_,i)=>played.some(n=>n.d===i+1)?1:0);
  return {root,keys,hot};
}
export function blendPose(a,b,t){
  const interpolate=(x,y)=>x.map((v,i)=>v+(y[i]-v)*t);
  return {root:interpolate(a.root,b.root),keys:b.keys.map((p,i)=>{
    const q=interpolate(a.keys[i],p);
    q[2]+=Math.min(7,len(sub(p,a.keys[i]))*.2)*Math.sin(t*Math.PI);
    return q;
  }),hot:interpolate(a.hot,b.hot)};
}
export function solvePose(pose) {
  const {root,keys,hot}=pose;
  const bend=1.02, sn=Math.sin(bend),cs=Math.cos(bend);
  const palm=[[0,sn,-cs],[0,-cs,-sn],[1,0,0]];
  const joints=B.map(p=>add(root,apply(palm,sub(p,anchor))));
  const transforms=B.map(()=>palm);
  for(let i=0;i<4;i++){
    const j=bases[i], mcp=joints[j], goal=keys[i];
    const dx=goal[0]-mcp[0], dy=goal[1]-mcp[1];
    const lateral=unit([1,-clamp(dx/Math.max(35,dy),-.55,.55),0]);
    const reach=len(sub(goal,mcp));
    // Buscar flexión distal sin escalar los huesos ni estirar la piel.
    let best=Infinity,dir,dip;
    for(let t=-.55;t<=1.12;t+=.045) {
      const v=unit([clamp(dx/80,-.38,.38),Math.sin(t),-Math.cos(t)]);
      const p=sub(goal,mul(v,lengths[j-2]+ext[i]));
      const dist=len(sub(p,mcp)), a=lengths[j], b=lengths[j-1];
      const err=10*Math.max(0,dist-a-b+1,a-b+3-dist)+Math.abs(t-(.24+(reach-57)*.009))
        +Math.max(0,.61*(a+b)-dist)*.07;
      if(err<best){best=err;dir=v;dip=p;}
    }
    const c=lengths[j]+lengths[j-1]-.01;
    if(len(sub(dip,mcp))>c)dip=add(mcp,mul(unit(sub(dip,mcp)),c));
    const pip=two(mcp,dip,lengths[j],lengths[j-1],[dx*.004,-.23,1]);
    joints[j-1]=pip; joints[j-2]=dip; joints[j-3]=add(dip,mul(dir,lengths[j-2]));
    transforms[j]=frame(j,sub(pip,mcp),lateral);
    transforms[j-1]=frame(j-1,sub(dip,pip),lateral);
    transforms[j-2]=frame(j-2,dir,lateral);
  }
  const thumbBase=joints[23], thumbTarget=add(root,[-12,56,-33]);
  thumbTarget[2]=-29;
  const thumbDir=unit([.35,.94,.27]);
  const ip=sub(thumbTarget,mul(thumbDir,lengths[21]+9.9));
  joints[21]=ip;
  joints[22]=two(thumbBase,ip,lengths[23],lengths[22],[-.09,-.2,-1]);
  joints[20]=add(ip,mul(thumbDir,lengths[21]));
  for(let j=23;j>=21;j--)transforms[j]=swivel(palm,j,sub(joints[j-1],joints[j]));
  const xyz=new Float32Array(3*count);
  for(let i=0;i<count;i++){
    for(const {j,w,v} of weights[i]){
      const p=joints[j],m=transforms[j];
      for(let k=0;k<3;k++)xyz[3*i+k]+=w*(p[k]+m[0][k]*v[0]+m[1][k]*v[1]+m[2][k]*v[2]);
    }
  }
  return {xyz,joints,hot,keys};
}
