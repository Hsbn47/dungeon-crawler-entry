// Grumblok: a crimson brute, slow on its feet, whose hammer leaves a crater you do not want to stand in.
'use strict';

const GRUMBLOK = {
  name: 'Grumblok', role: 'slow orc, crushing hammer and charge', hp: 82, damage: 24, r: 0.72, height: 2.0, xp: 16, hue: '#ff5a40',
  think(m, game, dt) {
    const hero = game.hero, gap = m.gap(hero);
    if (m.state === 'raise') {
      m.halt();
      if (m.t > 0.82) m.go('recover');
    } else if (m.state === 'recover') { m.halt(); if (m.t > 0.75) m.go('march'); }
    else if (m.state === 'brace') {
      m.halt(); m.look(hero, dt, 8); game.effects.decal('lane', m.x + Math.sin(m.face) * 4.6, 0.06, m.z + Math.cos(m.face) * 4.6, 0.75, rgb('#ff4a2a'), { turn: m.face, long: 5.4, t: m.t / 0.7, power: 0.7 });
      if (m.t > 0.7) { m.go('charge'); m.dir = m.face; m.bit = false; game.audio.play('roar', 1.3); }
    } else if (m.state === 'charge') {
      m.drive(m.dir, 11); game.effects.puff(m.x, 0.15, m.z, [0.4, 0.3, 0.35], 1, 0.4);
      if (!m.bit && gap < m.r + hero.r + 0.3) { m.bit = true; game.hurtHero(m.damage * 0.8, m); }
      if (m.t > 0.75 || m.bumped) { if (m.bumped) { m.stun = 0.9; game.camera.shake(0.3); game.audio.play('slam'); } m.go('recover'); }
    } else {
      m.chase(game, 2.3, dt);
      if (gap < 2.5) {
        m.go('raise'); const d = m.toward(hero), x = m.x + Math.sin(d) * 1.7, z = m.z + Math.cos(d) * 1.7; m.face = d;
        game.telegraph({ shape: 'circle', x, z, size: 2.1 * m.scale, delay: 0.8, damage: m.damage, owner: m, color: rgb('#ff3a3a'), boom: true });
      } else if (gap > 5 && gap < 10 && m.wait < 0 && lineIsClear(game.floor, game.room, m.x, m.z, hero.x, hero.z, m.r)) { m.go('brace'); m.wait = 5; }
    }
  },
  // From above: a wedge, shoulders three times as wide as the hips, with a hammer head as big as its own.
  draw(pen, m) {
    const skin = rgb('#c93a2c'), pale = rgb('#ea6a4e'), dark = rgb('#7d2019'), iron = rgb('#4a505e'), brass = rgb('#e0a83a'), bone = rgb('#fff0cf'), fur = rgb('#5b3b26');
    const lift = m.state === 'raise' ? (m.t < 0.68 ? easeOut(m.t / 0.4) : 1 - easeOut((m.t - 0.68) / 0.1) * 2) : m.state === 'recover' ? -1 + smooth01(m.t / 0.7) : 0, charge = m.state === 'charge' || m.state === 'brace' ? 0.5 : 0;
    drawLegs(pen, m, 0.27, 0.42, 0.2, dark, rgb('#2f2622'), 1);
    pen.save().move(0, 0.55, 0).pitch(0.14 + charge - lift * 0.22);
    pen.put('ball', 0, 0.12, 0.04, 0.46, 0.44, 0.42, skin).put('ball', 0, 0.12, 0.2, 0.36, 0.34, 0.32, pale).put('soft', 0, 0.56, -0.02, 0.86, 0.32, 0.42, skin).mat('metal').put('tube', 0, -0.08, 0, 0.46, 0.09, 0.42, iron).put('soft', 0, -0.08, 0.42, 0.15, 0.14, 0.06, brass).mat('matte').put('skirt', 0, -0.36, 0, 0.44, 0.32, 0.38, fur);
    for (let i = -3; i <= 3; i++) pen.save().move(i * 0.2, 0.84, -0.12).pitch(-0.7).roll(-i * 0.16).put('cone', 0, 0, 0, 0.17, 0.42, 0.17, fur).back();
    for (const e of [-1, 1]) { pen.mat('metal').put('ball', e * 0.88, 0.68, 0, 0.36, 0.3, 0.38, iron).put('ring', e * 0.88, 0.62, 0, 0.36, 0.6, 0.38, brass).mat('matte'); for (const [a, h] of [[-0.35, 0.3], [0.1, 0.42], [0.55, 0.3]]) pen.save().move(e * (0.92 + a * 0.2), 0.9, 0.02 - a * 0.3).roll(-e * (0.35 + a * 0.6)).put('cone', 0, 0, 0, 0.1, h, 0.1, bone).back(); }
    pen.save().move(0, 0.9, 0.34).put('soft', 0, 0, 0, 0.27, 0.24, 0.26, skin).put('soft', 0, -0.15, 0.12, 0.28, 0.13, 0.2, pale);
    for (const e of [-1, 1]) pen.save().move(e * 0.2, -0.12, 0.28).roll(-e * 0.3).put('horn', 0, 0, 0, 0.5, 0.42, 0.4, bone).back();
    drawEyes(pen, 0.12, 0.06, 0.25, 0.065, rgb('#ffe14a'), 1.8, 0.6);
    pen.put('drape', 0, 0.3, -0.12, 0.12, 0.6, 0.9, rgb('#1b1716')).back();
    for (const e of [-1, 1]) {
      pen.save().move(e * 0.92, 0.52, 0.04).pitch(lift > 0 ? 0.6 + lift * 2.2 : 0.7 - lift * 0.9).roll(-e * 0.2).put('tube', 0, 0.24, 0, 0.18, 0.3, 0.18, skin).put('ball', 0, 0.56, 0, 0.23, 0.22, 0.23, dark);
      if (e < 0) { pen.move(-0.02, 0.5, 0.05).roll(0.22).put('tube', 0, 0.25, 0, 0.07, 0.82, 0.07, fur).mat('metal').put('block', 0, 1.12, 0, 0.42, 0.34, 0.62, iron).put('block', 0, 1.12, 0, 0.46, 0.1, 0.66, brass).put('block', 0, 1.12, 0, 0.3, 0.24, 0.7, rgb('#8a93a4')).mat('matte'); }
      pen.back();
    }
    pen.back();
  },
};
