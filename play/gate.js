// Catching a bunch of ions. They drift in from the left, bounce off the far end, and stay only if the gate shuts while they're inside.
const numbers = {                       // [value, unit, what it is]. Nothing here has real units
  G: [0.4, '', 'where the gate is'],
  W: [0.93, '', 'where the far wall is'],
};
const laws = {                          // [equation, unit, what it is]. Every ion goes one step of distance per step of time
  t_in: [({ G, x_0 }) => G - x_0, '', 'when an ion that starts at x₀ gets to the gate'],
  t_out: [({ t_in, W, G }) => t_in + 2 * (W - G), '', 'when it’s back, after bouncing off the far wall'],
  caught: [({ t_close, t_in, t_out }) => t_close >= t_in && t_close < t_out, '', 'whether the gate shuts behind it'],
};
const N = plain(numbers), L = plain(laws), LAST = 4.2;                            // LAST is how long one try takes
const times = (x_0) => { const v = { ...N, x_0 }; v.t_in = L.t_in(v); v.t_out = L.t_out(v); return v; };
const ions = Array.from({ length: 9 }, (_, i) => [-0.42 + 0.026 * i, 0.09 * Math.sin(i * 2.4)]);   // [starts at, height]

function where(x0, t, shuts) {                                                    // returns [place, 'in' | 'out' | 'coming']
  const { G: GATE, W: WALL, t_in: arrives, t_out: back } = times(x0);
  if (t < arrives) return [x0 + t, 'coming'];
  if (shuts < arrives) return [GATE - (t - arrives), 'out'];                        // the gate was already shut
  if (shuts >= back && t >= back) return [GATE - (t - back), 'out'];                // it left again before the gate shut
  const lap = (t - arrives) % (2 * (WALL - GATE)), x = lap < WALL - GATE ? GATE + lap : 2 * WALL - GATE - lap;
  return [x, shuts < back && t > shuts ? 'in' : 'coming'];
}
const caught = (shuts) => ions.filter(([x]) => L.caught({ ...times(x), t_close: shuts })).length;

explorable('gate', {
  title: 'When should the trap close?',
  alt: 'Ions flying into a trap whose gate closes behind them',
  numbers, laws,
  view: { wide: 1.09, tall: 0.53, x: 0.5, y: -0.13 },
  knobs: { shuts: { ask: 'When the gate closes', from: 0.4, to: 2.4, start: 1.2, by: 0.02 } },
  turned(s) { s.clock = 0; },
  start: (k, first) => ({ clock: first ? 0.75 : 0 }),
  step(s, k, dt) { s.clock += dt * 0.75; if (s.clock > LAST) return 'again'; },
  still: 4,
  draw(pen, s, k) {
    const top = 0.08, low = -0.2, mid = -0.06, shut = s.clock > k.shuts;
    pen.line([[0, top], [N.W, top]]); pen.line([[0, low], [N.W, low]]);
    pen.line([[N.W + 0.015, top], [N.W + 0.015, low]], { color: 'white', width: 3 });
    pen.line([[N.G - 0.01, top], [N.G - 0.01, low]], { color: 'white', width: shut ? 3 : 2, dotted: !shut });
    for (const [x0, y] of ions) {
      const [x, how] = where(x0, s.clock, k.shuts); if (x < -0.04) continue;
      how === 'out' ? pen.dots([[x, mid + y]], { color: 'gray', size: 4 }) : pen.spark(x, mid + y, 3.4);
    }
    const at = (t) => t / LAST;                                                   // the gate's voltage along the bottom
    pen.line([[0, -0.37], [at(k.shuts), -0.37], [at(k.shuts), -0.29], [1, -0.29]]);
    pen.line([[at(s.clock), -0.27], [at(s.clock), -0.39]], { color: 'amber' });
  },
  say(s, k) {
    const n = caught(k.shuts);
    if (n === 9) return 'Caught all nine.';
    if (n) return `Caught ${n} of nine.`;
    return k.shuts < 1 ? 'Too early. They bounce off.' : 'Too late. They came back out.';
  },

  leaves_out: ['Quite a lot. This only shows why the timing matters. Real ions have different speeds, push on each other, and slow down before they turn around.', 'The distances and times aren’t TAMUTRAP’s.'],
  checked: ['The count matches following all nine ions one small step at a time.'],
});
