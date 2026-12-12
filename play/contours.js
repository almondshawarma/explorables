// The saddle from straight above, with a line for every 2 mm of height. It's also a map of the voltage in an ion trap.
explorable('contours', {
  title: 'A saddle from above',
  alt: 'A saddle seen from above, with contour lines. It rises to the left and right and drops to the top and bottom',
  view: { wide: 330, tall: 268 }, narrow: { wide: 330, tall: 290 },
  live: { file: { url: '/wobble-lab.json', copy: { insert_body: { diameter_mm: 230 }, saddle: { r0_mm: 100 }, inserts: { A: { h_mm: 10 } } } } },
  draw(pen, s, k) {
    const { insert_body, saddle, inserts } = k.live.file, R = insert_body.diameter_mm / 2, f = inserts.A.h_mm / saddle.r0_mm ** 2, d = R / Math.SQRT2;
    for (let z = 2; z < f * R * R; z += 2) {                                        // where f (x² − y²) = z, out to the rim
      const c = z / f, end = Math.sqrt((R * R - c) / 2), bend = []; for (let i = -40; i <= 40; i++) { const v = end * i / 40; bend.push([Math.sqrt(c + v * v), v]); }
      for (const m of [1, -1]) { pen.line(bend.map(([u, v]) => [m * u, v]), { color: 'white', width: 1.3 }); pen.line(bend.map(([u, v]) => [v, m * u]), { color: 'blue', width: 1.3 }); }
    }
    for (const m of [1, -1]) { pen.g.setLineDash([4, 5]); pen.mesh([[[-d, -d * m], [d, d * m]]], { color: 'gray' }); pen.g.setLineDash([]); }
    pen.ring(0, 0, R, { color: 'white' }); pen.ring(0, 0, 12.7, { color: 'amber', width: 2 });
    for (const m of [1, -1]) { pen.text('uphill', m * (R + 4), 0, { color: 'white', align: m > 0 ? 'left' : 'right' }); pen.text('downhill', 0, m * R, { color: 'blue', dy: m * 14 }); }
  },
});
