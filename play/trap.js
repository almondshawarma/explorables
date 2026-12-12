// One ion in a Penning trap, seen from a little above. Times are in units of the bounce along the field, so there's only one number
// left to turn: b, how fast the magnetic field alone would spin the ion. It has an exact answer, which is two circles added together.
// Once b drops below sqrt(2), the circles turn into a runaway.
const laws = {                          // [equation, unit, what it is, the note it's from]. The page turns these into math by reading them.
  b: [({ field }) => Math.sqrt(2) * field, '', 'the magnetic field, as a spin rate. The ion needs more than the square root of 2', 'Penning Trap Motion#B-field'],
  a_x: [({ x, v_y, b }) => x / 2 + b * v_y, '', 'the electric field pushes the ion out, and the magnetic field turns it', 'Penning Trap Motion#Equations of Motion'],
  a_y: [({ y, v_x, b }) => y / 2 - b * v_x, '', 'the same, sideways', 'Penning Trap Motion#Equations of Motion'],
  a_z: [({ z }) => -z, '', 'along the field, the ion just bounces', 'Penning Trap Motion#E-field'],
  omega_plus: [({ b }) => (b + Math.sqrt(b ** 2 - 2)) / 2, '', 'the small, quick circle (people call it the modified cyclotron motion)'],
  omega_minus: [({ b }) => (b - Math.sqrt(b ** 2 - 2)) / 2, '', 'the big, slow circle (the magnetron motion)'],
};
const L = plain(laws);
const mul = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const div = (p, q) => { const n = q[0] ** 2 + q[1] ** 2; return [(p[0] * q[0] + p[1] * q[1]) / n, (p[1] * q[0] - p[0] * q[1]) / n]; };
const grow = (l, t) => { const m = Math.exp(l[0] * t); return [m * Math.cos(l[1] * t), m * Math.sin(l[1] * t)]; };   // e^(lt)

function orbit(field) {
  const b = L.b({ field: Math.abs(field - 1) < 0.004 ? 1.004 : field }), r = Math.sqrt(Math.abs(2 - b * b)) / 2;        // right at 1 the two circles are the same, so step off it
  const one = b * b < 2 ? [r, -b / 2] : [0, -L.omega_minus({ b })], two = b * b < 2 ? [-r, -b / 2] : [0, -L.omega_plus({ b })];
  const start = [1.4, 0], speed = [0, -1.346];
  const A = div(sub(speed, mul(two, start)), sub(one, two)), B = sub(start, A);
  return (t) => { const p = mul(A, grow(one, t)), q = mul(B, grow(two, t)); return [p[0] + q[0], p[1] + q[1]]; };
}
const PACE = 2.6;
const spot = (s, t) => { const [x, y] = s.u(t), z = 0.24 * Math.cos(t + 0.5); return [x * 0.819 + y * 0.574, z * 0.53 + (y * 0.819 - x * 0.574) * 0.848]; };
const size = (p) => Math.hypot(p[0], p[1]);
const shake = (i) => { const h = Math.sin(i * 127.1) * 43758.5453; return h - Math.floor(h) - 0.5; };

explorable('trap', {
  title: 'How an ion moves in a trap',
  alt: 'A simulated ion moving in a Penning trap',
  laws,
  view: { wide: 4.08, tall: 2.92 }, narrow: { wide: 3.4, tall: 2.7 },

  knobs: {
    field: { ask: 'Magnetic field', from: 0.8, to: 3, start: 2.2, by: 0.02 },
    how: { ask: 'How to draw it', pick: ['dots', 'line', 'light'], start: 'light', call: { dots: 'Measure it', line: 'Derive it', light: 'See it' } },
  },

  start: (k, first) => ({ u: orbit(k.field), begin: first ? 46 : 0, gone: 0 }),
  turned(s, k, id) { if (id === 'field') { s.u = orbit(k.field); s.begin = 0; s.t = 0; s.gone = 0; } },
  rate: 60,
  step(s, k, dt) { if (size(s.u(s.begin + s.t * PACE)) > 5 && (s.gone += dt) > 0.8) { s.t = 0; s.begin = 0; s.gone = 0; } },
  still: 12,

  draw(pen, s, k) {
    const now = s.begin + s.t * PACE, from = Math.max(0, now - 78), path = [];
    for (let t = from; t <= now; t += 0.06) { if (size(s.u(t)) > 6) break; path.push(spot(s, t)); }
    if (k.how !== 'light') {
      const seen = [], first = Math.ceil(from / 0.23); // a measurement every so often, each a little off
      for (let i = first; i * 0.23 <= now; i++) { const t = i * 0.23; if (size(s.u(t)) > 6) break; const p = spot(s, t); seen.push([p[0] + shake(i) * 0.044, p[1] + shake(i + 0.5) * 0.044]); }
      pen.dots(seen, { size: k.how === 'dots' ? 2.4 : 1.8, fade: (i, n) => (k.how === 'dots' ? 0.18 + 0.82 * i / n : 0.4 * i / n) });
    }
    if (k.how === 'line') pen.line(path, { color: 'blue', width: 1.2 });
    if (k.how === 'light') pen.light(path);
    if (size(s.u(now)) < 6) { const p = spot(s, now); k.how === 'dots' ? pen.dots([p], { size: 4 }) : pen.spark(...p); }
  },

  say: (s, k) => [k.field > 1.001 ? k.field.toFixed(1) + '× the weakest field that works' : 'Too weak. It gets away.', k.how === 'dots' ? 'These dots are pretend measurements, with some made-up noise.' : ''],

  leaves_out: [
    'It’s a perfect trap with one ion in it. Real ones have gas to bump into, other ions, and fields that aren’t quite even.',
    'There aren’t any real sizes or speeds. Those depend on the trap, and these aren’t TAMUTRAP’s.',
    '“Measure it” is pretend. You can’t really watch an ion go around like this.',
  ],
  checked: ['The picture uses the exact answer. It matches solving the top three equations step by step.', 'The weakest field matches the textbook condition for a Penning trap.'],
});
