import test from 'node:test'
import assert from 'node:assert/strict'
import { createDemo, stepDemo, tryItem } from '../public/tutorial-demo.js'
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

const JUMP=16, BRAKE=32, USE=64

function attempt(topic,respond) {
  const demo=createDemo(topic,0)
  const h=demo.horse
  let fell=false, jumped=false, slid=false, braked=false
  for(let i=0;i<900;i++) {
    const cue=actionCue(h,demo.race.course[h.next])
    const done=stepDemo(demo,...respond(cue))
    fell ||= h.down>0
    jumped ||= h.jump>0
    slid ||= h.slide>0
    braked ||= h.braking
    if(done) {
      assert.equal(h.next,1)
      assert.equal(h.braking,false)
      return {fell,jumped,slid,braked}
    }
  }
  assert.fail(topic+' attempt never looped')
}

for(const topic of ['hurdle','runner','oil']) {
  test(topic+' requires player input and a retry can clear it by following the cue',()=>{
    assert.deepEqual(attempt(topic,()=>[0]),{fell:true,jumped:false,slid:false,braked:false})
    const result=attempt(topic,cue=>[cue==='jump' ? JUMP : cue==='brake' ? BRAKE : 0])
    assert.deepEqual(result,{
      fell:false, jumped:topic==='hurdle', slid:topic==='oil', braked:topic!=='hurdle'
    })
  })
}

test('a jump tapped between frames still clears the hurdle',()=>{
  const result=attempt('hurdle',cue=>[0,cue==='jump' ? JUMP : 0])
  assert.ok(result.jumped)
  assert.equal(result.fell,false)
})

test('releasing the brake too soon at the runner causes a fall',()=>{
  let pressed=false
  const result=attempt('runner',cue=>{
    if(pressed || cue!=='brake') return [0]
    pressed=true
    return [BRAKE]
  })
  assert.ok(result.braked)
  assert.ok(result.fell)
})

for(const [key,input,taps] of [['press',USE,0],['between-frame tap',0,USE]]) {
  test('the crate keeps the carrot until an E '+key+' and then loops',()=>{
    const demo=createDemo('box',0)
    const h=demo.horse
    for(let i=0;i<900;i++) {
      assert.equal(stepDemo(demo),false)
      assert.equal(h.effect,null)
    }
    assert.equal(h.next,1)
    assert.equal(h.item,'carrot')
    assert.equal(stepDemo(demo,input,taps),false)
    assert.equal(h.item,null)
    assert.equal(h.effect,'boost')
    for(let i=0;i<900;i++) if(stepDemo(demo)) return
    assert.fail('the crate attempt never looped after using the carrot')
  })
}

test('trying another item resets the race and applies its effect to the right horse',()=>{
  const demo=createDemo('items',0)
  tryItem(demo,'pie')
  const [rider,rival]=demo.race.horses
  assert.equal(rider.item,null)
  assert.equal(rival.effect,'splat')
  assert.ok(rival.v<rider.v)

  tryItem(demo,'bell')
  const [ringer,target]=demo.race.horses
  assert.equal(ringer.item,null)
  assert.equal(target.effect,'dizzy')
  assert.ok(Math.abs(target.balance)>0)

  tryItem(demo,'carrot')
  const [boosted,other]=demo.race.horses
  assert.equal(boosted.item,null)
  assert.equal(boosted.effect,'boost')
  assert.ok(boosted.v>other.v)
  assert.equal(other.effect,null)
  assert.equal(other.balance,0)
})
