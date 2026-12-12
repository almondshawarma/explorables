// Two coils, and how even the magnetic field is between them.
// Aman: this one's yours to finish. Everything's here except fieldAt().
const R = 1;      // the coils' radius. Distances are in radii.

// TODO(Aman): the field on the axis, at z, from two coils of radius R. One sits at z = -spacing/2, the other at z = +spacing/2.
// The scale doesn't matter (the picture divides by the middle), so you can drop mu_0, the current and the turns.
// Start from one loop: every bit of wire is the same distance from a point on the axis. What survives when you add up all the pieces?
function fieldAt(z, spacing) {

}

explorable('helmholtz', {
  draft: true,                                        // keeps it off the site. Delete this line when it works.
  title: 'How far apart should the coils be?',
  alt: 'The magnetic field along the axis between two coils',
  view: { wide: 4.4, tall: 2.2, y: 0.55 },
  knobs: { spacing: { ask: 'How far apart are the coils?', from: 0.2, to: 2.5, start: 1.6, by: 0.05 } },
  draw(pen, s, k) {
    for (const side of [-1, 1]) pen.line([[side * k.spacing / 2, 0.05], [side * k.spacing / 2, 1.25]], { color: 'faint', width: 4 });
    const middle = fieldAt(0, k.spacing);
    if (!Number.isFinite(middle)) { pen.text('not written yet', 0, 0.6); return; }
    pen.curve((z) => fieldAt(z, k.spacing) / middle, pen.left, pen.right, { style: 'dotted', color: 'amber' });
  },
  say(s, k) {
    const m = fieldAt(0, k.spacing); if (!Number.isFinite(m)) return 'Open play/helmholtz.js and find the TODO.';
    const off = Math.abs(fieldAt(0.25, k.spacing) / m - 1) * 100;                 // how much the field changes a quarter radius out
    return off < 0.6 ? 'Flat. This is the spot.' : 'It changes by ' + off.toFixed(1) + '% a quarter of the way out.';
  },
});
