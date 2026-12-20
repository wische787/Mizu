// Mizu Visualizer – sanft, leuchtend, farbig
// Spektralanzeige über der Playleiste, in Akzentfarbe mit Verlauf und weichem Übergang.
(function () {
  'use strict';

  const STATES = ['off', 'bars', 'wave', 'dots'];
  const LABELS = { off: 'Vis', bars: '≋', wave: '∿', dots: '∷' };
  let stateIdx = 0;
  let mode = 'off';
  let active = false;
  let rafId = null;
  let analyser = null;
  let visHost = null;
  let canvas = null;
  let c2d = null;
  const prev = []; // letzte Werte pro Band für sanftes Überblenden

  // ─── AudioContext abfangen ───
  function hookAudioContext() {
    const Orig = window.AudioContext || window.webkitAudioContext;
    if (!Orig || Orig.__mizuHooked) return;

    function Patched(...args) {
      const ctx = new Orig(...args);
      const a = ctx.createAnalyser();
      a.fftSize = 256;
      a.smoothingTimeConstant = 0.85;

      if (!ctx.__mizuPatched) {
        ctx.__mizuPatched = true;
        const origConnect = AudioNode.prototype.connect;
        AudioNode.prototype.connect = function (target, ...rest) {
          const r = origConnect.call(this, target, ...rest);
          try {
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
      position:fixed; left:8px; right:8px; height:40px;
      bottom: 12px;
      pointer-events:none; z-index:4;
      opacity:0; transition:opacity .55s cubic-bezier(.22,1,.36,1);
      will-change:opacity;
      background:linear-gradient(180deg,
        color-mix(in srgb,var(--ac) 18%,transparent) 0%,
        color-mix(in srgb,var(--ac) 7%,transparent) 50%,
        transparent 100%);
      border:1px solid color-mix(in srgb,var(--ac) 28%,transparent);
      border-radius:16px;
      backdrop-filter:blur(20px) saturate(140%);
      -webkit-backdrop-filter:blur(20px) saturate(140%);
      box-shadow:0 8px 24px rgba(0,0,0,.35),
                 inset 0 1px 0 color-mix(in srgb,var(--ac) 35%,transparent);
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
    visHost.style.bottom = bar ? (bar.getBoundingClientRect().height || 80) + 14 + 'px' : '12px';
  }

  window.addEventListener('resize', updatePosition);

  function accent() {
    return getComputedStyle(document.documentElement)
      .getPropertyValue('--ac').trim() || '#ff7396';
  }

  function rgba(hex, a) {
    let c = hex.charAt(0) === '#' ? hex.slice(1) : hex;
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    return `rgba(${parseInt(c.slice(0, 2), 16)},${parseInt(c.slice(2, 4), 16)},${parseInt(c.slice(4, 6), 16)},${a})`;
  }

  function resetSmooth() {
    for (let i = 0; i < prev.length; i++) prev[i] = 0;
  }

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

    const n = analyser.frequencyBinCount;
    const data = new Uint8Array(n);
    analyser.getByteFrequencyData(data);

    const color = accent();
    c2d.lineCap = 'round';
    c2d.lineJoin = 'round';

    if (mode === 'bars') {
      const bars = 40, bw = w / bars;
      for (let i = 0; i < bars; i++) {
        const di = Math.floor(i * n / bars);
        let v = data[di] / 255;
        const p = prev[i] == null ? v : prev[i] * 0.4 + v * 0.6;
        prev[i] = p;
        if (p < 0.015) continue;
        const bh = p * h * 0.92;
        const g = c2d.createLinearGradient(0, h, 0, h - bh);
        g.addColorStop(0, rgba(color, 0.45));
        g.addColorStop(1, color);
        c2d.fillStyle = g;
        c2d.fillRect(i * bw + 3, h - bh, bw - 6, bh);
        c2d.fillStyle = rgba(color, 0.85);
        c2d.fillRect(i * bw + 3, h - bh, bw - 6, 2);
      }
    } else if (mode === 'wave') {
      c2d.beginPath();
      for (let i = 0; i < n; i++) {
        let v = data[i] / 255;
        const p = prev[i] == null ? v : prev[i] * 0.45 + v * 0.55;
        prev[i] = p;
        const x = i / (n - 1) * w;
        const y = h / 2 + (p - 0.5) * h * 0.78;
        if (i === 0) c2d.moveTo(x, y); else c2d.lineTo(x, y);
      }
      c2d.strokeStyle = color;
      c2d.lineWidth = 2.2;
      c2d.shadowColor = color;
      c2d.shadowBlur = 10;
      c2d.stroke();
      c2d.shadowBlur = 0;
    } else if (mode === 'dots') {
      const dots = 26;
      for (let i = 0; i < dots; i++) {
        const di = Math.floor(i * n / dots);
        let v = data[di] / 255;
        const p = prev[i] == null ? v : prev[i] * 0.35 + v * 0.65;
        prev[i] = p;
        const x = (i + 0.5) * w / dots;
        const y = h - p * h * 0.92;
        c2d.beginPath();
        c2d.arc(x, y, 2 + p * 4.5, 0, Math.PI * 2);
        c2d.fillStyle = color;
        c2d.shadowColor = color;
        c2d.shadowBlur = 10;
        c2d.fill();
      }
      c2d.shadowBlur = 0;
    }

    rafId = requestAnimationFrame(draw);
  }

  // ─── Start/Stop ───
  async function ensureAudio() {
    if (analyser) return true;
    if (typeof window.eqStart === 'function') {
      try { window.eqStart(); } catch (e) {}
      await sleep(250);
      if (analyser) return true;
    }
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
    if (active) return;
    ensureCanvas();
    updatePosition();
    resetSmooth();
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

  // ─── Toast ───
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
        resetSmooth();
        const ok = await start();
        if (ok) {
          btn.classList.add('on');
          btn.textContent = LABELS[s];
        } else {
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
    const isMobile = window.matchMedia('(max-width: 760px)').matches;
    const ext = document.getElementById('ext');
    // Desktop: in die Playleiste (#ext) neben den anderen Controls
    if (!isMobile && ext && !document.getElementById('bvis')) {
      ext.appendChild(makeButton('bvis'));
    }
    // Vollbild: eigener Button im Vollbild-Controls
    const fsSm = document.querySelector('#fs .fb.sm');
    if (fsSm && !document.getElementById('fvis')) {
      fsSm.appendChild(makeButton('fvis'));
    }
    // Mobile-Fallback: eigener sichtbarer Bereich direkt in der Playleiste (#bar),
    // weil #ext auf Mobile per CSS ausgeblendet ist.
    const bar = document.getElementById('bar');
    if (bar && !document.getElementById('mizu-vis-fallback')) {
      const fb = document.createElement('div');
      fb.id = 'mizu-vis-fallback';
      fb.style.cssText = 'display:flex;align-items:center;gap:6px;';
      if (!document.getElementById('bvis')) {
        fb.appendChild(makeButton('bvis'));
      }
      bar.insertBefore(fb, bar.firstChild);
    }
  }

  // ─── Boot ───
  function boot() {
    hookAudioContext();
    const iv = setInterval(() => {
      if (document.getElementById('ext') || document.querySelector('#fs .fb.sm')) {
        injectButtons();
        syncButtons();
        clearInterval(iv);
      }
    }, 400);
    setTimeout(() => clearInterval(iv), 20000);

    window.addEventListener('resize', updatePosition);
    const bar = document.getElementById('bar');
    if (bar && 'ResizeObserver' in window) {
      new ResizeObserver(updatePosition).observe(bar);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.__mizuVis = {
    start, stop,
    get active() { return active; },
    get mode() { return mode; },
    cycle() {
      stateIdx = (stateIdx + 1) % STATES.length;
      const s = STATES[stateIdx];
      if (s === 'off') { stop(); mode = 'off'; }
      else { mode = s; resetSmooth(); start(); }
      syncButtons();
    }
  };
})();
