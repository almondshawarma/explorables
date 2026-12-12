// Checks the physics in play/ against an independent calculation, and writes EQUATIONS.md. Run it with check.bat.
// Each check works the answer out a different way from the explorable, so one mistake shouldn't fool both.
import fs from 'node:fs';
import { fromCode, tex, texSymbol } from '../kit/math.js';

const root = new URL('..', import.meta.url), defs = {};
globalThis.plain = (t) => Object.fromEntries(Object.entries(t).map(([n, a]) => [n, a[0]]));
globalThis.explorable = (name, def) => { defs[name] = def; };
globalThis.keep = (l, x, most) => { l.push(x); if (l.length > most) l.shift(); };
globalThis.age = () => '';
globalThis.fresh = () => 1;
for (const f of fs.readdirSync(new URL('play/', root)).filter((f) => f.endsWith('.js') && f[0] !== '_')) await import(new URL('play/' + f, root));

let bad = 0;
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const check = (what, ok, detail = '') => { if (!ok) bad++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${what}${detail ? '  (' + detail + ')' : ''}`); };
const rk4 = (f, u, h) => {
  const go = (a, m) => u.map((v, i) => v + m * a[i]), a = f(u), b = f(go(a, h / 2)), c = f(go(b, h / 2)), d = f(go(c, h));
  return u.map((v, i) => v + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
};
const N = (d) => plain(d.numbers), L = (d) => plain(d.laws);

// ---------- laplace: do the integral the long way ----------
{
  const l = L(defs.laplace), n = N(defs.laplace); let worst = 0;
  for (const a of [-1, -0.3, 0.2]) for (const x of [0.6, 1.1]) for (const y of [-3, 0, 2.2]) {
    let re = 0, im = 0; const h = 0.002; for (let t = h / 2; t < 60; t += h) { const u = l.u({ ...n, a, t }) * Math.exp(-x * t) * h; re += u * Math.cos(y * t); im -= u * Math.sin(y * t); }
    worst = Math.max(worst, Math.abs(Math.hypot(re, im) / l.H({ p: l.p({ ...n, a, x, y }), q: l.q({ ...n, a, x, y }) }) - 1));
  }
  check('laplace: the surface matches the integral', worst < 1e-4, worst.toExponential(1));
}

// ---------- saddle: watch from the room instead of from the saddle ----------
{
  const d = defs.saddle, n = N(d), l = L(d);
  for (const [rpm, shape] of [[50, 'plain'], [45, 'plain'], [37, 'hump'], [60, 'hump']]) {
    const k = { rpm, shape }, s = d.start(k), w = rpm * Math.PI / 30, curve = shape === 'hump' ? n.d : 0;
    let u = [0.026 * (shape === 'hump' ? 0.25 : 1), 0.011 * (shape === 'hump' ? 0.25 : 1), 0, 0, 0], worst = 0;   // in the room: position, velocity, and the saddle's angle
    const room = ([x, y, vx, vy, q]) => {                                           // gravity down the slope, plus the push a turning surface gives a rolling ball
      const c = Math.cos(q), z = Math.sin(q), sx = x * c + y * z, sy = -x * z + y * c, m = 1 + n.k;
      const gx = -n.g * 2 * sx * (n.h / n.r ** 2 + curve), gy = -n.g * 2 * sy * (-n.h / n.r ** 2 + curve);
      return [vx, vy, (gx * c - gy * z) / m - n.k / m * w * vy, (gx * z + gy * c) / m + n.k / m * w * vx, w];
    };
    let steps = 0;
    for (; steps < 1.5 * 2400 && !s.off; steps++) { d.step(s, k, 1 / 2400); u = rk4(room, u, 1 / 2400); if (!s.off) worst = Math.max(worst, Math.hypot(s.at[0] - u[0], s.at[1] - u[1])); }
    check(`saddle: ${shape} at ${rpm} turns a minute matches the view from the room`, steps > 1000 && worst < 1e-6, `${(worst * 1e6).toFixed(4)} micrometers apart after ${(steps / 2400).toFixed(1)} s`);
  }
  const edges = (shape) => {
    const out = []; let was = null;
    for (let rpm = 10; rpm < 160; rpm += 0.005) { const v = { ...n, rpm, shape }; for (const x of ['Omega', 'omega_0', 'delta', 'beta', 'A', 'C', 'stays']) v[x] = l[x](v); if (was !== null && v.stays !== was) out.push(rpm); was = v.stays; }
    return out;
  };
  const same = (a, b) => a.length === b.length && a.every((x, i) => near(x, b[i], 0.02)), a = edges('plain'), c = edges('hump');
  check('saddle: the plain one stays above 42.30, as in Wobble Lab', same(a, [42.30]), a.map((x) => x.toFixed(2)).join(', '));
  check('saddle: the hump stays from 35.39 to 39.79, as in Wobble Lab', same(c, [35.39, 39.79, 131.17]), c.map((x) => x.toFixed(2)).join(', '));
  const f = defs.forecast.work({ saddle: { r0_mm: 100 }, inserts: { A: { name: 'a', h_mm: 10, d_per_m: 0 }, B: { name: 'b', h_mm: 14, d_per_m: 0 }, C: { name: 'c', h_mm: 10, d_per_m: -0.3 } } }).map((row) => row.at.flat().filter(isFinite));
  check('forecast: agrees with the saddle, and with Wobble Lab’s 42.3 and 50.0', near(f[0][0], a[0], 0.1) && near(f[1][0], 50.0, 0.1) && f[2].every((x, i) => near(x, c[i], 0.1)), f.map((x) => x.map((y) => y.toFixed(1)).join(' ')).join(' | '));
}

// ---------- trap: solve the equations step by step instead of using the exact answer ----------
{
  const d = defs.trap, l = L(d);
  for (const field of [0.9, 1.2, 2.2, 3]) {
    const b = l.b({ field }), exact = d.start({ field }, true).u, h = 1e-4, [x0, y0] = exact(0), [xa, ya] = exact(h), [xb, yb] = exact(-h);
    let u = [x0, y0, (xa - xb) / 2 / h, (ya - yb) / 2 / h], worst = 0;
    const f = ([x, y, v_x, v_y]) => [v_x, v_y, l.a_x({ x, v_y, b }), l.a_y({ y, v_x, b })];
    for (let i = 1; i <= 20000; i++) { u = rk4(f, u, 0.001); const [x, y] = exact(i * 0.001); worst = Math.max(worst, Math.hypot(x - u[0], y - u[1]) / Math.max(1, Math.hypot(x, y))); }
    check(`trap: at ${field} times the weakest field, the exact answer solves the equations`, worst < 1e-5, worst.toExponential(1));
  }
  check('trap: the weakest field is the textbook one', near(l.b({ field: 1 }) ** 2, 2, 1e-12), 'b² = 2');
}

// ---------- pass: put the satellite and the listener in 3D and measure how the distance changes ----------
{
  const d = defs.pass, n = N(d), l = L(d);
  for (const up of [10, 30, 62, 88]) {
    const v = { ...n, up }; for (const x of ['omega', 'theta', 'psi', 'tau']) v[x] = l[x](v);
    const me = [n.R * Math.cos(v.psi), 0, n.R * Math.sin(v.psi)];
    const sat = (t) => [(n.R + n.H) * Math.cos(v.omega * t), (n.R + n.H) * Math.sin(v.omega * t), 0], gap = (t) => sat(t).map((x, i) => x - me[i]), far = (t) => Math.hypot(...gap(t));
    let worst = 0;
    for (let i = -20; i <= 20; i++) { const t = v.tau * i / 20, shift = -n.f / n.c * (far(t + 0.01) - far(t - 0.01)) / 0.02, w = { ...v, t }; w.D = l.D(w); worst = Math.max(worst, Math.abs(l.Delta_f(w) - shift)); }
    check(`pass: ${up}° matches the 3D version`, worst < 0.01, `${worst.toExponential(1)} Hz apart`);
    const height = (t) => Math.asin(gap(t).reduce((a, x, i) => a + x * me[i], 0) / far(t) / n.R) * 180 / Math.PI;   // how far above the horizon, in degrees
    check(`pass: ${up}° gets that high, and ends at the horizon`, near(height(0), up, 1e-6) && near(height(v.tau), 0, 1e-6));
  }
}

// ---------- poles: does the voltage obey Laplace's equation? ----------
{
  const l = L(defs.poles), h = 1e-3; let worst = 0, back = 0;
  for (let n = 2; n <= 6; n++) for (let i = 0; i < 40; i++) {
    const x = 0.8 * Math.sin(i * 12.9), y = 0.55 * Math.sin(i * 7.3), V = (x, y) => l.V({ r: Math.hypot(x, y), n, theta: Math.atan2(y, x) });
    worst = Math.max(worst, Math.abs(V(x + h, y) + V(x - h, y) + V(x, y + h) + V(x, y - h) - 4 * V(x, y)) / h ** 2);
    const theta = 0.4 / n * Math.sin(i), volts = 0.05 + 0.02 * i;
    back = Math.max(back, Math.abs(l.V({ r: l.r({ V: volts, n, theta }), n, theta }) - volts));
  }
  check('poles: the voltage obeys Laplace’s equation', worst < 1e-3, worst.toExponential(1));
  check('poles: each line really is one voltage', back < 1e-12);
}

// ---------- gate: follow every ion one small step at a time ----------
{
  const d = defs.gate, n = N(d), wrong = [], dt = 0.0005;
  for (let j = 0; j <= 100; j++) {
    const shuts = 0.4 + 0.02 * j; let kept = 0;
    for (let i = 0; i < 9; i++) {
      let x = -0.42 + 0.026 * i, v = 1, inside = false;
      for (let t = 0; t < 6; t += dt) {
        const was = x; x += v * dt; if (x >= n.W) v = -1;
        if (t < shuts) { if (was < n.G && x >= n.G) inside = true; if (was >= n.G && x < n.G) inside = false; }
        else { if (!inside && was < n.G && x >= n.G) v = -1; if (inside && v < 0 && x <= n.G) v = 1; }
      }
      if (inside) kept++;
    }
    const said = d.say({}, { shuts }), count = /all nine/.test(said) ? 9 : +(said.match(/Caught (\d)/) || [0, 0])[1];
    if (count !== kept) wrong.push(`${shuts.toFixed(2)}: says ${count}, really ${kept}`);
  }
  check('gate: the count is right for every gate time', wrong.length === 0, wrong.join('; ') || 'all 101 of them');
}

// ---------- every law can be turned into math ----------
let md = '# The equations\n\nPulled out of the code by `scripts/check.mjs`, so don’t edit this. Paste any of it into Obsidian, LaTeX, or Manim.\n';
for (const [name, d] of Object.entries(defs)) {
  if (!d.laws) continue;
  md += `\n## ${d.title}\n\n[\`play/${name}.js\`](play/${name}.js)\n\n`; let read = 0;
  for (const [n, [f, unit, means]] of Object.entries(d.laws)) {
    const c = fromCode(f); if (!c) { check(`${name}: can't read ${n} as an equation`, false); continue; }
    read++; md += `${(means || n).replace(/^./, (x) => x.toUpperCase())}${unit ? ` (${unit})` : ''}:\n\n$$${texSymbol(n)} = ${tex(c.tree)}$$\n\n`;
  }
  check(`${name}: its equations can be read`, read > 0, `${read} of them`);
  if (d.numbers) { md += '| Number | Value | What it is |\n|---|---|---|\n'; for (const [n, [v, unit, means]] of Object.entries(d.numbers)) md += `| $${texSymbol(n)}$ | ${v} ${unit || ''} | ${means || ''} |\n`; }
}
fs.writeFileSync(new URL('EQUATIONS.md', root), md);
console.log(bad ? `\n${bad} didn't match.` : '\nAll of it matches. The equations are in EQUATIONS.md.');
process.exit(bad ? 1 : 0);
