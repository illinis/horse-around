import { createRace, stepRace, DT } from './race.js'
import { coats, fillRoster } from './roster.js'
import { drawTrack, laneSurface, side, shadow, grass, obstacles, ahead, place } from './track.js'
import { tree, pine, barn, hill, cloud, disk } from './world.js'
import { model } from './mesh.js'
import { pony } from './pony.js'
import { itemModels } from './tutorial-items.js'
import { raceWarning } from './hud.js'

const obstacleCards = ['hurdle','runner','oil','box']

// Each example is a private race. On practice cards, player input replaces
// the example rider's keys without affecting the real race or lobby.
export function createDemo(topic,color) {
  const obstacle = obstacleCards.includes(topic)
  const field = topic==='race' || topic==='finish'
  const advanced = topic==='rhythm' || topic==='balance'
  const players = fillRoster([{color}],field ? 4 : topic==='items' ? 2 : 1)
  const race = createRace(players,()=>.12,obstacle || topic==='items' ? 'hard' : advanced ? 'medium' : 'easy')
  const horse = race.horses[0]
  if (obstacle) {
    race.course = [{type:topic,x:25}]
    horse.x = 19
    horse.v = 3.2
  } else {
    race.course = []
    if (topic==='finish') race.time = 24
    for (const [i,h] of race.horses.entries()) {
      h.x = topic==='finish' ? 92-i*1.1 : field ? 0 : 12
    }
  }
  return { topic, color, race, players, horse, obstacle, field, masks:[0], pair:9,
    passed:null, missed:false, jumped:false, used:null, taps:[0] }
}

// Each item gets a fresh target so players can immediately try another one.
export function tryItem(demo,item) {
  Object.assign(demo,createDemo('items',demo.color))
  demo.used = item
  demo.horse.item = item
  demo.race.horses[1].x += 1.5
  for (const h of demo.race.horses) h.v = 3.6
  stepDemo(demo,0,64)
}

export function stepDemo(demo,input,taps=0) {
  const { topic, horse:h, race, masks } = demo
  if ((topic==='items' && !demo.used) || topic==='setup' || topic==='lobby') {
    race.time += DT
    return false
  }
  if (input !== undefined && !demo.obstacle && topic!=='items') {
    masks[0] = input
  } else if (topic==='legs') {
    const step = race.time / .9
    masks[0] = step%1 < .62 ? 1 << (Math.floor(step)%4) : 0
  } else {
    // Rush a few beats on purpose, then demonstrate recovery.
    const rush = topic==='balance' && race.time%6 < 1.08
    if (h.rhythm >= (rush ? .53 : .97)) demo.pair ^= 15
    masks[0] = demo.pair
  }
  // On obstacle cards only the gait is automatic. Keep quick taps between frames.
  if (demo.obstacle) masks[0] |= input & (16|32|64)
  demo.taps[0] = taps
  stepRace(race,DT,masks,demo.taps)
  if (topic==='items') {
    if (race.time>=1.75) demo.used=null
    return false
  }
  if (demo.obstacle) {
    if (h.air) demo.jumped=true
    if (h.down) demo.missed=true
    // Keep the carrot until the player spends it, even if they stop to read.
    if (topic==='box' && h.item && h.x>70) h.x-=30
    if (demo.passed===null) race.time%=60
    if (h.next && !h.item && demo.passed===null) demo.passed = race.time
    return demo.passed!==null && race.time-demo.passed>1.6
  }
  if (topic==='finish') return race.done || (h.finish!==null && race.time-h.finish>1)
  if (topic==='race') return race.time>12
  if (h.x>80) h.x-=60
  race.time%=60
  return false
}

export function demoCue(demo,action) {
  const { topic, horse:h, race } = demo
  if (demo.field) {
    const position = 1 + race.horses.filter(other=>ahead(other,h)).length
    return place(position)+' / 4   ·   '+Math.floor(h.x)+' m   ·   '+Math.round(h.v*3.6)+' km/h   ·   '+(h.finish||race.time).toFixed(1)+' s'
  }
  if (topic==='setup') return '100 m race   ·   4–16 horses'
  if (topic==='lobby') return 'Host   +   Friends   +   Bots'
  if (demo.used) {
    const rival = coats[demo.players[1].color].name
    if (demo.used==='pie') return 'Splat! '+rival+' slows down'
    if (demo.used==='bell') return rival+' is dizzy!'
    return 'Carrot boost!'
  }
  if (!demo.obstacle) return ''
  if (demo.missed) {
    if (topic==='hurdle') return demo.jumped ? 'Jumped too early!' : 'Clipped the hurdle!'
    return topic==='runner' ? 'Missed the stop!' : 'Slipped on oil!'
  }
  if (h.item) return 'Carrot collected!'
  if (h.slide && !h.braking) return 'Sliding!'
  if (h.braking && !h.next && !action && !h.slide) return 'Too early! Release brake'
  if (topic==='runner' && h.next && !h.braking) return 'Safe crossing!'
  return raceWarning(h,race.course[h.next],action) || (h.jump ? 'Jump!' : 'Clear!')
}

let items
function showItems(scene,t) {
  items ??= itemModels()
  const span = Math.max(1.86,4.85*scene.height/scene.width)
  scene.camera([0,.65,8],[0,0,0],span)
  items.forEach((mesh,i)=>{
    scene.draw(mesh,(i-1)*span*scene.width/scene.height/3,.046*Math.sin(3*t+i),0,0,.22*Math.sin(2*t+i))
  })
}

let stableShadow
function showStable(scene,topic,color,t) {
  stableShadow ??= model(g=>disk(g,0,0,.75,1.1,'#74b449'))
  const count = topic==='setup' ? 4 : 3
  const span = Math.max(4.98,count*1.96*scene.height/scene.width)
  scene.camera([0,2.2,8],[0,1.5,0],span,.5,.57)
  scene.draw(grass)
  for (const s of [-1,1]) {
    scene.draw(hill,6*s,-.5,-13,0,s,0,1,.6,1)
    scene.draw(cloud,6*s,3,-9,0,0,0,.62)
    scene.draw(tree,5*s,0,-2,0,0,0,.8)
  }
  for (let i=0;i<count;i++) {
    const x=(i-(count-1)/2)*1.93
    scene.push(x,0,0,0,-x*.1)
    scene.draw(stableShadow)
    pony(scene,(color+i)%coats.length,t+i,null,false,i===0)
    scene.pop()
  }
}

function showStride(scene,demo,t) {
  const {horse:h,color,obstacle,race} = demo
  const z = -h.x
  const span = obstacle ? Math.max(5.8,9.7*scene.height/scene.width) : 4.2
  scene.camera([8,3.25,z-(obstacle ? 6 : 3.6)],[0,obstacle ? 1.77 : 1.4,z],span,obstacle ? .27 : .48,.52,14,46)
  scene.draw(grass)
  scene.draw(laneSurface)
  scene.draw(side,-1.575,0,0,0,0,0,-1,1,1)
  scene.draw(laneSurface,3.15)
  for (let i=-1;i<=1;i++) {
    scene.draw(hill,-24,-1,z-12+i*15,0,i,0,1,.69,1)
    scene.draw(cloud,-18,3,z-11+i*13,0,1.57,0,.74)
  }
  const offset = Math.floor(h.x/15)*15
  for (let i=-1;i<=2;i++) {
    const depth = -offset-i*15
    scene.draw(tree,-6,0,depth,0,0,0,.7)
    scene.draw(pine,-7,0,depth+2,0,0,0,.55)
    scene.draw(barn,-10,0,depth-7,0,1.26,0,.46)
  }
  if (obstacle) obstacles(scene,race.course,0,h,t,h.x)
  scene.draw(shadow,0,0,z)
  scene.push(0,0,z,0,Math.PI)
  pony(scene,color,t,h,false,true)
  scene.pop()
}

export function drawDemo(scene,demo) {
  const {topic,color,race,players} = demo
  const t = race.time
  if (demo.field || demo.used) return drawTrack(scene,players,race.horses,0,t,'easy',!!demo.used)
  if (topic==='items') showItems(scene,t)
  else if (topic==='setup' || topic==='lobby') showStable(scene,topic,color,t)
  else showStride(scene,demo,t)
  scene.flush?.()
}
