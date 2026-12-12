// Flick a spring and watch it ring. The surface shows its Laplace transform, and the two peaks tell you what the spring will do.
const numbers = { b: [2.2, 'rad/s', 'how fast it swings'] };           // [value, unit, what it is]
const laws = {                                                         // [equation, unit, what it is]
  u: [({ a, b, t }) => Math.exp(a * t) * Math.sin(b * t) / b, '', 'where the spring is, after you flick it'],
  p: [({ x, y, a, b }) => Math.sqrt((x - a) ** 2 + (y - b) ** 2), '', 'how far you are from one peak'],
  q: [({ x, y, a, b }) => Math.sqrt((x - a) ** 2 + (y + b) ** 2), '', 'and from the other'],
  H: [({ p, q }) => 1 / (p * q), '', 'the height of the surface. It’s the size of the spring’s Laplace transform'],
};
const N = plain(numbers), L = plain(laws), LEFT = -2, RIGHT = 1.2, FAR = 3.6, TALL = 1.1;

// Turn the surface a little, and look down at it.
const turn = 0.62, flat = (x, y, z) => [y * Math.cos(turn) + x * 1.5 * Math.sin(turn), 0.95 * z + 0.42 * (y * Math.sin(turn) - x * 1.5 * Math.cos(turn))];
const height = (x, y, a) => { const v = { ...N, x, y, a }, h = L.H({ p: L.p(v), q: L.q(v) }); return Number.isFinite(h) ? TALL * 2 * h / (1 + h) : TALL * 2; };   // squashed, because a real peak goes up forever

explorable('laplace', {
  title: 'What two peaks know about a spring',
  alt: 'A surface with two tall peaks, above a line that shows a spring ringing. Moving the peaks left makes the ringing die out faster',
  view: { wide: 9.4, tall: 7.2, x: -0.35, y: 0 }, narrow: { wide: 9.2, tall: 7.6, x: -0.35, y: -0.15 },
  numbers, laws,
  knobs: { a: { ask: 'Slide the peaks left and right', from: -1.2, to: 0.4, start: -0.3, by: 0.01 } },

  start: () => ({ t: 0 }),
  turned(s) { s.t = Math.min(s.t, 9); },
  step(s, k, dt) { s.t += dt; if (s.t > 13) s.t = 0; },
  still: 6,

  draw(pen, s, k) {
    const spot = (x, y) => flat(x, y, height(x, y, k.a)), bands = Array.from({ length: 9 }, () => []);
    const bit = (x1, y1, x2, y2) => { const i = Math.min(8, Math.floor((height(x1, y1, k.a) + height(x2, y2, k.a)) / 4 / TALL * 11)); bands[i].push([spot(x1, y1), spot(x2, y2)]); };
    const run = (n, from, to) => Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n);
    const across = run(64, LEFT, RIGHT), along = run(144, -FAR, FAR);
    for (const y of run(36, -FAR, FAR)) for (let i = 0; i < 64; i++) bit(across[i], y, across[i + 1], y);
    for (const x of run(16, LEFT, RIGHT)) for (let i = 0; i < 144; i++) bit(x, along[i], x, along[i + 1]);
    bands.forEach((band, i) => pen.mesh(band, { color: pen.mix('blue', 'white', i / 8), fade: 0.2 + 0.07 * i }));

    pen.line([flat(0, -FAR, 0), flat(0, FAR, 0)], { color: 'white', width: 1.5 });                // the fence between dying out and growing
    for (const m of [1, -1]) { pen.line([flat(k.a, m * N.b, 0), flat(k.a, m * N.b, TALL * 2)], { color: 'amber', width: 1.5 }); pen.spark(...flat(k.a, m * N.b, TALL * 2), 4); }

    const x0 = pen.left + pen.px(6), wide = pen.wide - pen.px(40), y0 = pen.bottom + 0.95, size = 1.6;    // and the spring itself
    const go = (t) => [x0 + wide * t / 13, y0 + Math.max(-1.1, Math.min(1.1, size * L.u({ ...N, a: k.a, t })))];
    pen.line([[x0, y0], [x0 + wide, y0]], { color: 'faint' });
    pen.line(run(400, 0, 13).map(go), { color: 'gray', fade: 0.6 });
    pen.light(run(160, Math.max(0, s.t - 4), s.t).map(go)); pen.spark(...go(s.t), 4);
  },

  say(s, k) {
    const a = k.a;
    if (Math.abs(a) < 0.015) return ['Right on the line, it rings forever.', 'Nothing’s taking energy out, and nothing’s putting any in.'];
    return a < 0 ? ['Left of the line, it dies out.', `It shrinks to a third every ${(Math.log(3) / -a).toFixed(1)} seconds.`] : ['Right of the line, it blows up.', `It triples every ${(Math.log(3) / a).toFixed(1)} seconds.`];
  },

  leaves_out: [
    'The peaks really go up forever. I squashed the top so they’d fit.',
    'The surface only shows the size of the transform. It also has a direction at every point, and you can’t see that here.',
    'A spring that grew forever would break, and it stops being a spring before that.',
  ],
  checked: ['The surface matches the Laplace transform worked out the long way, by adding up the spring’s motion a little at a time.'],
});
