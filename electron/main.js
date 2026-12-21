const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage,
        globalShortcut } = require('electron');
const path = require('path');
const fs = require('fs');
const https = require('https');
const http = require('http');
const { URL } = require('url');

const OFFLINE_DIR = path.join(app.getPath('userData'), 'offline');
fs.mkdirSync(OFFLINE_DIR, { recursive: true });

let win, tray;
let trackState = { title: 'Mizu', artist: 'Bereit', playing: false };

/* ---------- Fenster ---------- */
function createWindow() {
  win = new BrowserWindow({
    width: 1100, height: 720, minWidth: 760, minHeight: 520,
    backgroundColor: '#09100c',
    // Fenster-Icon, damit Taskbar/Fensterliste das Mizu-Logo zeigt
    // statt des generischen Electron-Icons
    icon: iconPath() || undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false,
      autoplayPolicy: 'no-user-gesture-required'
    }
  });
  win.loadFile(path.join(__dirname, '..', 'assets', 'index.html'));
  // Manche WMs übernehmen das Fenster-Icon erst nach dem Mappen – nochmal setzen
  win.webContents.once('did-finish-load', () => { if (win) win.setIcon(iconPath()); });
  win.on('closed', () => { win = null; });
}

/* ---------- Tray ---------- */
function iconPath() {
  const p = path.join(__dirname, '..', 'icons', 'icon.png');
  return fs.existsSync(p) ? p : null;
}

function buildTrayMenu() {
  return Menu.buildFromTemplate([
    { label: 'Öffnen', click: () => { if (win) { win.show(); win.focus(); } } },
    { type: 'separator' },
    { label: trackState.title.slice(0, 40) + ' — ' + trackState.artist.slice(0, 30), enabled: false },
    { type: 'separator' },
    { label: '⏮ Zurück', click: () => sendCtl('prev') },
    { label: trackState.playing ? '⏸ Pause' : '▶ Play', click: () => sendCtl('toggle') },
    { label: '⏭ Weiter', click: () => sendCtl('next') },
    { type: 'separator' },
    { label: 'Beenden', click: () => app.quit() }
  ]);
}

function createTray() {
  const ip = iconPath();
  const icon = ip ? nativeImage.createFromPath(ip) : nativeImage.createEmpty();
  tray = new Tray(icon.resize({ width: 22, height: 22 }));
  tray.setToolTip('Mizu');
  tray.setContextMenu(buildTrayMenu());
  tray.on('click', () => { if (win) win.isVisible() ? win.hide() : win.show(); });
}

function refreshTray() {
  if (!tray) return;
  tray.setToolTip(`${trackState.title} — ${trackState.artist}`);
  tray.setContextMenu(buildTrayMenu());
}

function sendCtl(cmd) {
  if (win && win.webContents) {
    win.webContents
      .executeJavaScript(`window.nCtl && nCtl('${cmd}')`)
      .catch(() => {});
  }
}

/* ---------- Download via http(s) ---------- */
function downloadFile(urlStr, destPath, onProgress) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const lib = u.protocol === 'https:' ? https : http;
    const tmp = destPath + '.part';
    const file = fs.createWriteStream(tmp);
    const req = lib.get(u, (res) => {
      if (res.statusCode !== 200) {
        file.close(); fs.unlink(tmp, () => {});
        return reject(new Error('HTTP ' + res.statusCode));
      }
      const len = parseInt(res.headers['content-length'] || '0', 10);
      let got = 0, last = -1;
      res.on('data', (chunk) => {
        file.write(chunk);
        got += chunk.length;
        if (len > 0 && onProgress) {
          const p = Math.min(99, Math.floor(got * 100 / len));
          if (p !== last && p % 10 === 0) { last = p; onProgress(p); }
        }
      });
      res.on('end', () => file.end(() => fs.rename(tmp, destPath, err => err ? reject(err) : resolve(true))));
      res.on('error', reject);
    });
    req.on('error', (err) => { file.close(); fs.unlink(tmp, () => {}); reject(err); });
    req.setTimeout(30000, () => { req.destroy(); reject(new Error('timeout')); });
  });
}

/* ---------- Synchron-IPC ---------- */
ipcMain.on('mizu:list-sync', (e) => {
  try {
    const files = fs.readdirSync(OFFLINE_DIR).filter(f => !f.endsWith('.part'));
    e.returnValue = JSON.stringify(files);
  } catch { e.returnValue = '[]'; }
});

ipcMain.on('mizu:size-sync', (e) => {
  try {
    e.returnValue = fs.readdirSync(OFFLINE_DIR).reduce((s, f) => {
      try { return s + fs.statSync(path.join(OFFLINE_DIR, f)).size; } catch { return s; }
    }, 0);
  } catch { e.returnValue = 0; }
});

ipcMain.on('mizu:dir-sync', (e) => {
  e.returnValue = 'file://' + OFFLINE_DIR + '/';
});

/* ---------- Async IPC ---------- */
ipcMain.on('mizu:rm', (_, name) => {
  const san = String(name).replace(/[^A-Za-z0-9._-]/g, '');
  try { fs.unlinkSync(path.join(OFFLINE_DIR, san)); } catch {}
});

ipcMain.on('mizu:clear', () => {
  try { fs.readdirSync(OFFLINE_DIR).forEach(f => {
    try { fs.unlinkSync(path.join(OFFLINE_DIR, f)); } catch {}
  }); } catch {}
});

ipcMain.on('mizu:dl', async (_, id0, url, ext0, cov, cid0) => {
  const san = s => String(s || '').replace(/[^A-Za-z0-9._-]/g, '');
  const id = san(id0), ext = san(ext0), cid = san(cid0);
  const send = (p) => {
    if (win) win.webContents
      .executeJavaScript(`window.nDl && nDl('${id}',${p})`)
      .catch(() => {});
  };
  try {
    if (cov && cid) {
      const cf = path.join(OFFLINE_DIR, 'cov_' + cid + '.jpg');
      if (!fs.existsSync(cf)) await downloadFile(cov, cf, null).catch(() => {});
    }
    await downloadFile(url, path.join(OFFLINE_DIR, id + '.' + ext), send);
    send(100);
  } catch { send(-1); }
});

ipcMain.on('mizu:track', (_, title, artist) => {
  trackState.title = title || 'Mizu';
  trackState.artist = artist || '';
  trackState.playing = true;
  refreshTray();
});

ipcMain.on('mizu:playing', (_, p) => {
  trackState.playing = !!p;
  refreshTray();
});

/* ---------- App-Lifecycle ---------- */
app.whenReady().then(() => {
  // Electron-Standardmenü (File/Edit/View/Window/Help) entfernen –
  // die Leiste saß oben im Fenster und sah nach Browser aus.
  // Copy/Paste & Co. funktionieren in Eingabefeldern trotzdem (Blink).
  Menu.setApplicationMenu(null);
  createWindow();
  createTray();
  globalShortcut.register('MediaPlayPause', () => sendCtl('toggle'));
  globalShortcut.register('MediaNextTrack', () => sendCtl('next'));
  globalShortcut.register('MediaPreviousTrack', () => sendCtl('prev'));
});

app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => globalShortcut.unregisterAll());
