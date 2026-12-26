// Wobblet: a lime jelly that hops onto you and bursts into two smaller ones.
'use strict';

const WOBBLET = {
  name: 'Wobblet', role: 'hopping slime, splits when slain', hp: 24, damage: 9, r: 0.55, height: 1.0, xp: 5, hue: '#7dff3a',
  think(m, game, dt) {
    const hero = game.hero;
    if (m.state !== 'hop') {
      m.halt(); m.look(hero, dt, 5); m.squash = Math.max(m.squash, 0.25 * smooth01(m.t / 0.4));
      if (m.t > 0.42 + (m.seed % 1) * 0.45) { m.go('hop'); m.chase(game, 4.6, 1, Math.sin(m.seed + game.time) * 0.35); game.audio.play('hop'); }
      return;
    }
    const k = m.t / 0.52;
    m.y = Math.sin(Math.min(1, k) * Math.PI) * 1.35 * m.scale;
    if (k < 1) return;
    m.y = 0; m.squash = 1; m.go('rest'); m.halt();
    game.effects.lay('shock', m.x, m.z, m.r * 2.2, rgb(WOBBLET.hue), 0.3, { y: 0.06, grow: 1, sweep: true, power: 1.2 });
    game.effects.spray(5, m.x, 0.15, m.z, rgb(WOBBLET.hue), 2.6, { particle: { size: 0.14, power: 1.2, solid: 0.6 } });
    if (m.gap(hero) < m.r + hero.r + 0.35) game.hurtHero(m.damage, m);
  },
  onDeath(m, game) {
    if (m.scale < 0.8) return;
    const n = m.elite ? 4 : 2;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + m.seed; const c = game.addMonster('wobblet', m.x + Math.sin(a) * 0.5, m.z + Math.cos(a) * 0.5, { scale: 0.62, hp: 0.38, damage: 0.6, xp: 0.4, worth: 0.3 }); c.spawning = 0.12; c.kx = Math.sin(a) * 7; c.kz = Math.cos(a) * 7; }
  },
  draw(pen, m) {
    const c = rgb('#63f01c'), t = m.t * 5 + m.seed, jig = Math.sin(t) * 0.04;
    pen.mat('slime').put('dome', 0, 0.02, 0, 0.62 + jig, 0.86 - jig, 0.6 + jig, c).put('ball', 0, 0.14, 0, 0.66 + jig, 0.2, 0.64 + jig, c);
    pen.put('dome', 0.1, 0.72, -0.05, 0.22, 0.36 + jig * 2, 0.22, rgb('#a6ff4d')).mat('matte');
    drawEyes(pen, 0.2, 0.48, 0.46, 0.13, rgb('#ffffff'), 0.35);
    drawEyes(pen, 0.2, 0.47, 0.54, 0.07, rgb('#142a08'), 0);
    pen.put('soft', 0, 0.26, 0.55, 0.15, 0.06, 0.06, rgb('#1d4a0a')).put('gem', 0, 0.4, 0.0, 0.14, 0.2, 0.14, rgb('#eaff8a'), 1.4);
  },
};
