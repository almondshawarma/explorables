// The spinning saddle, cut in half two ways. The sizes come from Wobble Lab's params.yaml, the same file the part is made from.
const numbers = {                       // [value, unit, what it is]
  g: [9.81, 'm/s²', 'gravity'],
  r: [0.100, 'm', 'how far from the middle the rise is measured'],
};
const laws = {                          // [equation, unit, what it is]
  omega_0: [({ g, h, r }) => Math.sqrt(2 * g * h / 1000) / r, 'rad/s', 'the slowest it can turn and still hold the ball. The slider’s in millimeters, so that’s the 1000'],
  rpm: [({ omega_0 }) => 60 * omega_0 / (2 * Math.PI), 'turns a minute', 'the same thing, in turns a minute'],
};
const N = plain(numbers), L = plain(laws);
const slowest = (h) => { const v = { ...N, h }; v.omega_0 = L.omega_0(v); return L.rpm(v); };
const show = (n) => (n % 1 ? n.toFixed(1) : String(n));

explorable('cutaway', {
  title: 'The saddle, cut in half',
  alt: 'Two drawings of the saddle cut in half. One way it curves up, and the other way it curves down by the same amount',
  view: { wide: 330, tall: 172, y: 54 }, narrow: { wide: 246, tall: 236, y: 58 },
  numbers, laws,
  knobs: { h: { ask: 'How tall should the saddle be? Drag it.', from: 4, to: 16, start: 10, by: 0.5 } },
  live: { file: { url: '/wobble-lab.json', copy: { insert_body: { diameter_mm: 230, min_thickness_mm: 4 }, saddle: { r0_mm: 100 } } } },

  draw(pen, s, k) {
    const { insert_body: body, saddle } = k.live.file, R = body.diameter_mm / 2, thin = body.min_thickness_mm, r0 = saddle.r0_mm, f = k.h / r0 ** 2;
    const small = pen.wide < 280, mid = f * R * R + thin, ball = 12.7, gap = small ? 118 : 84, top = gap - 4;
    const cut = (base, way) => {                                                    // way is 1 uphill, -1 downhill
      const z = (x) => mid + way * f * x * x, skin = [];
      for (let x = -R; x <= R; x += 2.5) skin.push([x, base + z(x)]);
      const g = pen.g, outline = [[-R, base], ...skin, [R, base]];                  // the diagonal shading that means "cut through here"
      g.save(); g.beginPath(); outline.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...pen.at(...p))); g.closePath(); g.clip();
      const lines = []; for (let x = -R - 60; x < R; x += pen.px(9)) lines.push([[x, base], [x + 70, base + 70]]); pen.mesh(lines, { color: 'blue', fade: 0.35 }); g.restore();
      const hole = (x, w, t) => pen.line([[x - w, base], [x - w, base + t], [x + w, base + t], [x + w, base]], { color: 'blue', fill: 'page', width: 1.2 });
      hole(0, 11, 4); if (way > 0) { hole(-20, 2.8, 8); hole(20, 2.8, 8); }
      pen.line(outline, { color: 'white', width: 2, close: true });
      pen.ring(0, base + mid + ball, ball, { color: 'amber', width: 2, fill: 'page' });
      pen.g.setLineDash([14, 4, 3, 4]); pen.g.strokeStyle = getComputedStyle(pen.g.canvas).getPropertyValue('--play-blue'); pen.g.lineWidth = 1; pen.g.beginPath(); pen.g.moveTo(...pen.at(0, base + mid)); pen.g.lineTo(...pen.at(r0 + 4, base + mid)); pen.g.stroke(); pen.g.setLineDash([]);
      const a = base + mid, b = a + way * k.h, t = 1.6; for (const l of [[[r0, a], [r0, b]], [[r0 - t, a], [r0 + t, a]], [[r0 - t, b], [r0 + t, b]]]) pen.line(l, { color: 'blue', width: 1.4 });
      pen.text(`${way > 0 ? 'up' : 'down'} ${show(k.h)} mm`, R, Math.max(a, base + z(R)), { color: 'blue', align: 'right', dy: 16 });
      pen.text(way > 0 ? 'Uphill' : 'Downhill', small ? -R : -165, base + (small ? Math.max(z(R), mid) + 4 : mid / 2 + 4), { color: 'white', align: 'left', dy: small ? 14 : 0 });
    };
    cut(top, 1); cut(0, -1);
    pen.text('1 inch ball', 0, top + mid + 2 * ball, { color: 'amber', dy: 14 });
    pen.text('where it bolts on', 0, top, { color: 'blue', dy: -16 });
    const y = -11; pen.mesh([[[-R, y - 3], [-R, -3]], [[R, y - 3], [R, -3]], [[-R, y], [-pen.px(66), y]], [[pen.px(66), y], [R, y]]], { color: 'blue' });
    pen.text(`${body.diameter_mm} mm across`, 0, y, { color: 'blue' });
    if (!small) { pen.text(`${thin} mm at`, -R - 4, thin / 2, { color: 'blue', align: 'right', dy: -4 }); pen.text('its thinnest', -R - 4, thin / 2, { color: 'blue', align: 'right', dy: -24 }); }
  },
  say(s, k) { const rpm = slowest(k.h); return [`Spin it faster than ${Math.round(rpm)} turns a minute`, `The saddle’s ${show(k.h)} mm tall, and that’s one turn every ${(60 / rpm).toFixed(1)} seconds.`]; },

  leaves_out: ['Friction, which slowly pushes a real ball outward.', 'The screw holes are a sketch. That part’s still changing.'],
  checked: ['At 10 mm it gives 42.3 turns a minute, which is what Wobble Lab’s own code says. Nobody’s spun a real one yet.'],
});
