import { model } from './mesh.js'
import { coats } from './roster.js'
import { hat } from './hats.js'

const ink='#291b2a', white='#fff7df'
const hoof = model(g=>{
  g.box(0,.13,0,.185,.21,.18,white)
  g.box(0,0,.026,.218,.147,.256,'#44303a')
  g.box(0,-.065,.027,.232,.045,.269,ink)
})
const tongue=model(g=>{
  g.box(0,-.025,.09,.17,.095,.24,'#ff4f78',.26)
  g.ball(0,-.092,.225,.095,.076,.102,'#ff6382',7,3)
  g.box(.012,.016,.12,.016,.012,.15,'#d03860',.26)
})
const scarf=model(g=>{
  g.rod(0,.46,.684,0,.62,.759,.385,.368,'#ef363b',9)
  g.box(.322,.49,.54,.23,.16,.15,'#fb4943',.28,.22,.1)
  g.rod(.32,.485,.65,.355,.49,.65,.078,.078,'#ffda28',7)
})
const ribbon=model(g=>{
  g.box(0,0,-.304,.078,.15,.68,'#e92b35',-.14)
  g.box(.02,-.095,-.72,.06,.11,.38,'#ff4c33',.28,-.04)
})
const eye=model(g=>{
  g.ball(0,0,0,.21,.247,.209,'#fffef0',10,6)
  g.ball(0,.015,.178,.087,.119,.06,ink,9,5)
  g.ball(-.016,.067,.229,.028,.03,.016,'#ffffff',6,4)
})
const cache=[]
function build(coat) {
  const {base,shade,light,hair}=coat
  const body=model(g=>{
    g.ball(0,0,-.05,.47,.49,.845,base,10,6)
    g.ball(0,.018,-.461,.47,.483,.5,base,9,5)
    g.ball(0,.015,.427,.427,.473,.43,base,9,5)
    g.rod(0,.075,.46,0,.98,.924,.39,.286,base,9)
    for(let i=0;i<5;i++){
      g.box(0,.47+i*.147,.19+i*.078,.265,.265,.44,hair,.33+.08*i)
    }
    for(const s of [-1,1]){
      g.ball(s*.426,.164,-.438,.044,.058,.08,light,6,3)
      g.ball(s*.406,.083,-.679,.04,.052,.063,light,6,3)
      g.ball(s*.448,.06,-.543,.038,.044,.048,light,6,3)
      g.ball(s*.417,-.094,-.24,.028,.048,.063,shade,6,3)
    }
  })
  const head=model(g=>{
    g.ball(0,.026,.01,.407,.441,.459,base,9,6)
    g.rod(0,.064,.138,0,-.196,.677,.352,.296,base,8)
    // Angular white blaze and a floppy, two-tone muzzle.
    g.box(0,.175,.439,.155,.119,.625,white,.406,0,-.07)
    g.ball(0,-.379,.593,.293,.167,.289,shade,8,4)
    g.box(0,-.341,.715,.55,.162,.306,ink,.09)
    for(const s of [-1,1]) {
      g.box(.084*s,-.366,.855,.146,.171,.112,white,.065,0,s*.075)
    }
    g.ball(0,-.15,.727,.419,.254,.342,'#ffa484',10,5)
    for(const s of [-1,1]) {
      g.ball(.171*s,-.067,1.001,.067,.09,.044,'#532632',6,4)
      g.ball(.339*s,-.176,.886,.021,.022,.023,'#b95544',5,3)
      g.ball(.308*s,-.123,.934,.018,.021,.022,'#b95544',5,3)
      // Splay the ears to either side of the headgear.
      g.rod(.19*s,.273,-.12,.491*s,.693,-.267,.126,.028,base,5)
      g.rod(.273*s,.394,-.03,.451*s,.623,-.185,.063,.012,'#fa897c',5)
      g.box(.334*s,.457,.29,.218,.048,.074,hair,.16,.48*s,.24*s)
    }
    for(let i=-1;i<=1;i++) g.box(i*.129,.414,.143,.155,.152,.408,hair,.23,i*.285,.16)
    g.box(.06,.384,.34,.131,.118,.286,hair,.778,-.348)
  })
  const tail=model(g=>{
    g.box(0,0,-.21,.215,.239,.484,hair,.34)
    g.box(0,-.023,-.517,.23,.306,.381,hair,-.3)
    g.box(.027,-.22,-.718,.215,.31,.415,hair,-.58)
    g.box(.009,-.358,-.902,.167,.142,.275,hair,-.19)
  })
  const upper=model(g=>g.rod(0,.096,0,0,-.47,0,.154,.095,base,7))
  const lower=model(g=>g.rod(0,0,0,0,-.54,0,.099,.077,base,6))
  return {body,head,tail,upper,lower}
}

// Local +Z points from tail to nose. Each leg has a hinged knee and ankle.
export function pony(scene,color,t,h=null,hero=false,local=false,portrait=false) {
  const {body,head,tail,upper,lower}=cache[color]??=build(coats[color])
  const fall=h?.fall||0, jump=h?.jump||0, slip=h?.slide>0
  const phase=hero ? t*3.6 : (h?.x||0)*2.7
  const pitch=hero?-.135+Math.sin(phase)*.028:(h?.pitch||0)-jump*.19-(slip?.15:0)
  const bounce=hero?.10+.064*Math.sin(phase):(h?.bounce||0)-fall*.48
  const lean=hero?-.04:(h?.balance||0)*.32
  scene.push(0,1.163+bounce+1.08*jump,0,pitch,slip?.42:0,lean)
  if (!portrait) {
    scene.draw(body)
    scene.draw(tail,0,.272,-.8,.1*Math.sin(5*t)+(hero?.21:-.41),.24*Math.cos(t*4))
  }
  if(hero||local) {
    scene.draw(scarf)
    scene.draw(ribbon,.37,.496,.52,.15*Math.sin(6*t),-.235)
  }
  // Leave the head loose so it bobs independently of the torso.
  scene.push(0,.99,.919,.04*Math.cos(t*5)+fall*.54+(hero?.39:.04),hero?-.74+.055*Math.sin(2*t):.07*Math.sin(t*4),.067*Math.sin(3*t),hero?1.09:1)
  scene.draw(head)
  const angle=color===0?1.14:color===4 || color===9 || color===15?-.32:0
  scene.draw(hat(color),0,.48,.055,0,angle,.027*Math.sin(t*3.5+color))
  const blink=t%4.3<.09 || fall>.71
  for(const s of [-1,1]){
    const yaw=(hero||portrait?.27*s-.29:.67*s)+.065*Math.sin(t*2)
    scene.draw(eye,s*.296,.218,.314,s*.16,yaw,.05,1,blink?.095:1,1)
  }
  scene.draw(tongue,.03,-.462,.756,.44+.3*Math.sin(t*8),.56,.22)
  scene.pop()
  if (portrait) { scene.pop(); return }

  for(let i=0;i<4;i++) {
    const rear=i<2, sign=rear?-1:1, side=i%2?1:-1
    const lift=hero?(i===1||i===2?.83:.24):Math.min(1,(h?.lift[i]||0)+jump*.85)
    const kick=hero?[1.02,-.15,-.45,-1.05][i]+.16*Math.cos(phase+i):
      -.41*Math.min(1,(h?.v||0)/2)*Math.sin(phase+(i===0||i===3?0:Math.PI))
    const bend=(.105+lift*.89)*sign
    const thigh=slip?-1.05:kick-bend+fall*(rear?1.84:-.52)
    const shin=slip?.17:bend*1.88
    scene.push(side*.262,-.067,.524*sign,thigh,0,side*(.043+.11*lift))
    scene.draw(upper)
    scene.push(0,-.431,0,shin)
    const reach=1+Math.min(.39,Math.max(-.28,(bounce-.52*sign*pitch+lean*side*.26)*1.6))*(hero?0:1-lift)
    scene.draw(lower,0,0,0,0,0,0,1,reach,1)
    scene.draw(hoof,0,-.55*reach,0,-(pitch+thigh+shin)*.68-lift*.4)
    scene.pop()
    scene.pop()
  }
  scene.pop()
}
