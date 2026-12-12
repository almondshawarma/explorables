// Lines of equal voltage inside a ring of 2n poles.
const laws = {                          // [equation, unit, what it is]
  V: [({ r, n, theta }) => r ** n * Math.cos(n * theta), '', 'the voltage inside, a distance r from the middle and an angle θ around'],
  r: [({ V, n, theta }) => (V / Math.cos(n * theta)) ** (1 / n), '', 'the same thing turned around: where to draw the line for one voltage'],
};
const L = plain(laws);

explorable('poles', {
  title: 'Shaping a beam with a ring of poles',
  alt: 'Lines of equal voltage between a ring of poles',
  laws,
  view: { wide: 4.65, tall: 2.27 },
  knobs: { n: { ask: 'How many poles', from: 2, to: 6, start: 2, by: 1 } },
  draw(pen, s, k) {
    for (let i = 0; i < 2 * k.n; i++) {
      const color = i % 2 ? 'blue' : 'amber', face = Math.PI * i / k.n;
      for (const volts of [0.06, 0.16, 0.3, 0.46, 0.64, 0.82]) {
        const most = Math.acos(volts) / k.n, pts = [];
        for (let j = -30; j <= 30; j++) { const a = most * j / 30, r = Math.min(1, L.r({ V: volts, n: k.n, theta: a })); pts.push([r * Math.cos(face + a), r * Math.sin(face + a)]); }
        pen.line(pts, { color });
      }
      pen.dots([[1.08 * Math.cos(face), 1.08 * Math.sin(face)]], { color, size: 4.5 });
    }
  },
  say: (s, k) => (k.n === 2 ? 'Four poles. It’s the saddle again!' : 2 * k.n + ' poles'),

  leaves_out: ['The shape of real poles. These lines are for perfect ones, and real electrodes only come close near the middle.', 'The ends. This is a slice through a ring that goes on forever.'],
  checked: ['The voltage obeys Laplace’s equation, like any electric field in empty space has to.'],
});
