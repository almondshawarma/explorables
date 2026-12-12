/* math.js: reads a line of code and writes it as an equation.
 *
 *     fromCode(({ g, h, r }) => Math.sqrt(2 * g * h) / r)     gives you the pieces
 *     mathml(...)  for a web page,   tex(...)  for Obsidian, LaTeX or Manim
 *
 * It asks the function for its own source, so the equation on the page is the one that's running. They can't drift apart.
 * It knows + - * / **, Math.sqrt and friends, comparisons, &&, and "test ? a : b". Anything else comes back as null. */

// ---------- reading: code in, tree out ----------
export function fromCode(f) {
  const src = f.toString().replace(/\/\*[^]*?\*\/|\/\/.*$/gm, ''), m = src.match(/^\s*(?:\(\s*\{?([^)}]*)\}?\s*\)|([\w$]+))\s*=>\s*([^]+)$/);
  if (!m || /^\s*\{/.test(m[3])) return null;
  try { return { needs: (m[1] ?? m[2]).split(',').map((s) => s.trim()).filter(Boolean), tree: parse(m[3]) }; } catch { return null; }
}

const RANK = { '||': 1, '&&': 2, '===': 3, '!==': 3, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6, '**': 8 };
function parse(src) {
  const toks = src.match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|[A-Za-z_$][\w$]*|'[^']*'|\*\*|===|!==|<=|>=|&&|\|\||[-+*/()<>?:,.]|\S/g) || []; let i = 0;
  const eat = (t) => { if (toks[i] !== t) throw new Error(`expected ${t}`); i++; };
  function atom() {
    const t = toks[i++];
    if (t === undefined) throw new Error('ended early');
    if (t === '(') { const e = expr(0); eat(')'); return e; }
    if (t === '-') return { is: 'minus', of: expr(6.5) };                           // -x ** 2 is -(x ** 2), as on paper
    if (/^[\d.]/.test(t)) return { is: 'number', v: t };
    if (t[0] === "'") return { is: 'word', v: t.slice(1, -1) };
    if (!/^[A-Za-z_$]/.test(t)) throw new Error(`can't read ${t}`);
    let name = t; while (toks[i] === '.') { i++; name = toks[i++]; }                  // Math.sqrt is just sqrt, N.g is just g
    if (toks[i] !== '(') return { is: 'name', v: name };
    i++; const args = []; while (toks[i] !== ')') { args.push(expr(0)); if (toks[i] === ',') i++; else break; } eat(')');
    return { is: 'call', f: name, args };
  }
  function expr(min) {
    let a = atom();
    for (;;) {
      const op = toks[i];
      if (op === '?' && min === 0) { i++; const yes = expr(0); eat(':'); a = { is: 'if', test: a, yes, no: expr(0) }; continue; }
      const rank = RANK[op]; if (!rank || rank <= min) return a;
      i++; a = { is: 'op', op, a, b: expr(op === '**' ? rank - 0.5 : rank) };
    }
  }
  const e = expr(0); if (i < toks.length) throw new Error('something left over'); return e;
}

// ---------- names ----------
const GREEK = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', theta: 'θ', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', psi: 'ψ', omega: 'ω', Delta: 'Δ', Omega: 'Ω', Phi: 'Φ', Psi: 'Ψ', PI: 'π', pi: 'π', plus: '+', minus: '−', zero: '0' };
const split = (name) => { const j = name.indexOf('_'); return j < 1 ? [name] : [name.slice(0, j), name.slice(j + 1)]; };

// ---------- writing: the same walk, in two alphabets ----------
function write(n, W) {
  const rank = (e) => (e.is === 'op' ? (e.op === '/' ? 7 : RANK[e.op]) : e.is === 'minus' ? 6 : e.is === 'if' ? 0 : 9);
  const go = (e) => write(e, W), wrap = (e, need) => (rank(e) < need ? W.paren(go(e)) : go(e));
  const starts = (e) => (e.is === 'op' && e.op !== '/' ? starts(e.a) : e.is);          // does it begin with a digit?
  switch (n.is) {
    case 'number': return W.number(n.v);
    case 'word': return W.word(n.v);
    case 'name': return W.name(...split(n.v));
    case 'minus': return W.row(W.op('−'), wrap(n.of, 6));
    case 'if': return W.cases(go(n.yes), go(n.test), go(n.no));
    case 'call': {
      const [a] = n.args, F = { sin: 'sin', cos: 'cos', tan: 'tan', acos: 'arccos', asin: 'arcsin', atan: 'arctan', log: 'ln', min: 'min', max: 'max' };
      if (n.f === 'sqrt') return W.sqrt(go(a));
      if (n.f === 'abs') return W.bars(go(a));
      if (n.f === 'exp') return W.sup(W.name('e'), go(a));
      if (n.f === 'hypot') return W.sqrt(W.join(n.args.map((x) => W.sup(wrap(x, 8.5), W.number('2'))), '+'));
      if (n.f === 'pow') return W.sup(wrap(a, 8.5), go(n.args[1]));
      return W.call(F[n.f] || n.f, W.join(n.args.map(go), ','));
    }
    default: {
      const { op, a, b } = n;
      if (op === '/') return W.frac(go(a), go(b));
      if (op === '**') return W.sup(rank(a) < 8.5 ? W.paren(go(a)) : go(a), go(b));
      if (op === '*') return W.row(wrap(a, 6), starts(b) === 'number' ? W.op('×') : W.times(), b.is === 'minus' ? W.paren(go(b)) : wrap(b, 6.5));
      const sign = { '-': '−', '<=': '≤', '>=': '≥', '===': '=', '!==': '≠', '&&': 'and', '||': 'or' }[op] || op, r = RANK[op];
      return W.row(wrap(a, r), /^[a-z]/.test(sign) ? W.word(` ${sign} `) : W.op(sign), starts(b) === 'minus' ? W.paren(go(b)) : wrap(b, op === '-' ? r + 0.5 : r));
    }
  }
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ML = {
  number: (v) => `<mn>${esc(v)}</mn>`, word: (v) => `<mtext>${esc(v).replace(/^ | $/g, '&#160;')}</mtext>`, op: (o) => `<mo>${esc(o)}</mo>`, times: () => '<mo>&#8290;</mo>',
  name: (a, sub) => { const one = (s) => { const g = GREEK[s] || s; return /^[+−]$/.test(g) ? `<mo>${g}</mo>` : `<mi>${esc(g)}</mi>`; }; return sub === undefined ? one(a) : a === 'Delta' ? `<mrow><mi>Δ</mi>${one(sub)}</mrow>` : `<msub>${one(a)}${/^\d+$/.test(sub) ? `<mn>${sub}</mn>` : one(sub)}</msub>`; },
  row: (...x) => `<mrow>${x.join('')}</mrow>`, paren: (x) => `<mrow><mo>(</mo>${x}<mo>)</mo></mrow>`, bars: (x) => `<mrow><mo>|</mo>${x}<mo>|</mo></mrow>`,
  frac: (a, b) => `<mfrac>${a}${b}</mfrac>`, sup: (a, b) => `<msup>${a}${b}</msup>`, sqrt: (a) => `<msqrt>${a}</msqrt>`,
  call: (f, x) => `<mrow><mi>${esc(f)}</mi><mo>&#8289;</mo><mrow><mo>(</mo>${x}<mo>)</mo></mrow></mrow>`, join: (xs, o) => `<mrow>${xs.join(`<mo>${o}</mo>`)}</mrow>`,
  cases: (yes, test, no) => `<mrow><mo>{</mo><mtable columnalign="left"><mtr><mtd>${yes}</mtd><mtd><mtext>if&#160;</mtext>${test}</mtd></mtr><mtr><mtd>${no}</mtd><mtd><mtext>otherwise</mtext></mtd></mtr></mtable></mrow>`,
};
const LETTER = Object.fromEntries(Object.entries(GREEK).map(([k]) => [k, k === 'PI' ? '\\pi ' : k === 'plus' ? '+' : k === 'minus' ? '-' : k === 'zero' ? '0' : `\\${k} `]));
const TX = {
  number: (v) => v, word: (v) => `\\text{${v}}`, op: (o) => ({ '−': '-', '×': '\\times ', '≤': '\\le ', '≥': '\\ge ', '≠': '\\ne ' }[o] || o), times: () => '\\,',
  name: (a, sub) => { const one = (s) => (LETTER[s] || (s.length > 1 ? `\\mathrm{${s}}` : s)).trim(); return sub === undefined ? LETTER[a] || one(a) : a === 'Delta' ? `\Delta ${one(sub)}` : `${one(a)}_{${one(sub)}}`; },
  row: (...x) => x.join(''), paren: (x) => `\\left(${x}\\right)`, bars: (x) => `\\left|${x}\\right|`, frac: (a, b) => `\\frac{${a}}{${b}}`, sup: (a, b) => `${/\^/.test(a) ? `{${a}}` : a}^{${b}}`, sqrt: (a) => `\\sqrt{${a}}`,
  call: (f, x) => `${/^(sin|cos|tan|arccos|arcsin|arctan|ln|min|max)$/.test(f) ? '\\' + f : f}\\left(${x}\\right)`, join: (xs, o) => xs.join(o),
  cases: (yes, test, no) => `\\begin{cases}${yes} & \\text{if } ${test}\\\\ ${no} & \\text{otherwise}\\end{cases}`,
};
export const mathml = (tree) => write(tree, ML);
export const tex = (tree) => write(tree, TX).replace(/\s+/g, ' ').trim();
export const symbol = (name) => ML.name(...split(name));
export const texSymbol = (name) => TX.name(...split(name)).trim();

// ---------- working out what can be worked out: numbers and sliders first, then each law whose ingredients are ready ----------
export function solve(laws, known) {
  const v = { ...known }, got = {};
  for (const [name, [f]] of Object.entries(laws || {})) { const c = fromCode(f); if (c && c.needs.every((n) => n in v)) { const x = f(v); v[name] = x; got[name] = x; } }
  return got;
}
