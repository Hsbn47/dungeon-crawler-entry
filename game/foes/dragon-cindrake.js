// Cindrake: a dragonling that wheels overhead, inhales, and rakes a cone of fire across the room.
'use strict';

const CINDRAKE = {
  name: 'Cindrake', role: 'flying mini dragon, breathes a cone of fire', hp: 46, damage: 9, r: 0.6, height: 1.9, xp: 15, hue: '#ff7a2a', flies: true,
  think(m, game, dt) {
    const hero = game.hero, gap = m.gap(hero), cone = 0.42, reach = 5.2;
    m.y = damp(m.y, m.state === 'breathe' || m.state === 'inhale' ? 0.35 : 0.75 + Math.sin(game.time * 3 + m.seed) * 0.15, 5, dt);
    if (m.state === 'inhale') {
      m.halt(); if (m.t < 0.45) m.look(hero, dt, 9);
      game.effects.decal('cone', m.x, 0.06, m.z, reach, rgb('#ff6a1f'), { turn: m.face, span: cone, t: m.t / 0.65, power: 0.85 });
      if (m.t > 0.65) { m.go('breathe'); m.tick = 0; game.audio.play('flame'); }
    } else if (m.state === 'breathe') {
      m.halt(); m.tick -= dt; m.face = turnToward(m.face, m.toward(hero), dt * 0.7);
      const fx = Math.sin(m.face), fz = Math.cos(m.face);
      for (let i = 0; i < 3; i++) { const a = m.face + (Math.random() - 0.5) * cone * 1.7, s = 7 + Math.random() * 4; game.effects.spawn({ kind: 'flame', x: m.x + fx * 0.9, y: 0.9, z: m.z + fz * 0.9, vx: Math.sin(a) * s, vy: -0.4, vz: Math.cos(a) * s, size: 0.35, grow: 1.5, life: 0.5, drag: 1.2, color: rgb(i ? '#ff7a1f' : '#ffd24a'), power: 1.7 }); }
      game.lights.push({ x: m.x + fx * 2.5, y: 1, z: m.z + fz * 2.5, radius: 6, color: rgb('#ff7a2a'), power: 5, priority: 3 });
      if (m.tick <= 0 && gap < reach + hero.r && Math.abs(angleDelta(m.face, m.toward(hero))) < cone + 0.08) { m.tick = 0.28; game.hurtHero(m.damage, m); }
      if (m.t > 0.95) { m.go('wheel'); m.wait = 1.7 + (m.seed % 1); m.side *= -1; }
    } else {
      const want = gap > 5 ? m.toward(hero) + m.side * 0.5 : gap < 3 ? m.toward(hero) + Math.PI + m.side * 0.7 : m.toward(hero) + m.side * 1.5;
      m.drive(want, 4.4); m.face = turnToward(m.face, m.toward(hero), dt * 6);
      if (m.wait < 0 && gap < 4.6) m.go('inhale');
    }
  },
  // From above: a span of burning wings, a long neck ahead and a long barbed tail behind.
  draw(pen, m, game) {
    const hide = rgb('#38343c'), belly = rgb('#ffb53a'), fire = rgb('#ff6a14'), rib = rgb('#221f26'), t = game.time * 11 + m.seed, flap = Math.sin(t) * 0.5, puff = m.state === 'inhale' ? smooth01(m.t / 0.6) : 0, open = m.state === 'breathe' ? 1 : puff * 0.4;
    pen.save().move(0, 0.55, 0).pitch(m.state === 'breathe' ? 0.12 : -0.1);
    pen.put('ball', 0, 0, 0, 0.32 + puff * 0.1, 0.31 + puff * 0.1, 0.56, hide).put('ball', 0, -0.07, 0.1, 0.27 + puff * 0.12, 0.27 + puff * 0.1, 0.46, belly, puff * 0.5);
    for (let i = 0; i < 5; i++) pen.save().move(0, 0.28 - i * 0.04, 0.3 - i * 0.22).pitch(-0.5).put('cone', 0, 0, 0, 0.08, 0.26, 0.1, fire, 0.2).back();
    pen.save().move(0, 0.02, -0.44).pitch(-1.75).yaw(Math.sin(t * 0.35) * 0.3).put('horn', 0, 0, 0, 1.05, 1.6, 0.95, hide).save().move(0, 1.12, 0.62).pitch(1.0).put('star', 0, 0, 0, 0.3, 0.42, 0.4, fire, 0.3).back().back();
    pen.save().move(0, 0.16, 0.42).pitch(0.95).put('horn', 0, 0, 0, 1.0, 0.5, 0.3, hide).put('tube', 0, 0.26, 0.02, 0.13, 0.3, 0.13, hide).back();
    pen.save().move(0, 0.42, 0.98).put('soft', 0, 0.05, 0, 0.24, 0.2, 0.26, hide).put('soft', 0, 0.0, 0.3, 0.15, 0.09, 0.24, hide).save().move(0, -0.09, 0.14).pitch(open * 0.6).put('soft', 0, -0.02, 0.16, 0.13, 0.05, 0.22, belly).back();
    if (open > 0.2) pen.put('ball', 0, -0.05, 0.34, 0.11, 0.08, 0.15, rgb('#fff0a0'), 2.4 * open);
    for (const e of [-1, 1]) pen.save().move(e * 0.16, 0.18, -0.1).pitch(-1.1).roll(e * 0.4).put('horn', 0, 0, 0, 0.5, 0.62, 0.5, rgb('#fff0cf')).back();
    drawEyes(pen, 0.17, 0.11, 0.17, 0.075, rgb('#fff04a'), 1.9, 0.4); pen.back();
    for (const e of [-1, 1]) {
      pen.save().move(e * 0.24, 0.18, 0.12).yaw(e > 0 ? 0 : Math.PI).roll(-flap * 0.8 + 0.12).pitch((e > 0 ? 1 : -1) * 1.25).put('wing', 0, 0, 0, 1.85, 1.35, 1.4, fire, 0.12);
      for (const [turn, long] of [[-0.62, 0.5], [-0.94, 1.0]]) pen.save().roll(turn).put('tube', 0, long, 0, 0.045, long, 0.05, rib).back(); pen.back();
      pen.save().move(e * 0.2, -0.26, 0.06).pitch(0.5).put('cone', 0, 0, 0, 0.09, -0.24, 0.09, rib).back();
    }
    pen.back();
  },
};
