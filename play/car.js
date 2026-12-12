// What the radio in my car hears, from 24 to 470 MHz. Real measurements, so they're dots, and they dim as they get old.
// `live` is where to fetch the numbers. `copy` is the last known set, for when the network isn't there.
const FROM = 'https://daq.amansharmanuclear.com/car-daq/data/';

explorable('car', {
  title: 'What the car hears',
  alt: 'Relative radio power from 24 to 470 MHz, heard from the car',
  view: { wide: 480, tall: 234, x: 247, y: 80 }, narrow: { wide: 480, tall: 270, x: 247, y: 66 },
  live: {
    radio: { url: FROM + 'rf_census.json', copy: { generated: '2026-11-02', bands: [[24, 42.6, -5.7], [42.6, 61.2, -7.2], [61.2, 79.8, 0.1], [79.8, 98.3, -8.8], [98.3, 116.9, -9.4], [116.9, 135.5, -11.6], [135.5, 154.1, -12.2], [154.1, 172.7, -16.6], [172.7, 191.2, -19.7], [191.2, 209.8, -20.8], [209.8, 228.4, -22.6], [228.4, 247, -23.6], [247, 265.6, -23.6], [265.6, 284.2, -23.7], [284.2, 302.8, -23.6], [302.8, 321.3, -23.6], [321.3, 339.9, -23.5], [339.9, 358.5, -23.6], [358.5, 377.1, -23.4], [377.1, 395.7, -23.4], [395.7, 414.2, -23.5], [414.2, 432.8, -23.5], [432.8, 451.4, -23.6], [451.4, 470, -23.6]].map(([f0, f1, db]) => ({ f0, f1, db })) } },
    stats: { url: FROM + 'stats.json', copy: { generated: '2026-11-02', totals: { drives: 75, distance_km: 980.7 } } },
  },
  draw(pen, s, k) {
    const { bands, generated } = k.live.radio, up = (db) => (db + 25) * 6.6;                  // louder is higher
    pen.line([[24, -4], [470, -4]], { color: 'faint' });
    for (const b of bands) { const f = (b.f0 + b.f1) / 2; pen.line([[f, -4], [f, up(b.db)]], { color: 'faint', width: 1.5 }); }
    pen.dots(bands.map((b) => [(b.f0 + b.f1) / 2, up(b.db)]), { size: 4, fade: fresh(generated) });
    pen.text('24 MHz', 24, -4, { align: 'left', dy: -18 }); pen.text('470 MHz', 470, -4, { align: 'right', dy: -18 });
  },
  say: (s, k) => { const { totals, generated } = k.live.stats; return `${totals.drives} drives and ${Math.round(totals.distance_km)} km so far, ${age(generated)}`; },

  leaves_out: ['A real scale. The radio isn’t calibrated, so louder and quieter mean something but the numbers don’t.', 'Where each bit was heard. This is the middle value over every sweep.'],
});
