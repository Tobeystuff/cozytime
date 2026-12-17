# Ambient Pixel World

## Version 3 · The Firewatch Tower

Open **Settings → Environment** to switch between **Forest Cabin** and **Firewatch Tower**. The app remembers your choice in this browser and opens silently. Switching preserves the current mix, playback position and weather.

The Firewatch Tower overlooks a forested valley at dusk. Its panoramic windows, desk, bed, kitchenette and wood stove are framed by a wraparound walkway. Click the desk radio to toggle a 30-second instrumental loop. The dial glows when switched on. The music follows master volume and fades out when you leave the tower. The Fireplace slider controls the stove, from a cold grate to a bright fire with flickering shadows. Wind moves the pines and carries rain and snow past the glass. Thunderstorms darken the mountains and briefly light the room.

## Run locally

Open [public/index.html](public/index.html) in a modern browser, or serve the `public` directory with a static HTTP server. Keep `src` and `assets` beside `index.html`. The app needs no dependencies, account, API keys or environment variables.

## Deploy on Vercel

Import the GitHub repository from the Vercel dashboard. Use the repository root as the project root and `main` as the production branch. The included [vercel.json](vercel.json) selects the Other preset, skips installation and compilation, and publishes only `public/`.

The static files are the production build. Graphics and audio load from relative paths. The JavaScript files in `public/assets/audio/` contain the bundled recordings and are required for playback.

## Controls

- Effects start at 0% on a first visit. Reset sliders returns all effects, including Snow, to 0% and master volume to 42%. It keeps the chosen environment, weather mode and any settled snow.
- The eye below Settings hides the controls. Click or tap a non-interactive area, or press Escape, to bring them back. The scene's light switches still work with the controls hidden.
- Toggle the tower's desk lamp, hanging lantern and kitchen light individually by clicking or tapping them. The lights keep their state when switching scenes in the same session.
- Choose a sound icon or adjust its slider to start listening. Press the icon again to mute that sound.
- Open Settings in the upper right for master volume, playback, percentages and slider reset.
- The small snowflake beside Rain switches to Snow. Snow is silent. It takes about 30 seconds at full intensity to cover the walkway, rails, window ledges, pines and mountain slopes. Set snowfall to zero to keep the settled snow, or switch back to Rain for a gradual thaw.

See [recording credits](CREDITS.md) for audio sources and licenses.

## Environment architecture

The registry in [environments.js](public/src/environments.js) associates each scene ID with artwork, dimensions, a renderer and any scene-specific settings. The host prepares a view before swapping it in, shares a single clock and weather state, and only draws the active scene. The mixer stays outside the scene lifecycle. The original cabin preference keys keep existing mixes and discoveries intact.

## Tower artwork

[TowerScene](public/src/tower.js) combines 16 lossless sprites with a valley painted through the glass, a journal, radio details and a cold grate behind the stove door. The flame and reflected light are independent passes. The base is cached at 1672 × 941. The active renderer draws weather and stove light over it, then the whole scene scales as a unit. [TowerGeometry](public/src/tower-geometry.js) defines the exterior, glass and exposed deck. [TowerSnow](public/src/tower-snow.js) reuses the cabin snow grid and caches each coverage step until the next change. The landscape fade follows the ridges and pines.

All runtime artwork is included. To rebuild the sprite sheets from the original supplied PNG, use Node with pngjs and run `node artwork/slice-tower.cjs <reference.png>`. This regenerates the PNG files under `public/assets/tower/` and the coordinates in `public/src/tower-sprites.js`.

The radio cue is bundled for offline use. To regenerate it, run `node artwork/radio.cjs` with FFmpeg on PATH. The app plays exactly 30 seconds from the padded recording.

## Checks

With Node, Playwright and Chrome available, run `node tests/environments.cjs` to test the local files, or pass the URL of a locally served build as the first argument. The checks run in a fresh browser profile. They cover audio continuity, saved settings, cabin interactions, touch controls, reduced motion and 40 weather and fire combinations in both scenes.

To verify all five stove levels, animated weather, dry interiors, reversible snow and six screen sizes, serve the public directory and run `node tests/tower.cjs http://localhost:8000/` using the local server's address.

Run `node tests/radio.cjs` to check the radio loop boundary, master controls, scene changes and mobile tap targets.
