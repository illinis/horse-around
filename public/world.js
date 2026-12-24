import { model } from './mesh.js'
import { pony } from './pony.js'
import * as farm from './farm.js'

const tree = model(farm.tree), pine = model(g=>farm.tree(g,1))
const flowers=model(farm.flowers), barn=model(farm.barn), hay=model(farm.hay)
const windmill=model(farm.windmill),hill=model(farm.hill),peak=model(farm.peak)
const cloud=model(farm.cloud)
export { tree,pine,flowers,barn,hay,windmill,hill,peak,cloud,disk }
const grass=model(g=>{
  for (let i=0;i<5;i++) {
    const d=(i-2)*.044
    g.face(i%2?'#5dae44':'#75bd36',[d,0,-d],[d+.07,0,-d],[d*2,.18-Math.abs(d),d])
  }
})

function disk(g,x,z,w,d,color,y=.01) {
  const pts=[]
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6
    pts.push([x+Math.cos(a)*w,y,z+Math.sin(a)*d])
  }
  g.face(color,...pts)
}
const shadow=model(g=>{
  disk(g,0,0,.79,1.43,'#7eb23c')
  disk(g,0,0,.59,1.21,'#719e33',.012)
})
const paddock=model(g=>{
  g.box(0,-.06,-20,160,.12,60,'#9cd54a')
  // A wide pasture with patches of clover.
  for(let i=0;i<255;i++) {
    const x=Math.sin(i*27.358)*8-2,z=Math.cos(i*32.43)*5
    disk(g,x,z,.15+(i%11)*.048,.065+(i%5)*.051,i%2?'#aee052':'#92cf43',.004+i*.00001)
    if(i%3===0 && (Math.abs(x)>1.8||Math.abs(z)>2)) g.add(grass,x,.01,z,0,i,0,.4+i%7*.09)
  }
  for(let i=-6;i<=6;i++) {
    g.add(peak,i*13,-5,-52-6*Math.sin(i),0,i,0,1,.60+.14*Math.sin(i*5),1)
    g.add(hill,i*9,-.45,-27-5*Math.sin(i*7),0,i,0,.92,.69+.19*Math.sin(i*61),1)
  }
  for(let i=-11;i<=11;i++) {
    g.add(i%3?pine:tree,i*2.45,0,-15+Math.cos(i*38)*3,0,i*13,0,.51+.17*Math.cos(i*39))
    if(i%2===0) g.add(hill,i*3,-1.32,-14+Math.cos(i*7),0,i,0,.47)
  }
  for(let i=-9;i<9;i++) {
    const x=1.67*i,z=-4.25-Math.abs(i+2)*.37
    g.box(x,.37,z,.115,.77,.12,'#a45e35',0,0,Math.sin(i)*.06)
    g.box(x,.766,z,.134,.06,.146,'#f4b870')
    const next=-4.25-Math.abs(i+3)*.37
    for(const y of [.246,.565]) g.box(x+.835,y,(z+next)*.5,1.72,.135,.078,'#d99657',0,Math.atan2(z-next,1.67))
    if(i%3===1 || i%4===-1) g.add(tree,x,0,z-1.74,0,i,0,.55+.15*Math.sin(i))
  }
  for(const [x,z,s] of [[-3,2,.66],[1.83,2.91,.97],[.56,3.4,.58],[-1.44,2.31,.53],[-5.39,1.4,.84],[-3.8,-1.7,.72],[2.44,.24,.71],[1.9,-2,.5],[-.96,3.25,.35],[-4.25,2.76,.47],[-.44,-2.63,.5]]) {
    g.add(flowers,x,.01,z,0,x*.19,0,s)
  }
})

export function titleWorld(scene,t) {
  const {width:w,height:h}=scene, ratio=w/h
  const phone=ratio<.94
  const ux=phone?.5:.5+.217*Math.min(1,1.65/ratio)
  const span=phone?Math.max(8.75,4.26/ratio):Math.max(4.99,8.05/ratio)
  scene.camera([0,1.68,8],[0,1.55,0],span,ux,phone?.533:.524,9,77)
  scene.draw(paddock)
  const half=span*ratio
  scene.draw(barn,(.065-ux)*half*2.24,0,-10.5,0,.37,0,.326)
  scene.draw(windmill,(.97-ux)*half*2.47,0,-12.6,0,-.23,0,.393)
  for(const [x,y,s] of [[.02,.236,1.07],[.31,.087,.52],[.551,.199,.76],[.74,.094,.54],[.99,.258,.9]]) {
    scene.draw(cloud,(x-ux)*half*3.75+.36*Math.sin(t*.24+x*8),( .52-y)*span*3.75+1.35,-22,0,x*.2,0,s)
  }
  scene.draw(hay,2.67,0,-2.7,0,-.33,0,.71)
  scene.draw(shadow,.06,0,0,0,.99,0,1+Math.sin(t*3.6)*.037)
  scene.push(-.043,.064,0,0,1.14+.049*Math.sin(t*1.42),0,1.02)
  pony(scene,0,t,null,true)
  scene.pop()
  scene.flush?.()
}

export function portraits(scene,count) {
  // Read all portraits from a single frame, then reuse the tiles in every dialog.
  const size=176, columns=4, span=2.033
  const tiles=document.createElement('canvas')
  tiles.width=tiles.height=columns*size
  scene.resize(tiles.width,tiles.height)
  scene.camera([0,2.37,130],[0,2.37,0],columns*span,.5,.5,140,160)
  for(let i=0;i<count;i++) {
    scene.push((i%4-1.5)*span-.69,(1.5-Math.floor(i/4))*span,0,0,.525)
    pony(scene,i,.5,null,false,false,true)
    scene.pop()
  }
  scene.flush?.()
  tiles.getContext('2d').drawImage(scene.canvas,0,0,tiles.width,tiles.height)
  return (canvas,i)=>{
    canvas.width=canvas.height=size
    canvas.getContext('2d').drawImage(tiles,i%4*size,Math.floor(i/4)*size,size,size,0,0,size,size)
  }
}
