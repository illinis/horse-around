import { DT } from './race.js'
import { createDemo, stepDemo, drawDemo, demoCue } from './tutorial-demo.js'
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
    topic:'hurdle', title:'Jump a hurdle', level:'Medium & Hard',
    body:'Watch the distance count down. When <b>Jump now!</b> turns gold at 3 m, tap <b>Space</b> or <b>Jump</b> once. Keep switching legs in the air. Jump too soon and you’ll land on the hurdle!'
  },
  {
    topic:'runner', title:'Brake for runners', level:'Hard',
    body:'Someone’s on the track! At the gold cue 4 m away, hold <b>Shift</b> or <b>Brake</b> to let them cross. Wait for <b>Release brake</b>, then let go and pick up your stride.'
  },
  {
    topic:'oil', title:'Slide through oil', level:'Hard',
    body:'At the gold oil warning, hold <b>Shift</b> or <b>Brake</b> to start a slide. Let go as soon as you see <b>Sliding!</b> Your horse glides across. Trying to jump the slick will trip you up.'
  },
  {
    topic:'box', title:'Grab a crate', level:'Hard',
    body:'Run through a gold crate to collect an item automatically. Press <b>E</b> or tap the <b>item’s name</b> to use it. You can only carry one, so use it before the next crate.'
  },
  {
    topic:'items', title:'What’s in the box?', level:'Hard',
    body:'<b>Pie</b> slows a rival, favoring the next horse ahead.<br><b>Bell</b> knocks the closest rival off balance.<br><b>Carrot</b> gives you a short burst of speed. No aiming needed!'
  },
  {
    topic:'setup', title:'Set up a race',
    body:'In <b>Create match</b>, pick a name, coat and 4–16 horses including you. Choose <b>Easy</b> for a clear track, <b>Medium</b> for balance and jumps or <b>Hard</b> for everything. Pick <b>Race bots</b> to play solo. Esc or × pauses solo races.'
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
  const rhythm = controls.querySelector('.rhythm'), fill = rhythm.firstElementChild
  const balance = controls.querySelector('.balance'), dot = balance.querySelector('i')
  const held = new Map()
  let index, color, card, demo, lastFrame, remainder, idleUntil, manual

  function reset() {
    demo = createDemo(card.topic,color)
    lastFrame = performance.now()
    remainder = 0
    if (reducedMotion.matches && !manual) {
      // Freeze a representative pose, including the action on each obstacle.
      const ticks = { pairs:22, rhythm:31, hurdle:107, runner:87, oil:94, box:72, balance:60 }
      for (let i=0;i<(ticks[card.topic] ?? 27);i++) stepDemo(demo)
    }
  }

  function menu(open) {
    held.clear()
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
    rhythm.hidden = card.topic==='legs'
    balance.hidden = card.topic!=='balance'
    $('item-labels').hidden = card.topic!=='items'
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

  function practice(id,bit) {
    if (bit) {
      held.set(id,bit)
      if (!manual) {
        manual = true
        reset()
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
    } else if (card.practice && bit && bit<=8) {
      event.preventDefault()
      if (!event.repeat) practice(event.code,down ? bit : 0)
    }
  }
  addEventListener('keydown',onKey)
  addEventListener('keyup',onKey)
  addEventListener('blur',()=>held.clear())
  for (const button of buttons) {
    button.onpointerdown = event=>{
      event.preventDefault()
      button.setPointerCapture(event.pointerId)
      practice(event.pointerId,Number(button.dataset.bit))
    }
    button.onlostpointercapture = event=>practice(event.pointerId,0)
  }

  function paint() {
    const {clientWidth:w, clientHeight:h} = canvas
    if (!w || !h) return
    if (scene.width!==w || scene.height!==h) scene.resize(w,h)
    drawDemo(scene,demo)
    const horse = demo.horse
    const action = actionCue(horse,demo.race.course[horse.next])
    const hint = demoCue(demo,action)
    cue.hidden = !hint
    write(cue,hint)
    cue.classList.toggle('gold',!!action)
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
    if (manual && !held.size && now>idleUntil) {
      manual = false
      reset()
      paint()
    }
    if (reducedMotion.matches && !manual) {
      if (canvas.clientWidth!==scene.width || canvas.clientHeight!==scene.height) paint()
      return
    }
    let input
    if (manual) {
      input = 0
      for (const bit of held.values()) input |= bit
    }
    const speed = demo.obstacle ? .62 : 1
    remainder += Math.min(.2,Math.max(0,(now-lastFrame)/1000))*speed
    lastFrame = now
    while (remainder>=DT) {
      remainder -= DT
      if (stepDemo(demo,input)) reset()
    }
    paint()
  }

  return { open(selected) { color=selected; show(0) }, frame }
}
