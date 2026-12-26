// Snapchest: looks exactly like treasure until you reach for it. Bites hard, pays well.
'use strict';

const SNAPCHEST = {
  name: 'Snapchest', role: 'mimic, waits as a chest then bites', hp: 95, damage: 22, r: 0.62, height: 1.3, xp: 26, hue: '#ffcf3a',
  think(m, game, dt) {
    const hero = game.hero, gap = m.gap(hero);
    if (m.state === 'enter') { m.halt(); m.open = 0; if (gap < 2.4 || m.hp < m.maxHp) { m.go('reveal'); game.audio.play('roar', 1.6); game.effects.shatter(m.x, 0.8, m.z, rgb('#ffcf3a'), 14); game.camera.shake(0.3); } return; }
    m.open = m.state === 'bite' ? 0.2 : 0.75 + Math.sin(m.t * 14) * 0.2;
    if (m.state === 'reveal') { m.halt(); m.look(hero, dt, 12); if (m.t > 0.5) m.go('hop'); }
    else if (m.state === 'gape') { m.halt(); m.look(hero, dt, 6); m.open = 1.35; if (m.t > 0.42) { m.go('bite'); m.dir = m.toward(hero); m.bit = false; } }
    else if (m.state === 'bite') { m.drive(m.dir, 12); m.face = m.dir; if (!m.bit && gap < m.r + hero.r + 0.4) { m.bit = true; game.hurtHero(m.damage, m); game.audio.play('chomp'); } if (m.t > 0.26) { m.go('hop'); m.wait = 1.1; } }
    else {
      const k = (m.t % 0.5) / 0.5; m.y = Math.sin(k * Math.PI) * 0.5;
      if (k < 0.85) m.chase(game, 4.4, dt); else { m.halt(); m.squash = 0.6; }
      if (gap < 3 && m.wait < 0) { m.y = 0; m.go('gape'); }
    }
  },
  // From above: a coffer in disguise; once awake it stands on six jointed legs with its tongue out.
  draw(pen, m) {
    const awake = m.state !== 'enter', leg = rgb('#4a2a22'), claw = rgb('#fff0cf');
    if (awake) for (const e of [-1, 1]) for (let i = -1; i <= 1; i++) {
      const lift = Math.max(0, Math.sin(m.t * 13 + i * 2.1 + e)) * 0.22;
      pen.save().move(e * 0.5, 0.34, i * 0.3).yaw(e * (Math.PI / 2 - i * 0.45)).pitch(1.0 - lift).put('tube', 0, 0.34, 0, 0.075, 0.36, 0.075, leg).put('ball', 0, 0.7, 0, 0.1, 0.1, 0.1, rgb('#ffc53a')).move(0, 0.7, 0).pitch(1.45 + lift).put('cone', 0, 0, 0, 0.09, 0.66, 0.09, claw).back();
    }
    pen.save(); if (awake) pen.move(0, 0.24, 0); drawChest(pen, m.open || 0, 3, awake ? m.t : null); pen.back();
  },
};

// Shared with real chests: a banded coffer whose lid swings by `open`; `maw` adds teeth, tongue and eyes.
function drawChest(pen, open, rarity, maw = null) {
  const wood = rgb('#9a4a2a'), band = rgb('#ffc53a'), glow = RARITIES[rarity].rgb;
  pen.put('block', 0, 0.28, 0, 0.6, 0.27, 0.4, wood).mat('metal').put('block', 0, 0.07, 0, 0.63, 0.06, 0.43, band).put('block', 0, 0.5, 0, 0.63, 0.05, 0.43, band);
  for (const e of [-1, 1]) pen.put('block', e * 0.42, 0.28, 0, 0.07, 0.28, 0.42, band);
  pen.mat('matte');
  if (open > 0.05) pen.put('block', 0, 0.54, 0, 0.5, 0.03, 0.32, maw === null ? glow : rgb('#7a1030'), maw === null ? 2.6 : 0.4);
  pen.save().move(0, 0.54, -0.4).pitch(-open);
  pen.save().move(0, 0.0, 0.4).roll(Math.PI / 2).put('tube', 0.02, 0, 0, 0.3, 0.6, 0.4, wood).mat('metal').put('tube', 0.02, 0.42, 0, 0.32, 0.07, 0.42, band).put('tube', 0.02, -0.42, 0, 0.32, 0.07, 0.42, band).mat('matte').back();
  pen.mat('crystal').put('gem', 0, 0.06, 0.82, 0.1, 0.15, 0.07, glow, 1.6).mat('matte');
  if (maw !== null) {
    for (let i = -3; i <= 3; i++) pen.put('cone', i * 0.15, 0.0, 0.74, 0.06, -0.22, 0.06, rgb('#fff6e0'));
    for (const e of [-1, 1]) pen.put('pebble', e * 0.24, 0.3, 0.62, 0.12, 0.14, 0.09, rgb('#fff36b'), 1.8).put('pebble', e * 0.24, 0.3, 0.71, 0.04, 0.09, 0.04, rgb('#2a0a1a'));
  }
  pen.back();
  if (maw !== null) {
    for (let i = -3; i <= 3; i++) pen.put('cone', i * 0.15, 0.54, 0.36, 0.06, 0.2, 0.06, rgb('#fff6e0'));
    pen.save().move(0, 0.56, 0.2).pitch(1.3 + Math.sin(maw * 9) * 0.2).put('soft', 0, 0.55, 0, 0.18, 0.6, 0.05, rgb('#ff4f6a')).put('ball', 0, 1.1, 0, 0.2, 0.16, 0.08, rgb('#ff4f6a')).back();
  }
}
