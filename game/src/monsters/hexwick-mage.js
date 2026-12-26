// Hexwick: a robe with a candle for a head; it draws burning circles under your feet and blinks away.
'use strict';

const HEXWICK = {
  name: 'Hexwick', role: 'candle mage, area circles and blinks', hp: 38, damage: 17, r: 0.48, height: 1.9, xp: 14, hue: '#d05aff',
  think(m, game, dt) {
    const hero = game.hero, gap = m.gap(hero);
    m.y = 0.18 + Math.sin(game.time * 2.4 + m.seed) * 0.08; m.look(hero, dt, 8);
    if (m.state === 'chant') {
      m.halt();
      const n = Math.floor(m.t / 0.42);
      if (n > m.cast && m.cast < 2) {
        m.cast++;
        const lead = m.cast * 0.3; game.audio.play('hex');
        game.telegraph({ shape: 'circle', rune: true, x: hero.x + hero.vx * lead, z: hero.z + hero.vz * lead, size: 1.65, delay: 0.95, damage: m.damage, owner: m, color: rgb('#d44aff'), fire: true });
      }
      if (m.t > 1.7) { HEXWICK.blink(m, game); m.go('drift'); m.wait = 1.9 + (m.seed % 1); }
      return;
    }
    if (gap < 4.5) m.drive(m.toward(hero) + Math.PI + m.side * 0.8, 3); else if (gap > 8) m.chase(game, 2.6, dt); else m.drive(m.toward(hero) + m.side * 1.57, 1.6);
    if (m.wait < 0 && gap < 11) { m.go('chant'); m.cast = -1; }
  },
  blink(m, game) {
    const r = game.room, e = game.effects;
    e.puff(m.x, 0.8, m.z, [0.5, 0.2, 0.7], 8); e.spray(10, m.x, 1, m.z, rgb('#d44aff'), 4);
    for (let i = 0; i < 12; i++) {
      const x = lerp(r.x0 + 1.5, r.x1 - 1.5, Math.random()), z = lerp(r.z0 + 1.5, r.z1 - 1.5, Math.random());
      if (dist2d(x, z, game.hero.x, game.hero.z) < 5 || tileAt(game.floor, x, z) !== TILE.floor || r.blocks.some((b) => dist2d(b.x, b.z, x, z) < b.r + 0.8)) continue;
      m.x = x; m.z = z; break;
    }
    e.spray(10, m.x, 1, m.z, rgb('#d44aff'), 4); game.audio.play('blink');
  },
  draw(pen, m, game) {
    const robe = rgb('#6a21c9'), trim = rgb('#ffcf4a'), wax = rgb('#fff1d0'), t = game.time, cast = m.state === 'chant' ? 1 : 0, sway = Math.sin(t * 2 + m.seed) * 0.05;
    pen.save().roll(sway).put('skirt', 0, 0, 0, 0.52, 0.95, 0.5, robe).put('ring', 0, 0.07, 0, 0.48, 0.5, 0.46, trim).put('skirt', 0, 0.42, 0, 0.4, 0.62, 0.36, rgb('#8a3cf0')).put('gem', 0, 0.72, 0.3, 0.07, 0.11, 0.05, rgb('#ff5ad0'), 2);
    pen.put('ring', 0, 1.0, 0, 0.22, 0.7, 0.21, trim).put('tube', 0, 1.24, 0, 0.19, 0.27, 0.19, wax).put('ball', 0.13, 1.42, 0.08, 0.07, 0.12, 0.07, wax).put('ball', -0.15, 1.36, 0.02, 0.06, 0.16, 0.06, wax);
    for (const e of [-1, 1]) pen.put('pebble', e * 0.075, 1.24, 0.17, 0.045, 0.075, 0.03, rgb('#2a0f3c'));
    pen.put('soft', 0, 1.11, 0.17, 0.05, 0.03, 0.03, rgb('#2a0f3c')).put('tube', 0, 1.54, 0, 0.018, 0.05, 0.018, rgb('#2a0f3c'));
    for (const e of [-1, 1]) {
      pen.save().move(e * 0.34, 0.86, 0.05).pitch(cast ? 2.3 + Math.sin(t * 12 + e) * 0.15 : 0.9).roll(e * 0.5).put('cone', 0, 0.32, 0, 0.17, -0.36, 0.17, robe).put('ball', 0, 0.38, 0, 0.07, 0.07, 0.07, wax).back();
    }
    const head = pen.where(0, 1.72, 0), k = m.scale;
    pen.back();
    game.effects.sprite('flame', head[0], head[1] + 0.12 * k, head[2], (0.42 + cast * 0.14) * k, rgb('#ff62e0'), 2.2, 0, 0.72, t + m.seed);
    game.effects.sprite('flame', head[0], head[1] + 0.02 * k, head[2], 0.26 * k, rgb('#fff0b0'), 2.4, 0, 0.72, t * 1.3 + m.seed);
    game.effects.sprite('glow', head[0], head[1], head[2], 0.9 * k, rgb('#e060ff'), 0.6);
    game.lights.push({ x: head[0], y: head[1], z: head[2], radius: 5, color: rgb('#e070ff'), power: 2 + cast * 1.5 });
  },
};
