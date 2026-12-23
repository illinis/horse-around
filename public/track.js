import { fit } from './title.js'
import { horse, INK, oval } from './horse.js'
import { LENGTH } from './race.js'
import { meadow } from './pasture.js'

export const place = n => ['1st','2nd','3rd','4th'][n-1]
export function ahead(a,b) {
  return (a.finish ?? Infinity) < (b.finish ?? Infinity) || a.x > b.x
}

let c, w, h, top, bottom, small
const sand = ['#f7c483','#efb677']
export function layoutTrack(bg, runners, width, height, lanes) {
  w = width
  h = height
  small = w < 615
  top = Math.round(Math.max(Math.min(85,h*.2), h*(lanes < 4 ? .25 : .215)))
  bottom = h - Math.min(h*.22, Math.max(117, h*.173))
  c = fit(runners,w,h)
  c.lineJoin = c.lineCap = 'round'
  meadow(bg,w,top,true)
  // The rails and lane dividers are stationary.
  bg.fillStyle = '#a9dc51'
  bg.fillRect(0,bottom,w,h-bottom)
  bg.fillStyle = '#93cc41'
  for (let i=0;i<w;i+=77) oval(bg,i,bottom+14+17*Math.cos(i),18,3,'#94ce40')
  for(const y of [top-14,top-7]) {
    bg.fillStyle='#996342'
    bg.fillRect(0,y,w,5)
    bg.fillStyle='#ffcd8d'
    bg.fillRect(0,y,w,2)
  }
  bg.fillStyle='#aa6e45'
  for(let i=0;i<w;i+=66) bg.fillRect(i,top-18,6,18)
  bg.fillStyle='#ac693e'
  bg.fillRect(0,top-2,w,bottom-top+9)
  const lane = (bottom-top)/lanes
  for(let i=0;i<lanes;i++) {
    bg.fillStyle=sand[i%2]
    bg.fillRect(0,top+i*lane,w,lane+.6)
  }
}

// The camera follows the pack, widening only when a runner pulls ahead.
export function drawTrack(players, horses, self, t) {
  const lane = (bottom-top)/players.length
  const nameSpace = small ? Math.min(27,lane*.32) : 0
  const scale = Math.min((lane-nameSpace)/527,w/(small?2170:2600))
  const label = small ? 0 : Math.min(140,w*.138)
  const start = label+scale*310+9
  const end = w-scale*307-10
  let first = 0, last = LENGTH
  for(let i=0;i<horses.length;i++) {
    if (!players[i].left) {
      first = Math.max(first,horses[i].x)
      last = Math.min(last,horses[i].x)
    }
  }
  const span = Math.min(LENGTH,Math.max(w<700?12:20,(first-last)*1.33))
  const from = Math.max(0, Math.min(LENGTH-span,last-(span-first+last)*.30))
  const unit = (end-start)/span
  const origin = start-from*unit
  c.clearRect(0,0,w,h)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const font = Math.max(12,Math.min(19,lane*.18))
  c.font = font+'px Lilita, sans-serif'
  // Meter boards scroll with the course.
  const step = [5,10,20,25,50,100].find(m=>m*unit>font*4.7) || 100
  for (let m=0; m<=LENGTH; m+=step) {
    const x = Math.round(origin+unit*m)
    if (x < -44 || x > w+44) continue
    if (m===LENGTH || m===0) {
      if (m===LENGTH) {
        const tile = Math.min(lane*.085,14)
        for (let y=top,j=0;y<bottom;y+=tile,j++) {
          for(let k=-1;k<=1;k++) {
            c.fillStyle = (j+k)%2 ? INK : '#fff9de'
            c.fillRect(x+k*tile,y,tile+.5,Math.min(tile+.5,bottom-y))
          }
        }
      } else {
        c.fillStyle = '#fff6ce'
        c.fillRect(x-4,top,8,bottom-top)
      }
    }
    const title = m===0 ? 'START' : m===LENGTH ? 'FINISH' : m+' m'
    const width = c.measureText(title).width+16
    c.lineWidth = 2.5
    c.strokeStyle = INK
    c.fillStyle = m%LENGTH ? '#fff7e1' : '#ffda3c'
    c.beginPath()
    c.roundRect(x-width/2,top-font-12,width,font+8,5)
    c.fill();c.stroke()
    c.fillStyle = INK
    c.fillText(title,x,top-font*.5-7)
  }

  for(let i=0;i<players.length;i++) {
    const floor = top+lane*(i+1)
    c.fillStyle = '#fff1c2'
    if(i!==players.length-1) {
      for (let j=origin%56-56;j<w;j+=56) c.fillRect(j,floor-2,33,4)
    }
    for(let j=0;j<w/40+3;j++) {
    const dx = j*44+((origin%132+132)%132)-96
      const dy = .12+.78*Math.abs(Math.cos((j%3+1)*4+i))
      oval(c,dx,floor-dy*lane,j%3?4:8,1.7,'#9f603339')
    }
    const p = players[i], runner = horses[i]
    if(p.left) c.globalAlpha=.42
    const x = origin+unit*runner.x
    const y = floor - (lane-nameSpace-476*scale)*.5 - scale*202
    c.save()
    c.translate(x,y)
    c.scale(scale,scale)
    oval(c,-5,201,215,22,'#73341846')
    if (runner.v>.65) {
      for (let j=0;j<6;j++) {
        const f = (t*2.7+.167*j)%1
        oval(c,-122-f*186,190-f*43-15*Math.sin(j),33*f,26*f,'#fff6cc99')
      }
    }
    horse(c,p.color,t+i*.43,runner)
    if (runner.fall>.3) {
      c.fillStyle='#ffdd28'
      c.strokeStyle=INK
      c.lineWidth=10
      c.font='bold 78px sans-serif'
      for(let j=0;j<3;j++) {
        const a = j*2.09+t*7
        c.strokeText('★',170+105*Math.cos(a),-75+40*Math.sin(a))
        c.fillText('★',170+105*Math.cos(a),-75+40*Math.sin(a))
      }
    }
    c.restore()

    // Keep lane labels legible even when everyone's still on the starting line.
    const name = i===self ? 'YOU' : p.name
    const f = small ? 13 : Math.max(13,Math.min(20,w*.016))
    c.font = f+'px Lilita, sans-serif'
    const width = Math.min(small?88:label-10,c.measureText(name).width+22)
    const left = small ? Math.min(w-width-5,Math.max(5,x-width*.5)) : 9
    const center = small ? floor-lane+15 : floor-lane*.5
    c.beginPath()
    c.roundRect(left,center-f*.87,width,f*1.74,7)
    c.fillStyle = i===self ? '#ffdb3f' : '#fff5da'
    c.strokeStyle = INK
    c.lineWidth=2.5
    c.fill();c.stroke()
    c.fillStyle=INK
    c.fillText(name,left+width*.5,center+1,width-10)
    c.globalAlpha=1
  }
}
