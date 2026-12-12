# The equations

Pulled out of the code by `scripts/check.mjs`, so don’t edit this. Paste any of it into Obsidian, LaTeX, or Manim.

## The saddle, cut in half

[`play/cutaway.js`](play/cutaway.js)

The slowest it can turn and still hold the ball. The slider’s in millimeters, so that’s the 1000 (rad/s):

$$\omega_{0} = \frac{\sqrt{\frac{2\,g\,h}{1000}}}{r}$$

The same thing, in turns a minute (turns a minute):

$$\mathrm{rpm} = \frac{60\,\omega_{0}}{2\,\pi }$$

| Number | Value | What it is |
|---|---|---|
| $g$ | 9.81 m/s² | gravity |
| $r$ | 0.1 m | how far from the middle the rise is measured |

## Which speeds should work

[`play/forecast.js`](play/forecast.js)

How fast the saddle turns (rad/s):

$$\Omega = \frac{2\,\pi \,\mathrm{rpm}}{60}$$

How strongly the saddle pulls (rad/s):

$$\omega_{0} = \frac{\sqrt{2\,g\,h}}{r}$$

The push from a dome (below zero) or a bowl (above) (1/s²):

$$\delta = 2\,g\,d$$

The sideways push on a rolling ball (rad/s):

$$\beta = \frac{2+k}{1+k}\,\Omega$$

The stiffness uphill (1/s²):

$$A = \frac{\omega_{0}^{2}+\delta -\Omega ^{2}}{1+k}$$

The stiffness downhill (1/s²):

$$C = \frac{\delta -\omega_{0}^{2}-\Omega ^{2}}{1+k}$$

Whether the ball stays:

$$\mathrm{stays} = A\,C>0\text{ and }A+C+\beta ^{2}>2\,\sqrt{A\,C}$$

| Number | Value | What it is |
|---|---|---|
| $g$ | 9.81 m/s² | gravity |

## When should the trap close?

[`play/gate.js`](play/gate.js)

When an ion that starts at x₀ gets to the gate:

$$t_{\mathrm{in}} = G-x_{0}$$

When it’s back, after bouncing off the far wall:

$$t_{\mathrm{out}} = t_{\mathrm{in}}+2\,\left(W-G\right)$$

Whether the gate shuts behind it:

$$\mathrm{caught} = t_{\mathrm{close}}\ge t_{\mathrm{in}}\text{ and }t_{\mathrm{close}}<t_{\mathrm{out}}$$

| Number | Value | What it is |
|---|---|---|
| $G$ | 0.4  | where the gate is |
| $W$ | 0.93  | where the far wall is |

## What two peaks know about a spring

[`play/laplace.js`](play/laplace.js)

Where the spring is, after you flick it:

$$u = \frac{e^{a\,t}\,\sin\left(b\,t\right)}{b}$$

How far you are from one peak:

$$p = \sqrt{\left(x-a\right)^{2}+\left(y-b\right)^{2}}$$

And from the other:

$$q = \sqrt{\left(x-a\right)^{2}+\left(y+b\right)^{2}}$$

The height of the surface. It’s the size of the spring’s Laplace transform:

$$H = \frac{1}{p\,q}$$

| Number | Value | What it is |
|---|---|---|
| $b$ | 2.2 rad/s | how fast it swings |

## Listening for a satellite

[`play/pass.js`](play/pass.js)

How fast it goes around (rad/s):

$$\omega = \sqrt{\frac{\mu }{\left(R+H\right)^{3}}}$$

How high it gets in my sky (rad):

$$\theta = \frac{\pi \,\mathrm{up}}{180}$$

How far off to the side it passes (rad):

$$\psi = \arccos\left(\frac{R\,\cos\left(\theta \right)}{R+H}\right)-\theta$$

How long until it sets (s):

$$\tau = \frac{\arccos\left(\frac{R}{\left(R+H\right)\,\cos\left(\psi \right)}\right)}{\omega }$$

How far away it is (km):

$$D = \sqrt{R^{2}+\left(R+H\right)^{2}-2\,R\,\left(R+H\right)\,\cos\left(\psi \right)\,\cos\left(\omega \,t\right)}$$

How much higher or lower it sounds (Hz):

$$Delta f = \frac{-f\,R\,\left(R+H\right)\,\cos\left(\psi \right)\,\omega \,\sin\left(\omega \,t\right)}{c\,D}$$

| Number | Value | What it is |
|---|---|---|
| $f$ | 137900000 Hz | what the satellite is really sending |
| $H$ | 830 km | how high it flies |
| $R$ | 6371 km | the radius of the Earth |
| $\mu$ | 398600 km³/s² | how hard the Earth pulls |
| $c$ | 299792.458 km/s | the speed of light |

## Shaping a beam with a ring of poles

[`play/poles.js`](play/poles.js)

The voltage inside, a distance r from the middle and an angle θ around:

$$V = r^{n}\,\cos\left(n\,\theta \right)$$

The same thing turned around: where to draw the line for one voltage:

$$r = \left(\frac{V}{\cos\left(n\,\theta \right)}\right)^{\frac{1}{n}}$$


## A ball on a spinning saddle

[`play/saddle.js`](play/saddle.js)

How fast the saddle turns (rad/s):

$$\Omega = \frac{2\,\pi \,\mathrm{rpm}}{60}$$

How strongly the saddle pulls. A plain saddle has to turn faster than this (rad/s):

$$\omega_{0} = \frac{\sqrt{2\,g\,h}}{r}$$

The push from the hump (1/s²):

$$\delta = \begin{cases}2\,g\,d & \text{if } \mathrm{shape}=\text{hump}\\ 0 & \text{otherwise}\end{cases}$$

The sideways push on a rolling ball (Coriolis, plus the ball’s own spin) (rad/s):

$$\beta = \frac{2+k}{1+k}\,\Omega$$

The stiffness along the uphill direction (1/s²):

$$A = \frac{\omega_{0}^{2}+\delta -\Omega ^{2}}{1+k}$$

The stiffness along the downhill direction (1/s²):

$$C = \frac{\delta -\omega_{0}^{2}-\Omega ^{2}}{1+k}$$

The ball’s acceleration uphill, as seen from the saddle (m/s²):

$$a_{x} = \beta \,v_{y}-A\,x$$

And downhill (m/s²):

$$a_{y} = -\beta \,v_{x}-C\,y$$

Whether the ball stays:

$$\mathrm{stays} = A\,C>0\text{ and }A+C+\beta ^{2}>2\,\sqrt{A\,C}$$

The height of the saddle (m):

$$z = \frac{h}{r^{2}}\,\left(x^{2}-y^{2}\right)+\frac{\delta }{2\,g}\,\left(x^{2}+y^{2}\right)$$

| Number | Value | What it is |
|---|---|---|
| $g$ | 9.81 m/s² | gravity |
| $h$ | 0.01 m | how far the saddle rises, a distance r from the middle |
| $r$ | 0.1 m | where that rise is measured |
| $d$ | -0.3 1/m | the shape of the hump. Below zero it bulges up, above zero it’s a bowl |
| $k$ | 0.4  | how the ball’s mass is spread out: 2/5 if it’s solid, 2/3 if it’s hollow |

## How an ion moves in a trap

[`play/trap.js`](play/trap.js)

The magnetic field, as a spin rate. The ion needs more than the square root of 2:

$$b = \sqrt{2}\,\mathrm{field}$$

The electric field pushes the ion out, and the magnetic field turns it:

$$a_{x} = \frac{x}{2}+b\,v_{y}$$

The same, sideways:

$$a_{y} = \frac{y}{2}-b\,v_{x}$$

Along the field, the ion just bounces:

$$a_{z} = -z$$

The small, quick circle (people call it the modified cyclotron motion):

$$\omega_{+} = \frac{b+\sqrt{b^{2}-2}}{2}$$

The big, slow circle (the magnetron motion):

$$\omega_{-} = \frac{b-\sqrt{b^{2}-2}}{2}$$

