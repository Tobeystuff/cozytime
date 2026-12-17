'use strict'

function randomBetween([min, max]) {
  return min + Math.random() * (max - min)
}

function fadeGain(node, value) {
  const time = node.context.currentTime
  const gain = node.gain
  gain.cancelScheduledValues(time)
  gain.setTargetAtTime(value, time, .023)
  gain.setValueAtTime(value, time + .18)
}

class AudioChannel {
  constructor(engine, id) {
    this.engine = engine
    this.id = id
    this.track = engine.sounds[id]
    this.context = engine.context
    this.bus = this.context.createGain()
    this.bus.gain.value = 0
    this.bus.connect(engine.master)
    this.level = 0
    this.generation = 0
    this.lastAccent = null
    this.bed = this.context.createGain()
    this.bed.gain.value = this.track.trim ?? 1
    if (this.track.cutoff) {
      const filter = this.context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = this.track.cutoff
      this.bed.connect(filter).connect(this.bus)
    } else this.bed.connect(this.bus)
  }

  setLevel(value) {
    if (value === this.level) return
    this.level = value
    clearTimeout(this.stopTimer)
    if (!value) {
      fadeGain(this.bus, 0)
      this.stopTimer = setTimeout(() => this.stop(), 245)
    } else if (this.source) {
      fadeGain(this.bus, value)
    } else if (!this.loading) {
      this.start()
    }
  }

  async start() {
    const generation = ++this.generation
    this.loading = true
    try {
      const loop = await this.engine.library.get(this.track.file, true, this.track.loopSeconds)
      if (generation !== this.generation || !this.level) return
      const source = this.context.createBufferSource()
      source.buffer = loop.buffer
      source.loop = true
      source.loopStart = loop.start
      source.loopEnd = loop.end
      source.connect(this.bed)
      this.source = source
      const offset = this.track.loopSeconds ? 0 : Math.random() * (loop.end - loop.start)
      source.start(0, loop.start + offset)
      fadeGain(this.bus, this.level)
      if (this.track.accents?.files.length) this.scheduleAccent(generation, true)
    } catch (error) {
      if (generation === this.generation) this.engine.fail(this.id, error)
    } finally {
      if (generation === this.generation) this.loading = false
    }
  }

  async scheduleAccent(generation, first) {
    const config = this.track.accents
    const choices = config.files.filter(file => file !== this.lastAccent)
    const file = choices[Math.floor(Math.random() * choices.length)] ?? config.files[0]
    this.lastAccent = file
    try {
      const clip = await this.engine.library.get(file, false)
      if (generation !== this.generation) return
      const accent = this.context.createBufferSource()
      const envelope = this.context.createGain()
      accent.buffer = clip
      accent.playbackRate.value = randomBetween(config.rate)
      const when = this.context.currentTime + randomBetween(first ? config.firstDelay : config.gap)
      const duration = clip.duration / accent.playbackRate.value
      const end = when + duration
      const level = randomBetween(config.gain)
      envelope.gain.setValueAtTime(0, when)
      envelope.gain.linearRampToValueAtTime(level, when + Math.min(.09, duration / 4))
      envelope.gain.setValueAtTime(level, end - Math.min(.6, duration / 3))
      envelope.gain.linearRampToValueAtTime(0, end)
      accent.connect(envelope).connect(this.bus)
      this.accent = accent
      accent.onended = () => {
        accent.disconnect()
        envelope.disconnect()
        this.accent = null
        if (generation === this.generation) this.scheduleAccent(generation, false)
      }
      accent.start(when)
      this.engine.onAccent?.(this.id, this.context, when)
    } catch (error) {
      if (generation === this.generation) this.engine.fail(this.id, error)
    }
  }

  stop() {
    clearTimeout(this.stopTimer)
    ++this.generation
    this.loading = false
    for (const node of [this.source, this.accent]) {
      if (!node) continue
      node.onended = null
      node.stop()
      node.disconnect()
    }
    this.source = this.accent = null
    this.level = 0
  }
}

class AmbientEngine {
  constructor(sounds, onError) {
    this.sounds = sounds
    this.onError = onError
    this.library = new RecordingLibrary()
    this.channels = new Map()
  }

  open() {
    const Audio = window.AudioContext || window.webkitAudioContext
    const context = new Audio()
    this.context = context
    this.master = context.createGain()
    this.master.gain.value = 0
    const limiter = context.createDynamicsCompressor()
    limiter.threshold.value = -3
    limiter.knee.value = 2
    limiter.ratio.value = 16
    limiter.attack.value = .003
    limiter.release.value = .25
    this.master.connect(limiter).connect(context.destination)
  }

  // Called directly from a user gesture. Never open a context on page load.
  mix(levels, master) {
    const audible = master > 0 && Object.values(levels).some(level => level > 0)
    this.ambientActive = audible
    if (!this.context && !audible) return
    try {
      if (!this.context) this.open()
      const context = this.context
      clearTimeout(this.idleTimer)
      if (audible && context.state !== 'running') {
        context.resume().catch(error => {
          if (context === this.context) this.fail(null, error)
        })
      }
      fadeGain(this.master, master)
      if (!master) this.stopEffect()
      for (const id of Object.keys(this.sounds)) {
        const level = levels[id] ?? 0
        if (level && !this.channels.has(id)) this.channels.set(id, new AudioChannel(this, id))
        this.channels.get(id)?.setLevel(level)
      }
      // Master mute freezes the audio clock after the fade, preserving position.
      this.suspendWhenIdle()
    } catch (error) {
      this.fail(null, error)
    }
  }

  suspendWhenIdle() {
    clearTimeout(this.idleTimer)
    if (this.ambientActive || this.effect || !this.context) return
    const context = this.context
    this.idleTimer = setTimeout(() => {
      if (context.state === 'running') context.suspend().catch(() => {})
    }, 320)
  }

  // A gesture can play a short clip without starting the saved mix.
  // Reserve the slot before decoding so repeated taps cannot pile up.
  async playOnce(file, master) {
    if (!master || this.effect) return
    const effect = this.effect = {}
    clearTimeout(this.idleTimer)
    const finish = () => {
      effect.source?.disconnect()
      if (this.effect !== effect) return
      this.effect = null
      this.suspendWhenIdle()
    }
    try {
      if (!this.context) this.open()
      const context = this.context
      if (!this.ambientActive) fadeGain(this.master, master)
      const [buffer] = await Promise.all([this.library.get(file, false), context.resume()])
      if (this.effect !== effect) return
      const source = effect.source = context.createBufferSource()
      source.buffer = buffer
      source.connect(this.master)
      source.onended = finish
      source.start()
    } catch (error) {
      finish()
      console.warn('Could not play scene sound', file, error)
    }
  }

  stopEffect() {
    // Let master mute fade, then discard the clip before the clock suspends.
    this.effect?.source?.stop(this.context.currentTime + .18)
    this.effect = null
  }

  fail(id, error) {
    console.error('Audio unavailable', id, error)
    if (id) this.channels.get(id)?.stop()
    else this.close()
    this.onError(id)
  }

  close() {
    clearTimeout(this.idleTimer)
    this.stopEffect()
    this.ambientActive = false
    this.channels.forEach(channel => channel.stop())
    this.channels.clear()
    this.library.cache.clear()
    this.context?.close().catch(() => {})
    this.context = null
  }
}
