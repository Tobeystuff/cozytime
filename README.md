# Ambient Pixel World

## Winter & Companionship

A pixel-art cabin with a fireplace, rain, wind and thunderstorms. Mix the four sounds independently or switch from rain to silent snowfall. The scene remembers your settings in this browser and opens without starting audio.

## Run locally

Open [public/index.html](public/index.html) in a modern browser, or serve the `public` directory with a static HTTP server. Keep `src` and `assets` beside `index.html`. The app needs no dependencies, account, API keys or environment variables.

## Deploy on Vercel

Import the GitHub repository from the Vercel dashboard. Use the repository root as the project root and `main` as the production branch. The included [vercel.json](vercel.json) selects the Other preset, skips installation and compilation, and publishes only `public/`.

The static files are the production build. Graphics and audio load from relative paths. The JavaScript files in `public/assets/audio/` contain the bundled recordings and are required for playback.

## Controls

- Choose a sound icon or adjust its slider to start listening. Press the icon again to mute that sound.
- Open Settings in the upper right for master volume, playback, percentages and slider reset.
- The small snowflake beside Rain switches to Snow. Set snowfall to zero to keep the settled snow, or switch back to Rain for a gradual thaw.

See [recording credits](CREDITS.md) for audio sources and licenses.
