'use strict'

// The native range owns keyboard steps, pointer capture and touch behavior.
class VolumeControl {
  constructor(root, id, label, onAction, art = id) {
    this.root = root
    this.id = id
    this.label = label
    root.dataset.channel = id
    root.dataset.art = art
    root.append(document.getElementById('control').content.cloneNode(true))
    this.range = root.querySelector('input')
    this.button = root.querySelector('.mute')
    this.output = root.querySelector('.value')
    this.setArt(art,label)
    this.range.addEventListener('input', () => onAction(id, this.range.valueAsNumber))
    // Clicking an already-positioned thumb doesn't dispatch an input event.
    this.range.addEventListener('click', () => {
      if (this.idle && this.range.valueAsNumber > 0) onAction(id, this.range.valueAsNumber)
    })
    this.button.addEventListener('click', () => onAction(id))
  }

  setArt(art,label) {
    this.label = label
    this.root.dataset.art = art
    this.button.querySelector('img').src = 'assets/controls/' + art + '.png'
    this.range.setAttribute('aria-label', art === 'snow' ? 'Snow intensity' : label + ' volume')
    if (this.id === 'master') return
    const url = 'url("../assets/controls/' + art
    this.root.style.setProperty('--quiet', url + '-quiet.png")')
    this.root.style.setProperty('--full', url + '-art.png")')
  }

  mountWeather(toggle) {
    const row = document.createElement('div')
    row.className = 'weather-icons'
    this.modeButton = document.createElement('button')
    this.modeButton.type = 'button'
    this.modeButton.className = 'weather-mode'
    this.modeButton.addEventListener('click',toggle)
    this.button.replaceWith(row)
    row.append(this.button,this.modeButton)
  }

  showWeather(snow) {
    if (snow === this.visualOnly) return
    this.visualOnly = snow
    this.setArt(snow ? 'snow' : 'rain',snow ? 'Snow' : 'Rain')
    this.modeButton.title = snow ? 'Switch to rain' : 'Switch to snow'
    this.modeButton.setAttribute('aria-label',this.modeButton.title)
  }

  render({ volume, muted }, active) {
    this.range.value = volume
    this.idle = !active || muted
    const percent = this.range.value + '%'
    const strength = muted ? 0 : this.range.valueAsNumber / 100
    this.root.style.setProperty('--level', percent)
    this.root.style.setProperty('--strength', strength)
    this.root.style.setProperty('--light', String(0.36 + strength * 0.64))
    this.root.style.setProperty('--color', String(0.25 + strength * 0.75))
    this.root.classList.toggle('muted', muted)
    const playing = active && !muted && volume > 0
    this.root.classList.toggle('playing', playing)
    this.root.classList.toggle('idle', !active)
    const status = muted && !this.visualOnly ? ', muted' : this.idle ? ', paused' : ''
    this.range.setAttribute('aria-valuetext', percent + status)
    const action = this.visualOnly ? (playing ? 'Pause ' : 'Start ')
      : playing ? 'Mute ' : muted ? 'Unmute ' : 'Play '
    this.button.title = this.id === 'master' && !active ? 'Play mix' : action + this.label
    this.button.setAttribute('aria-label', this.button.title)
    this.button.setAttribute('aria-pressed', String(playing))
    this.output.textContent = percent
  }
}
