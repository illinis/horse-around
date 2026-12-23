import { fit, drawTitle, mascot } from './title.js'
import { meadow } from './pasture.js'
import { coats, horse, portrait, oval } from './horse.js'
import { DT, LENGTH, createRace, stepRace } from './race.js'
import { layoutTrack, drawTrack, ahead, place } from './track.js'
import { connect } from './lobby.js'
import { unlock, setMuted, play } from './audio.js'

const $ = id => document.getElementById(id)
const modal = $('modal')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const legButtons = [...document.querySelectorAll('.pair button')]
const masks = [0]
let hero, view, color = 0, session, state, self = 0
let frameTime = 0, accumulator = 0, lastPaint = -100, nextDraw = 0, lastCount, fallen, finished
let keyboard = 0, touch = 0, prevFrame, receivedAt, display
let noticeTimer
const pointers = new Map()

function notify(text, duration=2500) {
  clearTimeout(noticeTimer)
  $('notice').textContent = text
  $('notice').hidden = !text
  if (duration) noticeTimer = setTimeout(()=>{ $('notice').hidden=true },duration)
}
function error(message='') {
  $('error').textContent = message
  $('error').hidden = !message
}
function show(section,title) {
  view = section
  error()
  for(const el of modal.querySelectorAll('section')) el.hidden = el.id !== section
  $('heading').textContent = title
  $('back').hidden = ['room','results'].includes(section)
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function closeDialog() {
  view = null
  modal.close()
}
function resize() {
  const w=innerWidth,h=innerHeight
  const bg = fit($('pasture'),w,h)
  if (!$('track').hidden) {
    layoutTrack(bg,$('runners'),w,h,state.players.length)
    drawTrack(state.players,state.race.horses,self,performance.now()/1000)
    return
  }
  meadow(bg,w,h,false)
  const logo = $('logo'), art = $('mascot')
  drawTitle(fit(logo,logo.clientWidth,logo.clientHeight,700,392))
  hero = fit(art,art.clientWidth,art.clientHeight,740,650)
  mascot(hero,1.6)
}
function endSession() {
  attempt++
  session?.close()
  session = null
  state = null
  prevFrame = null
  notify('')
  clearKeys()
  closeDialog()
  $('title').hidden = false
  $('track').hidden = true
  $('runners').width = 0
  $('url').hidden = true
  history.replaceState(null,'',location.pathname)
  resize()
}
function back() {
  if (view==='connecting') {
    endSession()
    setup()
    return
  }
  if (view==='setup' && !$('join-game').hidden) {
    history.replaceState(null,'',location.pathname)
    setup()
    return
  }
  if (view==='room' || view==='results') return
  closeDialog()
}

addEventListener('pointerdown',unlock,{passive:true})
addEventListener('keydown',unlock)
document.addEventListener('click',event=>{
  if (event.target.closest('button') && !event.target.closest('.pair')) play('click')
})
$('instructions').onclick = () => show('help','How to play')
$('back').onclick = $('got-it').onclick = $('resume').onclick = back
modal.oncancel = e=>{ e.preventDefault(); back() }
$('create').onclick = ()=>setup()
$('enter-code').onclick = ()=>setup(true)
$('leave').onclick = $('home').onclick = $('abandon').onclick = endSession
$('quit').onclick = ()=>{
  clearKeys()
  $('exit-message').textContent = session ? 'The other horses will keep racing.' : 'The race is paused.'
  show('exit','Leave race?')
}
addEventListener('pagehide',()=>{ if(session) endSession() })

function icon(id,label,svg) {
  const button=$(id)
  button.title = label
  button.setAttribute('aria-label',label)
  button.querySelector('use').setAttribute('href','#'+svg)
}
let muted=false
$('sound').onclick = ()=>{
  muted = !muted
  setMuted(muted)
  if (!muted) unlock()
  icon('sound',muted?'Turn on sound':'Mute sound',muted?'silent':'speaker')
}
$('fullscreen').hidden = !document.fullscreenEnabled
$('fullscreen').onclick = async ()=>{
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch { notify('Fullscreen is unavailable here.') }
}
document.onfullscreenchange = ()=>{
  const full = document.fullscreenElement
  icon('fullscreen',full?'Exit fullscreen':'Enter fullscreen',full?'small':'full')
}

// Set up a solo match or an invitation.
function choose(index) {
  color = index
  for(const [i,btn] of [...$('picker').children].entries()) btn.setAttribute('aria-pressed',i===color)
  $('name').placeholder = coats[color].name
}
for (const [i,coat] of coats.entries()) {
  const btn = document.createElement('button')
  btn.setAttribute('aria-label',coat.name)
  btn.title = coat.name
  const pic = document.createElement('canvas')
  portrait(pic,i)
  btn.append(pic)
  btn.onclick = ()=>{ choose(i); play('whinny') }
  $('picker').append(btn)
}
function setup(join=false) {
  choose(color)
  $('new-game').hidden = join
  $('join-game').hidden = !join
  show('setup',join?'Join lobby':'New match')
}
function player() {
  return {name:$('name').value.trim() || coats[color].name,color}
}
function solo() {
  const players = [{...player(),id:'self'}]
  for(const [i,coat] of coats.entries()) {
    if(i!==color) players.push({id:'bot'+i,name:coat.name,bot:true,color:i})
  }
  self = 0
  state = {phase:'countdown',players,race:createRace(players),remaining:3}
  beginRace()
}
$('solo').onclick = solo
$('friends').onclick = ()=>openRoom()
$('join').onclick = ()=>openRoom(true)
$('code').onkeydown = e=>{ if(e.key==='Enter') $('join').click() }

let attempt = 0
async function openRoom(join=false) {
  const code = join ? $('code').value.trim().toUpperCase() : ''
  if (join && code.length!==5) return error('Enter your five-character lobby code.')
  const request = ++attempt
  error()
  show('connecting','Connecting')
  try {
    const rider = {...player(),autoName:!$('name').value.trim()}
    const connection = await connect(rider,code,next=>{
      if (attempt===request) updateRoom(next)
    },()=>{
      if (attempt!==request) return
      endSession()
      notify('Connection lost. Please join again.')
    },msg=>notify(msg,0))
    if (attempt!==request) connection.close()
    else {
      session = connection
      history.replaceState(null,'',session.url)
    }
  } catch (e) {
    if (attempt===request) { setup(join); error(e.message) }
  }
}
async function action(name, body) {
  error()
  try { await session.act(name,body) } catch (e) {
    if (session) error(e.message)
  }
}
$('ready').onclick = ()=>{
  if(session.id===state.host) action('start')
  else action('ready',{ready:!state.players[self].ready})
}
$('again').onclick = ()=>session ? action('rematch') : solo()
$('share').onclick = async ()=>{
  $('url').value = session.url
  try {
    await navigator.clipboard.writeText(session.url)
    const label = $('share').querySelector('span')
    label.textContent = 'Copied!'
    setTimeout(()=>{ label.textContent = 'Copy link' },1600)
  } catch {
    $('url').hidden=false
    $('url').select()
  }
}

function row(list,index,detail,rank='') {
  const p=state.players[index], item=document.createElement('li')
  const pic=document.createElement('canvas'), name=document.createElement('span'), note=document.createElement('small')
  portrait(pic,p.color)
  if(index===self) item.className='me'
  name.textContent = p.name+(index===self?' (you)':'')
  note.textContent = detail
  item.append(rank,pic,name,note)
  $(list).append(item)
}
function lobby() {
  $('title').hidden=false
  if (!$('track').hidden) {
    $('track').hidden=true
    clearKeys()
    resize()
  }
  $('room-code').textContent=state.code
  $('seats').replaceChildren()
  const host = session.id===state.host, players=state.players
  for(let i=0;i<4;i++) {
    const p=players[i]
    if (p) row('seats',i,p.id===state.host?'Host':p.ready?'Ready':'Waiting')
    else {
      const empty=document.createElement('li')
      empty.textContent = 'Open slot'
      empty.className = 'empty'
      $('seats').append(empty)
    }
  }
  const ready = players.length>1 && players.every(p=>p.ready)
  $('waiting').textContent = players.length===1 ? 'Share the link or code with a friend.' :
    ready ? host?'Everyone’s ready!':'Waiting for the host to start…' : 'Waiting for players to ready up…'
  $('ready').disabled=host && !ready
  $('ready').textContent=host?'Start race':players[self].ready?'Unready':'Ready up'
  show('room','Lobby')
}

function updateRoom(next) {
  const last = state?.phase
  prevFrame = state?.race
  state = next
  receivedAt = performance.now()
  self = state.players.findIndex(p=>p.id===session.id)
  if (next.phase==='lobby') lobby()
  else if (next.phase==='results') results()
  else if (!last || last==='lobby') beginRace()
}

// Interpolate only the drawn pose. The server owns the positions and clock.
function sample(now) {
  if (!session || !prevFrame) return state.race.horses
  const alpha = Math.min(1,Math.max(0,(now-receivedAt)/50))
  for(let i=0;i<display.length;i++) {
    const a=prevFrame.horses[i], b=state.race.horses[i], out=display[i]
    for(const key of ['x','v','pitch','bounce','fall']) out[key] = a[key]+(b[key]-a[key])*alpha
    for(let j=0;j<4;j++) out.lift[j]=a.lift[j]+(b.lift[j]-a.lift[j])*alpha
  }
  return display
}

function beginRace() {
  closeDialog()
  $('url').hidden = true
  $('title').hidden = true
  $('track').hidden = false
  // Release the menu backing stores while racing, especially on high-DPI phones.
  $('logo').width = $('mascot').width = 0
  $('call').textContent = ''
  $('tip').innerHTML = 'Alternate Q + P <br>and W + O'
  prevFrame = null
  display = state.race.horses.map(()=>({lift:[0,0,0,0]}))
  accumulator = 0
  nextDraw = 0
  frameTime = performance.now()
  lastCount = null
  finished = fallen = false
  clearKeys()
  resize()
}
function results() {
  clearKeys()
  if (view!=='results') play(rank()===1 && state.race.horses[self].finish?'win':'finish')
  const runners=state.race.horses
  drawTrack(state.players,runners,self,performance.now()/1000)
  const mine = runners[self]
  write('position',place(rank()))
  write('distance',Math.floor(mine.x)+' / '+LENGTH+' m')
  write('time',(mine.finish||state.race.time).toFixed(1)+' s')
  write('tip',mine.finish?'Finished!':'Time’s up!')
  const order=runners.map((_,i)=>i).sort((a,b)=> (runners[a].finish ?? Infinity)-(runners[b].finish ?? Infinity) || runners[b].x-runners[a].x)
  $('ranks').replaceChildren()
  for(const [i,index] of order.entries()) {
    const h=runners[index]
    const previous = runners[order[i-1]]
    const tied = previous && !ahead(previous,h)
    row('ranks',index,h.finish ? h.finish.toFixed(2)+' s' : state.players[index].left?'Left':Math.floor(h.x)+' m',tied?'Tie':place(i+1))
  }
  $('call').textContent=''
  $('again').textContent=session?'Back to lobby':'Race again'
  $('again').hidden=!!session && session.id!==state.host
  $('rematch-note').hidden=!$('again').hidden
  show('results',runners[self].finish && rank()===1?'You won!':'Results')
}
function rank() {
  let n=1
  for(const h of state.race.horses) if (ahead(h,state.race.horses[self])) n++
  return n
}

function updateKeys() {
  const mask=keyboard|touch
  if (masks[0]===mask) return
  if (masks[0]&~mask && state?.phase==='racing') play('clop')
  masks[0]=mask
  legButtons.forEach((btn,i)=>btn.classList.toggle('pressed',!!(mask & (1<<i))))
  if (state?.phase==='racing' || state?.phase==='countdown') session?.input(mask)
}
function clearKeys() {
  pointers.clear()
  keyboard=touch=0
  updateKeys()
}
function onKey(e) {
  if ($('track').hidden || modal.open) return
  if (e.type==='keydown' && (e.metaKey || e.ctrlKey || e.altKey)) return
  if(e.code==='Escape' && e.type==='keydown') { e.preventDefault(); $('quit').click(); return }
  const index = ['KeyQ','KeyW','KeyO','KeyP'].indexOf(e.code)
  if(index<0 || e.repeat) return
  e.preventDefault()
  if(e.type==='keydown') keyboard|=1<<index
  else keyboard&=~(1<<index)
  updateKeys()
}
addEventListener('keydown',onKey)
addEventListener('keyup',onKey)
addEventListener('blur',clearKeys)
document.addEventListener('visibilitychange',()=>{ clearKeys();frameTime=performance.now() })
legButtons.forEach((button,i)=>{
  button.oncontextmenu=e=>e.preventDefault()
  button.onpointerdown=e=>{
    e.preventDefault()
    button.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,1<<i)
    touch|=1<<i
    updateKeys()
  }
  button.onlostpointercapture=button.onpointerup=button.onpointercancel=e=>{
    if (!pointers.delete(e.pointerId)) return
    touch=0
    for (const bit of pointers.values()) touch|=bit
    updateKeys()
  }
})

function localStep(elapsed) {
  if (state.phase==='countdown') {
    state.remaining -= elapsed
    if (state.remaining > 0) return
    state.phase = 'racing'
    elapsed = -state.remaining
  }
  accumulator += elapsed
  while (accumulator>=DT) {
    stepRace(state.race,DT,masks)
    accumulator -= DT
    if (state.race.done) {
      state.phase='results'
      results()
      break
    }
  }
}

function write(id,value) {
  if ($(id).textContent!==value) $(id).textContent = value
}
function hud() {
  const {time,horses,deadline} = state.race
  const p=horses[self]
  const count = state.phase==='countdown'? Math.ceil(state.remaining) : 0
  if(count!==lastCount) { play(count?'count':'go'); lastCount=count }
  if(p.fall>.1 && !fallen) play('fall')
  fallen=p.fall>.1
  if (p.finish && !finished) {
    finished=true
    play('finish')
    clearKeys()
  }
  write('call',count ? String(count) : time<.65 ? 'GO!' : fallen ? 'Oof!' : '')
  const remaining=Math.ceil(deadline-time)
  write('position',place(rank()))
  write('distance',Math.floor(p.x)+' / '+LENGTH+' m')
  write('time',(p.finish||time).toFixed(1)+' s')
  if(finished) write('tip','Finished!')
  else if (remaining<=12) write('tip',remaining+' s left!')
}

const demo = createRace([{}])
const demoContext = $('practice').getContext('2d')
const keycaps = document.querySelectorAll('#chords kbd')
const demoMask = [9]
function howTo(t) {
  const c=demoContext
  const first = Math.floor(t*1.8)%2===0
  demoMask[0] = first?9:6
  keycaps.forEach((key,i)=>key.classList.toggle('active',(i<2)===first))
  stepRace(demo,DT,demoMask)
  stepRace(demo,DT,demoMask)
  const h=demo.horses[0]
  if(h.x>90) h.x=0
  demo.time=0
  c.setTransform(.75,0,0,.75,320,234)
  c.clearRect(-430,-320,860,560)
  oval(c,-12,201,220,18,'#c79a5b77')
  horse(c,0,t,h)
}

function frame(now) {
  const elapsed = Math.min(.25,Math.max(0,(now-frameTime)/1000))
  frameTime=now
  const t=now/1000
  if (!$('track').hidden && state && state.phase!=='results') {
    if (!session && view!=='exit') localStep(elapsed)
    if (view!=='results' && (!modal.open || session) && now+.5>=nextDraw) {
      // A faster monitor does not need duplicate frames between 60 Hz ticks.
      nextDraw = (now-nextDraw>=1000*DT ? now : nextDraw) + 1000*DT
      hud()
      drawTrack(state.players,sample(now),self,t)
    }
  } else if (now-lastPaint>=32) {
    lastPaint=now
    if(view==='help') howTo(t)
    if(!modal.open && !reducedMotion.matches) mascot(hero,t)
  }
  requestAnimationFrame(frame)
}

resize()
document.fonts.load('180px Lucky').then(resize)
addEventListener('resize',resize)
const invitation = new URLSearchParams(location.search).get('room')
if (invitation) { $('code').value=invitation.slice(0,5); setup(true) }
requestAnimationFrame(frame)
