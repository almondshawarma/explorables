"use strict";
// Shared engine for every explorable: token reads, theme sync, control wiring,
// and the mount contract. Dimension-specific drawing lives in plot2d.js / plot3d.js.
// A page defines state, draw(), readout(), and its own controls, then calls
// mountExplorable(...). Edit this file and all pages get the change.

const root = document.documentElement;
const V = n => getComputedStyle(root).getPropertyValue(n).trim(); // live token read
const MONO = 'IBM Plex Mono, monospace';
const gd = document.getElementById('plot');
const CONFIG = { displaylogo:false, responsive:true, displayModeBar:false };

// theme
const themeBtn = document.getElementById('theme');
let _onTheme = null;
function applyTheme(mode){
  const m = mode === 'light' ? 'light' : 'dark';
  root.setAttribute('data-theme', m);
  if(themeBtn) themeBtn.textContent = m === 'light' ? '☾︎' : '☀︎';
  if(_onTheme && window.Plotly && gd && gd.data) _onTheme();
}
function initialTheme(){
  const p = new URLSearchParams(location.search).get('theme');
  if(p === 'light' || p === 'dark') return p;
  try{ const ls = localStorage.getItem('theme'); if(ls === 'light' || ls === 'dark') return ls; }catch(e){}
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function initThemeSync(onChange){
  _onTheme = onChange;
  // same-origin host (Quartz garden) writes localStorage['theme'] on toggle
  window.addEventListener('storage', e => { if(e.key === 'theme' && e.newValue) applyTheme(e.newValue); });
  // cross-origin host can postMessage({type:'theme', theme})
  window.addEventListener('message', e => { const d = e.data;
    if(d && d.type === 'theme' && (d.theme === 'light' || d.theme === 'dark')) applyTheme(d.theme); });
  // OS fallback, only when host set no explicit theme
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    try{ if(localStorage.getItem('theme')) return; }catch(_){}
    applyTheme(e.matches ? 'dark' : 'light'); });
  if(themeBtn) themeBtn.addEventListener('click',
    () => applyTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light'));
  try{ if(parent && parent !== window) parent.postMessage({ type:'iframe-ready', app:'explorable' }, '*'); }catch(_){}
  applyTheme(initialTheme());
}

// generic controls (all optional: wired only if the elements exist)
function wireMorphPlay(state, render){
  const s = document.getElementById('s'), sval = document.getElementById('sval');
  if(s) s.addEventListener('input', () => { state.s = +s.value; if(sval) sval.textContent = state.s.toFixed(2); render(); });
  const play = document.getElementById('play');
  if(play){
    let playing = false, dir = 1, raf = null;
    play.addEventListener('click', function(){
      playing = !playing; this.textContent = playing ? 'Pause' : 'Play';
      if(playing) tick(); else cancelAnimationFrame(raf);
      function tick(){
        state.s += 0.012 * dir;
        if(state.s >= 1){ state.s = 1; dir = -1; } else if(state.s <= 0){ state.s = 0; dir = 1; }
        if(s) s.value = state.s; if(sval) sval.textContent = state.s.toFixed(2); render();
        if(playing) raf = requestAnimationFrame(tick);
      }
    });
  }
}
function wireExtent(state, render){
  const r = document.getElementById('range'), rval = document.getElementById('rangeval');
  if(r) r.addEventListener('input', () => { state.R = +r.value; if(rval) rval.textContent = state.R; render(); });
}

// mount: define render from draw(), wire common controls, let the page wire its
// own, sync theme, first paint. Returns render so callers can trigger repaints.
function mountExplorable(opts){
  const { state, draw, readout, controls } = opts;
  function render(){
    const d = draw();
    Plotly.react(gd, d.traces, d.layout, CONFIG);
    if(readout) readout();
  }
  wireMorphPlay(state, render);
  wireExtent(state, render);
  if(controls) controls(render);
  initThemeSync(render); // applies initial theme
  render();
  return render;
}
