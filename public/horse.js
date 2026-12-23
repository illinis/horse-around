// The same little puppet plays the title screen, previews and every lane.
export const INK = '#2b1b21'
export const coats = [
  { base: '#d87b3f', shade: '#ac4a27', hair: '#542c29', light: '#f6a453', name: 'Biscuit' },
  { base: '#bca1f5', shade: '#8664bc', hair: '#43305e', light: '#d9c5ff', name: 'Noodle' },
  { base: '#ffdd80', shade: '#d69847', hair: '#89452c', light: '#fff2b8', name: 'Butter' },
  { base: '#84d2c8', shade: '#429991', hair: '#254654', light: '#b4f3db', name: 'Pickle' }
]
const cream = '#fff7d9'
const pathCache = new Map()
function shape(ctx, d, fill, width = 7, stroke = INK) {
  let p = pathCache.get(d)
  if (!p) pathCache.set(d, p = new Path2D(d))
  if (fill) { ctx.fillStyle = fill; ctx.fill(p) }
  if (width) {
    ctx.lineWidth = width
    ctx.strokeStyle = stroke
    ctx.stroke(p)
  }
}
export function oval(ctx, x, y, w, h, fill, width = 0, rotation = 0) {
  ctx.beginPath()
  ctx.ellipse(x, y, w, h, rotation, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  if (width) {
    ctx.lineWidth = width
    ctx.strokeStyle = INK
    ctx.stroke()
  }
}

function eye(c, x, y, scale, dx, dy, blink) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  if (blink) {
    shape(c,'M-22 3Q0 16 22 3',null,7)
  } else {
    oval(c,0,0,28,32,'#fffef7',6,-0.17)
    oval(c,dx,dy,7.4,9,INK)
    oval(c,dx+2,dy-3,2,2,'white')
  }
  c.restore()
}

function head(c, color, t, fall, blink, portrait) {
  const a = coats[color]
  c.save()
  if (!portrait) {
    c.translate(96,-121)
    c.rotate(0.035 * Math.sin(t * 5) + fall * .45)
    c.translate(-96,121)
  }
  // The ears twitch independently.
  c.save()
  c.translate(137,-206)
  c.rotate(.1 * Math.sin(t * 3) - .28 * fall)
  shape(c,'M-15 15 Q-23 -31 2 -66 Q11 -78 17 -58 Q33 -5 11 13Z',a.base)
  shape(c,'M-3 -16 Q0 -41 6 -46 Q12 -29 6 -13Z',a.shade,0)
  c.restore()
  // Jaw, blaze, and the long bridge of the nose.
  const face = 'M62 -112 Q50 -175 93 -206 Q140 -238 191 -187 L269 -120 Q290 -86 246 -57 Q198 -26 148 -57 Q88 -43 62 -112Z'
  shape(c,face,a.base,0)
  shape(c,'M163 -174 Q178 -186 201 -173 L260 -124 L219 -94 Q204 -125 179 -132Z',cream,0)
  shape(c,'M125 -72 Q159 -57 193 -67 L212 -49 Q183 -38 145 -54Z',a.shade,0)
  shape(c, portrait ? face : 'M68 -168 Q79 -195 102 -210 Q140 -238 191 -187 L269 -120 Q290 -86 246 -57 Q198 -26 148 -57 Q123 -51 107 -66',null)
  // Smile and flapping tongue.
  shape(c,'M133 -105 Q150 -85 184 -92 L230 -87 Q224 -33 181 -42 Q150 -49 133 -105Z',INK,5)
  c.save()
  c.translate(186,-63)
  c.rotate(.2 * Math.cos(9*t) + .35*fall)
  shape(c,'M-3 -5 C-37 -12 -25 17 -55 12 C-76 9 -83 27 -67 39 Q-33 63 -9 27 Q4 9 10 2','#ff6a80',6)
  shape(c,'M-39 29 Q-17 26 -10 8',null,4,'#c73f5a')
  c.restore()
  shape(c,'M166 -91 L191 -87 L184 -67 Q181 -61 174 -64 L163 -69 Q158 -72 161 -78Z',cream,5)
  shape(c,'M190 -86 L212 -80 L208 -61 Q206 -55 199 -56 L187 -60 Q181 -61 184 -68Z','#fffef5',5)
  shape(c,'M123 -99Q125 -109 139 -111',null,5)
  oval(c,119,-117,12,6,'#f39568',0,-.35)
  // Big soft nose.
  shape(c,'M204 -120 C226 -147 263 -138 287 -115 C316 -86 296 -48 266 -41 Q218 -28 185 -65 C172 -81 179 -102 204 -120Z','#ffb38c')
  shape(c,'M185 -76 Q206 -47 244 -50 Q279 -50 295 -78 Q288 -44 253 -43 Q207 -40 185 -76Z','#ea876a',0)
  oval(c,224,-92,10,15,INK,0,.58)
  oval(c,275,-99,7,12,INK,0,-.57)
  oval(c,250,-124,11,4,'#ffd9ae',0,.22)
  for (const x of [236,246,253]) oval(c,x,x===246?-76:-70,2.5,2.5,'#ba624e')
  // A different expression for each runner.
  eye(c,180,-182,.89,color === 1 ? 9 : -6,color === 2 ? 8 : -2,blink)
  eye(c,130,-166,1.14,color === 3 ? -8 : 9,fall ? -13 : 4,blink)
  shape(c,color===1?'M102 -208L128 -200':'M96 -198Q103 -212 116 -211',null,6)
  shape(c,color===2?'M177 -219L194 -224':'M171 -220Q186 -225 193 -214',null,5)
  // Forelock and near ear.
  shape(c,'M74 -155 Q41 -190 79 -218 Q47 -218 37 -239 Q71 -230 84 -241 Q119 -263 153 -240 Q172 -229 161 -206 Q155 -193 144 -196 Q148 -215 122 -215 Q103 -215 94 -186 Q86 -158 74 -155Z',a.hair)
  shape(c,'M80 -226Q108 -249 134 -234 Q107 -236 80 -226Z','#ffffff35',0)
  c.save()
  c.translate(77,-190)
  c.rotate(.08*Math.sin(t*4))
  shape(c,'M9 -4 Q-9 -55 -53 -62 Q-63 -60 -58 -46 Q-44 -2 -7 4',a.base)
  shape(c,'M-11 -12Q-28 -16 -42 -45Q-22 -37 -11 -12','#f49a73',4)
  c.restore()
  c.restore()
}

export function portrait(canvas, color) {
  const c = canvas.getContext('2d')
  canvas.width = 196
  canvas.height = 196
  c.scale(.67,.67)
  c.translate(-12,302)
  c.lineCap = c.lineJoin = 'round'
  head(c,color,0,0,false,true)
}

// Round strokes form the limbs. The outer stroke stays continuous across each knee.
function leg(c,a,near,x,y,kx,ky,fx,fy,angle) {
  const fur = near ? a.base : a.shade
  c.beginPath()
  c.moveTo(x,y)
  c.quadraticCurveTo((x+kx)/2+3,(y+ky)/2,kx,ky)
  c.lineTo(fx,fy)
  c.lineWidth = 38
  c.strokeStyle = INK
  c.stroke()
  c.lineWidth = 24
  c.strokeStyle = fur
  c.stroke()
  oval(c,x,y,25,25,fur)
  c.beginPath()
  c.moveTo(fx+(kx-fx)*.36,fy+(ky-fy)*.36)
  c.lineTo(fx,fy)
  c.strokeStyle = near ? cream : '#e4c399'
  c.stroke()
  c.save()
  c.translate(fx,fy)
  c.rotate(angle)
  shape(c,'M-18 -6 Q-4 -2 13 -10 Q32 0 34 18 Q17 26 -21 22 Q-25 7 -18 -6Z','#413038',7)
  shape(c,'M-12 7L-13 14M-3 6L-4 13',null,3,'#85626a')
  c.restore()
}

export function horse(c, color, t, state = null) {
  const a = coats[color]
  const hero = !state
  const fall = state?.fall || 0
  const phase = t*5
  const wiggle = Math.sin(phase)
  const pitch = hero ? -.12 + wiggle*.027 : state.pitch
  const bounce = hero ? wiggle*6 : state.bounce*94 - 56*fall
  const stride = hero ? 1 : Math.min(1, state.v*.38)
  c.save()
  c.lineCap = c.lineJoin = 'round'
  c.translate(0, -bounce)
  c.rotate(pitch)
  // Flag-like tail.
  c.save()
  c.translate(-148,-31)
  c.rotate(.12 * wiggle - .2 * fall + (hero ? 0 : -.33))
  shape(c,'M7 12 C-21 -52 -75 -17 -102 -68 Q-108 -45 -89 -27 Q-121 -26 -142 -57 Q-145 -29 -121 -13 Q-148 -12 -156 -22 Q-134 38 -63 17 Q-24 5 -7 35Z',a.hair)
  shape(c,'M-50 1Q-90 12 -111 2Q-83 5 -60 -4Z','#ffffff40',0)
  shape(c,'M-90 -27 Q-79 -18 -69 -18',null,5)
  c.restore()

  const drawLeg = i => {
    const near = !(i%2)
    const rear = i<2
    const x = (rear?-112:60)+(near?-11:17)
    const y = near?44:36
    if (hero) {
      const kick = Math.sin(phase+.6*i)*9
      if (i===0) leg(c,a,near,x,y,-178,105,-249+kick,118+kick,1.01)
      if (i===1) leg(c,a,near,x,y,-45,103,-83,159+kick,.63)
      if (i===2) leg(c,a,near,x,y,108,114+kick,62+kick,179,.45)
      if (i===3) leg(c,a,near,x,y,161,57+kick,224,102+kick,-1.06)
      return
    }
    const lift = state.lift[i]
    const swing = stride*Math.sin(state.x*2.7+(i===0||i===3?0:Math.PI))
    // Ground the supporting hooves even while the torso tips and bobs.
    const dx = (near?-17:17) + (rear?-13:13) + 60*swing + lift*35
    const dy = 181 + bounce - 86*lift - fall*(rear?82:35)
    const fx = (x+dx)*Math.cos(pitch) + dy*Math.sin(pitch)
    const fy = dy*Math.cos(pitch) - (x+dx)*Math.sin(pitch)
    leg(c,a,near,x,y,(x+fx)*.5+(rear?-1:1)*(9+52*lift),(y+fy)*.5,fx,fy,
      -pitch+lift*(rear?.75:-.7)+fall)
  }
  drawLeg(1)
  drawLeg(3)

  // Windblown mane, then a single uninterrupted outline from rump to neck.
  shape(c,'M91 -195 Q72 -221 40 -209 Q-6 -193 -31 -218 Q-37 -186 -5 -182 Q-53 -158 -86 -186 Q-80 -148 -42 -148 Q-57 -128 -95 -134 Q-79 -93 -38 -106 L-61 -84 Q4 -58 43 -89Z',a.hair)
  shape(c,'M-36 -150Q-14 -153 -4 -164 M-71 -120Q-44 -116 -26 -131',null,5,'#ffffff32')
  const body = 'M103 -186 C59 -193 39 -138 12 -107 C-10 -82 -36 -79 -78 -88 C-162 -104 -204 -38 -172 28 C-151 76 -94 82 -46 89 Q54 107 98 58 Q119 35 113 -10 L118 -109 Q132 -166 103 -186Z'
  shape(c,body,a.base)
  shape(c,'M-166 30 Q-111 76 -28 69 Q54 69 75 44 Q57 83 -4 90 Q-138 83 -166 30',a.shade,0)
  shape(c,'M-153 -40Q-136 -80 -91 -75 Q-120 -69 -136 -44 Q-150 -30 -153 -40Z',a.light,0)
  shape(c,'M42 -112Q50 -133 69 -148Q58 -119 42 -112',a.light,0)
  for (let i=0;i<3;i++) oval(c,-116+i*12,i===1?-38:-26,4,6,a.shade,0,.5)
  drawLeg(0)
  drawLeg(2)
  head(c,color,t,fall,t%4.7<.105 || fall>.7,false)
  c.restore()
}
