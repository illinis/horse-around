import test from 'node:test'
import assert from 'node:assert/strict'
import { model } from '../public/mesh.js'
import { SoftwareScene } from '../public/software.js'
import { drawTrack } from '../public/track.js'
import { titleWorld } from '../public/world.js'
import { coats, fillRoster } from '../public/roster.js'
import { hat, hatNames } from '../public/hats.js'
import { pony } from '../public/pony.js'
import { createRace, DT, stepRace } from '../public/race.js'

function scene() {
  const ctx = {
    createImageData: (width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
    putImageData(image) { this.frame = image }
  }
  const s = new SoftwareScene({getContext:()=>ctx})
  s.resize(320,200)
  return s
}

test('all 16 horses use their own cached accessory in portraits and races',()=>{
  assert.equal(coats.length,16)
  assert.equal(new Set(coats.map(c=>c.name)).size,16)
  assert.equal(new Set(coats.map(c=>c.base)).size,16)
  assert.equal(new Set(hatNames).size,16)
  const attachments=new Set()
  for (const [color] of coats.entries()) {
    const accessory=hat(color)
    attachments.add(accessory)
    assert.ok(accessory.data.length>0 && accessory.data.every(Number.isFinite))
    for (const portrait of [true,false]) {
      const drawn=[]
      pony({push(){},pop(){},draw(mesh){drawn.push(mesh)}},color,0,null,false,false,portrait)
      assert.ok(drawn.includes(accessory))
    }
  }
  assert.equal(attachments.size,16)
})

test('perspective depth hides the farther surface in either drawing order',()=>{
  const s = scene()
  const red = model(g=>g.box(0,0,0,1,1,1,'#ff0000'))
  const blue = model(g=>g.box(0,0,0,1,1,1,'#0000ff'))
  for (const nearFirst of [true,false]) {
    s.camera([0,0,6],[0,0,0],5)
    if (nearFirst) s.draw(red,0,0,1)
    s.draw(blue)
    if (!nearFirst) s.draw(red,0,0,1)
    const idx=(100*320+160)*4
    assert.ok(s.image.data[idx] > 128)
    assert.equal(s.image.data[idx+2],0)
  }
})

test('the title and a full Hard course render in 3D without WebGL',()=>{
  const s = scene()
  const roster=fillRoster([{id:'local',name:'Rider',color:2}],16)
  assert.equal(new Set(roster.map(p=>p.color)).size,16)
  const race=createRace(roster,()=>.5,'hard')
  const meshes=new Set()
  const draw=s.draw.bind(s)
  s.draw=(mesh,...args)=>{
    if (!meshes.has(mesh)) {
      assert.ok(mesh.data.every(Number.isFinite))
      meshes.add(mesh)
    }
    draw(mesh,...args)
  }
  titleWorld(s,1)
  assert.equal(s.depth,0)
  const home=s.pixels.slice()
  assert.ok(home.some(pixel=>pixel!==0))
  for(let i=0;i<60;i++) stepRace(race,DT,[9])
  drawTrack(s,roster,race.horses,0,1,'hard')
  assert.equal(s.depth,0)
  assert.ok(s.ctx.frame.data.some(n=>n!==0))
  assert.ok(s.pixels.some((color,i)=>color!==home[i]))
  assert.ok(s.zbuffer.every(Number.isFinite))
})
