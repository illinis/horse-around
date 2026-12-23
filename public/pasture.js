import { INK, oval } from './horse.js'

function path(c, d, fill, stroke, width = 4) {
  const p = new Path2D(d)
  if (fill) { c.fillStyle = fill; c.fill(p) }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p) }
}

function cloud(c,x,y,s) {
  c.save()
  c.translate(x,y)
  c.scale(s,s)
  path(c,'M-119 6 Q-119 -13 -89 -14 C-96 -51 -55 -66 -34 -46 C-23 -117 76 -107 72 -36 Q105 -43 109 -19 Q151 -19 149 4 Q35 12 -119 6','#fffdf1')
  path(c,'M-118 4 Q-110 -7 -81 -5 Q-67 -32 -39 -22 Q-21 -44 -3 -22 Q44 -44 63 -17 Q98 -30 111 -11 Q134 -10 148 4 Q31 15 -118 4','#e5f7ec')
  oval(c,-139,6,11,5,'#fffdf1')
  oval(c,103,20,35,4,'#fffdf1')
  c.restore()
}

function barn(c,x,y,s) {
  c.save()
  c.translate(x,y)
  c.scale(s,s)
  const line = '#764738'
  path(c,'M32 -12V-121 Q55 -160 78 -121V-8Z','#efca9e',line)
  path(c,'M64 -122V-12H77V-122Z','#d6a775')
  path(c,'M26 -118Q54 -174 84 -118Z','#577787',line)
  path(c,'M32 -103H78 M32 -86H78',null,line,2)
  path(c,'M-82 -2V-67L-65 -99L-18 -116L40 -68V-2Z','#ed6950',line)
  path(c,'M-82 -66L-35 -60V-2H-82Z','#c4493b')
  path(c,'M-95 -64L-74 -102L-30 -122L11 -112L46 -69L37 -63L8 -94L-12 -101L-31 -87L-40 -57Z','#40566b',line)
  path(c,'M-40 -57L-28 -91L-8 -106L14 -94L37 -63 M-32 -59V-3 M33 -61V-2 M-73 -60V-3',null,'#ffefd0',6)
  path(c,'M-14 -64H5V-82H-14Z M-20 -4V-45H20V-4 M-18 -42L18 -5 M18 -42L-18 -5','#974032','#ffefd0',4)
  c.restore()
}

function tree(c,x,y,s) {
  c.save()
  c.translate(x,y)
  c.scale(s,s)
  path(c,'M-7 0L-5 -65H4L8 0Z','#976539')
  path(c,'M-13 -29C-55 -22 -56 -67 -35 -73C-36 -102 -19 -129 2 -129C31 -129 33 -100 34 -88C65 -64 38 -25 12 -28Z','#49985d')
  path(c,'M-44 -57Q-46 -68 -35 -74C-30 -133 12 -147 27 -107Q16 -102 19 -88Q-19 -100 -20 -66Q-37 -69 -44 -57','#80bd50')
  c.restore()
}

function daisy(c,x,y,s) {
  c.save()
  c.translate(x,y)
  c.scale(s,s)
  path(c,'M0 0Q5 -26 -6 -32 M0 -4Q14 -17 22 -15 M0 -3Q-14 -14 -18 -11',null,'#4b9239',5)
  c.translate(-6,-32)
  for(let i=0;i<6;i++) {
    c.rotate(Math.PI/3)
    oval(c,0,-8,5.2,8,'#ffffed')
  }
  oval(c,0,0,6,6,'#ffb91d')
  c.restore()
}

function fence(c,x,y,s,flip) {
  c.save()
  c.translate(x,y)
  c.scale(flip?-s:s,s)
  const outline = '#73422a'
  for (const dy of [-74,-36]) {
    c.save()
    c.translate(0,dy)
    path(c,'M-35 -8 L154 13L344 22L465 21L465 36L344 40L154 32L-35 15Z','#ce8646',outline,4)
    path(c,'M-35 -3L154 17L344 26L462 25',null,'#ffc775',4)
    c.restore()
  }
  for(const [xx,yy,angle,k] of [[42,8,-.11,1],[202,25,.07,.91],[344,33,-.05,.8],[455,35,.1,.73]]) {
    c.save()
    c.translate(xx,yy)
    c.rotate(angle)
    c.scale(k,k)
    path(c,'M-16 9L-18 -100L-1 -113L16 -106L18 9Z','#e49d51',outline,4)
    path(c,'M-12 -93L-9 -95L-9 -16 M-14 -99L-1 -109L12 -104',null,'#ffce80',5)
    path(c,'M6 -100L11 -102L14 -8L6 0Z','#b66c3b')
    for (const v of [-71,-26]) oval(c,0,v,3.3,3.3,outline)
    c.restore()
  }
  c.restore()
}

// Static layers are repainted only after a resize or a change of screen.
export function meadow(c,w,h,track) {
  c.save()
  c.lineJoin = c.lineCap = 'round'
  const narrow = w < h*.94
  const horizon = track ? h : narrow ? Math.min(.61*h,.47*h+.26*w) : Math.min(.74*h,.45*h+.2*w)
  const size = Math.min(w/(narrow?800:1440),horizon/530)
  const sky = c.createLinearGradient(0,0,0,horizon)
  sky.addColorStop(0,'#73cef4')
  sky.addColorStop(.72,'#b8edff')
  sky.addColorStop(1,'#fffad9')
  c.fillStyle=sky
  c.fillRect(0,0,w,h)
  for(const [x,y,s] of [[.012,.34,1.3],[.32,.14,.5],[.565,.31,.81],[.974,.48,1.31],[.69,.11,.45],[.21,.69,1],[.47,.77,1.4]]) {
    cloud(c,w*x,y*horizon,s*size)
  }
  for(const [x,y,s] of [[.46,.185,1],[.488,.15,.64],[.894,.23,.86]]) {
    c.save()
    c.translate(x*w,y*horizon)
    c.scale(size*s,size*s)
    path(c,'M-16 -5Q-5 -7 0 3Q5 -6 17 -8',null,'#36738b',4)
    c.restore()
  }
  c.save()
  c.translate(0,horizon)
  c.scale(w/1440,size)
  path(c,'M0 -156Q140 -206 373 -107Q570 -182 793 -85Q1001 -185 1170 -120Q1350 -197 1440 -199V40H0Z','#85cba5')
  path(c,'M0 -102Q290 -149 457 -62Q710 -154 973 -62Q1300 -149 1440 -124V30H0Z','#6cb588')
  path(c,'M0 -38Q245 -141 435 -73T965 -59Q1113 -59 1224 -104T1440 -83V45H0Z','#a7d95f')
  path(c,'M0 -65 Q190 -128 457 -31T963 -16Q1162 -110 1440 -38V50H0Z','#83c751')
  c.restore()
  for(const [x,y,s] of [[.004,-73,.71],[.143,-69,.61],[.195,-61,.4],[.38,-34,.46],[.401,-31,.34],[.93,-66,.84],[.975,-62,1.24],[.83,-45,.56],[.558,-38,.52]]) {
    tree(c,x*w,horizon+y*size,s*size)
  }
  if (!narrow || track) barn(c,.061*w,horizon-size*77,.77*size)
  // Distant hedges.
  for (let i=0;i<60;i++) {
    const y = Math.sin(i*1.72)
    oval(c,w*i/58,horizon-size*(21+y*5),w*.024,(y*9+24)*size,i%3?'#559e47':'#62aa47')
  }
  const grass = c.createLinearGradient(0,horizon,0,h)
  grass.addColorStop(0,'#c4e969')
  grass.addColorStop(1,'#94d340')
  c.fillStyle=grass
  c.fillRect(0,horizon-size*22,w,h-horizon+size*22)
  if (track) { c.restore(); return }
  fence(c,0,horizon+size*3,size,false)
  fence(c,w,horizon+size*3,size,true)
  c.translate(0,horizon)
  c.scale(w/1440,(h-horizon)/190)
  path(c,'M0 0 Q144 10 218 35 Q374 60 558 37 Q803 19 980 30 Q1272 47 1440 3V193H0Z','#b0e454')
  path(c,'M0 79 Q205 51 472 116 Q642 163 946 129 Q1150 109 1440 75V200H0Z','#9ed846')
  path(c,'M0 130 Q137 110 414 193H0Z M978 192Q1275 97 1440 124V195Z','#86c83c')
  c.restore()
  c.save()
  c.lineCap = c.lineJoin = 'round'
  for (let i=0;i<64;i++) {
    const x = (i*.618 % 1)*w
    const row = i*17%43 / 46
    const y = horizon+(h-horizon)*(.14+.88*row)
    const s = (.48+row*.82)*size
    c.save()
    c.translate(x,y)
    c.scale(s,s)
    if (i%3===0) {
      path(c,'M-12 -9L-3 0L-3 -15L3 -2L12 -9',null,'#73b933',4)
    } else {
      oval(c,0,0,17+i%11,3,i%2?'#caeb61':'#8aca40')
    }
    c.restore()
  }
  for (const [x,y,s] of [[.028,.923,.9],[.078,.977,1.24],[.102,.956,.85],[.177,.82,.49],[.37,.963,.61],[.46,.88,.7],[.48,.895,.51],[.828,.955,.78],[.92,.882,.66],[.95,.95,1.2],[.983,.935,.81]]) {
    daisy(c,x*w,y*h,size*s)
  }
  c.restore()
}
