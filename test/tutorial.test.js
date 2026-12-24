import test from 'node:test'
import assert from 'node:assert/strict'
import { createDemo, stepDemo, demoCue } from '../public/tutorial-demo.js'
import { actionCue, raceWarning } from '../public/hud.js'

test('practice input lifts the selected hooves and pushes only after release',()=>{
  const demo=createDemo('pairs',2)
  const {horse:h}=demo
  const start=h.x
  for(let i=0;i<23;i++) stepDemo(demo,9)
  assert.deepEqual(h.lift,[1,0,0,1])
  assert.equal(h.x,start)
  assert.ok(h.rhythm>=.84)
  for(let i=0;i<12;i++) stepDemo(demo,6)
  assert.deepEqual(h.lift,[0,1,1,0])
  assert.ok(h.x>start)
  for(let i=0;i<30;i++) stepDemo(demo,0)
  assert.equal(h.mask,0)
})

test('the beat accelerates with clean switches and the balance lesson shows recovery',()=>{
  const demo=createDemo('rhythm',0)
  const initial=demo.horse.beat
  for(let i=0;i<360;i++) {
    stepDemo(demo)
    assert.equal(demo.horse.down,0)
    assert.equal(demo.horse.balance,0)
  }
  assert.ok(demo.horse.beat<initial)
  const balance=createDemo('balance',0)
  let warned=false
  for(let i=0;i<240;i++) {
    stepDemo(balance)
    if(raceWarning(balance.horse)==='Too fast! Slow down') warned=true
    assert.equal(balance.horse.down,0)
  }
  assert.ok(warned)
  assert.ok(Math.abs(balance.horse.balance)<.1)
})

for(const [topic,prompts] of [
  ['hurdle',['Jump now!','Jump!']],
  ['runner',['Runner! Hold brake','Release brake']],
  ['oil',['Oil! Brake to slide','Sliding! Release brake']],
  ['box',['Carrot  ·  E','Carrot boost!']]
]) {
  test('the '+topic+' example shows the cues in order and crosses safely',()=>{
    const demo=createDemo(topic,0)
    const h=demo.horse
    const seen=[]
    let done=false
    for(let i=0;i<600 && !done;i++) {
      done=stepDemo(demo)
      const action=actionCue(h,demo.race.course[h.next])
      const text=demoCue(demo,action)
      if (text===prompts[seen.length]) seen.push(text)
      assert.equal(h.down,0)
    }
    assert.deepEqual(seen,prompts)
    assert.equal(h.next,1)
    assert.ok(done)
  })
}
