// What a satellite should sound like going by: the Doppler shift of a 137.9 MHz beacon, 830 km up. A prediction, so it's dotted.
const numbers = {                       // [value, unit, what it is]
  f: [137.9e6, 'Hz', 'what the satellite is really sending'],
  H: [830, 'km', 'how high it flies'],
  R: [6371, 'km', 'the radius of the Earth'],
  mu: [398600, 'km³/s²', 'how hard the Earth pulls'],
  c: [299792.458, 'km/s', 'the speed of light'],
};
const laws = {                          // [equation, unit, what it is]
  omega: [({ mu, R, H }) => Math.sqrt(mu / (R + H) ** 3), 'rad/s', 'how fast it goes around'],
  theta: [({ up }) => Math.PI * up / 180, 'rad', 'how high it gets in my sky'],
  psi: [({ R, H, theta }) => Math.acos(R * Math.cos(theta) / (R + H)) - theta, 'rad', 'how far off to the side it passes'],
  tau: [({ R, H, psi, omega }) => Math.acos(R / ((R + H) * Math.cos(psi))) / omega, 's', 'how long until it sets'],
  D: [({ R, H, psi, omega, t }) => Math.sqrt(R ** 2 + (R + H) ** 2 - 2 * R * (R + H) * Math.cos(psi) * Math.cos(omega * t)), 'km', 'how far away it is'],
  Delta_f: [({ f, c, R, H, psi, omega, t, D }) => -f * R * (R + H) * Math.cos(psi) * omega * Math.sin(omega * t) / (c * D), 'Hz', 'how much higher or lower it sounds'],
};
const N = plain(numbers), L = plain(laws);

function pass(degrees) {
  const v = { ...N, up: degrees };
  for (const name of ['omega', 'theta', 'psi', 'tau']) v[name] = L[name](v);
  return { half: v.tau, shift(t) { v.t = t; v.D = L.D(v); return L.Delta_f(v); } };
}

explorable('pass', {
  title: 'Listening for a satellite',
  alt: 'The predicted Doppler curve of a satellite pass',
  numbers, laws,
  view: { wide: 1040, tall: 508 },
  knobs: { up: { ask: 'How high the satellite gets', from: 10, to: 88, start: 62, by: 1 } },
  moves: true,
  draw(pen, s, k) {
    const p = pass(k.up), y = (hz) => hz / 16;
    pen.line([[pen.left, 0], [pen.right, 0]], { color: 'faint' }); pen.line([[0, pen.bottom], [0, pen.top]], { color: 'faint' });
    pen.text('higher', pen.left, y(3000), { align: 'left', dy: -20 }); pen.text('lower', pen.right, y(-3000), { align: 'right', dy: 20 });
    pen.curve((t) => y(p.shift(t)), -p.half, p.half, { style: 'dotted', color: 'amber' });
    const t = p.half * (((s.t * 0.16 + 0.5) % 1) * 2 - 1);
    pen.spark(t, y(p.shift(t)));
  },
  say: (s, k) => (k.up > 80 ? 'Nearly overhead. It drops fast.' : k.up < 20 ? 'Low on the horizon, so it barely bends.' : k.up + '° up at its highest'),

  leaves_out: ['The Earth turning underneath, which changes the answer by a few percent.', 'The ionosphere, which is the part I’m actually after. Its effect is far too small to see here.'],
  checked: ['It matches working out the distance in 3D and measuring how fast that changes.', 'It hasn’t been checked against a real satellite yet, so the line’s dotted.'],
});
