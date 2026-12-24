let context, master
let muted = false
let nextClop = 0

// Call from a keyboard or pointer gesture. Audio is optional on restricted browsers.
export function unlock() {
  if (muted) return
  try {
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext
      if (!Audio) return
      context = new Audio()
      master = context.createGain()
      master.connect(context.destination)
    }
    if (context.state === 'suspended' || context.state === 'interrupted') {
      context.resume().catch(() => {})
    }
  } catch {
    context = master = undefined
  }
}

export function setMuted(value) {
  muted = value
  if (master) master.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, 0.006)
}

// A quick attack and exponential decay keep even very short notes click-free.
function note(start, duration, hz, volume, type = 'sine', endHz = hz) {
  const voice = context.createOscillator()
  const envelope = context.createGain()
  voice.type = type
  voice.frequency.setValueAtTime(hz, start)
  if (endHz !== hz) voice.frequency.exponentialRampToValueAtTime(endHz, start + duration)
  envelope.gain.setValueAtTime(0, start)
  envelope.gain.linearRampToValueAtTime(volume, start + 0.004)
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  voice.connect(envelope).connect(master)
  voice.start(start)
  voice.stop(start + duration)
  return voice.frequency
}

export function play(name) {
  if (muted || !context || context.state === 'closed') return
  const t = context.currentTime
  switch (name) {
    case 'jump':
      note(t,.25,218,.074,'triangle',820)
      break
    case 'cue':
      note(t,.12,720,.09)
      note(t+.09,.15,960,.08)
      break
    case 'pickup':
      note(t,.18,660,.1)
      note(t+.08,.24,988,.09)
      break
    case 'use':
      note(t,.31,850,.11,'triangle',165)
      break
    case 'click':
      note(t, 0.09, 420, 0.12, 'sine', 830)
      break
    case 'whinny':
      note(t, 0.25, 285, 0.11, 'triangle', 1250)
      for (let i = 0; i < 5; i++) {
        note(t + 0.09 + i * 0.082, 0.18, 740 - i * 68, 0.09 - i * 0.012, 'triangle', 325 - i * 38)
      }
      break
    case 'count':
      note(t, 0.17, 440, 0.14, 'triangle')
      break
    case 'go':
      note(t, 0.44, 880, 0.14, 'triangle')
      note(t, 0.29, 1320, 0.05)
      break
    case 'clop': {
      // Several hooves can touch down in the same frame.
      if (t < nextClop) return
      nextClop = t + 0.045
      const pitch = 1 + Math.random() * 0.18
      note(t, 0.045, 780 * pitch, 0.055, 'triangle', 420)
      note(t + 0.009, 0.092, 240 * pitch, 0.09, 'sine', 110)
      break
    }
    case 'fall': {
      const spring = note(t, 0.63, 130, 0.18, 'triangle')
      for (let i = 0; i < 8; i++) {
        spring.exponentialRampToValueAtTime(i % 2 ? 120 : 490 - i * 40, t + (i + 1) * 0.05)
      }
      break
    }
    case 'finish':
      note(t, 0.28, 659, 0.1)
      note(t + 0.085, 0.4, 523, 0.11)
      break
    case 'win':
      ;[523, 659, 784, 1047].forEach((hz, i) => {
        note(t + 0.095 * i, i === 3 ? 0.6 : 0.24, hz, 0.12, 'triangle')
      })
      break
  }
}
