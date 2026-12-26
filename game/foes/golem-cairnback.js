// Cairnback: a stone tank that shrugs off blows from the front but cracks wide open under refracted light.
'use strict';

const CAIRNBACK = {
  name: 'Cairnback', role: 'golem tank, frontal guard, weak to refraction', hp: 135, damage: 21, r: 0.9, height: 2.3, xp: 24, hue: '#39e6ff', beamWeak: 2.6, heavy: 0.25,
  // Front blows glance off; light and blasts go through.
  soften(m, amount, o) {
    if (o.kind !== 'steel' || o.dir === undefined || m.stun > 0) return amount;
    const facing = Math.abs(angleDelta(m.face + Math.PI, o.dir));
    if (facing < 1.1) { o.blocked = true; return amount * 0.35; }
    return amount * 1.2;
  },
  think(m, game, dt) {
    const hero = game.hero, gap = m.gap(hero);
    if (m.state === 'stomp') { m.halt(); if (m.t > 1.0) { m.go('rest'); } }
    else if (m.state === 'hurl') {
      m.halt(); m.look(hero, dt, 4);
      if (m.t > 0.7 && !m.thrown) {
        m.thrown = true; const x = hero.x + hero.vx * 0.35, z = hero.z + hero.vz * 0.35; game.audio.play('swing', 0.5);
        game.lobRock(m.x, 2.4, m.z, x, z, 0.85); game.telegraph({ shape: 'circle', x, z, size: 1.7, delay: 0.85, damage: m.damage * 0.8, owner: m, color: rgb('#ff8a3a'), boom: true });
      }
      if (m.t > 1.3) m.go('rest');
    } else if (m.state === 'rest') { m.halt(); if (m.t > 0.8) m.go('march'); }
    else {
      m.chase(game, 1.75, dt);
      if (gap < 2.6) { m.go('stomp'); game.telegraph({ shape: 'circle', x: m.x, z: m.z, size: 3.2 * m.scale, delay: 0.95, damage: m.damage, owner: m, color: rgb('#ff5a2a'), boom: true }); }
      else if (gap > 4.5 && m.wait < 0) { m.go('hurl'); m.thrown = false; m.wait = 3.6; }
    }
  },
  draw(pen, m, game) {
    const rock = rgb('#7d86b8'), pale = rgb('#aab4e0'), core = rgb('#2fe4ff'), beat = 1.2 + 0.5 * Math.sin(game.time * 4 + m.seed), up = m.state === 'stomp' ? (m.t < 0.8 ? smooth01(m.t / 0.6) : 1 - smooth01((m.t - 0.8) / 0.12)) : m.state === 'hurl' ? Math.sin(Math.min(1, m.t / 0.9) * Math.PI) : 0;
    const step = Math.sin(m.t * 4.4) * clamp(Math.hypot(m.vx, m.vz) / 1.5, 0, 1) * 0.16;
    for (const e of [-1, 1]) pen.put('rock', e * 0.38, 0.28 + Math.max(0, step * e), step * e * 1.4, 0.3, 0.32, 0.34, rock);
    pen.save().move(0, 0.95, 0).pitch(0.1 - up * 0.2).roll(step * 0.4);
    pen.put('rock', 0, 0.2, 0, 0.82, 0.68, 0.62, rock).put('rock', 0.05, 0.58, -0.12, 0.66, 0.4, 0.5, pale).put('rock', 0, -0.18, 0, 0.5, 0.36, 0.42, rgb('#666fa0'));
    pen.mat('crystal').put('gem', 0, 0.2, 0.56, 0.2, 0.28, 0.14, core, beat * 1.3);
    for (const [x, y, z, a, b, h] of [[-0.34, 0.6, -0.28, 0.5, 0.55, 0.85], [0.1, 0.74, -0.36, -0.1, 0.62, 1.1], [0.46, 0.55, -0.24, -0.6, 0.5, 0.75]]) pen.save().move(x, y, z).roll(-a).pitch(-b).put('spire', 0, 0, 0, 0.17, h, 0.17, core, 0.55 * beat).back();
    pen.mat('matte').save().move(0, 0.66, 0.42).put('rock', 0, 0, 0, 0.3, 0.24, 0.26, pale);
    pen.put('soft', 0, 0.0, 0.2, 0.2, 0.06, 0.08, rgb('#141230')); drawEyes(pen, 0.1, 0.0, 0.27, 0.055, core, 3.2); pen.back();
    for (const e of [-1, 1]) {
      pen.save().move(e * 0.92, 0.36, 0.05).pitch(up * 2.5 + 0.1).roll(e * 0.12).put('rock', 0, 0, 0, 0.34, 0.34, 0.34, pale).put('rock', 0, -0.42, 0.04, 0.24, 0.32, 0.25, rock).put('rock', 0, -0.86, 0.1, 0.37, 0.33, 0.38, pale).mat('crystal').put('gem', 0, -0.86, 0.36, 0.1, 0.14, 0.1, core, beat).mat('matte').back();
    }
    pen.back();
    game.lights.push({ x: m.x + Math.sin(m.face), y: 1.3, z: m.z + Math.cos(m.face), radius: 4, color: core, power: 1.4 });
  },
};
