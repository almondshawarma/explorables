# Making an explorable

An explorable is one small file in `play/`. You write the physics and say what to draw. The kit does the sliders, the
clock, the phone layout, the colors, and everything else.

## The five-minute version

1. Double-click `new.bat` and type a name, like pendulum. It makes `play/pendulum.js`, which already works.
2. Double-click `preview.bat`. It opens in your browser and reloads every time you save.
3. Change things until it's yours.
4. When it's good, deploy the site (`deploy-site.bat`). It shows up on amansharmanuclear.com/play by itself.

Put `draft: true,` anywhere in the file to keep it off the site.

## What's in the file

    explorable('pendulum', {
      title: 'How far does it swing?',
      alt: 'A weight swinging back and forth',           // for someone who can't see the picture
      view: { wide: 10, tall: 5 },                       // how much world to show, in your own units

      knobs: { far: { ask: 'How far does it swing?', from: 0, to: 4, start: 2, by: 0.1 } },

      start: (k) => ({ x: k.far, v: 0 }),
      step(s, k, dt) { s.v += -9 * s.x * dt;  s.x += s.v * dt; },
      draw(pen, s, k) { pen.spark(s.x, 0); },
      say: (s, k) => k.far > 3 ? 'That’s a big one.' : 'Swinging.',
    });

| Part | What it's for |
|---|---|
| `knobs` | Each one is a slider. `k.far` is wherever that slider is right now. Ask a question a stranger would understand. |
| `start` | What's true at the beginning. Returns `s`, the state. |
| `step` | A tiny bit of time goes by. `dt` is in seconds, about 1/240. Return `'again'` to start over. |
| `draw` | The picture. Runs about 60 times a second. |
| `say` | One plain sentence under the picture. Return two, `['big', 'small']`, for a second line. |

Only `view` and `draw` are required. A picture that doesn't move doesn't need `start` or `step`.

Less common:

| Part | What it's for |
|---|---|
| `restart: true` | Start over whenever a slider moves |
| `turned(s, k, name, old)` | Runs when a slider moves, if you want to do something gentler |
| `moves: true` | It animates using only the clock, `s.t`, so there's no `step` |
| `handles: { a: [1, 0] }` | Points people can drag. `k.a` is where it is. Add `snap: 0.5` to make them click into place |
| `narrow` | A different `view` for phones |
| `still: 10` | For people who've asked for less motion: run this many seconds, then hold still |
| `live` | Real data from the internet. `play/car.js` shows how |
| `honest` | A line saying what the picture leaves out |
| `numbers`, `laws`, `leaves_out`, `checked` | The "how it works" part of the page. See the next section |

## Showing your work

Every explorable gets a page at `/play/its-name` with its code, which people can change right there. If you also keep
your equations in two tables, the page shows those too, as real math:

    const numbers = {                                   // [value, unit, what it is]. People can change these
      g: [9.81, 'm/s²', 'gravity'],
      l: [0.5, 'm', 'how long the string is'],
    };
    const laws = {                                      // [equation, unit, what it is, the note it's from]
      omega: [({ g, l }) => Math.sqrt(g / l), 'rad/s', 'how fast it swings', 'Pendulums#Small angles'],
    };
    const N = plain(numbers), L = plain(laws);          // now N.g is 9.81, and L.omega(N) is the answer

    explorable('pendulum', { numbers, laws,
      step(s, k, dt) { const w = L.omega(N); … },       // use the table here, and the page can't disagree with the picture
      leaves_out: ['Air.'],
      checked: ['The timing matches a real one I swung in my room.'],
    });

- Spell Greek letters out: `omega`, `theta`, `Delta_f`. An underscore makes a subscript, so `a_x` becomes aₓ.
- The last part is optional: a note in Obsidian, then `#` and a heading. It becomes a link. Visitors see it if the note's published,
  and on your own computer it can also open the note in Obsidian.
- One line per law, with one answer. `a ? b : c` turns into a case, and `Math.sqrt`, `sin` and the rest turn into math.
- Only write `checked` if something actually checked it.

`check.bat` tests the physics of every explorable against a second calculation, and writes all the equations as LaTeX in
[EQUATIONS.md](EQUATIONS.md), ready to paste into Obsidian or Manim. When you make a new one, add a check for it in
`scripts/check.mjs`. The best check gets the answer a completely different way.

## The pen

The pen's words are the design rules, so if you draw with it, it'll look right. (0, 0) is the middle and y points up.

| Say | For |
|---|---|
| `pen.dots([[x, y], …])` | Things you **measured** |
| `pen.line([[x, y], …])` | Things you **worked out**. Add `{ dotted: true }` if nobody's tested it |
| `pen.light([[x, y], …])` | The **one thing** the picture is about. The newest end is the brightest |
| `pen.spark(x, y)`, `pen.ball(x, y, r)` | A glowing point, or a glowing ball |
| `pen.curve((x) => x * x)` | A function. `{ style: 'dotted' }` or `{ style: 'light' }` |
| `pen.arrow(x1, y1, x2, y2)`, `pen.ring(x, y, r)` | What they sound like |
| `pen.text('words', x, y)` | Words. Always readable, even on a phone |
| `pen.left`, `pen.right`, `pen.top`, `pen.bottom` | The edges of the picture |
| `pen.px(10)` | Ten screen pixels, in your units |

Most take `{ color, width, fade }` at the end. Colors are `'white'`, `'amber'`, `'blue'`, `'gray'`, `'soft'` and `'faint'`.

## If you know Python

| Python | JavaScript |
|---|---|
| `x = 3` | `const x = 3` (or `let x = 3` if it changes) |
| `def f(x): return x**2` | `const f = (x) => x ** 2` |
| `lambda s, k: …` | `(s, k) => …` |
| `np.sqrt`, `np.pi` | `Math.sqrt`, `Math.PI` |
| `[f(x) for x in xs]` | `xs.map(f)` or `xs.map((x) => f(x))` |
| `f"{v:.1f} m"` | `` `${v.toFixed(1)} m` `` |
| `a if test else b` | `test ? a : b` |
| `d["far"]` | `d.far` |
| `print(x)` | `console.log(x)`, then press F12 |

Two differences that bite: arrays don't add (`[1, 2] + [3, 4]` is nonsense), and a block needs `{ }` because the
indentation doesn't count.

## When it breaks

The preview tells you which line. On the real site, visitors just see "This one is broken right now," and the rest of the page
is fine.

## Putting one somewhere

| Where | What to type |
|---|---|
| An essay on the site | `<div data-play="pendulum"></div>` |
| Same, starting somewhere else | `<div data-play="pendulum" data-far="3"></div>` |
| A project | `play: pendulum` at the top of its file |
| A note in Obsidian, so also the garden | `<iframe src="https://amansharmanuclear.com/play/pendulum?bare" width="100%" height="560" style="border:0"></iframe>` |

## What makes a good one

1. Ask one question, in words a ninth grader would use.
2. Start the slider somewhere interesting, where something's already happening.
3. Make the answer change at some point along the slider. That moment is the whole thing.
4. Say what happened in a sentence, so nobody has to guess.
5. Be straight about what it leaves out.

Good ones to read: `poles.js` (no motion), `saddle.js` (real physics), `car.js` (real data).
