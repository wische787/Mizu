# Mizu

A Navidrome / Subsonic client for Android and Linux. The entire UI is a single
`assets/index.html` shared by both platforms. Android wraps it in a WebView,
Linux wraps it in Electron. No framework, no bundler, no build step for the UI.

## Features

- 10-band equalizer with a live frequency curve
- Spectrum-line visualizer (Feishin-style, hooked into the equalizer's AudioContext)
- AutoMix crossfade, optional BPM match
- Gapless playback and ReplayGain
- Transcoding (bitrate / format)
- Offline downloads with auto-download and prefetch
- Lyrics with sync, sleep timer
- Albums, artists, genres, years, folders, playlists, radio, search
- Theme presets plus custom themes as JSON
- Android notification controls, Linux tray and media keys
- [Request a feature](https://github.com/yourname/mizu/issues)

## Screenshots

Not yet in the repo. If you take some, put them in `docs/screenshots/` and open
a PR to reference them here.

## Getting Started

### Android

Download the latest APK from the releases page and install it. Minimum SDK is
21. You will need to allow "unknown sources" for your file manager.
