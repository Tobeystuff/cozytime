'use strict'

// Local scripts carry only the original MP3 bytes. Loading them this way also
// works when opening index.html from disk, where fetch(file:...) is blocked.
function readRecording(name) {
  return new Promise((resolve, reject) => {
    const tag = document.createElement('script')
    tag.src = 'assets/audio/' + name + '.js'
    tag.onload = tag.onerror = () => {
      const encoded = tag.recording
      tag.recording = null
      tag.remove()
      if (encoded) resolve(encoded)
      else reject(new Error('Cannot read ' + name))
    }
    document.head.append(tag)
  })
}

async function decodeRecording(name, sampleRate) {
  const encoded = await readRecording(name)
  const bytes = Uint8Array.fromBase64
    ? Uint8Array.fromBase64(encoded)
    : Uint8Array.from(atob(encoded), character => character.charCodeAt(0))
  // Retain stereo and bound decoded memory even with 96 kHz output devices.
  const Decoder = window.OfflineAudioContext || window.webkitOfflineAudioContext
  const decoder = new Decoder(2, 1, sampleRate)
  return decoder.decodeAudioData(bytes.buffer)
}

// Overlap the end with the beginning once. At the wrap point the last
// sample leads directly into the next sample of the original recording.
// The browser then loops this range on its audio clock without JS timers.
function prepareLoop(buffer) {
  const trim = Math.round(.18 * buffer.sampleRate)
  const fade = Math.round(3.2 * buffer.sampleRate)
  const end = buffer.length - trim
  if (end <= trim + 2 * fade) throw new Error('Loop recording too short')
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel)
    for (let i = 0; i < fade; i++) {
      const phase = i / (fade - 1) * Math.PI / 2
      const position = end - fade + i
      data[position] = data[position] * Math.cos(phase) + data[trim + i] * Math.sin(phase)
    }
  }
  return { buffer, start: (trim + fade) / buffer.sampleRate, end: end / buffer.sampleRate }
}

// A scored loop has a fixed bar length and matching audio on both ends.
// Blend a short section of identical musical time to hide MP3 padding.
function prepareMusic(buffer, seconds) {
  const rate = buffer.sampleRate
  const length = Math.round(seconds * rate)
  const start = Math.round(.5 * rate)
  const fade = Math.round(.12 * rate)
  if (start + length > buffer.length) throw new Error('Incomplete music loop')
  for (let channel=0; channel<buffer.numberOfChannels; channel++) {
    const data = buffer.getChannelData(channel)
    for (let i=0; i<fade; i++) {
      const a = start - fade + i
      data[a+length] += (data[a] - data[a+length]) * i / (fade-1)
    }
  }
  return {buffer, start:start/rate, end:(start+length)/rate}
}

class RecordingLibrary {
  constructor() {
    this.cache = new Map()
  }

  get(name, loop = true, seconds = 0) {
    const key = (seconds ? 'music/'+seconds+'/' : loop ? 'loop/' : 'clip/') + name
    if (!this.cache.has(key)) {
      const loading = decodeRecording(name, loop ? 32000 : 24000)
        .then(buffer => seconds ? prepareMusic(buffer, seconds) : loop ? prepareLoop(buffer) : buffer)
        .catch(error => {
          this.cache.delete(key)
          throw error
        })
      this.cache.set(key, loading)
    }
    return this.cache.get(key)
  }
}
