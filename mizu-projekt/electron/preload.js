const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('Android', {
  list: () => ipcRenderer.sendSync('mizu:list-sync'),
  size: () => ipcRenderer.sendSync('mizu:size-sync'),
  dir:  () => ipcRenderer.sendSync('mizu:dir-sync'),

  rm:      (n) => ipcRenderer.send('mizu:rm', n),
  clear:   () => ipcRenderer.send('mizu:clear'),
  dl:      (id, url, ext, cov, cid) => ipcRenderer.send('mizu:dl', id, url, ext, cov, cid),
  track:   (t, a) => ipcRenderer.send('mizu:track', t, a),
  playing: (p) => ipcRenderer.send('mizu:playing', p)
});
