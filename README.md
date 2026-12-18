<div align="right">
  <img src="icons/icon.png" alt="Mizu" width="96" height="96">
</div>

# Mizu

A Navidrome / Subsonic client for Android and Linux. The entire UI is a single `assets/index.html` shared by both platforms. Android wraps it in a WebView, Linux wraps it in Electron. No framework, no bundler, no build step for the UI.

---

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="License"></a>
  <a href="../../releases"><img src="https://img.shields.io/badge/release-v1.0.0-blue?style=flat-square" alt="Release"></a>
  <a href="../../releases"><img src="https://img.shields.io/badge/downloads-APK%20%7C%20AppImage-orange?style=flat-square" alt="Downloads"></a>
</p>

---

WebView app on Android, Electron app on Linux, one shared UI in a single HTML file. Auth is standard Subsonic token auth (`u`, `t`, `s`, `v=1.16.1`, `c=mizu`, `f=json`).

## Features

- [x] Navidrome / Subsonic library browsing (albums, artists, genres, years, folders, playlists, radio)
- [x] 10-band equalizer with live frequency curve and presets
- [x] Spectrum-line visualizer with gradient, glow and mirrored reflection
- [x] AutoMix crossfade with optional BPM match
- [x] Gapless playback and ReplayGain
- [x] Transcoding (bitrate and format)
- [x] Offline downloads with auto-download and prefetch
- [x] Synchronized lyrics and sleep timer
- [x] Android notification controls, Linux tray and media keys
- [x] Theme presets and custom JSON themes with cover-derived accents
- [ ] Request a feature or open an issue

## Screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/desktop-albums.png" alt="Desktop library view"></td>
<td width="50%"><img src="docs/screenshots/desktop-player.png" alt="Desktop fullscreen player"></td>
</tr>
</table>

<table>
<tr>
<td width="50%"><img src="docs/screenshots/desktop-design.png" alt="Theme presets"></td>
<td width="50%"><img src="docs/screenshots/desktop-equalizer.png" alt="Equalizer"></td>
</tr>
</table>

<p align="center">
  <img src="docs/screenshots/mobile-player.png" alt="Android fullscreen player" width="320">
</p>

## Download

| Platform | Format | Notes |
|---|---|---|
| Android | APK | Min SDK 21 |
| Linux | AppImage | x86_64, GStreamer required |

Grab the latest build from [releases](../../releases).

## Install

**Android**
