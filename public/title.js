import { horse, INK, oval } from './horse.js'

// Limit the pixel budget on high-density and large displays.
export function fit(canvas, w, h, logicalWidth = w, logicalHeight = h) {
  const ratio = Math.min(canvas.id === 'logo' ? 2 : devicePixelRatio, 2, Math.sqrt(3500000 / (w*h)))
  canvas.width = Math.round(w*ratio)
  canvas.height = Math.round(h*ratio)
  const c = canvas.getContext('2d')
  c.setTransform(canvas.width/logicalWidth,0,0,canvas.height/logicalHeight,0,0)
  return c
}

export function drawTitle(c) {
  c.save()
  c.translate(350,194)
  c.rotate(-.055)
  c.lineCap=c.lineJoin='round'
  c.textAlign='center'
  function word(text, y, w, height, angles, fill, shade) {
    c.font = '180px Lucky, Impact, sans-serif'
    const widths = [...text].map(letter=>c.measureText(letter).width)
    const total = widths.reduce((a,b)=>a+b,0)
    const metrics = c.measureText('H')
    const scale = height / metrics.actualBoundingBoxAscent
    const layers = [[19,25,INK],[11,24,INK],[0,25,INK],[16,6,'#a74b33'],[7,5,shade],[0,0,fill]]
    for (const [dy,stroke,color] of layers) {
      let x = -total/2
      for (let i=0;i<text.length;i++) {
        x+=widths[i]/2
        c.save()
        c.translate(x*w/total,y+dy+Math.pow(x/total,2)*49+(i%2?3:-2))
        c.rotate(angles[i]*.01745)
        c.scale(w/total*.912,scale)
        c.fillStyle=c.strokeStyle=color
        c.lineWidth=stroke
        if (stroke) c.strokeText(text[i],0,height/2/scale)
        c.fillText(text[i],0,height/2/scale)
        c.restore()
        x+=widths[i]/2
      }
    }
  }
  word('HORSE',-89,521,138,[-8,-3,2,-2,7],'#fff8df','#eab780')
  word('AROUND',58,618,131,[-7,-3,2,-3,1,6],'#ffdb39','#ff9629')
  for (const sign of [-1,1]) {
    c.save()
    c.scale(sign,1)
    c.translate(284,-65)
    c.strokeStyle=INK
    c.lineWidth=9
    c.beginPath()
    c.moveTo(7,-9); c.lineTo(38,-34)
    c.moveTo(13,9); c.lineTo(48,5)
    c.moveTo(14,28); c.lineTo(31,36)
    c.stroke()
    c.restore()
  }
  c.restore()
}

export function mascot(c, t) {
  c.clearRect(0,0,740,650)
  const bob = Math.sin(t*5)
  c.save()
  c.translate(377,356)
  oval(c,0,244,205+8*bob,21,'#51792440')
  // Dirt kicked up by the gallop.
  for (let i=0;i<5;i++) {
    const p = (t*1.5+i*.22)%1
    const x = -70-240*p
    const y = 227-56*Math.sin(p*3.14)-i*9
    c.globalAlpha = 1-p*p
    if (i%2) {
      oval(c,x,y,11,6,'#894825',4,.6+p*3)
    } else {
      oval(c,x,y,p*26,p*21,'#fff7d6')
      oval(c,x-18,y+7,p*18,p*16,'#fff7d6')
    }
  }
  c.globalAlpha=1
  c.translate(0,7*bob-17)
  c.rotate(-.035)
  c.lineCap='round'
  c.strokeStyle=INK
  c.lineWidth=6
  c.beginPath()
  c.moveTo(-214,53);c.lineTo(-294+bob*5,63)
  c.moveTo(-272,85);c.lineTo(-330+bob*9,93)
  c.moveTo(-125,-153);c.lineTo(-163+bob*4,-146)
  c.stroke()
  c.save()
  c.translate(235,-227)
  c.rotate(.09*bob)
  for (const [x,y,r] of [[15,-14,.5],[47,10,1.1],[22,28,1.45]]) {
    oval(c,x,y,6,13,'#e6fbff',4,r)
  }
  c.restore()
  horse(c,0,t)
  c.restore()
}
