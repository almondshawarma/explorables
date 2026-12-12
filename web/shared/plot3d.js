"use strict";
// 3D drawing helpers shared by 3D explorables. Uses V(), MONO from core.js.

// many disjoint 3D segments as one trace. segs: [[x0,y0,z0,x1,y1,z1], ...]
function lines3D(segs, color, width){
  const x = [], y = [], z = [];
  for(const s of segs){ x.push(s[0], s[3], null); y.push(s[1], s[4], null); z.push(s[2], s[5], null); }
  return { x, y, z, type:'scatter3d', mode:'lines', line:{ color, width:width||2 }, hoverinfo:'skip' };
}
// a vector from origin to v as a thick line
function vec3(v, color, width){
  return { x:[0,v[0]], y:[0,v[1]], z:[0,v[2]], type:'scatter3d', mode:'lines',
    line:{ color, width:width||7 }, hoverinfo:'skip' };
}
// arrowhead at the tip of v (cones are the only 3D arrowheads Plotly has)
function cone3(v, color, sizeref){
  return { type:'cone', x:[v[0]], y:[v[1]], z:[v[2]], u:[v[0]], v:[v[1]], w:[v[2]],
    sizemode:'absolute', sizeref:sizeref||0.45, anchor:'tip', showscale:false,
    colorscale:[[0,color],[1,color]], hoverinfo:'skip' };
}
// gridlines on the three coordinate planes, transformed by applyFn(vec3)->vec3.
// Returns segs for lines3D.
function gridPlanes(applyFn, R){
  const segs = [], planes = [[0,1],[0,2],[1,2]];
  for(const [a,b] of planes){
    for(let k = -R; k <= R; k++){
      for(const [fx,sw] of [[a,b],[b,a]]){
        const s0 = [0,0,0], e0 = [0,0,0];
        s0[fx] = e0[fx] = k; s0[sw] = -R; e0[sw] = R;
        const p = applyFn(s0), q = applyFn(e0);
        segs.push([p[0],p[1],p[2], q[0],q[1],q[2]]);
      }
    }
  }
  return segs;
}
// rotatable scene layout. uirevision keeps the camera across re-renders.
function layout3D(lim){
  const ax = () => ({ range:[-lim,lim], backgroundcolor:V('--scene-bg'),
    gridcolor:V('--scene-grid'), zerolinecolor:V('--scene-line'), color:V('--muted'),
    showspikes:false, showbackground:false, tickfont:{ family:MONO, size:13 } });
  return {
    paper_bgcolor:V('--bg'), showlegend:false, uirevision:'keep', margin:{ l:0, r:0, t:0, b:0 },
    scene:{ xaxis:{ ...ax(), title:'x' }, yaxis:{ ...ax(), title:'y' }, zaxis:{ ...ax(), title:'z' },
      aspectmode:'cube', bgcolor:V('--scene-bg') },
    font:{ color:V('--fg'), family:MONO, size:14 },
  };
}
