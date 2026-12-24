import { model } from './mesh.js'
import { pony } from './pony.js'
import { tree, pine, flowers, barn, hay, windmill, hill, peak, cloud, disk } from './world.js'
import { courseFor, LENGTH } from './race.js'

export const place = n => n + (n===1?'st':n===2?'nd':n===3?'rd':'th')
export function ahead(a,b) {
  return (a.finish ?? Infinity) < (b.finish ?? Infinity) || a.x > b.x
}

const LANE=3.15
const white='#fff8df', ink='#312934', red='#ee3932',gold='#ffcb21'
// Human players start near the middle of the field. Lane assignment is identical on every client.
const lane = (i,count) => LANE*((i%2?1:-1)*Math.ceil(i/2)-(count%2?0:.5))
const shadow = model(g=>disk(g,0,0,.685,1.4,'#be7647',.032))
const dust = model(g=>g.ball(0,0,0,1,1,1,'#ffe1a6',5,3))
const star = model(g=>{
  for(let i=0;i<5;i++){
    const a=i*2*Math.PI/5
    g.rod(0,0,0,.15*Math.cos(a),.15*Math.sin(a),0,.065,0,gold,5)
  }
})
const hurdle = model(g=>{
  for(const s of [-1,1]) {
    g.box(s*1.285,.45,0,.14,.9,.18,white)
    g.box(s*1.285,.045,0,.225,.09,.71,red)
    g.box(s*1.285,1,0,.185,.21,.215,red)
  }
  for(let i=-4;i<=4;i++) {
    g.box(i*.274,.781,0,.274,.19,.135,i%2?white:red)
    g.box(i*.274,.418,0,.274,.125,.10,i%2?red:white)
  }
})
const oil = model(g=>{
  disk(g,0,-1.1,1.19,1.49,'#292439',.026)
  disk(g,-.23,-1.29,.83,.76,'#423665',.027)
  disk(g,-.403,-1.46,.47,.304,'#48adb0',.029)
  disk(g,.68,-.662,.185,.29,'#a865b6',.028)
  disk(g,.82,.26,.21,.14,'#272336',.027)
  disk(g,-.98,-2.166,.23,.16,'#272336',.027)
})
const crate = model(g=>{
  // A strapped gold parcel with a raised, four-point sparkle.
  g.box(0,0,0,.87,.87,.87,'#ffaf1a')
  for(const s of [-1,1]){
    g.box(s*.329,0,0,.106,.92,.933,'#ad5030')
    g.box(0,s*.329,0,.94,.106,.945,'#ed7041')
    g.box(0,0,s*.46,.32,.32,.06,'#fff6dd',0,0,Math.PI/4)
    for(const side of [-1,1]) g.box(side*.329,s*.329,.49,.061,.061,.061,gold)
  }
})
const runner = model(g=>{
  g.box(0,.983,0,.455,.65,.285,'#ff553d')
  g.box(0,1.033,0,.465,.148,.305,white)
  g.box(0,1.512,0,.422,.453,.408,'#ffb47d')
  g.box(0,1.753,0,.483,.138,.46,'#2788be')
  g.box(0,1.697,.242,.48,.062,.207,'#1e5f92')
  for(const s of [-1,1]) g.box(s*.096,1.53,.205,.036,.075,.035,ink)
  g.box(0,1.418,.208,.094,.056,.035,ink)
})
const arm = model(g=>{
  g.box(0,-.151,0,.139,.323,.137,'#ff703f')
  g.box(0,-.296,.134,.129,.128,.349,'#ffb47d')
})
const leg = model(g=>{
  g.box(0,-.286,0,.157,.64,.187,'#406295')
  g.box(0,-.628,.074,.183,.139,.328,white)
})
const laneSurface = model(g=>{
  const left=-LANE*.5
  g.box(0,-.082,-50,LANE,.16,126,'#e9aa6d')
  for(let i=-6;i<59;i++) {
    const z=-i*2
    g.box(left,.004,z,.063,.009,1.08,'#fff5cf')
    // Embedded gravel gives a strong moving texture even at low speed.
    const x=Math.sin(i*38)*1.15
    g.face(i%2?'#e4a567':'#da9859',[x,.007,z],[x+.12,.007,z-.118],[x+.20,.007,z+.012])
  }
  g.box(0,.012,0,LANE,.014,.18,white)
  for(let i=0;i<8;i++) for(let j=0;j<3;j++) {
    const x=left+LANE*(i+.5)/8,z=-LENGTH-j*.39375
    g.face((i+j)%2?ink:white,[x-.197,.023,z-.197],[x+.197,.023,z-.197],[x+.197,.023,z+.197],[x-.197,.023,z+.197])
  }
})
const side = model(g=>{
  g.box(2.35,-.061,-50,4.68,.112,126,'#a9d54e')
  g.box(.01,.011,-50,.105,.016,126,white)
  for(const h of [.282,.582]) g.box(.52,h,-50,.105,.125,126,'#db9659')
  for(let i=-4;i<39;i++) {
    const z=-3*i
    g.box(.52,.396,z,.157,.791,.15,'#a46440')
    g.box(.52,.812,z,.193,.098,.194,'#fae0a0')
  }
  for(let i=0;i<=10;i++) {
    const z=-10*i
    g.rod(.62,0,z,.62,3.13,z,.054,.045,ink,5)
    const flag=i%2?red:gold
    g.face(flag,[.62,3.12,z],[.62,2.36,z],[1.79,2.796,z+.22])
  }
})
const arch = model(g=>{
  g.box(0,4.2,0,LANE,.837,.27,red)
  for(let i=0;i<8;i++) for(let j=0;j<2;j++){
    g.box(-LANE/2+(i+.5)*LANE/8,4.01+j*.38,.147,LANE/8,.38,.044,(i+j)%2?ink:white)
  }
})
const archPost=model(g=>{
  g.box(0,2.29,0,.32,4.56,.29,white)
  for(let i=0;i<5;i++) g.box(0,i+.29,0,.335,.43,.301,red)
})
const grass=model(g=>g.box(0,-.25,-57,210,.46,198,'#96d74b'))

function countryside(scene,edge,z) {
  scene.draw(grass)
  for(let i=-4;i<=4;i++){
    scene.draw(peak,i*16,-5,z-72+Math.sin(i)*4,0,i,0,1.37,.65+.16*Math.sin(i*5),1)
    scene.draw(cloud,i*12,7+Math.sin(i*15)*2,z-38,0,i*.08,0,1.12)
  }
  for(let i=-3;i<=3;i++) scene.draw(hill,i*14,-.2,-134+Math.cos(i)*3,0,i,0,1.22)
  for(const s of [-1,1]){
    scene.draw(side,s*edge,0,0,0,0,0,s,1,1)
    scene.draw(archPost,s*edge,0,-LENGTH)
    const from=Math.max(-1,Math.floor((-z-10)/6))
    for(let i=from;i<20 && i*6<-z+55;i++) {
      const x=(edge+3+.7*Math.cos(i*57))*s, depth=-i*6+2
      scene.draw(i%3===0?tree:pine,x,0,depth,0,i,0,.86+.32*Math.sin(i*21))
      if(i*6<-z+22) scene.draw(flowers,s*(edge+1.3),0,depth-3,0,i)
      if(i%3===0) scene.draw(hay,s*(edge+1.7),0,depth+1,.0,s*.4)
      if(i%2===0) scene.draw(hill,s*(edge+16),-.5,depth,0,i,0,1.11,.8+.28*Math.cos(i),1.27)
    }
    for(let i=0;i<4;i++) {
      scene.draw(i%2?barn:windmill,s*(edge+7.8),0,-16-i*29-s*6,0,-s*.73,0,.77)
    }
  }
}

export { laneSurface, side, shadow, grass }

export function obstacles(scene,course,x,h,t,focus) {
  for(let index=0;index<course.length;index++) {
    const {type,x:at}=course[index], gap=at-h.x
    if(at-focus>40 || at-focus< -5) continue
    if(type==='hurdle') scene.draw(hurdle,x,0,-at)
    else if(type==='oil') scene.draw(oil,x,0,-at)
    else if(type==='box' && index>=h.next) {
      scene.draw(shadow,x,0,-at,0,0,0,.67,1,.36)
      scene.draw(crate,x,1.25+.185*Math.sin(t*4+x),-at,0,.48*Math.sin(t*2),.14*Math.sin(t*3))
    } else if(type==='runner' && gap<10 && gap>-.7 && index>=h.next) {
      const offset=Math.max(-1.45,Math.min(1.46,(gap-2.4)*.32)-h.yieldTime*5.5)
      scene.push(x+offset,0,-at,0,-1.03)
      scene.draw(shadow,0,0,0,0,0,0,.55,1,.29)
      scene.draw(runner,0,.08*Math.abs(Math.cos(10*t)),0)
      for(const s of [-1,1]){
        scene.draw(leg,.132*s,.765,0,.82*s*Math.sin(10*t))
        scene.draw(arm,.29*s,1.22,0,-.97*s*Math.sin(10*t))
      }
      scene.pop()
    }
  }
}

export function drawTrack(scene,players,horses,self,t,difficulty,closeUp=false) {
  const n=players.length, focus=horses[self].x
  const cx=lane(self,n), z=-focus, aspect=scene.width/scene.height
  const offset=Math.min(2.43,1+aspect*1.36)
  const span=aspect<.9?11.7:10.25
  if (closeUp) {
    // Frame both horses for the item lesson as one pulls away.
    const middle = -(horses[0].x+horses[1].x)/2
    scene.camera([1.4,3.7,middle+10],[0,1.52,middle],6,.5,.61,17,93)
  } else {
    scene.camera([cx+offset,4.94,z+7.97],[cx,1.14,z],span,.5,aspect<.9?.50:.55,17,93)
  }
  countryside(scene,n*LANE*.5,z)
  const course=courseFor(difficulty)
  for(let i=0;i<n;i++) {
    const x=lane(i,n), h=horses[i]
    scene.draw(laneSurface,x,0,0)
    scene.draw(arch,x,0,-LENGTH)
    obstacles(scene,course,x,h,t,focus)
    if(players[i].left || h.x<focus-7 || h.x>focus+46) continue
    if(Math.abs(x-cx)>4+aspect*(10+Math.max(0,h.x-focus))) continue
    scene.push(x,0,-h.x,0,Math.PI)
    scene.draw(shadow,0,0,0,0,0,0,1-h.jump*.23)
    pony(scene,players[i].color,t+i*.4,h,false,i===self)
    if(h.v>1 && h.jump<.1) {
      for(let j=0;j<4;j++) {
        const p=(t*2.1+.25*j)%1
        scene.draw(dust,(j%2?1:-1)*(.26+p*.29),.134+p*.235,-.74-1.45*p,p,p*4,0,.135*(1-p))
      }
    }
    if(h.fall>.22 || h.effect==='dizzy' || h.effect==='boost') {
      for(let j=0;j<4;j++) {
        const p=t*6+j*1.571
        scene.draw(star,.63*Math.cos(p),h.fall>.22?1.44:3.14,.89+.42*Math.sin(p),0,0,p)
      }
    }
    if (h.effect==='splat') {
      for(let j=0;j<6;j++) scene.draw(dust,.21*Math.sin(j*4),1.39+.16*Math.sin(j),-.63,.1,j,.12,.192)
    }
    scene.pop()
  }
  scene.flush?.()
}
