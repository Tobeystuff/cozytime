'use strict'

// One scene owns its renderer and sound palette. Sound keys are stable within
// the scene, so changing a recording or its label preserves a listener's mix.
const cabinEnvironment = {
  id: 'cabin',
  precipitation: 'rain',
  createScene: (canvas, preferences, playEffect) =>
    new CabinScene(canvas, cabinSprites, preferences, () => playEffect('cat-purr')),
  masterVolume: 42,
  sounds: {
    fireplace: {
      label: 'Fireplace', art: 'fireplace', volume: 100,
      file: 'fire-crackling', trim: .86
    },
    rain: {
      label: 'Rain', art: 'rain', volume: 100,
      file: 'rain-forest', trim: .98
    },
    thunderstorm: {
      label: 'Thunderstorm', art: 'thunderstorm', volume: 100,
      // Soften the downpour to make space for the distant thunder.
      file: 'rain-heavy', trim: .46, cutoff: 1250,
      accents: {
        files: ['thunder-1','thunder-2','thunder-3','thunder-4'],
        firstDelay: [.8, 2.8], gap: [12, 47],
        rate: [.84, 1], gain: [.36, .55]
      }
    },
    wind: {
      label: 'Wind', art: 'wind', volume: 100,
      file: 'wind-trees', trim: .52
    }
  }
}
