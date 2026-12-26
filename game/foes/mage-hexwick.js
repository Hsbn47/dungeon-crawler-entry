// Hexwick: a robe with a candle for a head and its dish for a hat; it draws burning circles under your feet and blinks away.
'use strict';

const HEXWICK = {
  name: 'Hexwick', role: 'candle mage, area circles and blinks', hp: 38, damage: 17, r: 0.48, height: 1.95, xp: 14, hue: '#b98aff',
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
  // From above: a wide brass dish with a flame in the middle of it, over a robe that narrows to nothing.
  draw(pen, m, game) {
    const robe = rgb('#4a2596'), fold = rgb('#6b3fc6'), brass = rgb('#e2ae42'), wax = rgb('#fff1d0'), ink = rgb('#1d1030'), t = game.time, cast = m.state === 'chant' ? 1 : 0, sway = Math.sin(t * 2 + m.seed) * 0.05;
    pen.save().roll(sway).save().move(0, 0.12, 0).put('cone', 0, 0.62, 0, 0.42, -0.72, 0.38, robe).back().put('skirt', 0, 0.52, 0, 0.5, 0.62, 0.44, fold).put('ring', 0, 0.58, 0, 0.48, 0.5, 0.42, brass);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t * 0.4; pen.save().move(Math.sin(a) * 0.34, 0.42 + Math.sin(t * 3 + i) * 0.05, Math.cos(a) * 0.32).put('cone', 0, 0, 0, 0.13, -0.42, 0.13, robe).back(); }
    pen.put('tube', 0, 1.2, 0, 0.2, 0.2, 0.2, wax); for (const e of [-1, 1]) pen.put('pebble', e * 0.08, 1.2, 0.18, 0.05, 0.085, 0.03, ink); pen.put('soft', 0, 1.06, 0.18, 0.055, 0.03, 0.03, ink);
    // The dish it wears as a hat, brim dripping with wax.
    pen.save().move(0, 1.42, -0.02).pitch(-0.12).mat('metal').put('coin', 0, 0, 0, 0.78, 0.45, 0.78, brass).put('ring', 0, 0.05, 0, 0.74, 0.8, 0.74, rgb('#ffd873')).mat('matte').put('coin', 0, 0.07, 0, 0.42, 0.4, 0.42, wax).put('tube', 0, 0.22, 0, 0.16, 0.17, 0.16, wax);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; pen.put('ball', Math.sin(a) * 0.74, -0.08 - (i % 3) * 0.05, Math.cos(a) * 0.74, 0.055, 0.12 + (i % 2) * 0.06, 0.055, wax); }
    const head = pen.where(0, 0.42, 0), k = m.scale; pen.back();
    for (const e of [-1, 1]) pen.save().move(e * 0.42, 0.9, 0.12).pitch(cast ? 2.3 + Math.sin(t * 12 + e) * 0.15 : 1.0).roll(e * 0.7).put('cone', 0, 0.36, 0, 0.2, -0.42, 0.2, fold).put('ball', 0, 0.42, 0, 0.08, 0.08, 0.08, wax).back();
    pen.back();
    game.effects.sprite('flame', head[0], head[1] + 0.16 * k, head[2], (0.44 + cast * 0.16) * k, rgb('#b06bff'), 1.7, 0, 0.72, t + m.seed);
    game.effects.sprite('flame', head[0], head[1] + 0.05 * k, head[2], 0.27 * k, rgb('#fff0c8'), 2.0, 0, 0.72, t * 1.3 + m.seed);
    game.lights.push({ x: head[0], y: head[1] + 0.4, z: head[2], radius: 4, color: rgb('#c08cff'), power: 0.9 + cast * 1.2 });
  },
};
