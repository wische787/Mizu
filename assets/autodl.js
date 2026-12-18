(function () {
  'use strict';
  const M = () => window.__mizu;
  function defs() {
    const m = M(); if (!m || !m.ui) return false;
    if (typeof m.ui.autoDl !== 'boolean') m.ui.autoDl = false;
    if (typeof m.ui.autoDlNext !== 'number') m.ui.autoDlNext = 0;
    return true;
  }
  function trig() {
    const m = M(); if (!m || !m.ui || !m.ui.autoDl) return;
    if (!window.Android || !Android.dl) return;
    const q = m.queue, idx = m.idx, off = m.off, dp = m.dlProg;
    if (!Array.isArray(q) || idx < 0 || idx >= q.length) return;
    const cur = q[idx]; if (!cur || cur.url || off[cur.id] || dp[cur.id] != null) return;
    m.dlTrack(cur);
    const n = m.ui.autoDlNext || 0;
    for (let i = 1; i <= n; i++) {
      const t = q[idx + i]; if (!t || t.url || off[t.id] || dp[t.id] != null) continue;
      m.dlTrack(t);
    }
  }
  function hookOnTrack() {
    if (typeof window.onTrack !== 'function' || window.onTrack.__mizuW) return;
    const orig = window.onTrack;
    window.onTrack = function () { const r = orig.apply(this, arguments); setTimeout(trig, 150); return r; };
    window.onTrack.__mizuW = true;
  }
  function enhance() {
    const st = document.getElementById('st');
    if (!st || !st.classList.contains('open')) return;
    const sb = st.querySelector('.sb'); if (!sb) return;
    sb.querySelectorAll('.mizu-adl').forEach(n => n.remove());
    const m = M(); if (!m || !m.ui) return;
    if (!sb.textContent.includes('Downloads öffnen') && !sb.textContent.includes('Offline-Modus')) return;
    const sec = document.createElement('div'); sec.className = 'mizu-adl';
    sec.innerHTML = `<h3>Auto-Download</h3>
      <div class="tabs"><button data-a="on" class="${m.ui.autoDl?'on':''}">An</button><button data-a="off" class="${!m.ui.autoDl?'on':''}">Aus</button></div>
      <h3>Nächste Titel mitladen</h3>
      <div class="tabs">${[0,1,2,3,5].map(n=>`<button data-n="${n}" class="${m.ui.autoDlNext===n?'on':''}">${n===0?'Aus':n}</button>`).join('')}</div>
      <p class="msg" style="font-size:13px;padding:8px 0 0">Lädt den aktuellen Titel (und die nächsten N) automatisch, sobald sie abgespielt werden.</p>`;
    sb.insertBefore(sec, sb.firstChild);
    sec.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{m.ui.autoDl=b.dataset.a==='on';m.saveUI();m.stRender('offline');});
    sec.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{m.ui.autoDlNext=parseInt(b.dataset.n,10);m.saveUI();m.stRender('offline');});
  }
  function hookSt() {
    if (typeof window.stRender !== 'function' || window.stRender.__mizuW) return;
    const orig = window.stRender;
    window.stRender = function (p) {
      const r = orig.apply(this, arguments);
      try { if (!p || p === 'offline') setTimeout(enhance, 60); } catch (e) {}
      return r;
    };
    window.stRender.__mizuW = true;
  }
  function boot() {
    if (!defs()) { setTimeout(boot, 200); return; }
    hookOnTrack(); hookSt();
    console.log('[mizu] autodl ready');
  }
  setTimeout(boot, 800);
})();
