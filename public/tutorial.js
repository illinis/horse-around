import { DT } from './race.js'
import { createDemo, stepDemo, drawDemo, demoCue, tryItem } from './tutorial-demo.js'
import { actionCue, raceWarning, paintMeters, addMarkers, moveMarkers } from './hud.js'

const cards = [
  {
    topic:'race', title:'The 100 m dash',
    body:'Find your <b>red scarf</b> and race to 100 m. Your horse stays in its lane. You control the legs! The top panel shows place, distance, speed and time. The <b>gold ring</b> tracks your progress.'
  },
  {
    topic:'legs', title:'One key per leg', practice:true,
    body:'Try it here! Hold <b>Q or W</b> to lift a rear hoof, or <b>O or P</b> for a front hoof. <b>Release</b> to push off. A quick tap barely moves you. On a touchscreen, hold the buttons below the horse.'
  },
  {
    topic:'pairs', title:'Diagonal pairs', practice:true,
    body:'Hold <b>Q + P</b> together. Release both and immediately hold <b>W + O</b>. Keep alternating. Each pair lifts opposite corners for a stronger push. Use two fingers on touchscreens. Holding all four can land you on your nose!'
  },
  {
    topic:'rhythm', title:'Catch the beat', practice:true,
    body:'Hold a pair while the bar fills. <b>Switch as it turns green.</b> “Next” shows which pair to grab. On Easy, switch every 0.4 seconds. Medium and Hard start slower. Clean switches build speed and shorten the beat.'
  },
  {
    topic:'balance', title:'Stay balanced', practice:true, level:'Medium & Hard',
    body:'Keep the marker in the middle. If it tips <b>right</b>, wait a little longer. If it tips <b>left</b>, switch sooner. Hit the green beat to straighten up. If you fall, release all keys and start again once you’re upright.'
  },
  {
    topic:'hurdle', title:'Jump a hurdle', level:'Medium & Hard', action:16,
    body:'Your horse runs for you here. When <b>Jump now!</b> turns gold at 3 m, tap <b>Space</b> or <b>Jump</b> once. Too early and you’ll land on the hurdle! In a race, keep switching legs in the air.'
  },
  {
    topic:'runner', title:'Brake for runners', level:'Hard', action:32,
    body:'Someone’s on the track! At the gold cue 4 m away, hold <b>Shift</b> or <b>Brake</b> to let them cross. Wait for <b>Release brake</b>, then let go and pick up your stride.'
  },
  {
    topic:'oil', title:'Slide through oil', level:'Hard', action:32,
    body:'At the gold oil warning, hold <b>Shift</b> or <b>Brake</b> to start a slide. Let go as soon as you see <b>Sliding!</b> Your horse glides across. Trying to jump the slick will trip you up.'
  },
  {
    topic:'box', title:'Grab a crate', level:'Hard', action:64,
    body:'Your horse collects the crate as it runs through. When <b>Carrot</b> lights up, press <b>E</b> or tap the button for a burst of speed. You can carry one item at a time, so use it before the next crate.'
  },
  {
    topic:'items', title:'What’s in the box?', level:'Hard',
    body:'Tap any item or press <b>E</b> to try the gold one.<br><b>Pie</b> slows a rival, favoring the next horse ahead.<br><b>Bell</b> knocks the closest rival off balance.<br><b>Carrot</b> gives you a short burst of speed.'
  },
  {
    topic:'setup', title:'Set up a race',
    body:'In <b>Create match</b>, choose one of 16 horses and a field of 4–16. Type your name or use your horse’s. Try <b>Easy</b> for a clear track, <b>Medium</b> for balance and jumps or <b>Hard</b> for everything. <b>Race bots</b> starts a solo race. Esc or × pauses it.'
  },
  {
    topic:'lobby', title:'Race with friends',
    body:'Pick <b>Host a lobby</b> and share the link or five-character code. Friends open the link or pick <b>Join with a code</b>, then <b>Ready up</b>. The host starts once at least one friend joins and all are ready. Bots fill gaps. Online races never pause.'
  },
  {
    topic:'finish', title:'Finish & rematch',
    body:'The limit is <b>90 seconds</b>. Once a horse wins, up to 12 seconds remain on Easy, 15 on Medium or 18 on Hard. Unfinished horses rank by distance. Pick <b>Race again</b> solo. Online, the host picks <b>Back to lobby</b> and guests ready up.'
  }
]

const $ = id => document.getElementById(id)
function write(el,value) {
  if (el.textContent!==value) el.textContent=value
}

export function createTutorial(Renderer,keys,reducedMotion,close) {
  const canvas = $('practice')
  const scene = new Renderer(canvas)
  const topics = $('topic-list'), next = $('next'), previous = $('previous')
  const controls = $('try-keys'), buttons = [...controls.querySelectorAll('button')]
  const cue = $('example-cue'), tip = $('try-tip')
  const progress = $('example-progress'), label = $('try-label')
  const actionButton = $('practice-action'), feedback = $('try-feedback')
  const items = [...$('item-labels').children]
  const rhythm = controls.querySelector('.rhythm'), fill = rhythm.firstElementChild
  const balance = controls.querySelector('.balance'), dot = balance.querySelector('i')
  const held = new Map()
  let index, color, card, demo, lastFrame, remainder, idleUntil, manual, taps, nextItem

  function reset() {
    demo = createDemo(card.topic,color)
    taps = 0
    held.clear()
    lastFrame = performance.now()
    remainder = 0
    if (reducedMotion.matches && !manual) {
      // Pause at the playable cue until the player acts.
      if (demo.obstacle) {
        for (let i=0;i<240 && !demo.horse.item && !currentCue();i++) stepDemo(demo)
      } else {
        const ticks = { pairs:22, rhythm:31, balance:60 }
        for (let i=0;i<(ticks[card.topic] ?? 27);i++) stepDemo(demo)
      }
    }
  }

  function menu(open) {
    held.clear()
    taps = 0
    topics.hidden = !open
    $('lesson').hidden = $('lesson-nav').hidden = open
    $('topics').setAttribute('aria-expanded',String(open))
    $('heading').textContent = open ? 'All topics' : 'How to play'
    $('modal').scrollTop = 0
    if (open) topics.children[index].focus({preventScroll:true})
    else next.focus({preventScroll:true})
  }

  function show(i) {
    index = i
    card = cards[i]
    manual = false
    menu(false)
    Array.from(topics.children).forEach((button,n)=>button.setAttribute('aria-current',String(i===n)))
    previous.disabled = i===0
    next.firstElementChild.textContent = i===cards.length-1 ? 'Done' : 'Next'
    $('lesson-count').textContent = (i+1)+' / '+cards.length
    $('lesson-title').textContent = card.title
    $('lesson-level').textContent = card.level || ''
    label.hidden = !card.practice
    // All markup comes from the static lesson text above.
    $('lesson-body').innerHTML = card.body
    controls.hidden = !card.practice
    $('try-action').hidden = !card.action
    if (card.action) actionButton.lastElementChild.textContent = {16:'Space',32:'Shift',64:'E'}[card.action]
    rhythm.hidden = card.topic==='legs'
    balance.hidden = card.topic!=='balance'
    $('item-labels').hidden = card.topic!=='items'
    if (card.topic==='items') highlightItem(0)
    reset()
    progress.hidden = !demo.field
    if (demo.field) addMarkers(progress,demo.players,0)
    paint()
  }

  for (const [i,lesson] of cards.entries()) {
    const button = document.createElement('button')
    button.innerHTML = '<span>'+(i+1)+'</span>'+lesson.title
    button.onclick = ()=>show(i)
    topics.append(button)
  }
  $('topics').onclick = ()=>menu(topics.hidden)
  previous.onclick = ()=>show(index-1)
  next.onclick = ()=>index===cards.length-1 ? close() : show(index+1)

  function currentCue() {
    return actionCue(demo.horse,demo.race.course[demo.horse.next])
  }

  function highlightItem(i) {
    nextItem = i
    items.forEach((button,n)=>{
      button.classList.toggle('gold',n===i)
      button.lastElementChild.hidden = n!==i
    })
  }

  function useItem(i) {
    tryItem(demo,items[i].dataset.item)
    highlightItem((i+1)%items.length)
    lastFrame = performance.now()
    paint()
  }
  items.forEach((button,i)=>{ button.onclick=()=>useItem(i) })
  const stage = $('stage')
  stage.onclick = event=>{
    if (card.topic!=='items' || demo.used) return
    const bounds = stage.getBoundingClientRect()
    const i = Math.floor((event.clientX-bounds.left)*items.length/bounds.width)
    if (items[i]) useItem(i)
  }

  function practice(id,bit) {
    if (bit) {
      if (card.practice && !manual) {
        manual = true
        reset()
      }
      held.set(id,bit)
      if (card.action) {
        if (!manual) lastFrame=performance.now()
        manual = true
        taps |= bit
      }
    } else held.delete(id)
    idleUntil = performance.now()+3200
  }

  function onKey(event) {
    if (!$('modal').open || $('help').hidden || !topics.hidden) return
    const down = event.type==='keydown'
    if (down && (event.metaKey || event.altKey || event.ctrlKey)) return
    const bit = keys[event.code]
    if (down && (event.key==='ArrowLeft' || event.key==='ArrowRight')) {
      event.preventDefault()
      const target = index+(event.key==='ArrowRight' ? 1 : -1)
      if (!event.repeat && cards[target]) show(target)
    } else if (card.topic==='items' && bit===64) {
      event.preventDefault()
      if (down && !event.repeat) useItem(nextItem)
    } else if (event.target===actionButton && event.key==='Enter') {
      event.preventDefault()
      if (!event.repeat) practice(event.code,down ? card.action : 0)
    } else if (bit && ((card.practice && bit<=8) || card.action===bit)) {
      event.preventDefault()
      if (!event.repeat) practice(event.code,down ? bit : 0)
    }
  }
  addEventListener('keydown',onKey)
  addEventListener('keyup',onKey)
  addEventListener('blur',()=>held.clear())
  for (const button of [...buttons,actionButton]) {
    button.onpointerdown = event=>{
      event.preventDefault()
      button.setPointerCapture(event.pointerId)
      practice(event.pointerId,button===actionButton ? card.action : Number(button.dataset.bit))
    }
    button.onlostpointercapture = event=>practice(event.pointerId,0)
  }
  // Keyboard and assistive clicks have no pointer events.
  actionButton.onclick = event=>{
    if (event.detail===0) {
      practice('click',card.action)
      practice('click',0)
    }
  }

  function paintAction(h,action) {
    const box = card.topic==='box'
    const ready = !!(action || h.item)
    let message = box ? 'Wait for the crate' : 'Wait for gold'
    if (demo.missed) message = 'Try again!'
    else if (h.braking) message = action ? 'Keep holding' : 'Let go!'
    else if (demo.passed!==null || h.slide) message = 'Nice work!'
    else if (h.item) message = 'Use your item!'
    else if (h.jump) message = 'In the air!'
    else if (action) message = action==='jump' ? 'Tap now!' : 'Hold now!'
    write(feedback,message)
    write(actionButton.firstElementChild,box ? h.item ? 'Carrot' : 'Item' : card.action===16 ? 'Jump' : 'Brake')
    actionButton.classList.toggle('gold',ready)
    actionButton.classList.toggle('pressed',held.size>0)
  }

  function paint() {
    const {clientWidth:w, clientHeight:h} = canvas
    if (!w || !h) return
    if (scene.width!==w || scene.height!==h) scene.resize(w,h)
    drawDemo(scene,demo)
    stage.classList.toggle('pick-item',card.topic==='items' && !demo.used)
    const horse = demo.horse
    const action = currentCue()
    const hint = demoCue(demo,action)
    cue.hidden = !hint
    write(cue,hint)
    cue.classList.toggle('gold',!!action)
    if (card.action) paintAction(horse,action)
    if (demo.field) moveMarkers(progress,demo.race.horses)
    if (!card.practice) return
    const status = raceWarning(horse) || Math.round(horse.v*3.6)+' km/h'
    write(label,(manual ? 'You' : 'Demo')+' · '+status)
    const mask = horse.mask
    for (const button of buttons) button.classList.toggle('pressed',!!(mask & button.dataset.bit))
    const pair = mask===9 || mask===6 ? mask : horse.landing || horse.last
    let message = pair===9 ? 'Next  W + O' : pair===6 ? 'Next  Q + P' : 'Q + P first'
    if (card.topic==='legs') {
      const leg = buttons.find(button=>Number(button.dataset.bit)===mask)
      message = leg?.ariaLabel || (mask ? 'Lift' : 'Push off')
    }
    write(tip,horse.down ? 'Oof!' : message)
    paintMeters(fill,dot,horse)
  }

  function frame(now) {
    if (!topics.hidden) return
    if (card.practice && manual && !held.size && now>idleUntil) {
      manual = false
      reset()
      paint()
    }
    if (reducedMotion.matches && !manual && !demo.used) {
      if (canvas.clientWidth!==scene.width || canvas.clientHeight!==scene.height) paint()
      return
    }
    let input
    if (manual) {
      input = 0
      for (const bit of held.values()) input |= bit
    }
    const speed = demo.obstacle ? .85 : 1
    remainder += Math.min(.2,Math.max(0,(now-lastFrame)/1000))*speed
    lastFrame = now
    while (remainder>=DT) {
      remainder -= DT
      const done = stepDemo(demo,input,taps)
      taps = 0
      if (done) {
        manual = false
        reset()
      }
    }
    paint()
  }

  return { open(selected) { color=selected; show(0) }, frame }
}
