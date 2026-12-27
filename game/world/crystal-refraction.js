// Refraction, the heart of the game: strike a crystal and light leaps crystal to crystal, searing what stands between.
'use strict';

// The two crystal colours of the floor in play; paintCrystals swaps them as the hero descends.
const CRYSTAL_COLORS = [rgb('#16d2bd'), rgb('#b4ea3a')];
const CRYSTAL_REST = 3.2, BEAM_REACH = 15;
// One chain of light, for the HUD: the crystals it has lit and the monsters it has burned since the blow that woke it.
function chainOf(game) {
  if (!game.chain || game.time - game.chain.at > 0.8) game.chain = { crystals: new Set(), foes: new Set(), at: 0 };
  game.chain.at = game.time; return game.chain;
}
function paintCrystals(theme) { CRYSTAL_COLORS[0] = theme.crystals[0]; CRYSTAL_COLORS[1] = theme.crystals[1]; }

// Called by any blow that lands on a crystal. `spent` stops one strike from lighting the same crystal twice.
function strikeCrystal(game, room, crystal, power, hop = 0, spent = new Set()) {
  if (spent.has(crystal)) return;
  if (crystal.cool > 0 && hop === 0) { game.audio.play('clink'); game.effects.spray(5, crystal.x, 1.2, crystal.z, CRYSTAL_COLORS[crystal.hue], 3); return; }
  spent.add(crystal);
  const hero = game.hero, color = CRYSTAL_COLORS[crystal.hue];
  crystal.cool = CRYSTAL_REST * hero.stats.crystalRest; crystal.lit = 1; chainOf(game).crystals.add(crystal);
  room.rosette[3] = 0.6;
  game.audio.play('refract', hop);
  game.effects.spray(7, crystal.x, 1.5, crystal.z, color, 4.5, { particle: { kind: 'splinter', size: 0.14, power: 1.6, solid: 0.7 } });
  const next = room.crystals.filter((c) => !spent.has(c) && dist2d(c.x, c.z, crystal.x, crystal.z) < BEAM_REACH)
    .sort((a, b) => dist2d(a.x, a.z, crystal.x, crystal.z) - dist2d(b.x, b.z, crystal.x, crystal.z)).slice(0, hop === 0 ? hero.stats.beamSplit : 1);
  if (next.length === 0 && hop === 0) game.blast(crystal.x, crystal.z, 3.4, hero.power() * power * 1.2, { kind: 'beam', color });
  for (const c of next) {
    fireRefraction(game, room, crystal, c, hero.power() * power * hero.stats.beamPower);
    game.after(0.11, () => { if (hop < hero.stats.beamHops) strikeCrystal(game, room, c, power * 0.92, hop + 1, spent); });
  }
}

// One leap: a bolt of light that runs from crystal to crystal, bright at its head and gone behind it.
function fireRefraction(game, room, from, to, damage) {
  const color = game.floor.theme.beam, a = [from.x, 1.45 * from.size, from.z], b = [to.x, 1.45 * to.size, to.z];
  game.effects.ray(a, b, 0.42, color, 0.42, 0, true);
  game.effects.flashLight(lerp(a[0], b[0], 0.5), 1.2, lerp(a[2], b[2], 0.5), color, 1.4, 4, 0.3);
  to.lit = 1; const chain = chainOf(game); chain.crystals.add(to);
  for (const m of game.monsters) {
    if (!m.alive || m.spawning > 0 || segmentDistance(m.x, m.z, from.x, from.z, to.x, to.z) > m.r + 0.65) continue;
    chain.foes.add(m);
    game.hurtMonster(m, damage * (m.beamWeak || 1), { kind: 'beam', color, dir: Math.atan2(m.x - from.x, m.z - from.z), push: 2, stun: 0.55 });
  }
}

function updateCrystals(room, dt) {
  for (const c of room.crystals) { c.cool = Math.max(0, c.cool - dt); c.lit = Math.max(0, c.lit - dt * 1.6); }
  room.rosette[3] = damp(room.rosette[3], room.fighting ? 0.12 : 0.24, 2.5, dt);
}

// Each floor grows its crystals in its own form: open blooms, tall frost spears, squat gold clusters, pale quartz.
function drawCrystal(pen, c, game) {
  const { theme } = game.floor, { core, shards } = theme.crystalForm, time = game.time, effects = game.effects, color = CRYSTAL_COLORS[c.hue], other = CRYSTAL_COLORS[1 - c.hue];
  const ready = c.cool <= 0 ? 1 : 0.3, pulse = 0.5 + 0.5 * Math.sin(time * 2.2 + c.turn * 3), glow = 0.2 * ready + 0.1 * pulse * ready + c.lit * 0.8, s = c.size;
  pen.save().move(c.x, 0, c.z).yaw(c.turn).style(0, 0, 0.035);
  pen.put('rock', 0, 0.08, 0, 0.62 * s, 0.26 * s, 0.62 * s, theme.rock);
  pen.mat('crystal').put('spire', 0, 0.1, 0, core[0] * s, core[1] * s, core[0] * s, color, glow);
  shards.forEach(([a, tilt, h, w], i) => pen.save().yaw(a).pitch(tilt).put('spire', 0, 0.04, 0.14 * s, w * s, h * s, w * s, i % 2 ? mixRgb(color, other, 0.55) : color, glow * 0.85).back());
  pen.back();
  effects.sprite('glow', c.x, 1.2 * s, c.z, (1.1 + c.lit * 0.8) * s, color, 0.1 * ready + c.lit * 0.3);
  effects.decal('disc', c.x, 0.04, c.z, 1.7 * s, color, { power: 0.2 * ready + c.lit * 0.25, solid: 0 });
  if (ready === 1) effects.sprite('star', c.x + 0.12, core[1] * 0.92 * s, c.z, 0.3 + 0.18 * pulse, [1, 1, 1], 0.8 * pulse);
  game.lights.push({ x: c.x, y: 1.6, z: c.z, radius: 5.5, color, power: 0.9 * ready + 0.2 * pulse + c.lit * 1.4 });
}
