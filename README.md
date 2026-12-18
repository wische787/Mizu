<div align="center">

<img src="icons/icon.png" alt="Mizu" width="120" height="120">

# Mizu

**Ein eleganter Navidrome-Client für Android & Linux**

*Subsonic-kompatibel · WebView-basiert · Electron-Desktop-App · mit Feishin-artigem Visualizer*

[![Subsonic API](https://img.shields.io/badge/Subsonic-API%201.16.1-00d4ff?style=flat-square)](https://www.subsonic.org/pages/api.jsp)
[![Platform Android](https://img.shields.io/badge/Android-5.0%2B-brightgreen?style=flat-square&logo=android)](https://www.android.com/)
[![Platform Linux](https://img.shields.io/badge/Linux-AppImage-yellow?style=flat-square&logo=linux)](https://appimage.org/)
[![Made with JavaScript](https://img.shields.io/badge/JavaScript-ES2022-f7df1e?style=flat-square&logo=javascript)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![License MIT](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

*Musik hören, wie sie sich anfühlen soll.*

</div>

---

## ✨ Was ist Mizu?

Mizu ist ein schlanker, schneller Musik-Client für deinen selbstgehosteten **Navidrome**- oder **Subsonic**-Server. Statt auf übergroße Frameworks setzt Mizu auf **eine einzige Web-Oberfläche** (`assets/index.html`), die auf zwei Zielen läuft:

- **Android** – in einer nativen WebView-Hülle mit Java-Bridge (`MainActivity`, `PlayService`)
- **Linux** – als **AppImage** in einer Electron-Hülle

So bleibt der Code überschaubar, die Iteration schnell – und du bekommst auf beiden Plattformen die gleiche, liebevoll gestaltete Oberfläche.

---

## 🎨 Features

<table>
<tr>
<td width="50%">

### 🎧 Audio & Wiedergabe

- **10-Band-Equalizer** mit Frequenzkurve, dB-Anzeige & Presets (Bass, Vocal, Treble, Loud)
- **Feishin-artiger Visualizer** – Linie mit Farbverlauf, Glow und gespiegelter Reflexion
- **AutoMix** – Crossfade am Titelende, optional mit **Beat-Matching** über BPM-Tags
- **Gapless Playback** – nächster Titel wird vorgeladen und nahtlos übernommen
- **ReplayGain** – Lautheits-Ausgleich über Track- oder Album-Gain
- **Transcoding** – Bitrate (96/128/192/320 kbps) und Format (MP3/RAW) wählbar
- **A-B Repeat**, **Wiedergabegeschwindigkeit** (0,5×–2×)
- **Balance**, **Mono-Modus**

</td>
<td width="50%">

### 💾 Offline & Downloads

- **Auto-Download** – Titel beim Abspielen automatisch in den App-Speicher laden
- **Nächste N Titel mitladen** (0/1/2/3/5) als Prefetch
- **Offline-Modus** – erkennt Server-Ausfall (5 s), springt automatisch um, prüft alle 30 s
- **Gespeicherte Playlists** – offline verfügbar, optional nur im WLAN synchronisiert
- **Cover-Cache** – Cover einmal geladen, immer verfügbar

</td>
</tr>
<tr>
<td>

### 🎼 Navigation & Ansichten

- Alben, Künstler, Genres, Jahre, Ordner, Playlists
- **Suche** über Titel, Alben, Künstler
- **Radio** (Internet-Radiosender vom Server)
- **Favoriten** (Subsonic `starred`)
- **Zuletzt gespielt**, **Neu hinzugefügt**, **Häufig**, **Zufall**
- **Frei konfigurierbare Startseite** – Bereiche an/aus/umsortierbar
- **Warteschlange** mit Drag & Drop (Desktop)
- **Zur Playlist hinzufügen** direkt aus der Queue

</td>
<td>

### 🎨 Design & Anpassung

- **Glas-Optik** mit `backdrop-filter`, Unschärfe und Lichtkanten
- **11 Theme-Presets** – Liquid Glass, Nori, Sunset, AMOLED, Papier, Terminal, Pastell, Mono, Mono Hell, Flach, Umriss, Cover
- **Eigene Designs** – als JSON speichern, exportieren, importieren
- **Akzentfarbe** frei wählbar oder **automatisch aus dem Cover** extrahiert
- **Dynamische Akzentfarbe** – passt sich pro Titel an
- **Player-Bar** in 3 Varianten (voll / kompakt / minimal)
- **Navigation** in 4 Varianten (Auto / Seite / Unten / Oben)
- **Cover-Form** – eckig, rund, Kreis
- **Animationstempo**, Schriftstärke, Zeichenabstand, Rauschtextur
- **Dunkel / Hell / Auto**

</td>
</tr>
<tr>
<td>

### 📝 Lyrics & Sync

- **Lyrics-Anzeige** im Vollbild mit Auto-Scroll und Hervorhebung
- **Timed Lyrics** vom Server (`getLyrics`)
- **Offline-Lyrics** – beim Download mitgespeichert
- **Sleep-Timer** – 15/30/45/60 min oder Titelende

</td>
<td>

### 🔌 Integration & Komfort

- **Scrobbling** an den Server (nach 50 % bzw. 4 Minuten)
- **Offline-Scrobble-Queue** – wird nachgeholt, sobald Verbindung da ist
- **MediaSession / Notification** auf Android mit Zurück / Play-Pause / Weiter
- **Tray-Icon** mit Steuerung auf Linux
- **Media-Tasten** global (Linux)
- **Zwei Server-Adressen** parallel (z. B. LAN + extern) – schnellste gewinnt
- **Warteschlange** bleibt nach Neustart erhalten
- **Vibration** (abschaltbar)

</td>
</tr>
</table>

---

## 📸 Screenshots

<div align="center">

| Start | Alben | Vollbild-Player | Equalizer |
|:-----:|:-----:|:---------------:|:---------:|
| *Screenshot* | *Screenshot* | *Screenshot* | *Screenshot* |

| Visualizer (Feishin-Line) | Einstellungen | Lyrics | Downloads |
|:--------------------------:|:-------------:|:------:|:---------:|
| *Screenshot* | *Screenshot* | *Screenshot* | *Screenshot* |

</div>

> 📌 *Screenshots können gerne per Pull Request ergänzt werden – leg sie unter `docs/screenshots/` ab.*

---

## 🚀 Installation

### Android (APK)

**Voraussetzungen:** Android 5.0+ (API 21), Navidrome- oder Subsonic-Server

1. Lade die neueste `mizu.apk` von der [Releases-Seite](../../releases)
2. Aktiviere auf dem Handy „Unbekannte Quellen" für deinen Dateimanager
3. Öffne die APK und installiere Mizu

**Per ADB:**

```bash
adb install -r mizu.apk