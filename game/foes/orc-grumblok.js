// Grumblok: a crimson brute, slow on its feet, whose hammer leaves a crater you do not want to stand in.
'use strict';

const GRUMBLOK = {
  name: 'Grumblok', role: 'slow orc, crushing hammer and charge', hp: 82, damage: 24, r: 0.72, height: 2.0, xp: 16, hue: '#ff3f5e',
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
  draw(pen, m) {
    const skin = rgb('#e8324f'), dark = rgb('#8a1636'), iron = rgb('#6a6f9c'), bone = rgb('#fff0cf');
    const lift = m.state === 'raise' ? (m.t < 0.68 ? easeOut(m.t / 0.4) : 1 - easeOut((m.t - 0.68) / 0.1) * 2) : m.state === 'recover' ? -1 + smooth01(m.t / 0.7) : 0, charge = m.state === 'charge' || m.state === 'brace' ? 0.5 : 0;
    drawLegs(pen, m, 0.3, 0.42, 0.21, dark, rgb('#3a2a4a'), 1);
    pen.save().move(0, 0.55, 0).pitch(0.12 + charge - lift * 0.22);
    pen.put('ball', 0, 0.3, 0.03, 0.56, 0.5, 0.46, skin).put('ball', 0, 0.2, 0.2, 0.42, 0.36, 0.34, rgb('#ff6f72')).mat('metal').put('tube', 0, -0.02, 0, 0.52, 0.09, 0.44, iron).put('soft', 0, -0.02, 0.42, 0.14, 0.13, 0.06, rgb('#ffc23a')).mat('matte').put('skirt', 0, -0.32, 0, 0.5, 0.34, 0.42, rgb('#4b2a6e'));
    pen.mat('metal').put('ball', -0.56, 0.62, 0, 0.29, 0.25, 0.3, iron).put('ball', 0.56, 0.62, 0, 0.29, 0.25, 0.3, iron).mat('matte');
    for (const e of [-1, 1]) pen.save().move(e * 0.62, 0.8, 0).roll(e * 0.5).put('cone', 0, 0, 0, 0.09, 0.3, 0.09, bone).back();
    pen.save().move(0, 0.92, 0.16).put('soft', 0, 0, 0, 0.27, 0.25, 0.26, skin).put('soft', 0, -0.16, 0.11, 0.25, 0.12, 0.2, rgb('#ff6f72'));
    for (const e of [-1, 1]) pen.save().move(e * 0.17, -0.12, 0.28).roll(-e * 0.15).put('horn', 0, 0, 0, 0.34, 0.3, 0.3, bone).back().save().move(e * 0.2, 0.18, -0.04).roll(e * 0.95).put('horn', 0, 0, 0, 0.55, 0.5, 0.4, bone).back();
    drawEyes(pen, 0.12, 0.05, 0.24, 0.06, rgb('#ffe14a'), 2.4, 0.6);
    pen.put('drape', 0, 0.3, -0.12, 0.1, 0.55, 0.9, rgb('#1d1238')).back();
    for (const e of [-1, 1]) {
      pen.save().move(e * 0.62, 0.5, 0.04).pitch(lift > 0 ? 0.6 + lift * 2.2 : 0.7 - lift * 0.9).roll(-e * 0.25).put('tube', 0, 0.22, 0, 0.145, 0.27, 0.145, skin).put('ball', 0, 0.5, 0, 0.18, 0.18, 0.18, dark);
      if (e < 0) { pen.move(0.3, 0.5, 0.05).roll(-0.2).put('tube', 0, 0.25, 0, 0.06, 0.72, 0.06, rgb('#5b3a2c')).mat('metal').put('block', 0, 1.02, 0, 0.32, 0.27, 0.44, rgb('#8d93c4')).put('block', 0, 1.02, 0, 0.36, 0.09, 0.48, rgb('#ffc23a')).mat('matte'); }
      pen.back();
    }
    pen.back();
  },
};
