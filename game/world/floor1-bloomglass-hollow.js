// Floor 1, Bloomglass Hollow: mossy cobbles, a shallow turquoise brook, giant glowing mushrooms and ferns.
'use strict';

const BLOOMGLASS_HOLLOW = {
  name: 'Bloomglass Hollow', style: 0, rooms: 8, budget: 6.5, level: 1, pool: 'water', brook: true, layouts: ['channels', 'orchard', 'cloister', 'colonnade'],
  kinds: [['wobblet', 5], ['snikkit', 4], ['rattlebow', 2.5], ['hexwick', 0.8]],
  stone: ['#546460', '#a9b0a0'], moss: '#7ea83a', glass: ['#1fd6bd', '#b9ea3f', '#ffe08a'], crystals: ['#16d2bd', '#b4ea3a'], beam: '#e6ff9a',
  trim: '#c9a254', rock: '#5d6a58', arch: ['#6b5a3e', '#7f8f4a'], abyss: ['#04100e', '#0d3a33'], crystalForm: { core: [0.3, 2.0], shards: [[0.2, 0.8, 1.35, 0.26], [1.25, 0.74, 1.2, 0.24], [2.3, 0.82, 1.35, 0.26], [3.35, 0.76, 1.15, 0.24], [4.4, 0.82, 1.3, 0.26], [5.45, 0.76, 1.2, 0.24]] },
  sun: ['#fff0cc', 1.06], sky: ['#b4d9c6', 0.5], bounce: ['#55694a', 0.42], tint: '#fbfff0', flame: '#ffe06a', lamp: 2.6, cover: 0.12,

  // A mushroom as tall as the wall, gills lit from below.
  drawPillar(pen, p, game) {
    const lean = Math.sin(p.x * 3.1 + p.z) * 0.12, sway = Math.sin(game.time * 0.9 + p.x) * 0.02, teal = rgb('#22b5a4'), lime = rgb('#d6ff6a'), stem = rgb('#e6dfc2');
    pen.roll(lean + sway).put('skirt', 0, 0, 0, 0.6, 0.9, 0.6, stem).put('tube', 0, 1.1, 0, 0.27, 1.1, 0.27, stem).put('skirt', 0, 1.35, 0, 0.42, 0.22, 0.42, rgb('#cfc79f'));
    pen.put('coin', 0, 2.16, 0, 0.92, 0.6, 0.92, lime, 0.75).put('dome', 0, 2.18, 0, 1.06, 0.74, 1.06, teal, 0.12);
    for (const [a, r, s] of [[0.4, 0.5, 0.2], [1.7, 0.72, 0.14], [2.9, 0.42, 0.16], [4.0, 0.74, 0.18], [5.2, 0.55, 0.13]]) pen.put('pebble', Math.sin(a) * r, 2.2 + 0.72 * Math.sqrt(1 - r * r * 0.86), Math.cos(a) * r, s, 0.06, s, lime, 0.9);
    for (const [x, z, h] of [[0.62, 0.35, 0.55], [-0.5, 0.55, 0.38]]) pen.put('tube', x, h * 0.5, z, 0.07, h * 0.5, 0.07, stem).put('dome', x, h, z, 0.27, 0.2, 0.27, teal, 0.15).put('coin', x, h, z, 0.24, 0.12, 0.24, lime, 0.8);
    game.lights.push({ x: p.x, y: 1.5, z: p.z + 0.6, radius: 5, color: rgb('#aef0a0'), power: 1.5 });
  },
  // Light grows here: a drooping flower bulb on the wall, a budding stalk at the front.
  drawLamp(pen, q, game) {
    const t = game.time + q.seed * 3, warm = rgb('#ffe06a'), leaf = rgb('#5f8f2c'), e = game.effects;
    pen.save().move(q.x, 0, q.z);
    if (q.wall) pen.save().move(0, 1.75, 0).pitch(0.9 + Math.sin(t) * 0.04).put('horn', 0, 0, 0, 0.5, 0.8, 0.8, leaf).back().put('dome', 0, 2.0, 0.55, 0.3, 0.26, 0.3, leaf).put('ball', 0, 1.88, 0.55, 0.21, 0.25, 0.21, warm, 1.5);
    else { pen.put('tube', 0, 0.55, 0, 0.07, 0.56, 0.07, leaf).put('ball', 0, 1.3, 0, 0.24, 0.32, 0.24, warm, 1.5); for (let i = 0; i < 4; i++) pen.save().move(0, 1.05, 0).yaw(i / 4 * TAU + 0.4).roll(-0.75).put('ear', 0, 0, 0, 0.5, 0.42, 0.6, leaf).back(); }
    pen.back();
    e.sprite('glow', q.x, q.wall ? 1.88 : 1.3, q.z + (q.wall ? 0.6 : 0.1), 0.85, warm, 0.34);
  },
  drawHanging(pen, d, game) {
    const sway = Math.sin(game.time * 0.8 + d.x) * 0.04;
    for (const [x, long, c] of [[-0.5, 1.5, '#4f7d2a'], [-0.16, 2.05, '#6d9c33'], [0.2, 1.25, '#4f7d2a'], [0.52, 1.75, '#6d9c33']]) {
      pen.save().move(x, 3.0, 0.14).roll(sway).put('drape', 0, 0, 0, 0.2, long, 0.4, rgb(c));
      for (let i = 1; i < 4; i++) pen.save().move(0, -long * i / 3.6, 0.1).yaw(i % 2 ? 0.4 : Math.PI - 0.4).put('ear', 0, 0, 0, 0.26, 0.28, 0.6, rgb(i % 2 ? '#7fb03a' : '#5e8c2e')).back();
      pen.back();
    }
    pen.put('pebble', -0.16, 0.92, 0.24, 0.11, 0.11, 0.09, rgb('#ffe7a0'), 0.8).put('pebble', 0.52, 1.24, 0.24, 0.1, 0.1, 0.08, rgb('#ffe7a0'), 0.8);
  },
  drawUrn(pen, u) {
    const clay = rgb('#b06a42'), leaf = rgb('#79a93a');
    if (u.style) { pen.put('ball', 0, 0.32, 0, 0.36, 0.34, 0.36, clay).put('ring', 0, 0.6, 0, 0.24, 0.6, 0.24, rgb('#d09058')); for (let i = 0; i < 5; i++) pen.save().move(0, 0.6, 0).yaw(i / 5 * TAU).roll(-0.9).put('ear', 0.02, 0, 0, 0.42, 0.4, 0.5, leaf).back(); }
    else pen.put('ball', 0, 0.34, 0, 0.37, 0.36, 0.37, rgb('#8fa64a')).put('cone', 0, 0.62, 0, 0.2, 0.3, 0.2, rgb('#6c7f33')).put('ring', 0, 0.36, 0, 0.36, 0.3, 0.36, rgb('#c8d878'));
  },
  drawDecor(pen, d) {
    const leaf = rgb('#6f9e34'), pale = rgb('#9cc64a');
    if (d.kind === 'rubble') { pen.put('rock', 0, 0.16, 0, 0.36, 0.24, 0.32, rgb('#75806f')).put('rock', 0.36, 0.09, 0.16, 0.18, 0.13, 0.18, rgb('#8d9682')).put('dome', -0.02, 0.28, 0, 0.27, 0.12, 0.24, leaf); for (let i = 0; i < 5; i++) pen.save().move(-0.3 + i * 0.05, 0, 0.26).roll(0.4 - i * 0.2).put('cone', 0, 0, 0, 0.035, 0.4, 0.035, pale).back(); }
    if (d.kind === 'fungus') for (const [x, z, h] of [[0, 0, 0.52], [0.26, 0.14, 0.34], [-0.22, 0.18, 0.26]]) pen.put('tube', x, h * 0.45, z, 0.05, h * 0.5, 0.05, rgb('#e6dfc2')).put('dome', x, h * 0.85, z, h * 0.52, h * 0.4, h * 0.52, rgb('#2cc4b0'), 0.25).put('coin', x, h * 0.85, z, h * 0.46, 0.12, h * 0.46, rgb('#d6ff6a'), 0.9);
    if (d.kind === 'bones') { for (let i = 0; i < 7; i++) pen.save().yaw(i / 7 * TAU).move(0, 0.05, 0).roll(-0.55 - (i % 2) * 0.3).put('ear', 0.02, 0, 0, 0.62, 0.34, 0.5, i % 2 ? leaf : pale).back(); pen.put('pebble', 0, 0.42, 0, 0.1, 0.1, 0.1, rgb('#fff1b0'), 0.5); }
  },
};
