// Floor 3, The Gilded Abyss: white marble veined with gold, golden crystals, and chasms where magenta energy churns.
'use strict';

const GILDED_ABYSS = {
  name: 'The Gilded Abyss', style: 2, rooms: 10, budget: 13, level: 5, pool: 'water', layouts: ['channels', 'colonnade', 'cloister', 'orchard'],
  kinds: [['rattlebow', 3], ['cairnback', 3], ['hexwick', 3], ['grumblok', 2.5], ['cindrake', 2], ['wobblet', 2]],
  stone: ['#8d8d92', '#dcdad6'], moss: '#c98f24', glass: ['#ffc53a', '#ff3fa6', '#fff2cf'], crystals: ['#ff9a08', '#ffb824'], beam: '#ff7a08',
  trim: '#e2ab3c', rock: '#a79c8c', arch: ['#cfc7b8', '#e2ab3c'], abyss: ['#0c0409', '#4a0f34'], crystalForm: { core: [0.44, 1.75], shards: [[0.3, 0.55, 1.05, 0.32], [1.9, 0.6, 0.85, 0.28], [3.6, 0.5, 1.15, 0.33], [5.2, 0.62, 0.8, 0.28]] },
  sun: ['#fff8ec', 1.0], sky: ['#d5d6e0', 0.44], bounce: ['#84807c', 0.4], tint: '#fffdfa', flame: '#ffdca0', lamp: 1.9, cover: 0.6,

  // A fluted column between a gilded foot and a gilded crown.
  drawPillar(pen, p) {
    const marble = rgb('#d8d2c6'), shade = rgb('#b3aca0'), gold = rgb('#e2ab3c');
    pen.put('block', 0, 0.16, 0, 0.74, 0.18, 0.74, shade).put('tube', 0, 0.42, 0, 0.58, 0.1, 0.58, gold).put('tube', 0, 1.4, 0, 0.42, 1.0, 0.42, marble);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; pen.put('tube', Math.sin(a) * 0.4, 1.4, Math.cos(a) * 0.4, 0.07, 0.94, 0.07, i % 2 ? marble : shade); }
    pen.mat('metal').put('ring', 0, 0.6, 0, 0.46, 0.8, 0.46, gold).put('ring', 0, 2.2, 0, 0.46, 0.8, 0.46, gold).save().move(0, 2.72, 0).put('skirt', 0, 0, 0, 0.72, -0.45, 0.72, gold).back().mat('matte').put('block', 0, 2.8, 0, 0.74, 0.1, 0.74, marble);
    if (Math.floor(p.x * 7 + p.z) % 2) pen.mat('metal').put('ball', 0, 3.1, 0, 0.3, 0.3, 0.3, gold).mat('matte');
  },
  drawLamp(pen, q, game) {
    const t = game.time + q.seed * 3, gold = rgb('#e2ab3c'), wax = rgb('#fff6e2'), e = game.effects, flick = 0.88 + 0.12 * Math.sin(t * 11) * Math.sin(t * 7.3), y = q.wall ? 1.85 : 1.35, z = q.wall ? 0.34 : 0, arms = q.wall ? [-0.2, 0.2] : [-0.32, 0, 0.32];
    pen.save().move(q.x, 0, q.z).mat('metal');
    if (q.wall) pen.put('coin', 0, 1.6, 0.1, 0.2, 0.3, 0.2, gold).put('tube', 0, 1.6, 0.22, 0.05, 0.05, 0.16, gold); else pen.put('skirt', 0, 0, 0, 0.36, 0.3, 0.36, gold).put('tube', 0, 0.62, 0, 0.06, 0.6, 0.06, gold);
    pen.save().move(0, y - 0.26, z).roll(Math.PI / 2).put('tube', 0, 0, 0, 0.045, q.wall ? 0.24 : 0.38, 0.045, gold).back();
    for (const x of arms) pen.put('coin', x, y - 0.18, z, 0.12, 0.3, 0.12, gold);
    pen.mat('matte'); for (const x of arms) pen.put('tube', x, y - 0.06, z, 0.055, 0.12, 0.055, wax, 0.2);
    pen.back();
    for (const x of arms) e.sprite('flame', q.x + x, y + 0.22, q.z + z, 0.2 * flick, rgb('#ffc45a'), 2, 0, 0.6, t + x * 9);
    e.sprite('glow', q.x, y + 0.2, q.z + z, 1.0, rgb('#ffd27a'), 0.28 * flick);
  },
  drawHanging(pen, d) {
    const gold = rgb('#e2ab3c');
    pen.mat('metal').save().move(0, 2.72, 0.08).roll(Math.PI / 2).put('tube', 0, 0, 0, 0.05, 0.86, 0.05, gold).back().mat('matte').put('drape', 0, 2.7, 0.18, 0.7, 1.8, -0.4, rgb('#efe6d2')).put('drape', 0, 2.68, 0.23, 0.26, 1.66, -0.4, rgb('#c58a24')).mat('metal').put('coin', 0, 1.9, 0.34, 0.001, 0.001, 0.001, gold).save().move(0, 1.95, 0.36).pitch(Math.PI / 2).put('ring', 0, 0, 0, 0.2, 0.4, 0.2, gold).back().mat('matte');
  },
  drawUrn(pen, u) {
    const gold = rgb('#e2ab3c'), china = rgb('#ece6da');
    pen.put('ball', 0, 0.36, 0, 0.34, 0.36, 0.34, u.style ? china : gold).put('tube', 0, 0.76, 0, 0.13, 0.12, 0.13, u.style ? china : gold).mat('metal').put('ring', 0, 0.88, 0, 0.17, 0.5, 0.17, gold).put('ring', 0, 0.4, 0, 0.335, 0.4, 0.335, u.style ? gold : rgb('#fff0c0')).put('skirt', 0, 0, 0, 0.24, 0.14, 0.24, gold);
    for (const e of [-1, 1]) pen.save().move(e * 0.26, 0.66, 0).pitch(Math.PI / 2).put('ring', 0, 0, 0, 0.14, 0.35, 0.14, gold).back(); pen.mat('matte');
  },
  drawDecor(pen, d) {
    const marble = rgb('#cfc8bb'), gold = rgb('#e8b040');
    if (d.kind === 'rubble') pen.put('rock', 0, 0.18, 0, 0.36, 0.24, 0.3, marble).put('block', 0.42, 0.12, 0.12, 0.2, 0.12, 0.15, rgb('#b9b2a5')).mat('metal').put('rock', -0.3, 0.09, 0.22, 0.15, 0.1, 0.14, gold).mat('matte');
    if (d.kind === 'fungus') { pen.mat('crystal'); for (const [x, z, h, r] of [[0, 0, 0.7, 0.1], [0.22, 0.1, 0.45, -0.45], [-0.2, 0.12, 0.5, 0.5]]) pen.save().move(x, 0, z).roll(r).put('spire', 0, 0, 0, 0.15, h, 0.15, gold, 0.35).back(); pen.mat('matte'); }
    if (d.kind === 'bones') { pen.mat('metal'); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.1 + i * 0.045; pen.save().move(Math.sin(a) * r, 0.05 + 0.1 * Math.max(0, 1 - i * 0.16), Math.cos(a) * r).pitch(Math.sin(i * 5) * 0.3).put('coin', 0, 0, 0, 0.12, 0.22, 0.12, i % 3 ? gold : rgb('#ffd97a'), 0.05).back(); } pen.mat('matte'); }
  },
};
