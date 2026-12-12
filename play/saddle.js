// A ball on a spinning saddle: the model from Wobble Lab. A solid ball rolls without slipping, and there's no friction.

const numbers = {                       // [value, unit, what it is]. People can change these on the page.
  g: [9.81, 'm/s²', 'gravity'],
  h: [0.010, 'm', 'how far the saddle rises, a distance r from the middle'],
  r: [0.100, 'm', 'where that rise is measured'],
  d: [-0.30, '1/m', 'the shape of the hump. Below zero it bulges up, above zero it’s a bowl'],
  k: [0.4, '', 'how the ball’s mass is spread out: 2/5 if it’s solid, 2/3 if it’s hollow'],
};
const laws = {                          // [equation, unit, what it is]. The page turns these into math by reading them.
  Omega: [({ rpm }) => 2 * Math.PI * rpm / 60, 'rad/s', 'how fast the saddle turns'],
  omega_0: [({ g, h, r }) => Math.sqrt(2 * g * h) / r, 'rad/s', 'how strongly the saddle pulls. A plain saddle has to turn faster than this'],
  delta: [({ g, d, shape }) => shape === 'hump' ? 2 * g * d : 0, '1/s²', 'the push from the hump'],
  beta: [({ k, Omega }) => (2 + k) / (1 + k) * Omega, 'rad/s', 'the sideways push on a rolling ball (Coriolis, plus the ball’s own spin)'],
  A: [({ omega_0, delta, Omega, k }) => (omega_0 ** 2 + delta - Omega ** 2) / (1 + k), '1/s²', 'the stiffness along the uphill direction'],
  C: [({ omega_0, delta, Omega, k }) => (delta - omega_0 ** 2 - Omega ** 2) / (1 + k), '1/s²', 'the stiffness along the downhill direction'],
  a_x: [({ beta, A, x, v_y }) => beta * v_y - A * x, 'm/s²', 'the ball’s acceleration uphill, as seen from the saddle'],
  a_y: [({ beta, C, y, v_x }) => -beta * v_x - C * y, 'm/s²', 'and downhill'],
  stays: [({ A, C, beta }) => A * C > 0 && A + C + beta ** 2 > 2 * Math.sqrt(A * C), '', 'whether the ball stays'],
  z: [({ h, r, x, y, delta, g }) => h / r ** 2 * (x ** 2 - y ** 2) + delta / (2 * g) * (x ** 2 + y ** 2), 'm', 'the height of the saddle'],
};
const N = plain(numbers), L = plain(laws), EDGE = 0.115;         // EDGE is the rim, in meters

function now(k) {                                                // everything that depends on the sliders
  const v = { ...N, rpm: k.rpm, shape: k.shape };
  for (const name of ['Omega', 'omega_0', 'delta', 'beta', 'A', 'C', 'stays']) v[name] = L[name](v);
  return v;
}

// Set the ball down, still, a little off the middle. s.x and s.y are measured on the saddle, so from there it's moving.
function setDown(s, k) {
  const w = now(k).Omega, near = k.shape === 'hump' ? 0.25 : 1, x = 0.026 * near, y = 0.011 * near, c = Math.cos(-s.angle), q = Math.sin(-s.angle);
  Object.assign(s, { x: x * c - y * q, y: x * q + y * c, trail: [], off: 0 });
  s.vx = w * s.y; s.vy = -w * s.x;
}

explorable('saddle', {
  title: 'A ball on a spinning saddle',
  alt: 'A simulated ball on a spinning saddle',
  view: { wide: 0.375, tall: 0.215, y: -0.007 }, narrow: { wide: 0.26, tall: 0.218, y: -0.006 },
  numbers, laws,

  knobs: {
    rpm: { ask: 'How fast does it spin?', from: 10, to: 90, start: 50, by: 0.5 },
    shape: { ask: 'Which saddle', pick: ['plain', 'hump'], start: 'plain', call: { plain: 'A plain saddle', hump: 'One with a hump' } },
  },

  start(k, first) { const s = { angle: 0, bulge: k.shape === 'hump' ? N.d : 0 }; setDown(s, k); return s; },

  turned(s, k, id, old) {
    if (id === 'shape') { setDown(s, k); return; }
    const d = (k.rpm - old) * Math.PI / 30 / (1 + N.k); s.vx += d * s.y; s.vy -= d * s.x;   // a rolling ball gets dragged along a little when the saddle speeds up
  },

  step(s, k, dt) {
    s.bulge += ((k.shape === 'hump' ? N.d : 0) - s.bulge) * Math.min(1, dt * 5);           // the drawing eases from one shape to the other
    const v = now(k), u = [s.x, s.y, s.vx, s.vy], go = (a, m) => u.map((q, i) => q + m * a[i]);
    const push = s.off                                                                        // once it's off the rim it just flies
      ? ([x, y, v_x, v_y]) => [v_x, v_y, 2 * v.Omega * v_y + v.Omega ** 2 * x, -2 * v.Omega * v_x + v.Omega ** 2 * y]
      : ([x, y, v_x, v_y]) => { Object.assign(v, { x, y, v_x, v_y }); return [v_x, v_y, L.a_x(v), L.a_y(v)]; };
    const a = push(u), b = push(go(a, dt / 2)), c = push(go(b, dt / 2)), d = push(go(c, dt));  // Runge-Kutta
    [s.x, s.y, s.vx, s.vy] = u.map((q, i) => q + dt / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
    s.angle += v.Omega * dt;

    if (s.off || Math.hypot(s.x, s.y) > EDGE) s.off += dt; else s.z = L.z({ ...v, delta: 2 * N.g * s.bulge, x: s.x, y: s.y });
    const c1 = Math.cos(s.angle), s1 = Math.sin(s.angle);
    s.at = [s.x * c1 - s.y * s1, s.x * s1 + s.y * c1, s.z, N.g / 2 * s.off ** 2];              // where it is in the room, and how far it's fallen
    if (!s.off) keep(s.trail, s.at, 1700);
    if (s.off > 1.1) setDown(s, k);
  },
  still: 10,

  draw(pen, s, k) {
    const v = { ...now(k), delta: 2 * N.g * s.bulge }, c = Math.cos(s.angle), q = Math.sin(s.angle), stretch = 3;               // drawn 3 times too tall, or you can't see it
    const flat = (x, y, z) => [x, 0.82 * z + 0.57 * y];                                         // look down at it from the side
    const h = (x, y) => stretch * L.z({ ...v, x, y }), most = stretch * N.h * (EDGE / N.r) ** 2;
    const bands = Array.from({ length: 9 }, () => []);                                          // sort the mesh by height, so high is bright
    const bit = (x1, y1, x2, y2) => {
      const i = Math.round(((h(x1, y1) + h(x2, y2)) / 2 / most + 1) * 4);
      bands[Math.max(0, Math.min(8, i || 0))].push([flat(x1 * c - y1 * q, x1 * q + y1 * c, h(x1, y1)), flat(x2 * c - y2 * q, x2 * q + y2 * c, h(x2, y2))]);
    };
    const at = (r, n, of) => [r * Math.cos(n / of * 6.28319), r * Math.sin(n / of * 6.28319)];
    for (let r = 1; r <= 8; r++) for (let i = 0; i < 96; i++) bit(...at(EDGE * r / 8, i, 96), ...at(EDGE * r / 8, i + 1, 96));
    for (let i = 0; i < 32; i++) for (let j = 0; j < 12; j++) bit(...at(EDGE * j / 12, i, 32), ...at(EDGE * (j + 1) / 12, i, 32));
    bands.forEach((band, i) => pen.mesh(band, { color: pen.mix('blue', 'white', i / 8), fade: 0.26 + 0.15 * Math.abs(i - 4) }));

    const part = s.bulge / N.d;                                                                 // 0 is plain, 1 is all the way humped
    if (part > 0.02) {                                                                          // the plain saddle's rim and its two middle lines, for comparison
      const was = (x, y) => flat(x * c - y * q, x * q + y * c, stretch * N.h / N.r ** 2 * (x * x - y * y)), run = Array.from({ length: 41 }, (_, i) => EDGE * (i / 20 - 1));
      for (const pts of [Array.from({ length: 121 }, (_, i) => was(...at(EDGE, i, 120))), run.map((x) => was(x, 0)), run.map((y) => was(0, y))]) pen.line(pts, { color: 'gray', width: 1.5, fade: part * 0.8 });
      const is = (x, y) => flat(x * c - y * q, x * q + y * c, h(x, y));
      for (const pts of [Array.from({ length: 121 }, (_, i) => is(...at(EDGE, i, 120))), run.map((x) => is(x, 0)), run.map((y) => is(0, y))]) pen.line(pts, { color: 'white', width: 2, fade: part });
    }

    const ball = 0.0127, up = ([x, y, z, fell]) => flat(x, y, z * stretch + ball - fell);
    pen.light(s.trail.filter((_, i) => i % 4 === 0).map(up));
    pen.ball(...up(s.at), ball, { fade: Math.max(0, 1 - s.off / 0.9) });
  },

  say(s, k) {
    const { A, C, stays } = now(k); let spin = k.rpm + ' turns a minute';
    if (k.shape === 'hump') spin += '. The gray outline is the plain saddle.';
    return stays ? ['Fast enough. The ball stays.', spin] : A * C < 0 ? ['Too slow. The ball rolls off.', spin] : ['Too fast. The ball spirals out.', spin];
  },

  leaves_out: [
    'Friction. On a real saddle it slowly pushes the ball outward, so nothing stays forever.',
    'Steep slopes. These equations are for a gentle saddle, and the rim here is as steep as 17°.',
    'The ball is drawn at its real size, but the saddle is drawn 3 times too tall so you can see it.',
    'A perfect saddle has no “too fast.” A faster one just holds the ball more gently, which in real life makes it easier to lose. The hump is what adds a real upper limit.',
  ],
  checked: [
    'The stable speeds match the ones worked out separately for Wobble Lab: above 42.3 turns a minute for the plain saddle, and 35.4 to 39.8 for the hump.',
    'The path matches a second simulation that’s done from the room’s point of view instead of the saddle’s.',
    'It hasn’t been checked against a real one yet. I’m still building it!',
  ],
});
