# Explorables

Put a ball on a hyperbolic paraboloid, and it rolls off. Spin that saddle *just* fast enough, and it stays! A charged atom can be held
almost the same way, with an electric field that flips back and forth instead of a saddle that turns.

This repo is a collection of small little explorable ideas like that one, most with a slider or two, so you can find out for yourself where
the answer changes.

![A glowing ball resting on a spinning saddle, with a slider that sets how fast it spins](docs/saddle.png)

*Here, the answer changes at about 42 turns a minute, governed from equations that leave out friction. I'm still
building a real one to check!*

## Try them

They all run on my site, at [amansharmanuclear.com/play](https://amansharmanuclear.com/play), so you can try them there
without downloading anything. To run them yourself, you'll need [Python](https://www.python.org/downloads/). Download this folder (the green **Code** button, then **Download
ZIP**), unzip it, and:

- **On Windows,** double-click `preview.bat`.
- **On a Mac or Linux,** run `python3 scripts/serve.py`, then open <http://localhost:4400/preview.html>.

The links here go to the code itself, and the matrix ones aren't in the preview's list, so open
<http://localhost:4400/web/transform_2d.html> or <http://localhost:4400/web/transform_3d.html>.

| | |
|---|---|
| [A ball on a spinning saddle](play/saddle.js) | How fast does it have to turn to hold the ball? |
| [A saddle from above](play/contours.js) | The same saddle, drawn like a map |
| [The saddle, cut in half](play/cutaway.js) | How tall should it be? |
| [Which speeds should work](play/forecast.js) | The speeds that should hold the ball, all at once |
| [How an ion moves in a trap](play/trap.js) | How weak can the magnet get before the ion escapes? |
| [When should the trap close?](play/gate.js) | Shut the gate too early or too late, and you miss the ions |
| [Shaping a beam with a ring of poles](play/poles.js) | What changes with more poles? |
| [What two peaks know about a spring](play/laplace.js) | Will it calm down, or never stop? |
| [Listening for a satellite](play/pass.js) | How its radio pitch drops as it goes by |
| [What the car hears](play/car.js) | Real radio measurements from my car |
| [What a matrix does to the plane](web/transform_2d.html), and [in 3D](web/transform_3d.html) | Drag two arrows and everything else follows |

## Make your own

Each one is a single short file in `play/`: the physics, and what to draw. [LEARN.md](LEARN.md) goes through it, with
has a table for people who might know Python, but not JavaScript.

On Windows, `new.bat` will start one for you, and anywhere else, copy `play/_template.js`, then change `NAME` to the new file's name.

## Is the physics right?

`check.bat` (or `node scripts/check.mjs`, with [Node](https://nodejs.org)) works the answers out a second way and compares
them. It catches my mistakes in the math, but obviously not whether a real system would agree, so most of them try to explicitly
say what they leave out. The equations are all in [EQUATIONS.md](EQUATIONS.md).

If you find something wrong, please [tell me](https://github.com/almondshawarma/explorables/issues)!

## What's where

| | |
|---|---|
| `play/` | The explorables, one file each |
| `kit/` | What they share: the sliders, the clock, the drawing |
| `web/` | The two matrix ones, which are bigger ([how they work](web/README.md)) |
| `src/`, `build.py` | Older Python versions of the matrix ones |
| `desmos predecessors/` | The Desmos graphs it all started from |

[MIT license](LICENSE), so use any of it!
