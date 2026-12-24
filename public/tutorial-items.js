import { model } from './mesh.js'

function pie(g) {
  // Flared silver tin, toasted crust and scallops of whipped cream.
  g.rod(0,-.44,0,0,-.22,0,.48,.62,'#86a6c6',12)
  g.rod(0,-.23,0,0,-.16,0,.67,.67,'#c4e1ee',12)
  g.rod(0,-.16,0,0,-.065,0,.6,.63,'#ef9436',12)
  g.ball(0,-.045,0,.55,.31,.55,'#fff1c5',9,4)
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4
    g.ball(.415*Math.cos(a),.015,.415*Math.sin(a),.197,.178,.197,'#fffbee',6,3)
  }
  g.ball(0,.326,0,.17,.169,.17,'#f22940',8,5)
  g.ball(-.062,.404,.124,.035,.029,.028,'#ffd6cb',5,3)
  g.rod(.012,.46,0,.148,.65,0,.026,.016,'#764430',5)
}

function bell(g) {
  const gold='#ffca23'
  for(const s of [-1,1]) g.box(s*.163,.421,0,.089,.336,.115,'#c16c23')
  g.box(0,.59,0,.402,.103,.123,'#f69b20')
  g.rod(0,.18,0,0,.347,0,.359,.232,gold,9)
  g.rod(0,-.284,0,0,.185,0,.464,.357,'#ffb619',9)
  g.rod(0,-.395,0,0,-.218,0,.582,.44,gold,9)
  g.rod(0,-.415,0,0,-.395,0,.499,.514,'#73382a',9)
  g.ball(0,-.493,0,.155,.165,.155,'#ff9422',8,4)
}

function carrot(g) {
  g.rod(0,-.91,0,0,.215,0,.03,.28,'#ff7820',8)
  g.rod(0,.215,0,0,.369,0,.28,.188,'#ff9523',8)
  for(const [y,r,s] of [[.142,.251,-1],[-.099,.193,1],[-.363,.135,-1]]) {
    g.rod(0,y,r,s*r*.67,y+.01,r*.74,.023,.018,'#cf4619',5)
  }
  for(const s of [-1,0,1]) {
    const color=['#57ab22','#83d534','#299855'][s+1]
    const x=.252*s, y=s?.652:.876
    g.rod(0,.331,0,x*.662,y-.136,0,.048,.117,color,5)
    g.rod(x*.662,y-.136,0,x,y,0,.117,.025,color,5)
  }
}

export function itemModels() {
  const tilt=(build,pitch,roll)=>model(g=>g.add(model(build),0,0,0,pitch,0,roll))
  return [tilt(pie,.24,-.13),tilt(bell,-.33,.26),tilt(carrot,.1,-.76)]
}
