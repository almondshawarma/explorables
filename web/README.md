# web/ interactive explorables

Self-contained-ish HTML pages that share one engine. Each page links the shared
core, so a change to the core (styling, theme sync, wiring) shows up in every page.

## Files

```
web/
  shared/
    core.css     all styling + HELIOS tokens (dark + light). UI changes go here.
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

## Deploy and embed

These pages are a small folder, not one file: a page plus `shared/`. Copy `web/`
(or the pages you want plus `shared/`) into the Quartz garden at
`quartz/quartz/static/viz/`, which serves at `/static/viz/`. Then embed like the
Desmos iframes already in the vault:

```html
<iframe src="https://notes.amansharmanuclear.com/static/viz/transform_2d.html"
        width="100%" height="640" style="border:0" loading="lazy"></iframe>
```

Hosting under the garden origin gives automatic light/dark sync (the page reads
Quartz's `localStorage['theme']` and follows the toggle). Details and the
cross-origin case are in the vault playbook: `Meta/Reference/Interactive Math
Explorables`.

## Note on the Python track

`../src/linalg_viz/` + `../build.py` still generate static-frame animations into
`../dist/`. That path is for fixed, non-interactive exports. The interactive pages
here are the primary deliverable.
