import { model } from './mesh.js'

// Each accessory is a single mesh in head space. Its bottom rests on the
// forelock and its +Z axis points along the horse's nose.
const ink='#271b30', ivory='#fff9da', gold='#ffbc19', ruby='#f52d46'
const sides=[-1,1]
const band=(g,y,height,r,s,color,n=10)=>g.rod(0,y,0,0,y+height,0,r,s,color,n)
const bead=(g,x,y,z,r,color)=>g.ball(x,y,z,r,r,r,color,6,3)

function duck(g) {
  const yellow='#ffdf19'
  g.ball(0,.127,-.047,.242,.174,.332,yellow,8,4)
  g.rod(0,.153,-.253,0,.272,-.415,.127,.017,yellow,5)
  g.ball(0,.337,.142,.209,.209,.203,yellow,8,4)
  for(const s of sides) {
    g.ball(.197*s,.153,-.081,.079,.098,.19,'#ffb517',6,3)
    bead(g,.142*s,.373,.269,.046,ink)
    bead(g,.156*s,.388,.303,.012,ivory)
  }
  g.ball(0,.291,.361,.144,.056,.134,'#ff7314',8,4)
}

function ramen(g) {
  band(g,0,.259,.207,.398,'#e43233')
  band(g,.15,.032,.321,.348,ink)
  band(g,.24,.05,.4,.4,ivory)
  g.ball(0,.276,0,.382,.094,.382,'#ffb921',10,4)
  g.ball(-.136,.342,.109,.139,.054,.115,ivory)
  bead(g,-.136,.374,.109,.062,'#ff941a')
  for(const s of sides) {
    g.box(-.15,.388,s*.069-.135,.121,.185,.041,'#21463a',.1,s*.38,.24)
    g.rod(.083,.283,s*.04,.38+s*.09,.565,s*.051,.022,.033,'#9f5023',5)
  }
}

function crown(g) {
  g.ball(0,.158,0,.324,.227,.324,'#cf1846')
  band(g,.027,.17,.333,.353,gold,12)
  band(g,0,.068,.367,.367,'#ec8413',12)
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3, x=Math.sin(a), z=Math.cos(a)
    const h=i%3===0?.509:.422
    const pt=offset=>[.363*Math.sin(a+offset),.167,.363*Math.cos(a+offset)]
    g.face('#ffda27',pt(-.59),pt(.59),[x*.409,h,z*.409])
    bead(g,x*.409,h,z*.409,.045,gold)
    bead(g,x*.36,.16,z*.36,.079,i%3===0?'#257dff':ruby)
  }
}

function frog(g) {
  const green='#69db35'
  g.ball(0,.089,.007,.444,.263,.39,green,9,5)
  for(const s of sides) {
    bead(g,.224*s,.282,.143,.194,green)
    bead(g,.224*s,.296,.243,.134,ivory)
    bead(g,.21*s,.309,.311,.083,ink)
    g.rod(0,.091,.379,.106*s,.128,.365,.019,.019,ink,4)
    g.ball(.197*s,.113,.326,.059,.032,.032,'#ff8381',6,3)
  }
}

function bow(g) {
  for(const s of sides) {
    g.rod(0,.204,0,s*.376,.249,0,.065,.221,'#11b9da',7)
    g.rod(s*.375,.249,0,s*.468,.254,0,.221,.145,'#2de9ff',7)
    g.box(s*.217,.082,-.165,.163,.091,.412,'#078cc8',.26,-s*.787,.14)
  }
  bead(g,0,.202,.003,.178,gold)
}

function propeller(g) {
  const panels=['#ec2840','#218aff','#ffcb15']
  for(let i=0;i<9;i++) {
    const a=i*Math.PI*2/9, b=(i+1)*Math.PI*2/9
    const pt=(u,r,h)=>[r*Math.sin(u),h,r*Math.cos(u)]
    g.face(panels[i%3],pt(a,.366,0),pt(b,.366,0),pt(b,.269,.208),pt(a,.269,.208))
    g.face(panels[i%3],pt(a,.269,.208),pt(b,.269,.208),[0,.302,0])
  }
  g.ball(0,.039,.294,.334,.038,.254,'#217cef',9,4)
  band(g,.27,.212,.034,.023,ink,5)
  for(const s of sides) g.ball(s*.253,.458,0,.29,.052,.117,s===1?ruby:gold,7,4)
  bead(g,0,.46,0,.079,'#13c5a2')
}

function cowboy(g) {
  const tan='#eea74f'
  band(g,.047,.36,.376,.298,tan)
  band(g,.091,.112,.379,.348,'#804228')
  band(g,.017,.092,.483,.482,tan)
  for(const s of sides) g.box(s*.462,.127,0,.25,.086,.609,tan,0,0,s*.63)
  g.box(0,.158,.352,.165,.134,.055,gold)
}

function mushroom(g) {
  g.ball(0,.057,0,.493,.107,.493,'#fff1ce',10,4)
  g.ball(0,.162,0,.488,.34,.488,'#f5293f',10,6)
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3
    bead(g,.388*Math.sin(a),.302,.388*Math.cos(a),.112,ivory)
  }
  g.ball(0,.473,0,.158,.061,.158,ivory,7,3)
}

function chef(g) {
  band(g,-.01,.375,.332,.355,'#fff9ec')
  band(g,.043,.088,.35,.35,ruby)
  g.ball(0,.393,0,.311,.217,.312,'#ffffff',7,4)
  for(const s of sides) g.ball(s*.262,.327,0,.234,.213,.305,'#fffdf2',7,4)
}

function sushi(g) {
  g.ball(0,.111,0,.454,.167,.337,'#fffada',8,4)
  g.box(0,.257,0,.922,.124,.575,'#ff6850')
  for(const s of sides) for(const n of [.208,.366]) {
    g.box(s*n,.321,0,.057,.017,.592,'#ffceb0',0,.21,0)
    g.box(s*n+.061,.26,.29,.059,.13,.017,'#ffceb0')
  }
  g.box(0,.145,0,.19,.397,.699,'#174040')
}

function flowerpot(g) {
  band(g,-.023,.247,.169,.238,'#ee6225',8)
  band(g,.183,.085,.267,.267,'#ff8b41',8)
  band(g,.267,.013,.216,.216,'#562c34',8)
  band(g,.265,.18,.032,.034,'#2d973e',5)
  for(const s of sides) {
    g.rod(0,.357,0,s*.225,.5,0,.035,.133,'#35ba38',5)
    g.rod(s*.225,.5,0,s*.423,.549,0,.133,.014,'#7de52e',5)
  }
}

function viking(g) {
  g.ball(0,.083,0,.373,.335,.356,'#5a84a4',8,4)
  band(g,-.017,.121,.398,.385,'#c1dfee')
  g.box(0,.185,0,.091,.425,.638,'#d9e9ef',.062)
  for(const s of sides) {
    g.rod(s*.244,.18,0,s*.401,.197,0,.176,.173,gold,7)
    g.rod(s*.381,.195,0,s*.548,.297,0,.156,.121,ivory,7)
    g.rod(s*.548,.297,0,s*.633,.558,0,.121,.009,ivory,7)
  }
}

function alien(g) {
  band(g,-.02,.095,.363,.377,'#2c285f')
  g.ball(0,.041,0,.383,.154,.369,'#00c6aa')
  for(const s of sides) {
    g.rod(s*.158,.111,0,s*.342,.477,0,.041,.029,'#3f2671',6)
    bead(g,s*.342,.477,0,.167,'#99fe25')
    bead(g,s*.342,.477,.118,.084,'#321168')
    bead(g,s*.365,.503,.187,.028,'#ffffff')
  }
}

function topHat(g) {
  band(g,.024,.51,.286,.346,'#322a48')
  band(g,.007,.074,.48,.469,'#241e38')
  band(g,.082,.126,.305,.331,'#f2264d')
  band(g,.488,.061,.358,.353,'#4c435c')
  g.box(0,.153,.325,.162,.12,.061,gold)
}

function cone(g) {
  g.box(0,.033,0,.704,.089,.704,'#eb4e13')
  const orange='#ff6820'
  band(g,.063,.198,.316,.231,orange,8)
  band(g,.261,.123,.231,.172,'#fff8ed',8)
  band(g,.384,.229,.172,.066,orange,8)
  band(g,.611,.009,.049,.048,'#9d3411',8)
}

function pirate(g) {
  g.ball(0,.153,0,.432,.355,.356,ink,9,5)
  band(g,-.007,.1,.437,.444,ruby)
  for(const s of sides) {
    g.box(s*.268,.238,.145,.643,.227,.345,ink,0,s*.43,-s*.4)
    g.box(s*.307,.358,.151,.644,.052,.353,gold,0,s*.43,-s*.4)
  }
  bead(g,0,.313,.358,.119,ivory)
  g.box(0,.237,.408,.122,.115,.075,ivory)
  for(const s of sides) bead(g,s*.047,.313,.452,.035,ink)
}

// Same order as the coats in roster.js.
const styles=[
  ['Rubber duck',duck], ['Ramen bowl',ramen], ['Royal crown',crown], ['Frog cap',frog],
  ['Giant bow',bow], ['Propeller cap',propeller], ['Cowboy hat',cowboy], ['Mushroom',mushroom],
  ['Chef hat',chef], ['Salmon sushi',sushi], ['Flowerpot',flowerpot], ['Viking helmet',viking],
  ['Alien antennae',alien], ['Top hat',topHat], ['Traffic cone',cone], ['Pirate hat',pirate]
]
export const hatNames=styles.map(([name])=>name)
const cache=[]
export function hat(color) {
  return cache[color]??=model(styles[color][1])
}
