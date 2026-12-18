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
