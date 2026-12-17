'use strict'

// Both environments share the V2 sound palette. Keep its original storage ID
// so the saved mix, weather and cabin discoveries remain compatible.
const sharedSoundscape = {
  id: 'cabin',
  precipitation: 'rain',
  masterVolume: 42,
  sounds: {
    fireplace: {
      label: 'Fireplace', art: 'fireplace', volume: 0,
      file: 'fire-crackling', trim: .86
    },
    rain: {
      label: 'Rain', art: 'rain', volume: 0,
      file: 'rain-forest', trim: .98
    },
    thunderstorm: {
      label: 'Thunderstorm', art: 'thunderstorm', volume: 0,
      // Soften the downpour to make space for the distant thunder.
      file: 'rain-heavy', trim: .46, cutoff: 1250,
      accents: {
        files: ['thunder-1','thunder-2','thunder-3','thunder-4'],
        firstDelay: [.8, 2.8], gap: [12, 47],
        rate: [.84, 1], gain: [.36, .55]
      }
    },
    wind: {
      label: 'Wind', art: 'wind', volume: 0,
      file: 'wind-trees', trim: .52
    }
  }
}
