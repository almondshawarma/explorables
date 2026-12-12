"use strict";
// 2D drawing helpers shared by 2D explorables. Uses V(), MONO, gd, CONFIG from core.js.

// many disjoint segments as one trace. segs: [[x0,y0,x1,y1], ...]
function lines(segs, color, width, dash){
  const x = [], y = [];
  for(const s of segs){ x.push(s[0], s[2], null); y.push(s[1], s[3], null); }
  return { x, y, mode:'lines', line:{ color, width:width||1, dash:dash||'solid' }, hoverinfo:'skip' };
}
// shaft + arrowhead pointing along the vector
function arrow(x0, y0, x1, y1, color, width){
  return { x:[x0,x1], y:[y0,y1], mode:'lines+markers', line:{ color, width:width||4 },
    marker:{ size:[0,15], color, symbol:'arrow', angleref:'previous' }, hoverinfo:'skip' };
}
// square-aspect layout. Wheel zoom is enabled via CONFIG.scrollZoom on the page;
// uirevision keeps the user's zoom across re-renders.
function layout2D(lim, annotations){
  return {
    paper_bgcolor:V('--bg'), plot_bgcolor:'rgba(0,0,0,0)',
    font:{ color:V('--fg'), family:MONO, size:14 }, margin:{ l:34, r:12, t:12, b:34 },
    showlegend:false, uirevision:'keep',
    xaxis:{ range:[-lim,lim], zeroline:false, showgrid:false, color:V('--muted'),
      tickfont:{ family:MONO, size:13 }, constrain:'domain' },
    yaxis:{ range:[-lim,lim], zeroline:false, showgrid:false, color:V('--muted'),
      tickfont:{ family:MONO, size:13 }, scaleanchor:'x', scaleratio:1 },
    annotations: annotations || [], dragmode:false,
  };
}
// optional: drag data-point handles (Desmos style). getTips() -> [[x,y],...];
// setDrop(index, x, y) updates the model. Guarded so a page still works if it breaks.
function enableHandleDrag(state, render, getTips, setDrop){
  try{
    let dragging = null;
    const rect = () => gd.querySelector('.nsewdrag').getBoundingClientRect();
    const toData = e => { const fl = gd._fullLayout, b = rect();
      return [ fl.xaxis.p2d(e.clientX - b.left), fl.yaxis.p2d(e.clientY - b.top) ]; };
    gd.addEventListener('mousedown', e => {
      const [x,y] = toData(e), tips = getTips(); let best = null, bd = 1e9;
      tips.forEach((t,i) => { const dd = Math.hypot(x-t[0], y-t[1]); if(dd < bd){ bd = dd; best = i; } });
      if(bd > state.R * 0.12) return;   // not near a handle: let Plotly do its thing
      dragging = best; state.s = 1;
      const s = document.getElementById('s'), sv = document.getElementById('sval');
      if(s) s.value = 1; if(sv) sv.textContent = '1.00'; e.preventDefault();
    });
    window.addEventListener('mousemove', e => {
      if(dragging == null) return;
      const [x,y] = toData(e), r = v => Math.round(v*2)/2;
      setDrop(dragging, r(x), r(y)); render();
    });
    window.addEventListener('mouseup', () => dragging = null);
  }catch(err){ console.warn('handle drag unavailable', err); }
}
