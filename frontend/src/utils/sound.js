// Lightweight Web Audio synth for gentle, cute space chimes (optional, toggleable)
class SpaceSoundEngine {
  constructor() {
    this.ctx = null
    this.enabled = true
    this.lastBounceAt = 0
  }

  ensureContext() {
    if (!this.enabled) return null
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (AudioCtx) {
        this.ctx = new AudioCtx()
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  playTone(freq, duration = 0.18, gainPeak = 0.04, type = 'sine') {
    try {
      const ctx = this.ensureContext()
      if (!ctx) return
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, now)
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, now + duration)

      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + duration + 0.02)
    } catch {
      // Ignore audio failures quietly
    }
  }

  playHover() {
    this.playTone(680 + Math.random() * 120, 0.09, 0.014, 'sine')
  }

  playSelect() {
    this.playTone(523.25, 0.18, 0.035, 'triangle')
    setTimeout(() => this.playTone(659.25, 0.22, 0.03, 'sine'), 45)
  }

  playBounce(intensity = 1) {
    const now = performance.now()
    if (now - this.lastBounceAt < 90) return
    this.lastBounceAt = now
    const base = 300 + Math.min(350, intensity * 60)
    this.playTone(base, 0.11, Math.min(0.035, 0.012 + intensity * 0.008), 'sine')
  }

  playWarp() {
    try {
      const ctx = this.ensureContext()
      if (!ctx) return
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(240, now)
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.34)

      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.06)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.4)
    } catch {
      // Ignore
    }
  }
}

export const spaceSound = new SpaceSoundEngine()
