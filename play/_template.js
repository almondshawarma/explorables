// What's this about? One sentence.

const numbers = {                       // [value, unit, what it is]. People can change these on the page.
  w: [3, '1/s', 'how fast it swings'],
};
const laws = {                          // [equation, unit, what it is]. The page turns these into math by reading them.
  a: [({ w, x }) => -(w ** 2) * x, '', 'how hard it’s pulled back'],
};
const N = plain(numbers), L = plain(laws);   // N.w is the number, and L.a(...) is the equation

explorable('NAME', {
  title: 'NAME',
  alt: 'What someone who can’t see the picture should know is in it',

  numbers, laws,
  view: { wide: 10, tall: 5 },          // how much of the world to show, in your units. The middle is (0, 0) and y points up.

  knobs: {                              // each one becomes a slider
    far: { ask: 'How far does it swing?', from: 0, to: 4, start: 2, by: 0.1 },
  },

  start: (k) => ({ x: k.far, v: 0 }),   // what's true at the beginning. k.far is wherever the slider is.

  step(s, k, dt) {                      // one tiny bit of time goes by (dt seconds)
    s.v += L.a({ ...N, x: s.x }) * dt;
    s.x += s.v * dt;
  },
  restart: true,                        // begin again whenever a slider moves

  draw(pen, s, k) {                     // the picture, right now
    pen.line([[-k.far, -1], [k.far, -1]]);
    pen.spark(s.x, 0);
  },

  say: (s, k) => k.far > 3 ? 'That’s a big one.' : 'Swinging.',   // one plain sentence under the picture

  leaves_out: ['What did you leave out?'],           // shows up when somebody looks inside
  checked: ['How do you know it’s right?'],
});
