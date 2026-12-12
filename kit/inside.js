/* inside.js: opens up an explorable so people can see how it works, and change it.
 *
 *     <div data-inside="saddle"></div>
 *
 * It reads the same file that's running and shows the equations, the numbers, what's left out, and the code, which you can
 * edit right there. Edits run in a sealed box in your own browser, so they can't touch anything else. */
import { fromCode, mathml, tex, symbol, texSymbol, solve } from './math.js';

const kit = new URL('.', import.meta.url).href;
const make = (tag, into, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; into.append(e); return e; };
const math = (into, inner, cls) => { const s = make('span', into, '', cls || 'in-math'); s.innerHTML = `<math displaystyle="true">${inner}</math>`; return s; };   // only ever our own markup: math.js escapes names
const tidy = (v) => (typeof v === 'boolean' ? (v ? 'yes' : 'no') : typeof v !== 'number' ? String(v) : !Number.isFinite(v) ? 'doesn’t exist' : v === 0 ? '0' : Math.abs(v) >= 1e5 || Math.abs(v) < 1e-3 ? v.toPrecision(3) : String(+v.toPrecision(4)));

export async function open(box) {
  const name = box.dataset.inside; if (box.dataset.on || !/^[\w-]+$/.test(name)) return; box.dataset.on = 'yes'; box.classList.add('inside');
  const at = new URL(`../play/${name}.js`, kit).href, code = await fetch(at, { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`There's no play/${name}.js.`)))).catch((e) => { make('p', box, e.message); });
  if (code === undefined) return;
  let def; for (let i = 0; i < 60 && !def; i++) { def = window.explorable?.known?.[name]; if (!def) await new Promise((r) => setTimeout(r, 100)); }
  if (def) { about(box, name, def, !Object.values(def.laws || {}).some((l) => l[3]) ? {} : await fetch(new URL('../notes.json', kit)).then((r) => (r.ok ? r.json() : {})).catch(() => ({}))); }
  editor(box, name, code);
}

// 'Penning Trap Motion#E-field' becomes a link to that part of the note. Visitors only get one if the note's published.
// On your own computer you also get one that opens the note in Obsidian.
function noteLink(into, note, notes) {
  const [title, heading] = note.split('#').map((s) => s.trim()), open = notes[title], line = make('span', into, '', 'in-from');
  if (open) { const id = open.headings[heading], a = make('a', line, `In my notes: ${heading || title}`); a.href = open.url + (id ? '#' + id : ''); }
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { if (open) line.append(' '); const a = make('a', line, open ? 'Open in Obsidian' : 'Open in Obsidian (not published, so only you see this)'); a.href = `obsidian://open?vault=Helios&file=${encodeURIComponent(note)}`; }
  if (!line.childNodes.length) line.remove();
}

// ---------- the equations, the numbers, what's left out ----------
function about(box, name, def, notes) {
  const knobs = () => def.turnedTo || Object.fromEntries(Object.entries(def.knobs || {}).map(([id, q]) => [id, q.start ?? q.from ?? q.pick?.[0]]));
  const values = () => Object.fromEntries(Object.entries(def.numbers || {}).map(([n, [v]]) => [n, v]));
  const refresh = [];

  if (def.laws) {
    const part = make('section', box); make('h2', part, 'The equations'); make('p', part, 'These are read out of the code that’s running, so they’re always what the picture is doing.', 'in-note');
    const list = make('dl', part, '', 'in-laws'), copied = [];
    for (const [n, [f, unit, means, note]] of Object.entries(def.laws)) {
      const c = fromCode(f), row = make('div', list), dt = make('dt', row), dd = make('dd', row);
      if (c) { math(dt, `${symbol(n)}<mo>=</mo>${mathml(c.tree)}`); copied.push(`${texSymbol(n)} = ${tex(c.tree)}`); } else make('code', dt, `${n} = ${f}`);
      make('span', dd, means || ''); const now = make('span', dd, '', 'in-now'); if (note) noteLink(dd, note, notes);
      refresh.push((got) => { now.textContent = n in got ? (typeof got[n] === 'number' && !Number.isFinite(got[n]) ? 'no answer here' : `${tidy(got[n])}${unit ? ' ' + unit : ''}`) : ''; });
    }
    const b = make('button', part, 'Copy as LaTeX', 'in-button'); b.type = 'button';
    b.onclick = async () => { try { await navigator.clipboard.writeText(copied.map((l) => `$$${l}$$`).join('\n\n')); b.textContent = 'Copied'; } catch { b.textContent = 'Your browser wouldn’t let me copy'; } setTimeout(() => { b.textContent = 'Copy as LaTeX'; }, 2000); };
  }

  const dials = Object.entries(def.numbers || {}), turns = Object.entries(def.knobs || {});
  if (dials.length) {
    const part = make('section', box); make('h2', part, 'The numbers'); make('p', part, 'Change one and watch the picture.', 'in-note');
    const list = make('div', part, '', 'in-numbers');
    for (const [n, [v, unit, means]] of dials) {
      const row = make('label', list); math(row, symbol(n)); make('span', row, means || n, 'in-means'); const i = make('input', row); Object.assign(i, { type: 'number', step: 'any', value: v }); make('span', row, unit || '', 'in-unit');
      i.oninput = () => { if (i.value === '' || !Number.isFinite(+i.value)) return; window.explorable.set(name, n, +i.value); show(); };
      refresh.push(() => { if (document.activeElement !== i) i.value = def.numbers[n][0]; });
    }
    for (const [id, q] of turns) { const row = make('div', list, '', 'in-turn'); math(row, symbol(id)); make('span', row, (q.ask || id) + ' (the ' + (q.pick ? 'buttons' : 'slider') + ')', 'in-means'); const now = make('span', row, '', 'in-now'); refresh.push(() => { const x = knobs()[id]; now.textContent = q.call?.[x] || tidy(x); }); }
    const b = make('button', part, 'Put them back', 'in-button'); b.type = 'button'; b.onclick = () => { window.explorable.reset(name); show(); };
  }
  for (const [title, key] of [['What it leaves out', 'leaves_out'], ['How it’s checked', 'checked']]) if (def[key]) { const part = make('section', box); make('h2', part, title); const ul = make('ul', part); for (const t of [].concat(def[key])) make('li', ul, t); }
  if (def.live) { const part = make('section', box); make('h2', part, 'The data'); const ul = make('ul', part); for (const f of Object.values(def.live)) { const a = make('a', make('li', ul), f.url.split('/').pop()); a.href = f.url; } }

  const show = () => { let got = {}; try { got = solve(def.laws, { ...values(), ...knobs() }); } catch {} refresh.forEach((f) => f(got)); };
  document.addEventListener('play:turned', (e) => { if (e.detail.name === name) { def.turnedTo = { ...e.detail.k }; show(); } }); show();
}

// ---------- the code, which you can change ----------
const page = async (code, name, whole) => {
  const root = document.documentElement, get = (f) => fetch(kit + f).then((r) => r.text()), safe = (s) => s.replace(/<\/script/gi, '<\\/script');
  const look = `body{margin:0;background:var(--near-black);color:var(--cream);font:360 18px/1.6 'Source Serif 4',Georgia,serif}[data-theme=light] body{background:var(--ground-white);color:var(--ink-black)}.oops{padding:16px;color:#E88C2A;font-size:16px}${whole ? 'body{padding:24px max(5vw,20px)}main{max-width:1000px;margin:auto}' : ''}`;
  const head = `<!doctype html><html lang="en"${root.dataset.theme === 'light' ? ' data-theme="light"' : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${name}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,200..700;1,8..60,200..700&family=B612&display=swap">
${whole ? `<style>${await get('tokens.css')}\n${await get('kit.css')}</style>` : `<link rel="stylesheet" href="${kit}tokens.css"><link rel="stylesheet" href="${kit}kit.css">`}<style>${look}</style></head>
<body><main><div data-play="${name}" class="play-big"></div></main>
`;
  const before = `${head}<script>window.BENCH = true; addEventListener('error', (e) => { let p = document.querySelector('.oops'); if (!p) { p = document.createElement('p'); p.className = 'oops'; document.body.prepend(p); } const n = e.lineno - LINES; p.textContent = (n > 0 ? 'Line ' + n + ': ' : '') + e.message; });</script>
${whole ? `<script>\n${safe(await get('kit.js'))}\n</script>` : `<script src="${kit}kit.js"></script>`}
<!-- Everything below is yours to change. Save the file, then refresh. -->
<script type="module">
`;
  return before.replace('LINES', before.split('\n').length - 1) + safe(code) + '\n</script></body></html>';
};

function editor(box, name, code) {
  const part = make('section', box); part.id = 'code'; make('h2', part, 'The code');
  make('p', part, 'Change anything and the picture follows. Only you can see it, so there’s no way to break it for anyone else.', 'in-note');
  const label = make('label', part, 'The code', 'in-hidden'), area = make('textarea', part, '', 'in-code'); area.id = `code-${name}`; label.htmlFor = area.id; Object.assign(area, { value: code, spellcheck: false, wrap: 'off' }); area.setAttribute('autocapitalize', 'off'); area.rows = Math.min(30, code.split('\n').length + 1);
  const bar = make('p', part, '', 'in-bar'), again = make('button', bar, 'Start over', 'in-button'), save = make('button', bar, 'Take it home', 'in-button'); again.type = save.type = 'button'; again.disabled = true;
  make('p', part, '“Take it home” saves one file that has the picture and the code. Double-click it and it runs' + (explorable.known[name] && explorable.known[name].live ? ', as long as you’re online for the data.' : ', even without the internet.'), 'in-note');
  const repo = document.documentElement.dataset.repo; if (repo) { const a = make('a', bar, 'See it on GitHub'); a.href = repo + `/blob/main/play/${name}.js`; }

  const spot = [...document.querySelectorAll(`[data-play="${name}"]`)][0]; let frame, wait;
  const run = async () => {
    const mine = (area.value.match(/explorable\(\s*['"]([\w-]+)['"]/) || [])[1] || name, doc = await page(area.value, mine);
    if (!frame) { frame = document.createElement('iframe'); frame.className = 'in-frame'; frame.title = 'Your version'; frame.setAttribute('sandbox', 'allow-scripts'); frame.style.height = Math.max(380, spot.offsetHeight + 20) + 'px'; spot.after(frame); spot.style.display = 'none'; }
    frame.srcdoc = doc; again.disabled = false;
  };
  area.oninput = () => { clearTimeout(wait); wait = setTimeout(run, 700); };
  area.onkeydown = (e) => { if (e.key === 'Tab' && !e.shiftKey && area.selectionStart !== undefined && !area.dataset.left) { e.preventDefault(); area.setRangeText('  ', area.selectionStart, area.selectionEnd, 'end'); area.oninput(); } if (e.key === 'Escape') { area.dataset.left = 'yes'; again.disabled ? save.focus() : again.focus(); } };   // Escape gets keyboard users out
  area.onfocus = () => { delete area.dataset.left; };
  again.onclick = () => { clearTimeout(wait); area.value = code; frame?.remove(); frame = null; spot.style.display = ''; again.disabled = true; window.findExplorables?.(); };
  const online = (html) => (explorable.known[name]?.live ? html.replace('<head>', `<head><base href="${location.origin}/">`) : html);   // so a saved one can still find its data
  save.onclick = async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([online(await page(area.value, (area.value.match(/explorable\(\s*['"]([\w-]+)['"]/) || [])[1] || name, true))], { type: 'text/html' })); a.download = `${name}.html`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); };
}

const all = () => document.querySelectorAll('[data-inside]').forEach(open);
document.readyState === 'loading' ? addEventListener('DOMContentLoaded', all) : all();
