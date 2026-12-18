#!/bin/bash
set -e
cd "$(dirname "$0")"
[ -d assets ] || { echo "FEHLER: assets/ nicht gefunden."; exit 1; }

cat > assets/nav-fix.js <<'JSEOF'
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const open = s => { const e = $(s); return !!(e && e.classList.contains('open')); };
  function inLyricsMode() {
    const fs = $('#fs'); if (!fs) return false;
    if (fs.classList.contains('lyr')) return true;
    const ly = $('#ly');
    if (ly) { const c = getComputedStyle(ly); if (c.display!=='none' && c.visibility!=='hidden'
        && parseFloat(c.opacity||'1')>0.1 && ly.offsetWidth>2) return true; }
    const fc = $('#fcov');
    if (fc) { const c = getComputedStyle(fc); if (c.display==='none' || parseFloat(c.opacity||'1')<0.5) return true; }
    try { if (typeof lyrOn !== 'undefined' && lyrOn) return true; } catch (e) {}
    return false;
  }
  function killLyrics() {
    const fs = $('#fs'); if (fs) fs.classList.remove('lyr');
    document.querySelectorAll('.lyr').forEach(n => n.classList.remove('lyr'));
    try { if (typeof lyrOn !== 'undefined') lyrOn = false; } catch (e) {}
    const ly = $('#ly'), fc = $('#fcov');
    if (ly) ly.style.display = 'none';
    if (fc) fc.style.display = '';
  }
  function back() {
    if (open('#pk')) { $('#pk').classList.remove('open'); return true; }
    if (open('#st')) {
      try { if (typeof stTab !== 'undefined' && stTab) { stRender(''); return true; } } catch (e) {}
      try { if (typeof stOpen === 'function') { stOpen(false); return true; } } catch (e) {}
      $('#st').classList.remove('open'); return true;
    }
    if (open('#eq')) {
      try { if (typeof eqOpen === 'function') { eqOpen(false); return true; } } catch (e) {}
      $('#eq').classList.remove('open'); return true;
    }
    if (open('#q')) { $('#q').classList.remove('open'); return true; }
    if (open('#fs')) {
      if (inLyricsMode()) { killLyrics(); if (!inLyricsMode()) return true; }
      try { if (typeof fsOpen === 'function') { fsOpen(false); killLyrics(); return true; } } catch (e) {}
      $('#fs').classList.remove('open'); killLyrics(); return true;
    }
    if (location.hash && location.hash !== '#/' && location.hash !== '#/home') { history.back(); return true; }
    return false;
  }
  window.nBack = back; window.mizuBack = back;
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' || (e.altKey && e.key === 'ArrowLeft')) {
      if (back()) { e.preventDefault(); e.stopPropagation(); }
    }
  }, true);
  window.addEventListener('mouseup', e => { if (e.button === 3 && back()) e.preventDefault(); }, true);
  document.addEventListener('pointerdown', e => {
    const pk = $('#pk'); if (pk && pk.classList.contains('open') && !e.composedPath().includes(pk))
      pk.classList.remove('open');
  }, true);
  const iv = setInterval(() => {
    const fs = $('#fs'); if (!fs || fs.__mizuW) return;
    fs.__mizuW = true; clearInterval(iv);
    new MutationObserver(() => {
      if (!fs.classList.contains('open')) {
        if (fs.classList.contains('lyr')) fs.classList.remove('lyr');
        try { if (typeof lyrOn !== 'undefined' && lyrOn) lyrOn = false; } catch (e) {}
      }
    }).observe(fs, { attributes: true, attributeFilter: ['class'] });
  }, 200);
})();
JSEOF

cat > assets/elegant-eq.js <<'JSEOF'
(function () {
  'use strict';
  const FB = [32,64,125,250,500,1000,2000,4000,8000,16000];
  function style() {
    if (document.getElementById('mizu-eq-s')) return;
    const s = document.createElement('style'); s.id = 'mizu-eq-s';
    s.textContent = `
      #eq .eq-enh{margin:10px 0 14px;padding:14px 12px 10px;border-radius:18px;
        background:color-mix(in srgb,var(--tx) 4%,transparent);border:1px solid var(--ln)}
      #eq .eq-curve{width:100%;height:96px;display:block;border-radius:12px;
        background:linear-gradient(180deg,color-mix(in srgb,var(--ac) 6%,transparent),transparent 60%)}
      #eq .eq-fr{display:flex;justify-content:space-between;margin-top:8px;font-size:10px;
        color:var(--mu);font-variant-numeric:tabular-nums}
      #eq .bands .db{font-size:10px;color:var(--mu);min-height:14px;font-variant-numeric:tabular-nums}
      #eq .bands .db.pos{color:var(--ac)}
      #eq .eq-rst{display:flex;gap:6px;margin-top:6px}
      #eq .eq-rst button{flex:1;padding:8px 12px;border-radius:99px;
        background:var(--gl);border:1px solid var(--ln);font-size:13px}
    `;
    document.head.appendChild(s);
  }
  function catmull(p0,p1,p2,p3,t) {
    const t2=t*t,t3=t2*t;
    return 0.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3);
  }
  function draw(cv,gains,freqs,maxDb) {
    const dpr=window.devicePixelRatio||1,r=cv.getBoundingClientRect();
    if (r.width<2||r.height<2) return;
    if (cv.width!==Math.round(r.width*dpr)){cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);}
    const c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0);
    const w=r.width,h=r.height; c.clearRect(0,0,w,h);
    const ac=getComputedStyle(document.body).getPropertyValue('--ac').trim()||'#ff7396';
    const mu=getComputedStyle(document.body).getPropertyValue('--mu').trim()||'rgba(255,255,255,.5)';
    const mid=h/2;
    c.strokeStyle=mu;c.lineWidth=1;c.globalAlpha=0.14;
    for (const db of [-maxDb,-maxDb/2,0,maxDb/2,maxDb]) {
      const y=mid-(db/maxDb)*(h/2)*0.9; c.beginPath(); c.moveTo(0,y); c.lineTo(w,y); c.stroke();
    }
    c.globalAlpha=0.35; c.beginPath(); c.moveTo(0,mid); c.lineTo(w,mid); c.stroke(); c.globalAlpha=1;
    const lMin=Math.log10(20),lMax=Math.log10(20000);
    const pts=gains.map((g,i)=>({x:(Math.log10(freqs[i])-lMin)/(lMax-lMin)*w,y:mid-(g/maxDb)*(h/2)*0.9}));
    const curve=[];
    for (let x=0;x<=w;x+=2) {
      let seg=0; while (seg<pts.length-2 && x>pts[seg+1].x) seg++;
      const p0=pts[Math.max(0,seg-1)],p1=pts[seg],p2=pts[Math.min(pts.length-1,seg+1)],p3=pts[Math.min(pts.length-1,seg+2)];
      const sp=p2.x-p1.x||1, t=Math.max(0,Math.min(1,(x-p1.x)/sp));
      curve.push({x,y:catmull(p0.y,p1.y,p2.y,p3.y,t)});
    }
    c.beginPath(); c.moveTo(0,mid); for (const p of curve) c.lineTo(p.x,p.y); c.lineTo(w,mid); c.closePath();
    const gd=c.createLinearGradient(0,0,0,h);
    gd.addColorStop(0,ac+'66'); gd.addColorStop(0.5,ac+'22'); gd.addColorStop(1,ac+'05');
    c.fillStyle=gd; c.fill();
    c.beginPath();
    for (let i=0;i<curve.length;i++) { if (i===0) c.moveTo(curve[i].x,curve[i].y); else c.lineTo(curve[i].x,curve[i].y); }
    c.strokeStyle=ac; c.lineWidth=2; c.lineJoin='round'; c.shadowColor=ac; c.shadowBlur=10; c.stroke(); c.shadowBlur=0;
    for (const p of pts) {
      c.beginPath(); c.arc(p.x,p.y,3.5,0,Math.PI*2); c.fillStyle=ac; c.fill();
      c.strokeStyle=getComputedStyle(document.body).getPropertyValue('--bg').trim()||'#000';
      c.lineWidth=1.5; c.stroke();
    }
  }
  function dbFmt(v){const n=Math.round(v*2)/2;return n===0?'0':(n>0?'+':'')+n;}
  function enhance() {
    const eq=document.getElementById('eq');
    if (!eq||!eq.classList.contains('open')||eq.querySelector('.eq-enh')) return;
    const bands=eq.querySelector('.bands'); if (!bands) return;
    const labels=Array.from(bands.querySelectorAll('label'));
    const inputs=labels.map(l=>l.querySelector('input[type=range]')).filter(Boolean);
    if (!inputs.length) return;
    const freqs=labels.map((l,i)=>{const s=l.querySelector('small');const n=s?parseFloat(s.textContent.replace(/[^0-9.]/g,'')):0;return n>0?n:(FB[i]||1000);});
    let maxDb=12; const m=parseFloat(inputs[0].max); if (isFinite(m)&&m>0) maxDb=m;
    labels.forEach(l=>{ if (l.querySelector('.db')) return; const d=document.createElement('span'); d.className='db'; l.insertBefore(d,l.firstChild); });
    const w=document.createElement('div'); w.className='eq-enh';
    w.innerHTML=`<canvas class="eq-curve"></canvas>
      <div class="eq-fr">${freqs.map(f=>`<span>${f>=1000?(f/1000).toFixed(f%1000===0?0:1)+'k':f}</span>`).join('')}</div>
      <div class="eq-rst"><button id="eq-r">Flat</button></div>`;
    bands.parentNode.insertBefore(w,bands);
    const cv=w.querySelector('.eq-curve');
    const up=()=>{const g=inputs.map(i=>parseFloat(i.value)||0);draw(cv,g,freqs,maxDb);
      labels.forEach((l,i)=>{const d=l.querySelector('.db');if(d){d.textContent=dbFmt(g[i]);d.classList.toggle('pos',g[i]>0);}});};
    up();
    bands.addEventListener('input',e=>{if(e.target.matches('input[type=range]'))up();},true);
    bands.addEventListener('change',e=>{if(e.target.matches('input[type=range]'))up();},true);
    w.querySelector('#eq-r').onclick=()=>{
      inputs.forEach(inp=>{inp.value=0;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}));});
      setTimeout(up,30);
    };
    window.addEventListener('resize',up);
  }
  function boot() {
    style();
    const eq=document.getElementById('eq');
    if (!eq){setTimeout(boot,400);return;}
    new MutationObserver(()=>{ if (eq.classList.contains('open')) { clearTimeout(boot._t); boot._t=setTimeout(enhance,60); } })
      .observe(eq,{attributes:true,attributeFilter:['class'],childList:true});
    if (eq.classList.contains('open')) enhance();
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot);
  else boot();
})();
JSEOF

cat > assets/autodl.js <<'JSEOF'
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
JSEOF

python3 <<'PYEOF'
import re
path = 'assets/index.html'
with open(path, 'r', encoding='utf-8') as f: c = f.read()

if 'window.__mizu' not in c:
    matches = list(re.finditer(r'</script>', c))
    if matches:
        pos = matches[-1].start()
        expose = '''
window.__mizu = {
  get queue() { try { return queue; } catch(e) { return []; } },
  get idx() { try { return idx; } catch(e) { return -1; } },
  get ui() { try { return ui; } catch(e) { return null; } },
  get off() { try { return off; } catch(e) { return {}; } },
  get dlProg() { try { return dlProg; } catch(e) { return {}; } },
  dlTrack: function(t) { try { if (typeof dlTrack === 'function') return dlTrack(t); } catch(e) {} return false; },
  saveUI: function() { try { if (typeof saveUI === 'function') saveUI(); } catch(e) {} },
  stRender: function(p) { try { if (typeof window.stRender === 'function') window.stRender(p); } catch(e) {} }
};
'''
        c = c[:pos] + expose + c[pos:]
        print('  ✓ __mizu exponiert')

tags = ['nav-fix.js', 'visualizer.js', 'elegant-eq.js', 'autodl.js']
need = [t for t in tags if t not in c]
if need:
    block = '\n' + '\n'.join(f'<script src="{t}"></script>' for t in need) + '\n'
    if '</body>' in c:
        c = c.replace('</body>', block + '</body>', 1)
        print(f'  ✓ eingefügt: {need}')
    else:
        c += block
        print(f'  ⚠ angehängt (kein </body>): {need}')
with open(path, 'w', encoding='utf-8') as f: f.write(c)
PYEOF

echo ""
echo "✓ Fertig. Jetzt bauen:"
echo "  ./build-appimage.sh"
