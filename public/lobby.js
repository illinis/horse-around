// Each tab owns a separate player. Only the short room code goes in an invitation.
async function post(action, body) {
  const reply = await fetch('/api/'+action, {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify(body),
    signal:AbortSignal.timeout(6000)
  })
  if (!reply.headers.get('content-type')?.includes('application/json')) throw new Error('Cannot reach the lobby server.')
  const data = await reply.json()
  if (!reply.ok) throw new Error(data.error)
  return data
}

export async function connect(player, code, onState, onDisconnect, onStatus) {
  const {token,id,code:room} = await post(code ? 'join' : 'create',{...player,code})
  const stream = new EventSource('/api/events?token='+token)
  let seq = 0, pending, lostTimer, mask = 0, sent = 0, taps = 0
  function send() {
    pending = null
    sent = mask
    post('input',{token,mask,seq:++seq,taps}).catch(() => {
      if (stream.readyState === EventSource.OPEN && !pending && mask===sent) {
        pending = setTimeout(send,300)
      }
    })
    taps=0
  }
  stream.onmessage = event => {
    const next = JSON.parse(event.data)
    if (next.phase==='lobby' || next.phase==='results') {
      clearTimeout(pending)
      pending = null
      sent = mask = taps = 0
    }
    onState(next)
  }
  stream.onerror = () => {
    if (stream.readyState === EventSource.CLOSED) onDisconnect()
    else if (!lostTimer) {
      onStatus('Reconnecting…')
      lostTimer = setTimeout(onDisconnect,10000)
    }
  }
  stream.onopen = () => {
    if (!lostTimer) return
    clearTimeout(lostTimer)
    lostTimer = null
    onStatus('')
    send()
  }
  return {
    id,
    url:new URL('?room='+room,location.href).href,
    act:(action, data)=>post(action,{...data,token}),
    input(value) {
      taps |= value & ~mask & 80
      mask = value
      // Coalesce key chords occurring in the same frame.
      if (document.hidden) {
        clearTimeout(pending)
        send()
      } else if (!pending && mask!==sent) pending = setTimeout(send,8)
    },
    close() {
      clearTimeout(pending)
      clearTimeout(lostTimer)
      stream.close()
      navigator.sendBeacon('/api/leave',JSON.stringify({token}))
    }
  }
}
