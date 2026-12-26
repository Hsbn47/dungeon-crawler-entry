// Rattlebow: a blue-hooded skeleton that keeps its distance and looses arrows down a lit lane.
'use strict';

const RATTLEBOW = {
  name: 'Rattlebow', role: 'skeleton archer, kites and snipes', hp: 28, damage: 13, r: 0.42, height: 1.75, xp: 8, hue: '#9db8ff',
  think(m, game, dt) {
    const hero = game.hero, gap = m.gap(hero), clear = lineIsClear(game.floor, game.room, m.x, m.z, hero.x, hero.z, 0.1);
    if (m.state === 'draw') {
      m.halt(); if (m.t < 0.55) { m.dir = m.toward(hero); m.look(hero, dt, 12); }
      const long = 6; game.effects.decal('lane', m.x + Math.sin(m.dir) * (long + 0.6), 0.06, m.z + Math.cos(m.dir) * (long + 0.6), 0.24, rgb('#ff5a7a'), { turn: m.dir, long: long / 0.24, t: m.t / 0.8, power: 0.8 });
      if (m.t > 0.8) {
        for (const s of m.elite ? [-0.22, 0, 0.22] : [0]) game.shoot({ x: m.x + Math.sin(m.dir) * 0.7, z: m.z + Math.cos(m.dir) * 0.7, dir: m.dir + s, speed: 15, damage: m.damage, radius: 0.24, color: rgb('#ff6a86'), look: 'arrow', life: 1.6, hostile: true, from: m });
        game.audio.play('arrow'); m.go('shift'); m.wait = 1.1 + (m.seed % 1); m.side *= -1;
      }
      return;
    }
    m.look(hero, dt);
    if (gap < 4.4) m.drive(m.toward(hero) + Math.PI + m.side * 0.6, 3.9); else if (gap > 8.5 || !clear) m.chase(game, 3.4, dt); else m.drive(m.toward(hero) + m.side * 1.57, 2.2);
    if (m.bumped && m.t > 0.4) { m.side *= -1; m.t = 0; }
    if (m.wait < 0 && clear && gap < 10) { m.go('draw'); game.audio.play('creak'); }
  },
  // From above: a thin spine under a pointed hood, behind a great bow held flat like a crescent moon.
  draw(pen, m) {
    const bone = rgb('#f6f2e4'), shade = rgb('#c4bda8'), hood = rgb('#1c49c4'), deep = rgb('#132f84'), wood = rgb('#8a4a1e'), pull = m.state === 'draw' ? smooth01(m.t / 0.7) : 0;
    drawLegs(pen, m, 0.13, 0.46, 0.08, bone, shade, 1.2);
    pen.put('skirt', 0, 0.40, 0, 0.24, 0.34, 0.2, deep);
    for (let i = 0; i < 4; i++) pen.put('ring', 0, 0.72 + i * 0.1, 0.01, 0.21 - i * 0.01, 0.38, 0.14, bone);
    pen.put('tube', 0, 0.84, -0.03, 0.045, 0.26, 0.045, shade);
    pen.save().move(0, 1.34, 0.03).put('ball', 0, 0.02, 0.02, 0.27, 0.27, 0.26, bone).put('soft', 0, -0.17, 0.09, 0.16, 0.09, 0.13, bone);
    for (const e of [-1, 1]) pen.put('pebble', e * 0.11, 0.02, 0.23, 0.085, 0.1, 0.05, rgb('#17130f')).put('pebble', e * 0.11, 0.02, 0.27, 0.035, 0.045, 0.03, rgb('#ff5236'), 2.4);
    pen.put('dome', 0, 0.0, -0.05, 0.34, 0.38, 0.33, hood).save().move(0, 0.22, -0.18).pitch(-1.0).put('horn', 0, 0, 0, 1.0, 0.95, 0.9, hood).back().back();
    pen.save().move(0, 1.12, -0.2).pitch(-0.3).put('drape', 0, 0, 0, 0.3, 0.8, 0.5, hood).back();
    // A quiver slung across the back, feathers out.
    pen.save().move(0.2, 0.9, -0.24).roll(-0.5).put('tube', 0, 0.1, 0, 0.09, 0.3, 0.09, wood); for (let i = -1; i <= 1; i++) pen.put('cone', i * 0.06, 0.38, 0, 0.05, 0.3, 0.05, rgb('#ff5236')); pen.back();
    for (const e of [-1, 1]) pen.save().move(e * 0.21, 1.02, 0.1).pitch(1.45).roll(-e * (0.2 + (e < 0 ? pull * 0.5 : 0))).put('tube', 0, 0.22, 0, 0.045, 0.26, 0.045, bone).back();
    pen.save().move(0, 1.0, 0.62);
    for (const e of [-1, 1]) pen.save().roll(-e * (Math.PI / 2 - 0.08)).put('horn', 0, 0, 0, 0.42, 1.12, -0.85, wood).put('ball', 0, 0.96, -0.62, 0.07, 0.07, 0.07, rgb('#ffd23d')).back();
    pen.mat('metal').put('soft', 0, 0, 0.02, 0.1, 0.12, 0.09, rgb('#ffd23d')).mat('matte');
    if (pull > 0) pen.save().move(0, 0.06, -pull * 0.45).pitch(Math.PI / 2).put('tube', 0, 0.35, 0, 0.028, 0.5, 0.028, rgb('#ffe7c0')).put('cone', 0, 0.84, 0, 0.08, 0.24, 0.08, rgb('#ff5236'), 1.8).back();
    pen.back();
  },
};
