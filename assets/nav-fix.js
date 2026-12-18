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
