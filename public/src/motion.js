'use strict'

// One clock across environments. Rendering can sleep while audio keeps playing.
class SceneMotion {
  constructor(paint,winter) {
    this.paint = paint
    this.winter = winter
    this.motion = matchMedia('(prefers-reduced-motion: reduce)')
    this.reduced = this.motion.matches
    this.time = Math.random()*60
    this.tick = this.tick.bind(this)
    this.refresh = this.refresh.bind(this)
    this.ready = false
    this.paused = false
    this.cost = 0
    this.transitionEnd = 0
    this.levels = {}
    this.targets = {}
  }

  start() {
    this.ready = true
    this.motion.addEventListener('change', this.refresh)
    document.addEventListener('visibilitychange', this.refresh)
    this.refresh()
  }

  pause() {
    this.paused = true
    this.cue = null
    this.refresh()
  }

  resume() {
    this.paused = false
    this.refresh()
  }

  refresh() {
    this.reduced = this.motion.matches
    cancelAnimationFrame(this.frame)
    clearTimeout(this.snowTimer)
    this.last = 0
    this.next = 0
    if (!this.ready) return
    if (this.paused || document.hidden) {
      this.winter.pause()
      return
    }
    this.winter.last ??= performance.now()
    if (this.reduced) {
      this.cue = null
      Object.assign(this.levels, this.targets)
      this.paint(this.time,this.levels,0)
      // Reduced motion holds flakes still. Only refresh settling snow.
      if (this.winter.changing) this.snowTimer=setTimeout(this.refresh,500)
    } else this.tick(performance.now())
  }

  setLevels(levels) {
    this.targets = levels
    if (!levels.thunderstorm) this.cue = null
    if (!this.ready || this.reduced) {
      Object.assign(this.levels,levels)
      if (this.ready) this.refresh()
    }
  }

  lightChanged() { this.animateFor(460) }

  animateFor(duration) {
    if (this.reduced) this.refresh()
    else {
      this.transitionEnd = Math.max(this.transitionEnd,performance.now()+duration)
      this.next = 0
    }
  }

  cueStorm(clock, when) {
    if (this.reduced || !this.targets.thunderstorm) return
    // A single, soft flash precedes the audible roll by a short distance.
    const lead = Math.min(when-clock.currentTime-.05, .5+Math.random()*1.25)
    this.cue = {clock, at:when-lead, strength:.66+Math.random()*.32}
  }

  lightning() {
    if (!this.cue) return 0
    const {clock, at, strength} = this.cue
    const age = clock.currentTime-at
    if (age>.96 || clock.state==='closed') this.cue = null
    if (!this.cue || age<0 || clock.state!=='running') return 0
    const level = this.levels.thunderstorm
    if (level<=.25) return 0
    const pulse = Math.min(age/.105, 1)*Math.exp(-Math.max(0,age-.105)*5.5)
    return strength*pulse*(level-.25)/.75
  }

  tick(now) {
    this.frame = requestAnimationFrame(this.tick)
    const elapsed = this.last ? now-this.last : 0
    const busy = now<this.transitionEnd || this.winter.fall>0 || this.winter.intensity>0 ||
      Object.values(this.levels).some(v=>v>0) || Object.values(this.targets).some(v=>v>0)
    const interval = !busy ? 100 : this.cost>12 ? 1000/30 : 1000/60
    if (now+.5 < this.next) return
    this.next = Math.max(now-interval/2, this.next)+interval
    this.last = now
    const dt = Math.min(.09,elapsed/1000)
    this.time += dt
    for (const id in this.targets) {
      const delta = this.targets[id]-this.levels[id]
      this.levels[id] += Math.abs(delta)<.002 ? delta : delta*(1-Math.exp(-dt*9))
    }
    const before = performance.now()
    this.paint(this.time,this.levels,this.lightning(),dt)
    this.cost = .93*this.cost+.07*(performance.now()-before)
  }
}
