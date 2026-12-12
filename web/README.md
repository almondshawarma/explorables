# The matrix explorables

A matrix moves every point of the plane at once. These two pages let you type in a matrix (or drag the arrows, in the 2D one) and watch
the whole grid follow. They're remakes of the graphs in [`desmos predecessors/`](../desmos%20predecessors), drawn with
[Plotly](https://plotly.com/javascript/).

The idea's the same as in the originals: a slider `s` goes from 0 to 1, and each point goes from where it was to where the
matrix sends it, `p(s) = (1 − s)·p + s·(A·p)`.

## Files

```
web/
  shared/
    core.css     how it all looks, dark and light. Its colors come from ../kit/tokens.css.
    core.js      token reads, theme sync, control wiring, mountExplorable().
    plot2d.js    2D helpers: lines(), arrow(), layout2D(), enableHandleDrag().
    plot3d.js    3D helpers: lines3D(), vec3(), cone3(), gridPlanes(), layout3D().
  _template_2d.html   copy this to start a 2D explorable
  _template_3d.html   copy this to start a 3D explorable
  transform_2d.html   matrix as a 2D transform (eigenvectors, probe curve, drag, zoom)
  transform_3d.html   matrix as a 3D transform (orbit, cones)
```

The only real difference between a 2D and a 3D page is which helper file it links
(`plot2d.js` vs `plot3d.js`) and which layout helper it calls. Everything else,
including the look and the theme behavior, comes from the shared core.

## Make a new explorable

1. Copy `_template_2d.html` or `_template_3d.html` to `web/<topic>.html`.
2. Edit the 3 spots marked `EDIT`: the controls markup, the pure math functions,
   and `draw()` / `readout()`. Leave the `shared/` links alone.
3. Build the plot inside `draw()` using the helpers, and return
   `{ traces, layout }`. Wire your own inputs inside the `controls(render)`
   callback of `mountExplorable(...)`. The morph slider, play button, grid-extent
   slider, and theme toggle are wired for you if those elements exist.

The contract: a page defines `state`, `draw()`, optional `readout()`, and its own
controls, then calls `mountExplorable({ state, draw, readout, controls })`.

## Put one on a page

The main site copies this folder in when it builds. To put one anywhere else, host `web/` and `kit/` side by side, since the
colors come from `kit/`, and use an iframe:

```html
<iframe src="/explorables/web/transform_2d.html" width="100%" height="640" style="border:0" loading="lazy"></iframe>
```

It picks light or dark from the first of these it finds:

1. `?theme=light` or `?theme=dark` at the end of the address.
2. `localStorage["theme"]`, if the page around it is on the same site. [Quartz](https://quartz.jzhao.xyz) sets that already, so
   it follows Quartz's own switch.
3. A message from the page around it, if that's on a different site: `frame.contentWindow.postMessage({ type: "theme", theme: "dark" }, "*")`.

## The older Python versions

`src/linalg_viz/` and `build.py` came first. They make the same pictures for one matrix you choose ahead of time, so you can't
drag anything, but they're handy for exporting.

```bash
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt    # on a Mac or Linux: .venv/bin/python
.venv/Scripts/python build.py                              # add --inline to make pages that work offline
```

Run those from the main folder. The pages land in `dist/`. To change the matrices, edit the top of `build.py`.
