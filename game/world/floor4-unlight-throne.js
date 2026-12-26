// Floor 4, Throne of the Unlight: neutral black stone, one gold rune circle, and no other colour but the boss itself.
'use strict';

const UNLIGHT_THRONE = {
  name: 'Throne of the Unlight', style: 3, rooms: 4, budget: 14.5, level: 7, pool: 'lava', hazard: 'burning gold', layouts: ['colonnade', 'cloister', 'channels', 'orchard'],
  kinds: [['cairnback', 2], ['cindrake', 3], ['grumblok', 3], ['hexwick', 2], ['snikkit', 3]],
  stone: ['#26272b', '#56575d'], moss: '#d8a43a', glass: ['#fff0cf', '#d8a43a', '#ffffff'], crystals: ['#d9e0e8', '#f1e8d4'], beam: '#fff3d0',
  trim: '#c4943a', rock: '#3b3c42', arch: ['#3f4047', '#c4943a'], abyss: ['#020203', '#0e0e12'], crystalForm: { core: [0.36, 2.7], shards: [[0.5, 0.35, 1.6, 0.24], [2.6, 0.45, 1.1, 0.22], [4.4, 0.3, 1.9, 0.24]] },
  sun: ['#fff3e2', 1.18], sky: ['#b4b8c2', 0.5], bounce: ['#4a4a50', 0.42], tint: '#fffdf8', flame: '#ffe2b0', lamp: 1.8, cover: 0.2,

  // Black obelisks, each split by a single gold seam.
  drawPillar(pen, p) {
    const dark = rgb('#3a3b41'), pale = rgb('#54555c');
    pen.put('block', 0, 0.16, 0, 0.7, 0.18, 0.7, pale).put('block', 0, 1.35, 0, 0.44, 1.15, 0.44, dark).save().move(0, 2.5, 0).yaw(Math.PI / 4).put('cone', 0, 0, 0, 0.6, 0.6, 0.6, dark).back();
    pen.mat('metal').put('block', 0, 1.35, 0.42, 0.03, 0.95, 0.04, rgb('#d8a43a'), 0.5).put('block', 0, 0.36, 0, 0.5, 0.04, 0.5, rgb('#c4943a')).mat('matte');
  },
  drawLamp(pen, q, game) {
    const t = game.time + q.seed * 3, iron = rgb('#4a4b52'), e = game.effects, flick = 0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 7.3), y = q.wall ? 1.9 : 1.15, z = q.wall ? 0.32 : 0;
    pen.save().move(q.x, 0, q.z).mat('metal');
    if (q.wall) pen.put('block', 0, 1.6, 0.1, 0.08, 0.3, 0.08, iron).put('cone', 0, 1.86, z, 0.22, -0.4, 0.22, iron); else { for (let i = 0; i < 3; i++) pen.save().yaw(i / 3 * TAU).move(0, 0.45, 0.22).pitch(0.25).put('tube', 0, 0, 0, 0.045, 0.5, 0.045, iron).back(); pen.save().move(0, 1.1, 0).pitch(Math.PI).put('dome', 0, 0, 0, 0.4, 0.3, 0.4, iron).back(); }
    pen.back().mat('matte');
    e.sprite('flame', q.x, y + 0.36, q.z + z, 0.42 * flick, rgb('#ffe2b0'), 1.5, 0, 0.75, t); e.sprite('glow', q.x, y + 0.3, q.z + z, 1.1, rgb('#ffe2b0'), 0.2 * flick);
  },
  drawHanging(pen, d) {
    pen.mat('metal').save().move(0, 3.1, 0.08).roll(Math.PI / 2).put('tube', 0, 0, 0, 0.05, 0.8, 0.05, rgb('#4a4b52')).back().mat('matte');
    for (const [x, long] of [[-0.42, 2.1], [0, 2.5], [0.42, 1.8]]) pen.put('drape', x, 3.08, 0.18, 0.3, long, -0.3, rgb('#33343a'));
    pen.mat('metal').save().move(0, 2.1, 0.34).pitch(Math.PI / 2).put('ring', 0, 0, 0, 0.26, 0.35, 0.26, rgb('#d8a43a'), 0.3).back().mat('matte');
  },
  drawUrn(pen, u) {
    const dark = rgb(u.style ? '#4b4c53' : '#3d3e44');
    pen.put('ball', 0, 0.36, 0, 0.34, 0.36, 0.34, dark).put('tube', 0, 0.76, 0, 0.15, 0.1, 0.15, dark).mat('metal').put('ring', 0, 0.86, 0, 0.17, 0.5, 0.17, rgb('#c4943a')).mat('matte');
  },
  drawDecor(pen, d) {
    const dark = rgb('#4b4c53'), bone = rgb('#cfc9ba'), steel = rgb('#8c8f98');
    if (d.kind === 'rubble') pen.put('rock', 0, 0.18, 0, 0.36, 0.26, 0.32, dark).put('rock', 0.38, 0.1, 0.16, 0.2, 0.15, 0.2, rgb('#5c5d64')).put('rock', -0.28, 0.08, 0.24, 0.15, 0.1, 0.14, dark);
    if (d.kind === 'fungus') pen.save().roll(0.24).pitch(0.16).put('tube', 0, 0.98, 0, 0.045, 0.16, 0.045, rgb('#5a4636')).mat('metal').put('block', 0, 0.8, 0, 0.22, 0.045, 0.06, rgb('#c4943a')).put('blade', 0, 0.78, 0, 0.18, -0.95, 0.2, steel).back().mat('matte');
    if (d.kind === 'bones') pen.put('ball', 0, 0.15, 0, 0.17, 0.16, 0.19, bone).put('pebble', -0.06, 0.16, 0.16, 0.04, 0.05, 0.03, rgb('#141418')).put('pebble', 0.07, 0.16, 0.16, 0.04, 0.05, 0.03, rgb('#141418')).save().move(0.3, 0.05, 0.05).pitch(1.5).roll(0.7).put('tube', 0, 0, 0, 0.04, 0.25, 0.04, bone).back();
  },
};
