// Rattlebow: a blue-hooded skeleton that keeps its distance and looses arrows down a lit lane.
'use strict';

const RATTLEBOW = {
  name: 'Rattlebow', role: 'skeleton archer, kites and snipes', hp: 28, damage: 13, r: 0.42, height: 1.6, xp: 8, hue: '#eaf0ff',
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
  draw(pen, m) {
    const bone = rgb('#f1eeff'), shade = rgb('#b9b4dc'), hood = rgb('#2156e8'), pull = m.state === 'draw' ? smooth01(m.t / 0.7) : 0;
    drawLegs(pen, m, 0.13, 0.42, 0.085, bone, shade, 1.2);
    pen.put('skirt', 0, 0.36, 0, 0.27, 0.34, 0.22, hood);
    for (let i = 0; i < 3; i++) pen.put('ring', 0, 0.68 + i * 0.1, 0.01, 0.2 - i * 0.008, 0.38, 0.14, bone);
    pen.put('tube', 0, 0.76, -0.03, 0.045, 0.22, 0.045, shade);
    pen.save().move(0, 1.2, 0.03).put('ball', 0, 0.02, 0.02, 0.25, 0.25, 0.24, bone).put('soft', 0, -0.16, 0.08, 0.15, 0.09, 0.13, bone);
    for (const e of [-1, 1]) pen.put('pebble', e * 0.1, 0.02, 0.22, 0.075, 0.085, 0.05, rgb('#120a24')).put('pebble', e * 0.1, 0.02, 0.26, 0.032, 0.04, 0.03, rgb('#ff4a6e'), 3);
    pen.put('dome', 0, 0.0, -0.05, 0.32, 0.36, 0.31, hood).save().move(0, 0.24, -0.2).pitch(-1.1).put('horn', 0, 0, 0, 0.8, 0.5, 0.7, hood).back().back();
    pen.save().move(0, 1.0, -0.2).pitch(-0.25).put('drape', 0, 0, 0, 0.32, 0.62, 0.5, hood).back();
    pen.save().move(0.2, 0.92, 0.12).pitch(1.5).put('tube', 0, 0.2, 0, 0.045, 0.24, 0.045, bone).back();
    pen.save().move(-0.22, 0.92, 0.05).pitch(1.35 - pull * 0.5).put('tube', 0, 0.16, 0, 0.045, 0.2, 0.045, bone).back();
    // Bow held upright ahead, string drawn back as the lane fills.
    pen.save().move(0.16, 0.92, 0.56);
    for (const e of [-1, 1]) pen.save().pitch(e > 0 ? -0.25 : Math.PI + 0.25).put('horn', 0, 0, 0, 0.26, 0.72, -0.5 * e * (e > 0 ? 1 : -1), rgb('#ffb43a')).back();
    if (pull > 0) pen.save().move(0, 0, -pull * 0.35).pitch(Math.PI / 2).put('tube', 0, 0.25, 0, 0.022, 0.42, 0.022, rgb('#ffe7c0')).put('cone', 0, 0.66, 0, 0.06, 0.18, 0.06, rgb('#ff5a7a'), 2.5).back();
    pen.back();
  },
};
