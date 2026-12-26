// Korundrax, the Light-Eater: the giant on the last floor. Three phases; only refracted light cracks its shell.
'use strict';

const KORUNDRAX = {
  name: 'Korundrax, the Light-Eater', role: 'giant boss, three phases, crystal shell', hp: 1500, damage: 30, r: 2.1, height: 6.4, xp: 400, hue: '#ff3d72', heavy: 0.02, boss: true,
  attacks: { 1: ['claw', 'claw', 'spikes', 'leap'], 2: ['claw', 'spikes', 'leap', 'brood', 'claw'], 3: ['gaze', 'spikes', 'leap', 'claw', 'brood', 'gaze'] },

  soften(m, amount, o) {
    if (m.shell > 0) {
      if (o.kind === 'beam' && m.shellRest <= 0) { m.shellRest = 0.35; m.shell--; m.hurtShell(o); }
      o.blocked = true; return amount * 0.12;
    }
    return m.stun > 0 ? amount * 1.5 : amount;
  },
  begin(m, game) {
    m.go('march'); m.phase = 1; m.shell = 0; m.shellRest = 0; m.wait = 1.6; m.step = 0; m.arms = 0; m.jaw = 0; m.side = 1;
    m.hurtShell = () => {
      game.effects.shatter(m.x, 3, m.z + 1, CRYSTAL_COLORS[m.shell % 2], 30); game.audio.play('crack'); game.camera.shake(0.5);
      if (m.shell > 0) { game.labels.float(m.x, 6, m.z, `Shell cracks! ${m.shell} left`, '#8fe9ff', 1.3); return; }
      m.stun = 4.2; m.go('march'); game.labels.float(m.x, 6, m.z, 'SHELL SHATTERED', '#ffe27a', 1.9); game.effects.shockwave(m.x, m.z, 7, CRYSTAL_COLORS[0]); game.audio.play('nova'); game.hitStop(0.16);
    };
  },
  think(m, game, dt) {
    const hero = game.hero, gap = m.gap(hero), share = m.hp / m.maxHp, phase = share > 0.66 ? 1 : share > 0.33 ? 2 : 3;
    m.shellRest -= dt; m.y = Math.max(0, m.y); m.arms = damp(m.arms, 0, 6, dt); m.jaw = damp(m.jaw, 0, 5, dt);
    if (phase !== m.phase && m.state === 'march') { m.phase = phase; m.shell = phase + 1; m.go('roar'); game.audio.play('roar', 0.6); game.camera.shake(0.9); game.banner(phase === 2 ? 'Korundrax hardens its shell' : 'Korundrax devours the light', 'Bend light through the crystals to crack it'); }
    if (m.state === 'march') {
      m.look(hero, dt, 2.2);
      if (gap > 4.6) m.drive(m.face, 1.5 + phase * 0.35); else m.halt();
      if (m.wait < 0) { const list = KORUNDRAX.attacks[phase]; KORUNDRAX.start(m, game, list[m.step++ % list.length]); }
    } else KORUNDRAX[m.state](m, game, dt, hero);
  },
  start(m, game, move) {
    m.go(move); m.halt(); m.done = 0; const hero = game.hero, red = rgb('#ff2f4f');
    if (move === 'claw') KORUNDRAX.aimClaw(m, game);
    if (move === 'spikes') { m.dir = m.toward(hero); game.audio.play('roar', 0.8); }
    if (move === 'leap') { m.fromX = m.x; m.fromZ = m.z; m.toX = hero.x; m.toZ = hero.z; game.telegraph({ shape: 'circle', x: m.toX, z: m.toZ, size: 4, delay: 1.15, damage: m.damage * 1.2, owner: m, color: red, boom: true }); game.audio.play('hop', 0.5); }
    if (move === 'brood') { game.audio.play('roar', 1); game.banner('The brood answers', '', 1.4); }
    if (move === 'gaze') { m.sweep = -m.side; m.side *= -1; m.dir = m.toward(hero) - m.sweep * 1.0; m.tick = 0; game.audio.play('spectrum'); }
  },
  finish(m, rest) { m.go('march'); m.wait = rest * (m.phase === 3 ? 0.65 : 1); },
  aimClaw(m, game) {
    const hero = game.hero, d = m.toward(hero), k = Math.min(m.gap(hero), 5.6); m.face = d; m.done++;
    game.telegraph({ shape: 'circle', x: m.x + Math.sin(d) * k, z: m.z + Math.cos(d) * k, size: 2.7, delay: 0.85, damage: m.damage, owner: m, color: rgb('#ff2f4f'), boom: true });
  },
  roar(m, game) { m.jaw = 1; m.arms = 0.8; m.halt(); if (m.t > 1.3) KORUNDRAX.finish(m, 0.5); },
  claw(m, game, dt) {
    m.look(game.hero, dt, 1.2); m.arms = m.t < 0.72 ? smooth01(m.t / 0.5) * 1.3 : -0.8; m.hand = m.done % 2 ? 1 : -1;
    if (m.t > 1.05) { if (m.done < m.phase) { m.t = 0; KORUNDRAX.aimClaw(m, game); } else KORUNDRAX.finish(m, 1.3); }
  },
  spikes(m, game) {
    m.arms = m.t < 0.8 ? smooth01(m.t / 0.6) : -0.9; m.jaw = 0.6; const n = m.phase === 3 ? 7 : 5;
    if (m.t < 0.8) { for (let i = 0; i < n; i++) { const a = m.dir + (i - (n - 1) / 2) * 0.36; game.effects.decal('lane', m.x + Math.sin(a) * 8.6, 0.06, m.z + Math.cos(a) * 8.6, 0.62, rgb('#ff3d72'), { turn: a, long: 10.5, t: m.t / 0.8, power: 0.7 }); } return; }
    if (!m.done) {
      m.done = 1; game.camera.shake(0.6); game.audio.play('crack');
      for (let i = 0; i < n; i++) { const a = m.dir + (i - (n - 1) / 2) * 0.36; for (let j = 0; j < 8; j++) game.after(j * 0.05, () => game.raiseSpike(m.x + Math.sin(a) * (2.8 + j * 1.6), m.z + Math.cos(a) * (2.8 + j * 1.6), m.damage * 0.9, m)); }
    }
    if (m.t > 1.7) KORUNDRAX.finish(m, 1.2);
  },
  leap(m, game) {
    const k = clamp((m.t - 0.3) / 0.85, 0, 1); m.arms = k < 1 ? 0.9 : -0.6;
    if (m.t < 0.3) { m.squash = 0.8; return; }
    m.x = lerp(m.fromX, m.toX, smooth01(k)); m.z = lerp(m.fromZ, m.toZ, smooth01(k)); m.y = Math.sin(k * Math.PI) * 5;
    if (k === 1 && !m.done) { m.done = 1; m.squash = 1.2; m.y = 0; game.ringWave(m.x, m.z, 11, m.damage * 0.7, m); game.camera.shake(1); }
    if (m.t > 1.9) KORUNDRAX.finish(m, 1.4);
  },
  brood(m, game) {
    m.jaw = 1; m.arms = 0.6;
    if (m.t > 0.6 && !m.done) { m.done = 1; const kinds = m.phase === 3 ? ['snikkit', 'cindrake', 'snikkit'] : ['wobblet', 'wobblet', 'snikkit']; if (game.monsters.length < 7) kinds.forEach((k, i) => { const a = i / 3 * TAU + m.t; game.addMonster(k, clamp(m.x + Math.sin(a) * 5, game.room.x0 + 2, game.room.x1 - 2), clamp(m.z + Math.cos(a) * 4, game.room.z0 + 2, game.room.z1 - 2), { worth: 0.3 }); }); }
    if (m.t > 1.3) KORUNDRAX.finish(m, 1.3);
  },
  gaze(m, game, dt, hero) {
    m.jaw = 1; const reach = 20, warm = 0.9, color = rgb('#ff3d72');
    if (m.t < warm) { m.face = turnToward(m.face, m.dir, dt * 5); game.effects.decal('lane', m.x + Math.sin(m.dir) * 10, 0.06, m.z + Math.cos(m.dir) * 10, 0.8, color, { turn: m.dir, long: 12, t: m.t / warm, power: 0.7 }); return; }
    m.dir += m.sweep * dt * 1.0; m.face = m.dir; m.tick -= dt;
    const ex = m.x + Math.sin(m.dir) * reach, ez = m.z + Math.cos(m.dir) * reach, from = [m.x + Math.sin(m.dir) * 2.3, 2.6, m.z + Math.cos(m.dir) * 2.3];
    game.effects.beam(from, [ex, 0.2, ez], 1.0, color, 1.6); game.effects.beam(from, [ex, 0.2, ez], 0.5, rgb('#ffd0a0'), 1.5, 1);
    for (let i = 1; i < 5; i++) game.lights.push({ x: lerp(from[0], ex, i / 5), y: 1.2, z: lerp(from[2], ez, i / 5), radius: 6, color, power: 4, priority: 5 });
    if (m.tick <= 0 && segmentDistance(hero.x, hero.z, m.x, m.z, ex, ez) < 0.95 + hero.r) { m.tick = 0.4; game.hurtHero(m.damage * 0.8, m); }
    if (m.t > warm + 2.1) KORUNDRAX.finish(m, 1.1);
  },

  draw(pen, m, game) {
    const t = game.time, hide = rgb('#3d2a86'), dark = rgb('#231450'), belly = rgb('#6a45c8'), hot = rgb('#ff2f6a'), ember = rgb('#ffb03a'), bone = rgb('#fff0d8'), cyan = CRYSTAL_COLORS[0], violet = CRYSTAL_COLORS[1];
    const breath = Math.sin(t * 1.8) * 0.05, stride = Math.sin(m.t * 3.2) * clamp(Math.hypot(m.vx, m.vz), 0, 1) * 0.35, up = m.arms, jaw = m.jaw, limp = m.stun > 0 ? 0.35 : 0, beat = 0.8 + 0.4 * Math.sin(t * 3.4) + (m.phase - 1) * 0.5;
    for (const e of [-1, 1]) pen.put('soft', e * 1.15, 0.75, stride * e, 0.72, 0.8, 0.8, dark).put('soft', e * 1.2, 0.28, stride * e + 0.4, 0.82, 0.3, 1.05, hide), [-0.45, 0, 0.45].forEach((x) => pen.save().move(e * 1.2 + x, 0.2, stride * e + 1.3).pitch(1.45).put('cone', 0, 0, 0, 0.17, 0.5, 0.17, bone).back());
    pen.save().move(0, -0.3, -1.2).pitch(-1.75).put('horn', 0, 0, 0, 4.2, 3.4, 3.4, hide).back();
    pen.save().move(0, 2.1, 0).pitch(0.22 + limp + breath - Math.max(0, up) * 0.2);
    pen.put('ball', 0, 0.1, 0, 1.75 + breath, 1.45, 1.35, hide).put('ball', 0, -0.05, 0.45, 1.3, 1.15, 1.05, belly).put('ball', 0, 0.95, 0.05, 1.95, 1.0, 1.25, hide);
    // Ribs of trapped light across the chest, and the furnace heart behind them.
    pen.put('gem', 0, 0.55, 1.36, 0.42, 0.55, 0.22, hot, 2.4 * beat);
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) pen.save().move(e * (0.72 + i * 0.1), 0.75 - i * 0.42, 1.16 - i * 0.03).roll(e * (0.9 - i * 0.2)).put('soft', 0, 0, 0, 0.09, 0.34, 0.1, ember, 1.5 * beat).back();
    // Crystal mantle along the back and shoulders.
    pen.mat('crystal');
    for (const [x, y, z, a, b, h, w, c] of [[-1.55, 1.3, -0.2, 0.85, 0.2, 2.1, 0.42, 0], [1.55, 1.3, -0.2, -0.85, 0.2, 2.1, 0.42, 1], [-0.85, 1.6, -0.65, 0.42, 0.55, 2.7, 0.5, 1], [0.85, 1.6, -0.65, -0.42, 0.55, 2.7, 0.5, 0], [0, 1.6, -0.95, 0, 0.72, 3.2, 0.58, 0], [-2.0, 0.9, 0.1, 1.25, 0, 1.4, 0.34, 1], [2.0, 0.9, 0.1, -1.25, 0, 1.4, 0.34, 0]]) pen.save().move(x, y, z).roll(-a).pitch(-b).put('spire', 0, 0, 0, w, h, w, c ? violet : cyan, 0.7 * beat).back();
    pen.mat('matte');
    // Head.
    pen.save().move(0, 1.5, 1.05).pitch(-0.12 + limp * 0.8 - jaw * 0.3).yaw(Math.sin(t * 0.9) * 0.08);
    pen.put('soft', 0, 0.2, 0.1, 0.95, 0.68, 0.85, hide).put('soft', 0, 0.02, 0.72, 0.72, 0.36, 0.55, hide).put('soft', 0, 0.62, 0.45, 0.85, 0.16, 0.45, dark);
    pen.save().move(0, -0.2, 0.15).pitch(0.12 + jaw * 0.6).put('soft', 0, -0.12, 0.5, 0.68, 0.2, 0.7, dark).put('soft', 0, 0.0, 0.5, 0.52, 0.08, 0.55, hot, 1.2 + jaw * 2.5);
    for (let i = -3; i <= 3; i++) pen.put('cone', i * 0.18, 0.02, 1.08 - Math.abs(i) * 0.05, 0.085, 0.3, 0.085, bone);
    pen.back();
    for (let i = -3; i <= 3; i++) pen.put('cone', i * 0.19, -0.2, 1.2 - Math.abs(i) * 0.05, 0.095, -0.34, 0.095, bone);
    for (const e of [-1, 1]) {
      pen.save().move(e * 0.42, 0.42, 0.86).roll(e * 0.5).put('soft', 0, 0, 0, 0.25, 0.13, 0.12, m.stun > 0 ? violet : ember, 4).back();
      pen.save().move(e * 0.8, 0.55, 0.0).roll(e * 1.05).pitch(0.35).mat('crystal').put('horn', 0, 0, 0, 1.9, 1.75, 1.9, e < 0 ? cyan : violet, 0.8 * beat).mat('matte').back();
      pen.save().move(e * 0.86, 0.1, 0.35).roll(e * 1.5).put('horn', 0, 0, 0, 0.9, 0.8, 0.8, bone).back();
    }
    pen.back();
    // Arms: raised by up > 0, driven into the floor by up < 0.
    for (const e of [-1, 1]) {
      const lead = m.state === 'claw' ? (m.hand === e ? up : up * 0.25) : up;
      pen.save().move(e * 1.95, 1.05, 0.25).pitch(-0.35 - lead * 1.55).roll(e * (0.32 + Math.max(0, lead) * 0.25));
      pen.put('ball', 0, 0, 0, 0.78, 0.74, 0.76, hide).put('soft', 0, -0.95, 0, 0.5, 0.75, 0.52, dark).put('ball', 0, -1.65, 0.05, 0.6, 0.55, 0.6, hide);
      pen.save().move(0, -1.65, 0.1).pitch(-0.55).put('soft', 0, -0.75, 0, 0.56, 0.72, 0.56, hide).put('soft', 0, -1.5, 0.1, 0.72, 0.42, 0.68, dark);
      pen.mat('crystal').save().move(e * 0.45, -0.7, -0.1).roll(-e * 0.8).put('spire', 0, 0, 0, 0.24, 1.0, 0.24, e < 0 ? cyan : violet, 0.6 * beat).back().mat('matte');
      for (let i = -1; i <= 1; i++) pen.save().move(i * 0.42, -1.75, 0.45).pitch(2.5).put('horn', 0, 0, 0, 1.15, 0.95, 1, bone).back();
      pen.back().back();
    }
    pen.back();
    if (m.shell > 0) for (let i = 0; i < m.shell * 3; i++) { const a = i / (m.shell * 3) * TAU + t * 0.8, c = CRYSTAL_COLORS[i % 2]; pen.save().move(Math.sin(a) * 3.1, 2.4 + Math.sin(t * 2 + i) * 0.4, Math.cos(a) * 3.1).yaw(a).mat('crystal').put('gem', 0, 0, 0, 0.4, 0.8, 0.25, c, 1.6).back(); }
    pen.mat('matte');
    if (m.shell > 0) game.effects.sprite('ring', m.x, 3, m.z, 4.1, cyan, 0.5 + 0.2 * Math.sin(t * 6));
    game.lights.push({ x: m.x + Math.sin(m.face) * 2.6, y: 2.8, z: m.z + Math.cos(m.face) * 2.6, radius: 9, color: hot, power: 4.5 * beat, priority: 6 }, { x: m.x, y: 5, z: m.z - 1.5, radius: 9, color: violet, power: 3, priority: 4 });
    game.effects.decal('rune', m.x, 0.05, m.z, 4.4, hot, { power: 0.6, turn: t * 0.25 });
  },
};

const BESTIARY = { wobblet: WOBBLET, snikkit: SNIKKIT, rattlebow: RATTLEBOW, grumblok: GRUMBLOK, cairnback: CAIRNBACK, hexwick: HEXWICK, cindrake: CINDRAKE, snapchest: SNAPCHEST, korundrax: KORUNDRAX };
