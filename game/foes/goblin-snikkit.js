// Snikkit: a big-eared cutthroat that circles, lunges with a knife, then scampers off.
'use strict';

const SNIKKIT = {
  name: 'Snikkit', role: 'fast goblin, circles then lunges', hp: 30, damage: 11, r: 0.42, height: 1.3, xp: 7, hue: '#ff8a2a',
  think(m, game, dt) {
    const hero = game.hero, gap = m.gap(hero);
    if (m.state === 'crouch') {
      m.halt(); m.look(hero, dt, 10); m.squash = 0.5;
      if (m.t > 0.34) { m.go('lunge'); m.dir = m.toward(hero); m.bit = false; game.audio.play('dash'); }
    } else if (m.state === 'lunge') {
      m.drive(m.dir, 13.5); m.face = m.dir;
      if (!m.bit && gap < m.r + hero.r + 0.45) { m.bit = true; game.hurtHero(m.damage, m); game.effects.slashArc(m.x, m.z, m.dir, 1.5, 0.8, rgb('#ffe0b0'), 0.15); }
      if (m.t > 0.27 || m.bumped) { m.go('scamper'); m.wait = 1 + (m.seed % 1); }
    } else if (m.state === 'scamper') {
      m.drive(m.toward(hero) + Math.PI + m.side * 0.7, 6.2); m.face = Math.atan2(m.vx, m.vz);
      if (m.t > 0.7) m.go('stalk');
    } else {
      if (gap > 4.2) m.chase(game, 5.6, dt, m.side * 0.35); else { m.drive(m.toward(hero) + m.side * 1.45, 5.0); m.look(hero, dt); }
      if (m.bumped) m.side *= -1;
      if (gap < 4 && m.wait < 0 && lineIsClear(game.floor, game.room, m.x, m.z, hero.x, hero.z)) { m.go('crouch'); game.effects.sprite('star', m.x, 1.5, m.z, 0.9, [1, 0.7, 0.3], 3); }
    }
  },
  draw(pen, m) {
    const skin = rgb('#ff7d1f'), cloth = rgb('#3b2a78'), lunge = m.state === 'lunge', crouch = m.state === 'crouch', run = clamp(Math.hypot(m.vx, m.vz) / 5, 0, 1);
    drawLegs(pen, m, 0.15, 0.3, 0.12, skin, rgb('#54301c'), 1.5);
    pen.save().move(0, 0.36, 0).pitch(lunge ? 0.95 : crouch ? 0.55 : 0.18 + run * 0.25);
    pen.put('soft', 0, 0.16, 0, 0.23, 0.22, 0.18, cloth).put('skirt', 0, -0.12, 0, 0.29, 0.24, 0.26, rgb('#5a3fb0')).put('tube', 0, 0.02, 0, 0.225, 0.04, 0.19, rgb('#ffc83d')).put('ring', 0, 0.36, 0.02, 0.19, 0.42, 0.17, rgb('#e8334a'));
    pen.save().move(0, 0.62, 0.06).pitch(lunge ? -0.75 : -0.15);
    pen.put('ball', 0, 0, 0, 0.32, 0.27, 0.29, skin).put('cone', 0, -0.06, 0.24, 0.07, 0.22, 0.07, rgb('#ffa04d'));
    for (const e of [-1, 1]) pen.save().move(e * 0.24, 0.04, -0.02).yaw(e > 0 ? 0.35 : Math.PI - 0.35).roll(0.28 + Math.sin(m.t * 8 + m.seed) * 0.08).put('ear', 0, 0, 0, 0.62, 0.42, 0.6, skin).put('ear', 0.06, 0, 0.02, 0.44, 0.24, 0.6, rgb('#ffc0a0')).back();
    drawEyes(pen, 0.12, 0.05, 0.25, 0.085, rgb('#fff36b'), 1.8, 0.5);
    pen.put('soft', 0, -0.13, 0.24, 0.13, 0.03, 0.05, rgb('#fff4dc')).put('dome', 0, 0.12, -0.04, 0.29, 0.2, 0.28, cloth).back();
    for (const e of [-1, 1]) {
      pen.save().move(e * 0.26, 0.26, 0.04).pitch(lunge ? 1.6 : crouch ? 0.9 : 0.5 + Math.sin(m.t * 9 + e) * 0.3 * run).roll(e * 0.35).put('tube', 0, 0.13, 0, 0.055, 0.14, 0.055, skin).put('ball', 0, 0.28, 0, 0.08, 0.08, 0.08, skin);
      if (e < 0) pen.mat('metal').put('blade', 0, 0.32, 0, 0.14, 0.62, 0.2, rgb('#eaf4ff'), 0.15).mat('matte');
      pen.back();
    }
    pen.back();
  },
};
