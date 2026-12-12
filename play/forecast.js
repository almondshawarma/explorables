// The speeds where each saddle should hold a ball. The lines are what the math says. Every real test becomes a dot.
const numbers = { g: [9.81, 'm/s²', 'gravity'] };
const laws = {                          // the same model as saddle.js
  Omega: [({ rpm }) => 2 * Math.PI * rpm / 60, 'rad/s', 'how fast the saddle turns'],
  omega_0: [({ g, h, r }) => Math.sqrt(2 * g * h) / r, 'rad/s', 'how strongly the saddle pulls'],
  delta: [({ g, d }) => 2 * g * d, '1/s²', 'the push from a dome (below zero) or a bowl (above)'],
  beta: [({ k, Omega }) => (2 + k) / (1 + k) * Omega, 'rad/s', 'the sideways push on a rolling ball'],
  A: [({ omega_0, delta, Omega, k }) => (omega_0 ** 2 + delta - Omega ** 2) / (1 + k), '1/s²', 'the stiffness uphill'],
  C: [({ omega_0, delta, Omega, k }) => (delta - omega_0 ** 2 - Omega ** 2) / (1 + k), '1/s²', 'the stiffness downhill'],
  stays: [({ A, C, beta }) => A * C > 0 && A + C + beta ** 2 > 2 * Math.sqrt(A * C), '', 'whether the ball stays'],
};
const N = plain(numbers), L = plain(laws), MOST = 150;
const copy = { saddle: { r0_mm: 100 }, inserts: { A: { name: 'baseline saddle', h_mm: 10, d_per_m: 0 }, B: { name: 'deep saddle', h_mm: 14, d_per_m: 0 }, C: { name: 'saddle + dome', h_mm: 10, d_per_m: -0.3 }, D: { name: 'saddle + bowl', h_mm: 10, d_per_m: 0.6 } }, balls: { steel_3_4in: { k: 0.4 }, ping_pong: { k: 0.6667 } }, tests: [] };

function bands(h, r, d, k) {                                                        // [[from, to], …] in turns a minute
  const out = []; let open = null;
  for (let rpm = 1; rpm <= MOST; rpm += 0.05) {
    const v = { ...N, h, r, d, k, rpm }; for (const n of ['Omega', 'omega_0', 'delta', 'beta', 'A', 'C']) v[n] = L[n](v);
    const ok = L.stays(v); if (ok && open === null) open = rpm; if (!ok && open !== null) { out.push([open, rpm]); open = null; }
  }
  return open === null ? out : [...out, [open, Infinity]];
}
let rows = null, from = null;
function work(file) {                                                               // one row per saddle, or two if it matters which ball you use
  if (from === file) return rows; from = file; rows = [];
  for (const [id, a] of Object.entries(file.inserts)) {
    const name = a.name[0].toUpperCase() + a.name.slice(1), each = [[0.4, 'solid ball'], [2 / 3, 'hollow ball']].map(([k, ball]) => ({ id, k, ball, name, at: bands(a.h_mm / 1000, file.saddle.r0_mm / 1000, a.d_per_m, k) }));
    const same = JSON.stringify(each[0].at.flat().map(Math.round)) === JSON.stringify(each[1].at.flat().map(Math.round));
    rows.push(...(same ? [each[0]].map((e) => ({ ...e, k: null })) : each.map((e) => ({ ...e, name: `${name}, ${e.ball}` }))));
  }
  return rows;
}

explorable('forecast', {
  title: 'Which speeds should work',
  alt: 'For each saddle, the spin speeds where a ball should stay put. Real tests will show up as dots',
  view: { wide: 232, tall: 66, x: 46, y: -24 }, narrow: { wide: 166, tall: 214, x: 75, y: -82 },
  numbers, laws, work,
  live: { file: { url: '/wobble-lab.json', copy } },
  draw(pen, s, k) {
    const small = pen.wide < 200, step = small ? 37 : 11, file = k.live.file, all = work(file), ballK = (b) => (file.balls[b] || { k: 0.4 }).k;
    all.forEach((row, i) => {
      const y = -i * step;
      pen.text(row.name, small ? 0 : -66, y, { color: 'white', align: 'left', dy: small ? 44 : 0 });
      pen.line([[0, y], [MOST, y]], { color: 'faint' });
      for (const [a, b] of row.at) {
        pen.line([[a, y], [Math.min(b, MOST), y]], { color: 'amber', width: 3.5, dotted: true });
        pen.text(`${Math.round(a)}`, a, y, { color: 'amber', dy: 15, align: b < MOST ? 'right' : 'center', dx: b < MOST ? 2 : 0 }); if (b < MOST) pen.text(`${Math.round(b)}`, b, y, { color: 'amber', dy: 15, align: 'left', dx: -2 });
      }
      for (const t of file.tests || []) {
        if (t.insert !== row.id || (row.k !== null && Math.abs(ballK(t.ball) - row.k) > 0.1)) continue;
        t.stayed ? pen.dots([[t.rpm, y]], { size: 5 }) : pen.ring(t.rpm, y, pen.px(5), { color: 'white', fill: 'page' });   // solid if it stayed, hollow if it fell off
      }
    });
    const foot = -(all.length - 1) * step - (small ? 14 : 6.5); for (const r of [0, 50, 100, 150]) pen.text(`${r}`, r, foot, { align: r ? (r === MOST ? 'right' : 'center') : 'left' });
  },
  say: (s, k) => { const n = (k.live.file.tests || []).length; return n ? [`${n} ${n === 1 ? 'test' : 'tests'} so far`, 'A solid dot stayed. A hollow one fell off.'] : ['No tests yet, so there aren’t any dots.', 'Speeds are in turns a minute.']; },
  leaves_out: ['Friction, which should win in the end.', 'Steep slopes. These equations are for a gentle saddle.'],
  checked: ['The speeds match the ones worked out separately for Wobble Lab. They haven’t met a real ball yet.'],
});
