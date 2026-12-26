// Floor 2, Thunderfrost Vault: cracked ice, glass bridges, frozen pillars, and generators throwing yellow lightning.
'use strict';

const THUNDERFROST_VAULT = {
  name: 'Thunderfrost Vault', style: 1, rooms: 9, budget: 10, level: 3, pool: 'lava', hazard: 'live current', generators: 2.75, layouts: ['colonnade', 'channels', 'cloister', 'orchard'],
  kinds: [['snikkit', 4], ['grumblok', 3], ['cindrake', 3], ['hexwick', 2], ['wobblet', 2], ['rattlebow', 2]],
  stone: ['#5f82a3', '#b9cfde'], moss: '#eef6fb', glass: ['#8fd0ff', '#ffe12e', '#ffffff'], crystals: ['#2c86f0', '#58aef5'], beam: '#ffd81f',
  trim: '#8d9db0', rock: '#a9c0d2', arch: ['#7f9db8', '#c3d8e6'], abyss: ['#050c18', '#142c4c'], crystalForm: { core: [0.3, 2.9], shards: [[0.4, 0.22, 2.1, 0.22], [2.4, 0.28, 1.5, 0.2], [4.3, 0.2, 1.9, 0.2], [5.4, 0.5, 0.8, 0.16]] },
  sun: ['#fffaf0', 0.98], sky: ['#c4daee', 0.46], bounce: ['#7f9ab8', 0.4], tint: '#f4faff', flame: '#ffe12e', lamp: 2.0, cover: 0.6,

  // A pillar swallowed by ice, snow on its crown, icicles round its collar.
  drawPillar(pen, p, game) {
    const ice = rgb('#86b4d8'), pale = rgb('#cfe4f2'), snow = rgb('#f6fbff');
    pen.put('block', 0, 0.18, 0, 0.7, 0.2, 0.7, rgb('#64809a')).put('tube', 0, 1.2, 0, 0.34, 1.0, 0.34, rgb('#50697f')).mat('crystal');
    pen.save().yaw(p.x).put('spire', 0, -0.05, 0, 0.66, 1.5, 0.66, ice, 0.1).back();
    for (const [a, h, w] of [[0.6, 1.0, 0.26], [2.5, 0.75, 0.24], [4.4, 1.15, 0.28]]) pen.save().yaw(a + p.z).pitch(0.2).put('spire', 0, 0, 0.42, w, h, w, pale, 0.1).back();
    pen.save().move(0, 2.2, 0).put('spire', 0, 0.2, 0, 0.56, -1.0, 0.56, ice, 0.1).back().mat('matte').put('block', 0, 2.25, 0, 0.62, 0.12, 0.62, rgb('#64809a')).put('dome', 0, 2.34, 0, 0.62, 0.3, 0.62, snow);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + p.x; pen.put('cone', Math.sin(a) * 0.56, 2.16, Math.cos(a) * 0.56, 0.07, -0.34 - (i % 2) * 0.16, 0.07, pale); }
  },
  // The only warm thing here: coils that arc. Tall generators stand at the front, small ones cling to the wall.
  drawLamp(pen, q, game) {
    const e = game.effects, volt = rgb('#ffe12e'), steel = rgb('#56677c'), beat = 0.7 + 0.3 * Math.sin(game.time * 23 + q.seed * 7) * Math.sin(game.time * 9.1 + q.seed), wall = q.wall, top = wall ? 2.05 : 1.75, z = wall ? 0.36 : 0, tip = wall ? 2.22 : 1.75, out = wall ? 0.52 : 0;
    pen.save().move(q.x, 0, q.z).mat('metal'); if (wall) pen.move(0, -0.75, 0).size(1.45);
    if (wall) pen.put('block', 0, 1.5, 0.08, 0.2, 0.36, 0.1, steel).put('tube', 0, 1.72, z, 0.07, 0.28, 0.07, steel);
    else pen.put('block', 0, 0.16, 0, 0.46, 0.18, 0.46, steel).put('block', 0, 0.42, 0, 0.34, 0.12, 0.34, rgb('#3e4c5e')).put('tube', 0, 1.0, 0, 0.12, 0.6, 0.12, steel);
    for (let i = 0; i < (wall ? 2 : 4); i++) pen.put('ring', 0, (wall ? 1.6 : 0.68) + i * (wall ? 0.16 : 0.22), z, wall ? 0.15 : 0.3 - i * 0.035, wall ? 0.5 : 0.8, wall ? 0.15 : 0.3 - i * 0.035, volt, 0.25);
    pen.put('ball', 0, top, z, wall ? 0.13 : 0.22, wall ? 0.13 : 0.22, wall ? 0.13 : 0.22, volt, 1.3 * beat).back().mat('matte');
    e.sprite('glow', q.x, tip, q.z + out, wall ? 0.8 : 1.0, volt, 0.4 * beat);
    const spark = Math.floor(game.time * 7 + q.seed * 5), live = (spark * 7919 + Math.floor(q.seed * 100)) % 5;
    if (live < (wall ? 2 : 4)) { const a = spark * 2.4 + q.seed, r = wall ? 0.9 : 1.1; e.beam([q.x, tip, q.z + out], [q.x + Math.sin(a) * r, wall ? tip - 0.7 : 0.1, q.z + out + Math.abs(Math.cos(a)) * r * 0.6], 0.13, volt, 1.3, 1); }
  },
  drawHanging(pen, d) {
    for (let i = 0; i < 7; i++) pen.put('cone', -0.78 + i * 0.26, 3.05, 0.16, 0.12, -0.7 - 0.55 * Math.abs(Math.sin(i * 2.3 + d.x)), 0.12, rgb(i % 2 ? '#d8eaf6' : '#a9cce4'));
    pen.put('soft', 0, 3.1, 0.12, 0.98, 0.12, 0.22, rgb('#f6fbff'));
  },
  drawUrn(pen, u) {
    const snow = rgb('#f6fbff');
    if (u.style) pen.put('tube', 0, 0.36, 0, 0.32, 0.36, 0.32, rgb('#6f8ba3')).mat('metal').put('ring', 0, 0.18, 0, 0.32, 0.4, 0.32, rgb('#44566a')).put('ring', 0, 0.54, 0, 0.32, 0.4, 0.32, rgb('#44566a')).mat('matte').put('dome', 0, 0.7, 0, 0.32, 0.14, 0.32, snow);
    else pen.put('block', 0, 0.34, 0, 0.36, 0.34, 0.36, rgb('#87a4ba')).put('block', 0, 0.34, 0, 0.09, 0.3, 0.385, rgb('#5d788e')).put('soft', 0, 0.7, 0, 0.38, 0.1, 0.38, snow);
  },
  drawDecor(pen, d) {
    const ice = rgb('#9fc6e2'), snow = rgb('#f4fafe');
    if (d.kind === 'rubble') { pen.put('dome', 0, 0, 0, 0.6, 0.16, 0.5, snow).mat('crystal'); for (const [x, z, h, r] of [[0, 0, 0.8, 0.15], [0.26, 0.1, 0.5, -0.4], [-0.24, 0.08, 0.6, 0.45], [0.05, 0.28, 0.4, -0.1]]) pen.save().move(x, 0, z).roll(r).put('spire', 0, 0, 0, 0.13, h, 0.13, ice, 0.12).back(); pen.mat('matte'); }
    if (d.kind === 'fungus') pen.put('dome', 0, -0.02, 0, 0.85, 0.3, 0.62, snow).put('dome', 0.5, -0.02, 0.22, 0.48, 0.2, 0.42, rgb('#e2eef7')).put('dome', -0.5, -0.02, 0.1, 0.4, 0.17, 0.36, snow);
    if (d.kind === 'bones') pen.mat('metal').save().move(0, 0.16, 0).roll(Math.PI / 2 - 0.1).put('tube', 0, 0, 0, 0.17, 0.36, 0.17, rgb('#56677c')).put('ring', 0, 0.2, 0, 0.17, 0.5, 0.17, rgb('#ffe12e'), 0.3).back().mat('matte').put('dome', -0.2, 0, 0.1, 0.36, 0.13, 0.3, snow);
  },
};
