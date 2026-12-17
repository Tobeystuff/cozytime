'use strict'

const environment = cabinEnvironment
const tracks = environment.sounds
const preferences = new MixPreferences(environment)
const scene = environment.createScene(document.querySelector('canvas'), preferences, file => {
  if (!mix.master.muted) engine.playOnce(file, mix.master.volume / 100)
})
scene.load().catch(error => {
  console.error(error)
  document.querySelector('.stage').textContent = 'Could not load this scene. Keep the assets folder next to index.html.'
})

const desk = document.querySelector('main')
const channels = desk.querySelector('.channels')
const notice = document.getElementById('notice')
const ids = Object.keys(tracks)
let mix = preferences.load()
let started = false
let noticeTimer
let storageWarning = false

function inform(message) {
  notice.textContent = message
  notice.hidden = false
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => { notice.hidden = true }, 5500)
}

function save() {
  if (!preferences.save(mix) && !storageWarning) {
    storageWarning = true
    inform('Browser storage is unavailable. Changes will last for this visit.')
  }
}

const engine = new AmbientEngine(tracks, id => {
  if (id) {
    mix[id].selected = false
    inform(controls.get(id).label + ' could not load. Check the audio files and tap its icon to retry.')
    if (!ids.some(key => mix[key].selected)) started = false
  } else {
    started = false
    inform('Audio is unavailable. Allow sound in this browser and try again.')
  }
  render()
})
engine.onAccent = (id, clock, time) => scene.onAccent?.(id, clock, time)

const controls = new Map()
const precipitation = environment.precipitation
const winter = scene.weather?.winter
channels.style.setProperty('--count', ids.length)
for (const id of ids) {
  const root = document.createElement('div')
  root.className = 'channel'
  channels.append(root)
  controls.set(id, new VolumeControl(root, id, tracks[id].label, interact, tracks[id].art))
}
controls.set('master', new VolumeControl(desk.querySelector('.master'), 'master', 'Master', interact))
if (winter) controls.get(precipitation).mountWeather(() => {
  winter.change({mode: winter.snowing ? 'rain' : 'snow'})
  applyMix()
})

function render() {
  for (const [id, control] of controls) {
    if (control.modeButton) control.showWeather(winter.snowing)
    if (id === precipitation && winter?.snowing) control.render(winter.state, true)
    else control.render(mix[id], started && (id === 'master' || mix[id].selected))
  }
  // Preview the selected mix silently on open. The master controls output
  // only. Weather and fire track their own channel settings.
  scene.setLevels(channelLevels())
}

function channelLevels() {
  const levels = {}
  for (const id of ids) {
    const state = mix[id]
    levels[id] = state.selected && !state.muted ? state.volume / 100 : 0
  }
  if (winter?.snowing) levels[precipitation] = 0
  return levels
}

function applyMix() {
  const master = mix.master
  engine.mix(started ? channelLevels() : {}, master.muted ? 0 : master.volume / 100)
  render()
  save()
}

function interact(id, value) {
  const button = value === undefined
  if (id === precipitation && winter?.snowing) {
    const {volume, muted} = winter.state
    winter.change(button ? {volume:volume || 50, muted:volume>0 && !muted}
                         : {volume:value, muted:false})
    render()
    return
  }
  const state = mix[id]
  if (id === 'master' && !started && button) {
    // Explicit resume. No other gesture restores every channel.
    if (!Object.values(channelLevels()).some(level => level > 0)) {
      inform('Choose a sound using its icon or slider.')
      return
    }
    started = true
    state.muted = false
    if (!state.volume) state.volume = environment.masterVolume || 42
  } else {
    if (id !== 'master' && !started) {
      // A single channel can be auditioned without starting its neighbors.
      for (const key of ids) if (key !== precipitation || !winter?.snowing) mix[key].selected = false
      started = true
    }
    if (button) {
      const canMute = (id === 'master' || state.selected) && state.volume > 0
      state.muted = canMute && !state.muted
      if (!state.volume) state.volume = id === 'master' ? environment.masterVolume || 42 : 50
    } else {
      state.volume = value
      state.muted = false
    }
    if (id !== 'master') state.selected = true
  }
  applyMix()
}

mountSettings(desk, mix.showValues, checked => {
  mix.showValues = checked
  save()
}, () => {
  const showValues = mix.showValues
  mix = preferences.defaults()
  winter?.change({volume:100, muted:false})
  mix.showValues = showValues
  started = false
  applyMix()
})

window.addEventListener('pagehide', () => {
  scene.pause()
  engine.close()
  started = false
  render()
})
window.addEventListener('pageshow', () => scene.resume())
render()
