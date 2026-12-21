// Mizu Visualizer – Feishin-Stil
// Selbstständig: hängt sich an AudioContext, injiziert eigene Buttons.
(function () {
  'use strict';

  // ─── Konfiguration ───
  const STATES = ['off', 'bars', 'wave', 'dots'];   // Klick-Zyklus
  const LABELS = { off: 'Vis', bars: '≋', wave: '∿', dots: '∷' };
  let stateIdx = 0;
  let mode = 'off';
  let active = false;
  let rafId = null;
  let analyser = null;
  let visHost = null;
  let canvas = null;
  let c2d = null;

  // ─── AudioContext abfangen ───
  // Wird ausgeführt, bevor der App-Code (eqStart) einen AudioContext erzeugt.
  function hookAudioContext() {
    const Orig = window.AudioContext || window.webkitAudioContext;
    if (!Orig || Orig.__mizuHooked) return;

    function Patched(...args) {
      const ctx = new Orig(...args);
      const a = ctx.createAnalyser();
      a.fftSize = 256;
      a.smoothingTimeConstant = 0.85;

      // AudioNode.prototype.connect patchen – einmal pro Context
      if (!ctx.__mizuPatched) {
        ctx.__mizuPatched = true;
        const origConnect = AudioNode.prototype.connect;
        AudioNode.prototype.connect = function (target, ...rest) {
          const r = origConnect.call(this, target, ...rest);
          try {
            // Wenn irgendwer an ctx.destination anschließt, zapfen wir mit
            if (target === ctx.destination && this !== a) {
              origConnect.call(this, a);
              if (!analyser) {
                analyser = a;
                window.__mizuAnalyser = a;
              }
            }
          } catch (e) {}
          return r;
        };
      }

      window.__mizuAudioCtx = ctx;
      return ctx;
    }
    Patched.prototype = Orig.prototype;
    Patched.__mizuHooked = true;
    window.AudioContext = Patched;
    if (window.webkitAudioContext) window.webkitAudioContext = Patched;
  }

  // ─── Canvas ───
  function ensureCanvas() {
    if (canvas) return;
    visHost = document.createElement('div');
    visHost.id = 'mizu-vis';
    visHost.style.cssText = `
      position:fixed; left:0; right:0; height:clamp(40px,9vh,64px);
      bottom: 12px;
      pointer-events:none; z-index:4;
      opacity:0; transition:opacity .4s ease;
      will-change:opacity;
    `;
    canvas = document.createElement('canvas');
    canvas.style.cssText = 'width:100%;height:100%;display:block;';
    visHost.appendChild(canvas);
    document.body.appendChild(visHost);
    c2d = canvas.getContext('2d');
    updatePosition();
  }

  function updatePosition() {
    if (!visHost) return;
    const bar = document.getElementById('bar');
    if (bar) {
      // Position relativ zur OBERKANTE der Playerbar im Viewport –
      // funktioniert auch, wenn die Bar nicht bündig unten sitzt
      // (mobiles Layout unter 760px: Nav unter der Bar, Window-Resize).
      const r = bar.getBoundingClientRect();
      if (r.height > 0) {
        visHost.style.bottom = Math.max(8, window.innerHeight - r.top + 8) + 'px';
        return;
      }
    }
    visHost.style.bottom = '12px';
  }

  window.addEventListener('resize', updatePosition);

  // ─── Zeichnen ───
  function draw() {
    if (!active) { rafId = null; return; }
    if (!analyser || !canvas) {
      rafId = requestAnimationFrame(draw);
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width, h = rect.height;
    if (w === 0 || h === 0) { rafId = requestAnimationFrame(draw); return; }
    if (canvas.width !== Math.round(w * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2d.clearRect(0, 0, w, h);

    // AudioContext kann suspender werden (Tab-Wechsel, Unterbrechung):
    // wenn die App spielt, wiederwecken – sonst bleibt der Visualizer flach
    const cx = window.__mizuAudioCtx;
    const au = document.getElementById('au');
    if (cx && cx.state === 'suspended' && au && !au.paused) {
      cx.resume().catch(() => {});
    }

    const n = analyser.frequencyBinCount;
    const data = new Uint8Array(n);
    analyser.getByteFrequencyData(data);

    const accent = getComputedStyle(document.documentElement)
      .getPropertyValue('--ac').trim() || '#ff7396';

    if (mode === 'bars') {
      const bars = 48, bw = w / bars;
      c2d.fillStyle = accent;
      for (let i = 0; i < bars; i++) {
        const di = Math.floor(i * n / bars);
        const v = data[di] / 255;
        const bh = Math.max(2, v * h * 0.9);
        c2d.globalAlpha = 0.35 + v * 0.65;
        const x = i * bw + 1, y = h - bh, ww = bw - 2, r = Math.min(2.5, ww / 2);
        c2d.beginPath();
        c2d.roundRect ? c2d.roundRect(x, y, ww, bh, r) : c2d.rect(x, y, ww, bh);
        c2d.fill();
      }
      c2d.globalAlpha = 1;
    } else if (mode === 'wave') {
      c2d.strokeStyle = accent;
      c2d.lineWidth = 2;
      c2d.lineJoin = 'round';
      c2d.lineCap = 'round';
      c2d.beginPath();
      for (let i = 0; i < n; i++) {
        const x = i / (n - 1) * w;
        const y = h - (data[i] / 255) * h;
        if (i === 0) c2d.moveTo(x, y); else c2d.lineTo(x, y);
      }
      c2d.stroke();
    } else if (mode === 'dots') {
      c2d.fillStyle = accent;
      const dots = 32;
      for (let i = 0; i < dots; i++) {
        const di = Math.floor(i * n / dots);
        const v = data[di] / 255;
        const x = (i + 0.5) * w / dots;
        const y = h - v * h * 0.85;
        c2d.globalAlpha = 0.3 + v * 0.7;
        c2d.beginPath();
        c2d.arc(x, y, 3 + v * 4, 0, Math.PI * 2);
        c2d.fill();
      }
      c2d.globalAlpha = 1;
    }

    rafId = requestAnimationFrame(draw);
  }

  // ─── Start/Stop ───
  async function ensureAudio() {
    if (analyser) return true;
    // EQ starten, falls vorhanden (erzeugt AudioContext → unser Hook greift)
    if (typeof window.eqStart === 'function') {
      try { window.eqStart(); } catch (e) {}
      await sleep(250);
      if (analyser) return true;
    }
    // Fallback: EQ-Button klicken
    const eqBtn = document.getElementById('beq');
    if (eqBtn) {
      try { eqBtn.click(); } catch (e) {}
      await sleep(350);
      if (analyser) return true;
    }
    return false;
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  async function start() {
    ensureCanvas();
    updatePosition();
    // Bereits aktiv: Moduswechsel nur übernehmen, nicht als Fehler werten
    // (sonst resetet der Klick-Handler auf „off" und es wird nichts gezeichnet)
    if (active) {
      if (!rafId) draw();
      return true;
    }
    const ok = await ensureAudio();
    if (!ok) {
      showToast('Equalizer einmal aktivieren, dann Visualizer starten');
      return false;
    }
    active = true;
    if (visHost) visHost.style.opacity = '1';
    if (!rafId) draw();
    return true;
  }

  function stop() {
    active = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (visHost) visHost.style.opacity = '0';
  }

  // ─── Toast (falls App keinen hat) ───
  function showToast(msg) {
    let t = document.getElementById('mizu-vis-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'mizu-vis-toast';
      t.style.cssText = `
        position:fixed; left:50%; bottom:120px; transform:translate(-50%,10px);
        padding:10px 18px; border-radius:99px; z-index:99;
        background:rgba(255,255,255,.14); backdrop-filter:blur(24px);
        -webkit-backdrop-filter:blur(24px); border:1px solid rgba(255,255,255,.17);
        color:inherit; font-size:14px; opacity:0;
        transition:opacity .3s, transform .35s cubic-bezier(.22,1,.36,1);
        pointer-events:none; max-width:90vw; text-align:center;
      `;
      document.body.appendChild(t);
    }
    t.textContent = msg;
    requestAnimationFrame(() => {
      t.style.opacity = '1';
      t.style.transform = 'translate(-50%,0)';
    });
    clearTimeout(t._tm);
    t._tm = setTimeout(() => {
      t.style.opacity = '0';
      t.style.transform = 'translate(-50%,10px)';
    }, 1800);
  }

  // ─── Buttons injizieren ───
  function makeButton(id) {
    if (document.getElementById(id)) return document.getElementById(id);
    const btn = document.createElement('button');
    btn.id = id;
    btn.title = 'Visualizer';
    btn.textContent = LABELS.off;
    btn.onclick = async (e) => {
      e.stopPropagation();
      stateIdx = (stateIdx + 1) % STATES.length;
      const s = STATES[stateIdx];
      if (s === 'off') {
        stop();
        mode = 'off';
        btn.classList.remove('on');
        btn.textContent = LABELS.off;
      } else {
        mode = s;
        const ok = await start();
        if (ok) {
          btn.classList.add('on');
          btn.textContent = LABELS[s];
        } else {
          // zurück auf off
          stateIdx = 0;
          mode = 'off';
          btn.classList.remove('on');
          btn.textContent = LABELS.off;
        }
      }
      syncButtons();
    };
    return btn;
  }

  function syncButtons() {
    ['bvis', 'fvis'].forEach(id => {
      const b = document.getElementById(id);
      if (!b) return;
      b.classList.toggle('on', active);
      b.textContent = LABELS[mode] || LABELS.off;
    });
  }

  function injectButtons() {
    const ext = document.getElementById('ext');
    if (ext && !document.getElementById('bvis')) {
      ext.appendChild(makeButton('bvis'));
    }
    const fsSm = document.querySelector('#fs .fb.sm');
    if (fsSm && !document.getElementById('fvis')) {
      fsSm.appendChild(makeButton('fvis'));
    }
  }

  // ─── Boot ───
  function boot() {
    hookAudioContext();
    // Warten, bis DOM der App da ist
    const iv = setInterval(() => {
      if (document.getElementById('ext') || document.querySelector('#fs .fb.sm')) {
        injectButtons();
        syncButtons();
        clearInterval(iv);
      }
    }, 400);
    setTimeout(() => clearInterval(iv), 20000);

    // Bei Resize Position neu berechnen (Listener schon global registriert)
    // Bei Playbar-Resize (compact/minimal modi) Position anpassen
    const bar = document.getElementById('bar');
    if (bar && 'ResizeObserver' in window) {
      new ResizeObserver(updatePosition).observe(bar);
    }
  }

  // Wenn der Browser rAF ausgeschaltet hat (Tab verborgen, Fenster
  // minimiert): Loop nach Rückkehr fortsetzen, sonst „stoppt" der
  // Visualizer scheinbar zufällig.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && active && !rafId) draw();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // Globales API (für Debug/Tests)
  window.__mizuVis = {
    start, stop,
    get active() { return active; },
    get mode() { return mode; },
    cycle() {
      stateIdx = (stateIdx + 1) % STATES.length;
      const s = STATES[stateIdx];
      if (s === 'off') { stop(); mode = 'off'; }
      else { mode = s; start(); }
      syncButtons();
    }
  };
})();
