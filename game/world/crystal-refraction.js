// Refraction, the heart of the game: strike a crystal and light leaps crystal to crystal, searing what stands between.
'use strict';

const CRYSTAL_COLORS = [rgb('#22d3ff'), rgb('#a24bff')];
const CRYSTAL_REST = 3.2, BEAM_REACH = 15;

// Called by any blow that lands on a crystal. `spent` stops one strike from lighting the same crystal twice.
function strikeCrystal(game, room, crystal, power, hop = 0, spent = new Set()) {
  if (spent.has(crystal)) return;
  if (crystal.cool > 0 && hop === 0) { game.audio.play('clink'); game.effects.spray(5, crystal.x, 1.2, crystal.z, CRYSTAL_COLORS[crystal.hue], 3); return; }
  spent.add(crystal);
  const hero = game.hero, color = CRYSTAL_COLORS[crystal.hue];
  crystal.cool = CRYSTAL_REST * hero.stats.crystalRest; crystal.lit = 1;
  room.rosette[3] = 0.6;
  game.audio.play('refract', hop);
  game.effects.spray(12, crystal.x, 1.5, crystal.z, color, 6, { particle: { kind: 'splinter', size: 0.16, power: 2.4, solid: 0.4 } });
  game.effects.lay('shock', crystal.x, crystal.z, 1.8, color, 0.4, { y: 0.1, grow: 1, sweep: true, power: 2 });
  const next = room.crystals.filter((c) => !spent.has(c) && dist2d(c.x, c.z, crystal.x, crystal.z) < BEAM_REACH)
    .sort((a, b) => dist2d(a.x, a.z, crystal.x, crystal.z) - dist2d(b.x, b.z, crystal.x, crystal.z)).slice(0, hop === 0 ? hero.stats.beamSplit : 1);
  if (next.length === 0 && hop === 0) game.blast(crystal.x, crystal.z, 3.4, hero.power() * power * 1.2, { kind: 'beam', color });
  for (const c of next) {
    fireRefraction(game, room, crystal, c, hero.power() * power * hero.stats.beamPower);
    game.after(0.11, () => { if (hop < hero.stats.beamHops) strikeCrystal(game, room, c, power * 0.92, hop + 1, spent); });
  }
}

function fireRefraction(game, room, from, to, damage) {
  const color = mixRgb(CRYSTAL_COLORS[from.hue], CRYSTAL_COLORS[to.hue], 0.5);
  const a = [from.x, 1.45 * from.size, from.z], b = [to.x, 1.45 * to.size, to.z];
  game.effects.ray(a, b, 0.55, color, 0.5);
  game.effects.ray(a, b, 0.26, mixRgb(color, [1, 1, 1], 0.4), 0.32, 1);
  for (let i = 1; i < 4; i++) game.effects.flashLight(lerp(a[0], b[0], i / 4), 1.2, lerp(a[2], b[2], i / 4), color, 1.5, 4, 0.4);
  to.lit = 1;
  for (const m of game.monsters) {
    if (!m.alive || m.spawning > 0 || segmentDistance(m.x, m.z, from.x, from.z, to.x, to.z) > m.r + 0.65) continue;
    game.hurtMonster(m, damage * (m.beamWeak || 1), { kind: 'beam', color, dir: Math.atan2(m.x - from.x, m.z - from.z), push: 2, stun: 0.55 });
  }
}

function updateCrystals(room, dt) {
  for (const c of room.crystals) { c.cool = Math.max(0, c.cool - dt); c.lit = Math.max(0, c.lit - dt * 1.6); }
  room.rosette[3] = damp(room.rosette[3], room.fighting ? 0.12 : 0.24, 2.5, dt);
}

function drawCrystal(pen, c, time, lights, effects) {
  const color = CRYSTAL_COLORS[c.hue], ready = c.cool <= 0 ? 1 : 0.3, pulse = 0.5 + 0.5 * Math.sin(time * 2.2 + c.turn * 3);
  const glow = 0.35 * ready + 0.16 * pulse * ready + c.lit * 0.9, s = c.size;
  pen.save().move(c.x, 0, c.z).yaw(c.turn).style(0, 0, 0.035);
  pen.put('rock', 0, 0.1, 0, 0.72 * s, 0.32 * s, 0.72 * s, rgb('#5b4d86'));
  pen.mat('crystal');
  pen.put('spire', 0, 0.12, 0, 0.36 * s, 2.5 * s, 0.36 * s, color, glow);
  for (const [a, tilt, h, w] of [[0.4, 0.42, 1.5, 0.24], [2.3, 0.5, 1.15, 0.22], [4.1, 0.36, 1.7, 0.25], [5.4, 0.62, 0.85, 0.18]]) {
    pen.save().yaw(a).pitch(tilt).put('spire', 0, 0.05, 0.16 * s, w * s, h * s, w * s, c.hue && a > 3 ? mixRgb(color, CRYSTAL_COLORS[0], 0.3) : color, glow * 0.9).back();
  }
  pen.back();
  effects.sprite('glow', c.x, 1.4 * s, c.z, (1.5 + c.lit) * s, color, 0.22 * ready + c.lit * 0.35);
  effects.decal('disc', c.x, 0.04, c.z, 2.3 * s, color, { power: 0.28 * ready + c.lit * 0.3 });
  if (ready === 1) effects.sprite('star', c.x + 0.12, 2.35 * s, c.z, 0.45 + 0.25 * pulse, [1, 1, 1], 1.1 * pulse);
  lights.push({ x: c.x, y: 1.6, z: c.z, radius: 6.5, color, power: 1.5 * ready + 0.3 * pulse + c.lit * 1.5 });
}
