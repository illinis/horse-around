import { coats, displayName } from './roster.js'

// Keep the examples and race dashboard on the same timing and warning rules.
export function actionCue(h,next) {
  if (!next) return ''
  const gap = next.x-h.x
  if (next.type==='hurdle' && gap<=3 && !h.jump) return 'jump'
  if ((next.type==='runner'||next.type==='oil') && gap<=4 && !h.slide) return 'brake'
  return ''
}

export function raceWarning(h,next,cue) {
  const gap = next ? next.x-h.x : Infinity
  if (h.slide) return 'Sliding! Release brake'
  if (cue==='jump') return 'Jump now!'
  if (cue==='brake') return next.type==='runner' ? 'Runner! Hold brake' : 'Oil! Brake to slide'
  if (h.braking) return 'Release brake'
  if (h.effect && gap>5) return {boost:'Carrot boost!',splat:'Pie hit!',dizzy:'Dizzy!'}[h.effect]
  if (gap<=8 && !h.jump) {
    const label = {runner:'Runner',oil:'Oil slick',hurdle:'Hurdle',box:'Item crate'}[next.type]
    return label+' · '+Math.ceil(gap)+' m'
  }
  if (Math.abs(h.balance)>.42) return h.balance>0 ? 'Too fast! Slow down' : 'Too slow! Speed up'
  return ''
}

export function paintMeters(fill,dot,h) {
  fill.style.transform='scaleX('+h.rhythm+')'
  fill.classList.toggle('good',h.rhythm>=.84)
  dot.style.left=(50+h.balance*49)+'%'
}

export function addMarkers(bar,players,self) {
  bar.replaceChildren(...players.map((p,i)=>{
    const dot=document.createElement('i')
    dot.style.backgroundColor=coats[p.color].base
    dot.title=displayName(p)
    if(i===self) dot.className='mine'
    return dot
  }))
}

export function moveMarkers(bar,horses) {
  for (let i=0;i<horses.length;i++) bar.children[i].style.left=horses[i].x+'%'
}
