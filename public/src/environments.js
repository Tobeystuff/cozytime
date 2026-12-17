'use strict'

const sceneRegistry = [
  {
    id: 'forest-cabin', name: 'Forest Cabin',
    description: 'A cozy woodland cabin with a fireplace overlooking the forest',
    width: 1536, height: 866, assets: cabinSprites, renderer: CabinScene,
    snow: {
      exterior: {x: 0, y: -54, width: 1536, height: 730, count: 780, start: 0, size: 2, opacity: .88},
      windows: {x: 654, y: 95, width: 476, height: 342, count: 178, start: 498, size: 1, opacity: .68}
    }
  },
  {
    id: 'firewatch-tower', name: 'Firewatch Tower',
    description: 'A mountain lookout at dusk with a glowing iron stove, ranger desk, bed and kitchenette above the pine forest',
    width: 1672, height: 941, assets: towerSprites, panes: towerPanes, renderer: TowerScene
  }
]

class SceneHost {
  constructor(stage, registry, preferences, playEffect, inform) {
    this.stage = stage
    this.registry = registry
    this.inform = inform
    this.preferences = preferences
    this.winter = new WinterWeather(preferences)
    this.motion = new SceneMotion((...args) => this.draw(...args), this.winter)
    this.services = {preferences, motion: this.motion, winter: this.winter, playEffect,
      radioChanged: () => this.onRadioChange?.()}
    this.views = new Map()
    this.request = 0
  }

  async load(entry) {
    const root = document.createElement('div')
    root.className = 'scene-view'
    root.dataset.scene = entry.id
    root.style.setProperty('--aspect', entry.width / entry.height)
    const canvas = document.createElement('canvas')
    canvas.width = entry.width
    canvas.height = entry.height
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', entry.description)
    root.append(canvas)
    const renderer = new entry.renderer(canvas, entry, this.services)
    await renderer.load()
    return {root, canvas, renderer}
  }

  // Share in-flight loads with the thumbnails. Detached views keep their
  // local interactions, but never own a clock or subscribe to global events.
  prepare(entry) {
    if (!this.views.has(entry.id)) {
      this.views.set(entry.id, this.load(entry).catch(error => {
        this.views.delete(entry.id)
        throw error
      }))
    }
    return this.views.get(entry.id)
  }

  start() {
    const saved = this.preferences.loadScene()
    return this.select(this.registry.find(entry => entry.id === saved) || this.registry[0])
  }

  async select(entry) {
    const request = ++this.request
    if (entry.id === this.id) return
    let view
    try {
      view = await this.prepare(entry)
    } catch {
      if (request !== this.request) return
      this.inform(entry.name + ' could not load. Check the artwork files and try again.')
      if (!this.active && entry !== this.registry[0]) return this.select(this.registry[0])
      return
    }
    if (request !== this.request) return

    const switching = Boolean(this.active)
    this.active?.leave?.()
    this.active = view.renderer
    this.id = entry.id
    if (this.motion.cue) this.active.strike?.()
    if (switching) this.draw(this.motion.time, this.motion.levels, this.motion.lightning())
    else this.motion.start()

    view.canvas.dataset.ready = 'true'
    this.stage.replaceChildren(view.root)
    this.transition?.cancel()
    if (switching && !this.motion.reduced) {
      this.transition = view.root.animate([{opacity: .55}, {opacity: 1}], {duration: 350, easing: 'ease-out'})
    }
    this.preferences.saveScene(entry.id)
    this.onChange?.(entry.id)
  }

  setLevels(levels) { this.motion.setLevels(levels) }
  pause() { this.motion.pause() }
  resume() { this.motion.resume() }
  onAccent(id, clock, time) {
    if (id !== 'thunderstorm') return
    this.active?.strike?.()
    this.motion.cueStorm(clock, time)
  }

  draw(time, levels, flash, dt = 0) {
    this.winter.update(dt, this.motion.reduced, levels.wind)
    this.active.draw?.(time, levels, flash, dt)
  }
}
