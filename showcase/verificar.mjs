import assert from 'node:assert/strict'
import {types,phrase} from './musica.js'
import {score} from './partitura.js'
import {planHands} from '../v9/apoyos.js'
import {placement,solvePose,blendPose} from '../v9/postura.js'

import {handGeometry} from '../v9/diapason.js'

const tuning=[0,64,59,55,50,45,40]
const letters=[0,2,4,5,7,9,11]
let total=0,bars=0,notes=0
for(const [kind,entries] of Object.entries(types)) for(const type of entries)for(let pc=0;pc<12;pc++){
  const count=phrase(kind,pc,type.id,0).positions.length
  for(let pos=0;pos<count;pos++){
    const p=phrase(kind,pc,type.id,pos)
    assert.equal(p.events[0].notes[0].midi%12,pc)
    assert.equal(p.bars%1,0)
    if(p.grip){
      assert.deepEqual(p.events.slice(1,-1).map(e=>e.notes[0].s),[...p.grip,...p.grip.slice().reverse()].map(n=>n.s))
    }
    const plans=planHands(p.events,p.events.map(e=>e.notes.map(n=>n.d)))
    for(const e of p.events){
      const pose=placement(p.grip||e.notes,1,p.grip?{}:plans[e.index])
      assert.ok(solvePose({...pose,spread:!p.grip}).xyz.every(Number.isFinite))
      for(const n of e.notes){
        const midi=Math.floor(n.step/7)*12+letters[n.step%7]+n.alt
        assert.equal(midi,tuning[n.s]+n.f)
        assert.equal(midi,n.midi)
        assert.ok(type.intervals.includes((midi-pc+12)%12))
        assert.ok(n.f===0?n.d===0:n.d>=1&&n.d<=4)
        assert.ok(n.name&&!n.name.includes('undefined'))
        notes++
      }
    }
    for(let i=0;i<p.bars;i++){
      const beats=p.events.filter(e=>e.bar===i)
      assert.equal(beats.reduce((s,e)=>s+e.duration,0),8)
      for(const e of beats.filter(e=>e.duration===1))assert.equal(p.events[e.index+(e.start%2?-1:1)].duration,1)
      for(const tab of [true,false]){
        const svg=score(p,i,1,340,tab,true)
        assert.doesNotMatch(svg,/NaN|undefined|Infinity/)
        assert.equal((svg.match(/data-jump=/g)||[]).length,beats.length)
        bars++
      }
    }
    total++
  }
}
assert.equal(phrase('arp',0,'major',0).events[0].notes[0].step,28)
assert.equal(phrase('arp',9,'minor',0).events[0].notes[0].f,12)
// Regresión de Do mayor séptima, 5ª cuerda. Al volver de Sol a Mi,
// el meñique llega al 7 y el índice prepara el 3 sin perder contacto.
const {events}=phrase('arp',0,'maj7',0)
const plans=planHands(events,events.map(e=>e.notes.map(n=>n.d)))
const poses=events.map((e,i)=>placement(e.notes,3,plans[i]))
const front=handGeometry({width:1120,height:345,low:3,high:8,angle:.44,turn:.225,front:true})
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
function bend(joints){
  const [m,p,d]=[3,2,1].map(i=>front.P(...joints[i]))
  const a=Math.atan2(p[1]-m[1],p[0]-m[0]), b=Math.atan2(d[1]-p[1],d[0]-p[0])
  return Math.acos(Math.cos(a-b))*180/Math.PI
}
const target=poses[14]
assert.deepEqual(target.down,[1,0,0,1])
const before=bend(solvePose(target).joints)
const after=bend(solvePose({...target,spread:true}).joints)
assert.ok(after<25 && after<before*.65)
for(const i of [13,14]){
  for(let step=0;step<=24;step++){
    const pose=blendPose(poses[i],poses[i+1],step/24)
    const {joints}=solvePose({...pose,spread:true})
    assert.ok(distance(joints[2],joints[7])>12)
    for(const [j,d,extension] of [[18,0,11.1],[3,3,9.6]]){
      const a=joints[j-2],b=joints[j-3]
      const tip=b.map((v,k)=>v+(v-a[k])*extension/distance(a,b))
      assert.ok(distance(tip,pose.keys[d])<.1)
    }
  }
}
console.log({total,bars,notes,before,after})
