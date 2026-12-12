/* kit.js: the whole engine for an explorable. No libraries, nothing to install.
 *
 * You write one small file (play/saddle.js, say) that calls:
 *
 *     explorable('saddle', { view, knobs, start, step, draw, say, ... })
 *
 * and put this anywhere in a page:
 *
 *     <div data-play="saddle"></div>
 *
 * The kit does the rest: sizes the picture, builds the sliders, runs the clock, sleeps when it's off screen,
 * holds still for people who've asked for less motion, and follows the page's light or dark theme.
 * LEARN.md explains every part. You shouldn't need to edit this file. */
(() => {
  'use strict';
  if (window.explorable) return;
  const here = (document.currentScript?.src || '').replace(/kit\/kit\.js.*$/, '');   // the folder that holds kit/ and play/
  const known = {}, waiting = {}, asked = new Set();
  const atHome = window.BENCH || location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- finding and loading ----------
  window.explorable = (name, def) => { known[name] = def; def.mine = def.numbers && Object.fromEntries(Object.entries(def.numbers).map(([n, a]) => [n, a[0]])); (waiting[name] || []).splice(0).forEach((el) => mount(el, name, def)); };
  // numbers and laws are tables like { g: [9.81, 'm/s²', 'gravity'] }. plain() gives you just the first column, and keeps it current
  // when somebody changes a number on the page.
  const copies = new Map();
  window.plain = (table) => { const p = Object.fromEntries(Object.entries(table).map(([n, a]) => [n, a[0]])); copies.set(table, p); return p; };
  const again = {};
  Object.assign(window.explorable, {
    known,
    set(name, n, v) { const d = known[name]; d.numbers[n][0] = v; const p = copies.get(d.numbers); if (p) p[n] = v; (again[name] || []).forEach((f) => f()); },
    reset(name) { for (const [n, v] of Object.entries(known[name].mine || {})) window.explorable.set(name, n, v); },
  });

  function findAll() {
    for (const el of document.querySelectorAll('[data-play]')) {
      if (el.dataset.on) continue; el.dataset.on = 'yes';
      const name = el.dataset.play;
      if (known[name]) { mount(el, name, known[name]); continue; }
      (waiting[name] = waiting[name] || []).push(el);
      if (asked.has(name) || window.BENCH) continue; asked.add(name);   // BENCH: the code's already in the page
      const s = document.createElement('script'); s.type = 'module'; s.src = here + 'play/' + name + '.js'; // a module, so two explorables can both have a thing called R
      s.onerror = () => complain(el, location.protocol === 'file:' ? 'Open this with preview.bat instead.' : `There's no play/${name}.js.`); document.head.append(s);
    }
  }
  addEventListener('error', (e) => { const m = (e.filename || '').match(/play\/([\w-]+)\.js/); if (m) (waiting[m[1]] || []).forEach((el) => complain(el, `${m[1]}.js, line ${e.lineno}: ${e.message}`)); });
  function complain(el, text) { // you see what broke; visitors see one calm line
    let p = el.querySelector('.play-broken'); if (!p) { p = document.createElement('p'); p.className = 'play-broken'; el.classList.add('play'); el.prepend(p); }
    if (!atHome) for (const c of el.children) c.hidden = c !== p;
    p.textContent = atHome ? text : 'This one is broken right now. Sorry!';
  }

  // ---------- things your file can use ----------
  window.keep = (list, item, most = 1500) => { list.push(item); if (list.length > most) list.splice(0, list.length - most); };
  window.age = (when) => { // '2026-11-02' becomes 'last heard November 2'
    const d = new Date(when), days = Math.floor((Date.now() - d) / 864e5), o = { month: 'long', day: 'numeric', timeZone: 'UTC' };
    if (d.getUTCFullYear() !== new Date().getUTCFullYear()) o.year = 'numeric';
    return days < 1 ? 'heard today' : days < 2 ? 'heard yesterday' : 'last heard ' + d.toLocaleDateString('en-US', o);
  };
  window.readYaml = (text) => { // simple YAML: indented keys, numbers, words, and { these, } or [these,]. Enough for a file of dimensions.
    const value = (s) => { s = s.trim(); if (s[0] === '{' || s[0] === '[') { const parts = []; let deep = 0, bit = ''; for (const c of s.slice(1, -1)) { if ('{['.includes(c)) deep++; if ('}]'.includes(c)) deep--; if (c === ',' && !deep) { parts.push(bit); bit = ''; } else bit += c; } if (bit.trim()) parts.push(bit); return s[0] === '[' ? parts.map(value) : Object.fromEntries(parts.map((p) => { const i = p.indexOf(':'); return [p.slice(0, i).trim(), value(p.slice(i + 1))]; })); } return s !== '' && !isNaN(s) ? +s : s.replace(/^["']|["']$/g, ''); };
    const top = {}, path = [[-1, top]];
    for (const raw of text.split(/[\r\n]+/)) { const line = raw.replace(/(^|\s)#.*$/, ''); if (!line.trim()) continue; const deep = line.search(/\S/), i = line.indexOf(':'); while (path[path.length - 1][0] >= deep) path.pop(); const into = path[path.length - 1][1], key = line.slice(0, i).trim(), rest = line.slice(i + 1).trim(); if (rest) into[key] = value(rest); else path.push([deep, into[key] = {}]); }
    return top;
  };
  window.fresh = (when) => Math.max(0.45, Math.min(1, 1.1 - (Date.now() - new Date(when)) / 864e5 / 90)); // 1 today, 0.45 after two months

  // ---------- one explorable on one spot ----------
  function mount(el, name, def) {
    const k = {}, still = calm();
    const make = (tag, cls, into, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; into.append(e); return e; };
    el.classList.add('play'); const intro = [...el.children]; el.textContent = '';   // anything already inside becomes the words above the sliders
    const frame = make('div', 'play-picture', el), canvas = make('canvas', '', frame), panel = make('div', 'play-panel', el); panel.append(...intro);
    canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', def.alt || def.title || name);

    let s = {}, broken = false, seen = true, last = 0, sinceSaid = 9;
    const safely = (f) => { if (broken) return; try { return f(); } catch (e) { broken = true; const line = (e.stack || '').match(/play\/[\w-]+\.js[^:]*:(\d+)/); complain(el, `${name}.js${line ? ', line ' + line[1] : ''}: ${e.message}`); if (atHome) console.error(e); } };
    let first = true; const begin = () => { s = (def.start && def.start(k, first)) || {}; s.t = 0; first = false; if (def.step) def.step(s, k, 1e-6); }; /* one tiny step, so whatever step() works out is ready to draw */ const restart = () => safely(begin);
    const advance = (dt) => { // lots of small steps, so fast motion doesn't blow up; step() can return 'again' to start over
      if (!def.step) { s.t += dt; return; }
      const n = Math.max(1, Math.round(dt * (def.rate || 240))), h = dt / n;
      for (let i = 0; i < n; i++) def.step(s, k, h) === 'again' ? begin() : (s.t += h);
    };

    // sliders and choices
    for (const [id, q] of Object.entries(def.knobs || {})) {
      const box = make('div', 'play-knob', panel), uid = `${name}-${id}-${Math.random().toString(36).slice(2, 6)}`;
      const turn = (v) => { const old = k[id]; k[id] = v; safely(() => def.turned && def.turned(s, k, id, old)); if (def.restart) restart(); settle(); };
      if (q.pick) {
        k[id] = q.start || q.pick[0]; const g = make('div', 'play-pick', box); g.setAttribute('role', 'group'); g.setAttribute('aria-label', q.ask || id);
        const all = q.pick.map((v) => { const b = make('button', '', g, (q.call && q.call[v]) || v); b.type = 'button'; b.onclick = () => { turn(v); all.forEach((x) => x.setAttribute('aria-pressed', x === b)); }; b.setAttribute('aria-pressed', v === k[id]); return b; });
      } else {
        k[id] = el.dataset[id] ? +el.dataset[id] : q.start ?? q.from; const l = make('label', '', box, q.ask || id); l.htmlFor = uid;
        const i = make('input', '', box); Object.assign(i, { type: 'range', id: uid, min: q.from, max: q.to, step: q.by || 'any' }); i.value = k[id]; i.oninput = () => turn(+i.value);
      }
    }
    for (const [id, p] of Object.entries(def.handles || {})) k[id] = p.slice();

    const said = make('p', 'play-say', panel), small = make('p', 'play-small', panel); said.setAttribute('aria-live', 'polite');
    if (!def.say) { said.remove(); small.remove(); }
    const speak = () => safely(() => { if (!def.say) return; const a = [].concat(def.say(s, k)); if (said.textContent !== a[0]) said.textContent = a[0] || ''; if (small.textContent !== (a[1] || '')) small.textContent = a[1] || ''; small.hidden = !a[1]; });
    if (def.honest) make('p', 'play-honest', panel, def.honest);

    const pen = makePen(canvas, def, el);
    const paint = () => safely(() => { pen.clear(); def.draw(pen, s, k); for (const [id, p] of Object.entries(def.handles || {})) if (Array.isArray(p)) pen.ring(k[id][0], k[id][1], pen.px(11), { color: 'amber' }); });
    const settle = () => { // after a knob turns, or at the start
      document.dispatchEvent(new CustomEvent('play:turned', { detail: { name, k } }));
      if (still && def.step) { restart(); safely(() => { for (let t = 0, most = def.still ?? 6; t < most; t += 1 / 60) advance(1 / 60); }); }
      speak(); paint();
    };

    // real data, with the last known copy already in the file in case the network fails
    k.live = {};
    // A file can hold a `live` address of its own, like a YAML file on GitHub. Then that gets fetched too, and wins.
    const load = (url) => fetch(url).then((r) => { if (!r.ok) throw 0; return /[.]ya?ml$/.test(url) ? r.text().then(window.readYaml) : r.json(); });
    for (const [id, f] of Object.entries(def.live || {})) { k.live[id] = f.copy; load(f.url).then((j) => { k.live[id] = j; settle(); if (j.live) load(j.live).then((m) => { k.live[id] = { ...j, ...m }; settle(); }).catch(() => {}); }).catch(() => {}); }

    // things you can drag on the picture
    if (def.handles) {
      let held = null; const at = (e) => { const b = canvas.getBoundingClientRect(); return pen.toWorld(e.clientX - b.left, e.clientY - b.top); };
      const near = (e) => { const [x, y] = at(e), hit = Object.keys(def.handles).map((id) => [Math.hypot(k[id][0] - x, k[id][1] - y), id]).sort((a, b) => a[0] - b[0])[0]; return hit && hit[0] < pen.px(30) ? hit[1] : null; };
      canvas.addEventListener('pointerdown', (e) => { held = near(e); if (held) { canvas.setPointerCapture(e.pointerId); e.preventDefault(); } });
      canvas.addEventListener('touchstart', (e) => { if (near(e.touches[0])) e.preventDefault(); }, { passive: false });
      canvas.addEventListener('pointermove', (e) => { if (!held) { canvas.style.cursor = near(e) ? 'grab' : ''; return; } const g = def.snap || 0; k[held] = at(e).map((v) => (g ? Math.round(v / g) * g : v)); settle(); });
      for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => { held = null; });
    }

    (again[name] = again[name] || []).push(() => { broken = false; const p = el.querySelector('.play-broken'); if (p) { p.remove(); for (const c of el.children) c.hidden = false; } restart(); settle(); });
    const inside = document.documentElement.dataset.code;                              // where the page shows how it's made, like "/play/{}#inside"
    if (inside && !document.querySelector(`[data-inside="${name}"]`)) { const a = make('a', 'play-code', panel, 'See how it works'); a.href = inside.replace('{}', name); if (parent !== window) a.target = '_blank'; }

    restart(); settle();
    new ResizeObserver(() => { pen.fit(); paint(); }).observe(canvas);
    new MutationObserver(() => { pen.recolor(); paint(); }).observe(document.documentElement, { attributes: true });
    if (document.fonts) document.fonts.ready.then(paint);
    if (still) return;
    if (window.IntersectionObserver) new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe(canvas);
    const tick = (now) => {
      const dt = Math.min(0.04, (now - (last || now)) / 1000); last = now;
      if (seen && !broken && (def.step || def.moves)) { safely(() => advance(dt)); paint(); if ((sinceSaid += dt) > 0.25) { sinceSaid = 0; speak(); } }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ---------- the pen: draw in your own units, y points up ----------
  function makePen(canvas, def, el) {
    const g = canvas.getContext('2d'), C = {}; let W = 1, H = 1, S = 1, cx = 0, cy = 0, dark = true, ratio = 1;
    const X = (x) => W / 2 + (x - cx) * S, Y = (y) => H / 2 - (y - cy) * S;
    const ink = (c, d) => C[c || d] || c || d;
    const path = (pts, close) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); if (close) g.closePath(); };
    const pen = {
      g,                                            // the raw canvas, for when you want something the pen can't do
      px: (n) => n / S,                             // n screen pixels, in your units
      at: (x, y) => [X(x), Y(y)],                   // your units to screen pixels, for use with g
      toWorld: (px, py) => [(px - W / 2) / S + cx, (H / 2 - py) / S + cy],
      get wide() { return W / S; }, get tall() { return H / S; }, get left() { return cx - W / S / 2; }, get right() { return cx + W / S / 2; }, get top() { return cy + H / S / 2; }, get bottom() { return cy - H / S / 2; },

      // DOTS are measured.
      dots(pts, { color = 'white', size = 3.2, fade = 1 } = {}) { g.fillStyle = ink(color); pts.forEach((p, i) => { g.globalAlpha = typeof fade === 'function' ? fade(i, pts.length) : fade; g.beginPath(); g.arc(X(p[0]), Y(p[1]), size, 0, 6.2832); g.fill(); }); g.globalAlpha = 1; },
      // LINES are worked out. Dotted means it's a prediction.
      line(pts, { color = 'gray', width = 1.5, dotted = false, close = false, fill = null, fade = 1 } = {}) {
        path(pts, close); g.globalAlpha = fade; if (fill) { g.fillStyle = ink(fill); g.fill(); }
        g.strokeStyle = ink(color); g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; if (dotted) g.setLineDash([1.5, 6]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      },
      mesh(pieces, { color = 'gray', width = 1, fade = 1 } = {}) { g.beginPath(); for (const [a, b] of pieces) { g.moveTo(X(a[0]), Y(a[1])); g.lineTo(X(b[0]), Y(b[1])); } g.strokeStyle = ink(color); g.lineWidth = width; g.globalAlpha = fade; g.stroke(); g.globalAlpha = 1; },
      mix(a, b, t) { const n = (c) => [1, 3, 5].map((i) => parseInt(ink(c).slice(i, i + 2), 16)), p = n(a), q = n(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t))})`; },   // a blend: t = 0 is a, t = 1 is b
      // LIGHT is understood. Use it for the one thing that matters. The newest end is the brightest.
      light(pts, { color = 'amber', width = 2, tail = true } = {}) {
        const n = pts.length; if (n < 2) return; const pieces = Math.min(120, n - 1), per = (n - 1) / pieces;
        g.lineJoin = 'round'; if (dark) g.globalCompositeOperation = 'lighter';
        for (const pass of dark ? [0, 1] : [1]) for (let i = 0; i < pieces; i++) {
          const a = Math.floor(i * per), b = Math.min(n - 1, Math.floor((i + 1) * per)), q = tail ? Math.pow((i + 1) / pieces, 2) : 1; if (b <= a) continue;
          g.lineCap = dark ? 'butt' : 'round'; path(pts.slice(a, b + 1)); g.strokeStyle = pass && q > 0.6 && dark ? C.hot : ink(color); g.globalAlpha = pass ? (tail ? 0.06 : 0) + 0.94 * q : 0.02 + 0.1 * q; g.lineWidth = pass ? width * (0.6 + 0.7 * q) : width * 6; g.stroke();
        }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      },
      glow(x, y, size = 34, fade = 1) { const px = X(x), py = Y(y); if (dark) g.globalCompositeOperation = 'lighter'; const r = g.createRadialGradient(px, py, 0, px, py, size); r.addColorStop(0, 'rgba(248,190,110,.7)'); r.addColorStop(1, 'rgba(232,140,42,0)'); g.globalAlpha = (dark ? 1 : 0.35) * fade; g.fillStyle = r; g.beginPath(); g.arc(px, py, size, 0, 6.2832); g.fill(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; },
      spark(x, y, size = 4) { pen.glow(x, y, size * 8); g.fillStyle = C.hot; if (!dark) g.fillStyle = C.amber; g.beginPath(); g.arc(X(x), Y(y), size, 0, 6.2832); g.fill(); },
      ball(x, y, r, { fade = 1 } = {}) { const px = X(x), py = Y(y), R = r * S; g.globalAlpha = fade; pen.glow(x, y, R * 3.2 * fade + 1); g.globalAlpha = fade; const b = g.createRadialGradient(px - R * 0.3, py - R * 0.36, R * 0.06, px, py, R); b.addColorStop(0, '#FFF6E6'); b.addColorStop(0.35, '#FFC27A'); b.addColorStop(1, '#A9540F'); g.fillStyle = b; g.beginPath(); g.arc(px, py, R, 0, 6.2832); g.fill(); g.globalAlpha = 1; },
      ring(x, y, r, o = {}) { pen.line(Array.from({ length: 73 }, (_, i) => [x + r * Math.cos(i / 72 * 6.28319), y + r * Math.sin(i / 72 * 6.28319)]), o); },
      arrow(x1, y1, x2, y2, o = {}) { const a = Math.atan2(y2 - y1, x2 - x1), h = pen.px(11), tip = (q) => [x2 - h * Math.cos(a + q), y2 - h * Math.sin(a + q)]; if (Math.hypot(x2 - x1, y2 - y1) < pen.px(3)) return; pen.line([[x1, y1], [x2, y2]], { width: 2.5, color: 'amber', ...o }); pen.line([tip(0.42), [x2, y2], tip(-0.42)], { width: 2.5, color: 'amber', ...o, dotted: false }); },
      // y = f(x). style is 'line', 'dotted' or 'light'.
      curve(f, from = pen.left, to = pen.right, o = {}) { const pts = []; for (let i = 0; i <= 240; i++) { const x = from + (to - from) * i / 240, y = f(x); if (Number.isFinite(y)) pts.push([x, y]); } o.style === 'light' ? pen.light(pts, { tail: false, ...o }) : pen.line(pts, { color: 'amber', width: 2, dotted: o.style === 'dotted', ...o }); },
      // Words stay 16px on every screen, so they're readable on a phone.
      text(words, x, y, { color = 'soft', align = 'center', size = 16, dx = 0, dy = 0 } = {}) { g.font = `${size}px B612, Verdana, sans-serif`; g.fillStyle = ink(color); g.textAlign = align; g.textBaseline = 'middle'; g.fillText(words, X(x) + dx, Y(y) - dy); },
      clear() { g.setTransform(ratio, 0, 0, ratio, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); },
      fit() {
        const v = (canvas.clientWidth || 600) < 480 && def.narrow ? def.narrow : def.view || { wide: 2, tall: 1.2 };
        canvas.style.aspectRatio = `${v.wide} / ${v.tall}`; W = canvas.clientWidth || 600; H = W * v.tall / v.wide; S = W / v.wide; cx = v.x || 0; cy = v.y || 0;
        ratio = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
      },
      recolor() { const st = getComputedStyle(el); for (const n of ['amber', 'hot', 'white', 'soft', 'gray', 'faint', 'blue', 'page']) C[n] = st.getPropertyValue('--play-' + n).trim(); dark = st.getPropertyValue('--play-dark').trim() !== '0'; },
    };
    pen.recolor(); pen.fit(); return pen;
  }

  // ---------- theme: ?theme=light, Quartz's own toggle, or a message from the page around us ----------
  const root = document.documentElement, theme = (m) => { if (m === 'light' || m === 'dark') root.setAttribute('data-theme', m); };
  theme(new URLSearchParams(location.search).get('theme'));
  if (parent !== window) { try { theme(localStorage.getItem('theme')); } catch {} addEventListener('storage', (e) => e.key === 'theme' && theme(e.newValue)); }
  addEventListener('message', (e) => e.data && e.data.type === 'theme' && theme(e.data.theme));

  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', findAll) : findAll();
  window.findExplorables = findAll;
})();
