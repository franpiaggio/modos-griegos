import assert from 'node:assert/strict'
import {types,phrase} from './musica.js'
import {score} from './partitura.js'
import {planHands} from '../v9/apoyos.js'
import {placement,solvePose} from '../v9/postura.js'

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
      assert.ok(solvePose(pose).xyz.every(Number.isFinite))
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
console.log({total,bars,notes})
