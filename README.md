# Mizu

A Navidrome / Subsonic client that runs on Android and Linux from a single HTML file.

I built this because I wanted something that actually felt like a music player instead of a web app wrapped in a thin shell. Mizu is a WebView app on Android and an Electron app on Linux, but the whole UI is one `assets/index.html` that both platforms share. There is no framework, no bundler, no build step for the UI itself.

The Android side is a small set of Java classes. The Linux side is Electron with an IPC bridge that exposes the same `window.Android` interface the Android WebView provides. The HTML doesn't know which platform it's on.

## Status

Works. Not finished, but usable as a daily driver against a reasonably sized Navidrome library. There are rough edges - see the end of this file.

## Install

**Android** - grab the APK from the releases page and install it. Minimum SDK is 21. You'll need to allow "unknown sources" for your file manager.
