// Static meshes, in metres. The local ground is y = 0 and fronts face +Z.
const cream = '#fff2cb'
const spruce = '#385269'
const timber = '#844831'
const red = '#e84c38'

// A beam in a vertical plane, specified by its endpoints.
function beam(g, x0, y0, x1, y1, z, thickness, depth, color) {
  const dx = x1 - x0, dy = y1 - y0
  g.box((x0+x1)/2, (y0+y1)/2, z, Math.hypot(dx,dy)+.045, thickness, depth,
    color, 0, 0, Math.atan2(dy,dx))
}

function windowPane(g, x, y, z, side = 0) {
  // The trim is one solid, with four panes placed on the outside face.
  g.box(x,y,z,side ? .1 : 1.09,1.09,side ? 1.09 : .1,cream)
  const point = (u,v) => side ? [x+side*.055,y+v,z-side*u] : [x+u,y+v,z+.055]
  for (const u of [-.42,.045]) for (const v of [-.42,.045]) {
    g.face('#38647b',point(u,v),point(u+.375,v),point(u+.375,v+.375),point(u,v+.375))
  }
}

export function barn(g) {
  const end = [[-3.5,0],[3.5,0],[3.5,2.92],[2.25,4.68],[0,5.48],[-2.25,4.68],[-3.5,2.92]]
  const roof = [[0,5.55],[2.28,4.74],[3.78,2.57]]
  for (const s of [-1,1]) {
    g.face(red,...end.map(([x,y])=>[s*x,y,s*4]))
    // Alternate broad painted boards on both side walls.
    for (let i=0;i<12;i++) {
      const a = s*(-4+i*2/3), b = s*(-4+(i+1)*2/3)
      g.face(i%2 ? '#cd3e34' : '#dc4431',[s*3.5,0,a],[s*3.5,2.93,a],
        [s*3.5,2.93,b],[s*3.5,0,b])
    }
    g.box(s*3.5,.13,0,.1,.26,8,'#933d35')
    for (const z of [-2,0,2]) windowPane(g,s*3.51,1.74,z,s)
    for (let i=0;i<2;i++) {
      const [x0,y0] = roof[i], [x1,y1] = roof[i+1]
      beam(g,s*x0,y0,s*x1,y1,0,.21,8.64,i ? spruce : '#466576')
      for (const z of [-4.34,4.34]) {
        beam(g,s*x0,y0-.04,s*x1,y1-.04,z,.22,.11,cream)
      }
    }
    for (const z of [-4,4]) g.box(s*3.46,1.48,z,.23,2.96,.2,cream)
  }
  g.box(0,5.59,0,.19,.13,8.77,spruce)

  // Double sliding doors with X braces and an upper hayloft.
  g.box(0,1.35,4.04,3.92,2.7,.12,'#b83229')
  g.box(0,2.76,4.17,4.34,.24,.24,cream)
  g.box(0,.1,4.14,4,.2,.12,cream)
  for (const x of [-1.97,0,1.97]) g.box(x,1.38,4.15,.18,2.76,.16,cream)
  for (const s of [-1,1]) {
    beam(g,s*.09,.17,s*1.88,2.62,4.13,.16,.09,cream)
    beam(g,s*.09,2.62,s*1.88,.17,4.13,.16,.09,cream)
    g.box(s*.23,1.4,4.2,.1,.28,.08,spruce)
  }
  windowPane(g,0,3.92,4.025)

  // Small vented cupola and folded pennant.
  g.box(0,5.73,.75,1,.98,1,cream)
  g.box(0,5.92,.75,1.02,.33,1.02,spruce)
  g.box(0,6.19,.75,1.28,.15,1.28,'#37485c')
  const rim = [[-.7,6.26,.05],[.7,6.26,.05],[.7,6.26,1.45],[-.7,6.26,1.45]]
  for (let i=0;i<4;i++) g.face('#476c7e',rim[i],rim[(i+1)%4],[0,6.85,.75])
  g.rod(0,6.7,.75,0,7.65,.75,.041,.041,timber,4)
  g.face('#ffbf22',[0,7.62,.75],[0,7.16,.75],[.55,7.27,.63],[.55,7.6,.63])
  g.face('#ffe348',[.55,7.6,.63],[.55,7.27,.63],[1.08,7.45,.84])
}

export function windmill(g) {
  g.rod(0,0,0,0,6.23,0,1.58,.95,cream,9)
  g.rod(0,0,0,0,.53,0,1.61,1.56,'#b94c37',9)
  g.rod(0,6.17,0,0,7.51,0,1.39,0,red,9)
  g.rod(0,6.02,0,0,6.2,0,1.33,1.36,timber,9)
  g.box(0,.82,1.48,.86,1.64,.28,'#683d32')
  windowPane(g,0,3.41,1.29)
  g.rod(0,6,0,0,6,1.72,.31,.28,timber,8)
  // Four linen sails, each offset to the same side of its spar.
  for (let i=0;i<4;i++) {
    const angle = i*Math.PI/2+.57
    const a = Math.cos(angle), b = Math.sin(angle)
    const point = (r,offset) => [a*r-b*offset,6+b*r+a*offset,1.61]
    beam(g,0,6,3.46*a,6+3.46*b,1.64,.16,.21,timber)
    g.face('#fff8dc',point(.73,0),point(3.02,0),point(3.02,.65),point(.73,.23))
    g.face(red,point(3.02,0),point(3.42,0),point(3.42,.72),point(3.02,.65))
  }
  g.rod(0,6,1.67,0,6,1.98,.4,.31,'#cf4330',8)
  g.rod(0,6,1.98,0,6,2.04,.16,.16,'#ffcd32',6)
}

export function tree(g, type = 0) {
  g.rod(0,0,0,.07,2.56,0,.21,.13,timber,5)
  if (type===1) {
    g.rod(0,.86,0,0,3.28,0,1.32,0,'#318961',7)
    g.rod(0,1.76,0,0,3.94,0,1.1,0,'#45a454',7)
    g.rod(0,2.67,0,0,4.45,0,.82,0,'#71c44c',7)
  } else {
    g.rod(.05,1.01,0,-.72,1.97,.19,.115,.069,timber,4)
    g.ball(0,2.74,0,1.68,1.6,1.48,'#92d445',7,4)
  }
}

export function hay(g) {
  g.box(0,.39,0,1.52,.78,.92,'#f9b332')
  for (const x of [-.47,.47]) g.box(x,.39,0,.083,.806,.946,'#ae632c')
  // Loose straw sticks out underneath the two ties.
  for (const s of [-1,1]) for (let i=0;i<4;i++) {
    const y = .12+i*.16, x = (i%2 ? -.71 : .11)
    g.face('#ffe278',[x,y,s*.463],[x+.28,y+.06,s*.463],[x+.19,y-.03,s*.463])
  }
}

export function flowers(g) {
  for (let i=0;i<12;i++) {
    const x = Math.sin(i*2.8)*.43, z = Math.cos(i*3.71)*.22
    g.face(i%2 ? '#73b132' : '#4a9f42',[x-.056,0,z],[x+.056,0,z],
      [x+Math.cos(i)*.105,.12+.052*(i%3),z+.07])
  }
  for (const [x,y,z,r,angle] of [[-.3,.25,.09,.092,-.42],[.05,.36,-.065,.109,.21],[.34,.2,.13,.078,.84]]) {
    const a = Math.cos(angle), b = Math.sin(angle)
    const point = (theta,size) => {
      const u = r*size*Math.cos(theta), v = r*size*Math.sin(theta)
      return [x+a*u-.53*b*v,y+.85*v,z-b*u-.53*a*v]
    }
    g.face('#509634',[x-.017,0,z],[x+.017,0,z],[x+.01,y,z],[x-.01,y,z])
    const center=[]
    for (let i=0;i<6;i++) {
      const theta=i*Math.PI/3
      center.push(point(theta,.43))
      g.face('#fffdef',point(theta,.43),point(theta+.25,1),point(theta+.8,1),point(theta+Math.PI/3,.43))
    }
    g.face('#ffb913',...center)
  }
}

export function cloud(g) {
  const white = '#fffef5'
  g.ball(-.1,.67,0,4.58,.67,1.32,white,8,3)
  g.ball(-.82,1.42,0,1.72,1.42,1.48,white,7,4)
  g.ball(1.23,1.05,0,1.28,1.05,1.24,white,6,4)
  g.ball(-2.58,.82,0,1.32,.77,1.12,white,6,3)
}

// Radial strips with offset summits keep neighboring slopes from repeating
// the unmistakable silhouette of a perfect cone.
function ridge(g, rings, tip, colors) {
  const count = rings[0].length
  for (let i=0;i<count;i++) {
    const j = (i+1)%count
    for(let k=1;k<rings.length;k++) {
      const lower=rings[k-1], upper=rings[k]
      g.face(colors[k-1],lower[i],upper[i],lower[j])
      g.face(colors[k-1],upper[i],upper[j],lower[j])
    }
    const crest = rings[rings.length-1]
    g.face(colors[colors.length-1],crest[i],tip,crest[j])
  }
}

export function hill(g) {
  const foot=[], slope=[], top=[]
  for(let i=0;i<10;i++) {
    const t=i*Math.PI/5, x=Math.cos(t), z=Math.sin(t)
    foot.push([11*x,-.2,9*z])
    slope.push([7.1*x-.31,2.84+.26*Math.sin(3*t),6.25*z])
    top.push([3.51*x-1.32,4.64+.25*Math.sin(4*t),3.42*z+.67])
  }
  ridge(g,[foot,slope,top],[-1.7,5.31,.41],['#75bd57','#8ccc59','#a3d967'])
}

export function peak(g) {
  const foot=[], ridgeLine=[], snow=[]
  for (let i=0;i<10;i++) {
    const t=i*Math.PI/5, x=Math.cos(t), z=Math.sin(t)
    const r = 1+.15*Math.sin(4*t)
    const ice = 14.63+1.47*Math.cos(5*t)+.81*Math.sin(2*t)
    foot.push([15*x,-1,12*z])
    ridgeLine.push([8.7*x*r-.69,8.24+1.14*Math.cos(3*t),7.6*z*r])
    snow.push([.64*(21-ice)*x-1.75,ice,.62*(21-ice)*z+.5])
  }
  ridge(g,[foot,ridgeLine,snow],[-2.3,21,.84],['#74abc2','#87b7c7','#fffdf3'])
}
