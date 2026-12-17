'use strict'

class MixPreferences {
  constructor(environment) {
    this.key = 'ambient-pixel-world.v1.' + environment.id
    this.environment = environment
  }

  loadScene() {
    try { return localStorage.getItem('ambient-pixel-world.scene') }
    catch { return null }
  }

  saveScene(id) {
    try { localStorage.setItem('ambient-pixel-world.scene',id) }
    catch { /* The current session can still switch scenes. */ }
  }

  // Discoveries belong to the scene and survive a reset of audio levels.
  discovered(name) {
    try { return localStorage.getItem(this.key+'.discovery.'+name)==='1' }
    catch { return false }
  }

  discover(name) {
    try { localStorage.setItem(this.key+'.discovery.'+name,'1') }
    catch { /* Session-only when the browser blocks storage. */ }
  }

  loadWeather() {
    let data
    try { data = JSON.parse(localStorage.getItem(this.key+'.weather')) } catch {}
    return {
      mode: data?.mode === 'snow' ? 'snow' : 'rain',
      volume: Number.isFinite(data?.volume) ? Math.min(100,Math.max(0,Math.round(data.volume))) : 0,
      muted: data?.muted === true,
      coverage: Number.isFinite(data?.coverage) ? Math.min(1,Math.max(0,data.coverage)) : 0
    }
  }

  saveWeather(value) {
    try { localStorage.setItem(this.key+'.weather',JSON.stringify(value)) }
    catch { /* Continue with the in-memory landscape when storage is disabled. */ }
  }

  defaults() {
    const mix = { master: {volume: this.environment.masterVolume, muted: false}, showValues: false }
    for (const [id, sound] of Object.entries(this.environment.sounds)) {
      mix[id] = {volume: sound.volume, muted: false, selected: true}
    }
    return mix
  }

  load() {
    const mix = this.defaults()
    try {
      const data = JSON.parse(localStorage.getItem(this.key))
      if (!data) return mix
      for (const id of [...Object.keys(this.environment.sounds), 'master']) {
        const saved = data[id]
        if (!saved) continue
        if (Number.isFinite(saved.volume)) mix[id].volume = Math.max(0, Math.min(100, Math.round(saved.volume)))
        mix[id].muted = saved.muted === true
        if (id !== 'master') mix[id].selected = saved.selected !== false
      }
      mix.showValues = data.showValues === true
    } catch {
      // Storage may be disabled or contain an incomplete prior write.
    }
    return mix
  }

  save(mix) {
    try {
      localStorage.setItem(this.key, JSON.stringify(mix))
      return true
    } catch {
      return false
    }
  }
}
