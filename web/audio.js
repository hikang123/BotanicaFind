'use strict'

window.BotanicaAudio = (() => {
  let ctx = null
  let musicEnabled = true
  let sfxEnabled = true
  let bgmTimer = null
  let bgmStep = 0
  let paused = false

  // Warm Lydian/Pentatonic botanical harp motif (Hz)
  const melody = [
    261.63, 329.63, 392.0, 493.88, 523.25, 493.88, 392.0, 329.63,
    293.66, 369.99, 440.0, 587.33, 523.25, 440.0, 392.0, 329.63,
  ]
  const bass = [130.81, 130.81, 146.83, 164.81, 174.61, 164.81, 146.83, 130.81]

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return null
      ctx = new AC()
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
    return ctx
  }

  function tone(freq, dur, type = 'sine', gainVal = 0.08, delay = 0) {
    const c = ensure()
    if (!c) return
    const now = c.currentTime + delay
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now)
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(gainVal, now + 0.025)
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur)
    osc.connect(g)
    g.connect(c.destination)
    osc.start(now)
    osc.stop(now + dur + 0.04)
  }

  function startBgm() {
    if (bgmTimer || !musicEnabled || paused) return
    bgmTimer = setInterval(() => {
      if (!musicEnabled || paused || document.hidden) return
      const c = ensure()
      if (!c || c.state !== 'running') return
      const note = melody[bgmStep % melody.length]
      tone(note, 1.35, 'triangle', 0.032, 0)
      if (bgmStep % 2 === 0) {
        const b = bass[Math.floor(bgmStep / 2) % bass.length]
        tone(b, 2.2, 'sine', 0.028, 0)
      }
      bgmStep++
    }, 680)
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer)
      bgmTimer = null
    }
  }

  return {
    unlock() {
      ensure()
      if (musicEnabled && !paused) startBgm()
    },
    setMusic(on) {
      musicEnabled = !!on
      if (musicEnabled && !paused) startBgm()
      else stopBgm()
    },
    setSfx(on) {
      sfxEnabled = !!on
    },
    setPaused(p) {
      paused = !!p
      if (paused) stopBgm()
      else if (musicEnabled) startBgm()
    },
    click() {
      if (!sfxEnabled) return
      tone(540, 0.07, 'triangle', 0.06)
    },
    found(combo = 1) {
      if (!sfxEnabled) return
      const shift = Math.min(combo - 1, 5) * 45
      tone(523.25 + shift, 0.22, 'sine', 0.11, 0)
      tone(659.25 + shift, 0.26, 'triangle', 0.1, 0.07)
      tone(783.99 + shift, 0.36, 'sine', 0.09, 0.14)
    },
    miss() {
      if (!sfxEnabled) return
      tone(196, 0.16, 'sawtooth', 0.045, 0)
      tone(164.81, 0.22, 'triangle', 0.05, 0.06)
    },
    hint() {
      if (!sfxEnabled) return
      tone(587.33, 0.24, 'sine', 0.08, 0)
      tone(880.0, 0.35, 'sine', 0.07, 0.1)
    },
    win() {
      if (!sfxEnabled) return
      const notes = [523.25, 659.25, 783.99, 1046.5]
      notes.forEach((n, i) => tone(n, 0.55, 'triangle', 0.1, i * 0.1))
    },
    lose() {
      if (!sfxEnabled) return
      const notes = [392.0, 349.23, 311.13, 261.63]
      notes.forEach((n, i) => tone(n, 0.42, 'sine', 0.08, i * 0.12))
    },
  }
})()
