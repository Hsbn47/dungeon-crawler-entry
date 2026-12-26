// The hero's active skills: Prism Nova around you, Comet Shard at the cursor, Spectrum Lance along your aim.
'use strict';

const SKILLS = {
  nova: { name: 'Prism Nova', key: 'Q', icon: 'nova', mana: 20, rest: 6, level: 1, cast: castNova },
  comet: { name: 'Comet Shard', key: 'RMB', icon: 'comet', mana: 16, rest: 3.8, level: 1, cast: castComet },
  spectrum: { name: 'Spectrum Lance', key: 'R', icon: 'spectrum', mana: 40, rest: 18, level: 4, cast: castSpectrum },
};
const NOVA_COLOR = rgb('#38d8ff'), COMET_COLOR = rgb('#b45cff'), SPECTRUM_COLORS = ['#ff4f7a', '#ffb13d', '#fff27a', '#4dff9d', '#3ec8ff', '#a45cff'].map(rgb);

function castSkill(game, hero, id) {
  const s = SKILLS[id];
  if (hero.level < s.level || hero.skillRest[id] > 0) { game.audio.play('deny'); return false; }
  if (hero.mp < s.mana) { game.audio.play('deny'); game.labels.float(hero.x, 2.4, hero.z, 'Not enough mana', '#7fc8ff', 0.8); return false; }
  hero.mp -= s.mana; hero.skillRest[id] = s.rest; hero.castPose = 0.35;
  s.cast(game, hero);
  return true;
}

function castNova(game, hero) {
  const radius = 4.4 * hero.stats.nova, { x, z } = hero, e = game.effects;
  game.audio.play('nova'); game.camera.shake(0.4);
  e.lay('shock', x, z, radius * 1.1, NOVA_COLOR, 0.5, { y: 0.1, grow: 1, sweep: true, power: 3.4 });
  e.lay('rune', x, z, radius, NOVA_COLOR, 0.75, { y: 0.07, power: 1.7 });
  e.lay('burst', x, z, radius, COMET_COLOR, 0.45, { y: 0.12, sweep: true, power: 2.4 });
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * TAU, c = i % 2 ? NOVA_COLOR : COMET_COLOR;
    e.spawn({ kind: 'splinter', x: x + Math.sin(a) * 0.7, y: 0.7, z: z + Math.cos(a) * 0.7, vx: Math.sin(a) * radius * 2.6, vy: 2.2, vz: Math.cos(a) * radius * 2.6, size: 0.34, life: 0.55, drag: 2.2, gravity: 5, spin: 9, color: c, power: 3 });
  }
  e.flashLight(x, 1.6, z, NOVA_COLOR, 12, radius * 2.4, 0.45);
  game.blast(x, z, radius, hero.power() * 2.2 * hero.stats.nova, { kind: 'magic', color: NOVA_COLOR, push: 7, stun: 0.35 });
  strikeScenery(game, (px, pz, r) => dist2d(px, pz, x, z) < radius + r, 1.4);
}

function castComet(game, hero) {
  const reach = 11, d = dist2d(hero.x, hero.z, game.aimPoint.x, game.aimPoint.z), k = Math.min(1, reach / Math.max(d, 0.01));
  const tx = lerp(hero.x, game.aimPoint.x, k), tz = lerp(hero.z, game.aimPoint.z, k), count = hero.stats.comets + (hero.perk('storm') ? 2 : 0);
  for (let i = 0; i < count; i++) {
    const a = i * 2.4, off = i === 0 ? 0 : 2.3;
    game.after(i * 0.13, () => dropComet(game, hero, tx + Math.sin(a) * off, tz + Math.cos(a) * off));
  }
}
function dropComet(game, hero, x, z) {
  const radius = 2.5, fall = 0.42, e = game.effects;
  game.audio.play('comet');
  e.lay('circle', x, z, radius, COMET_COLOR, fall, { y: 0.06, sweep: true, power: 1.2 });
  game.falling.push({ x, z, age: 0, life: fall, color: COMET_COLOR });
  game.after(fall, () => {
    game.audio.play('slam'); game.camera.shake(0.38);
    e.shockwave(x, z, radius * 1.25, COMET_COLOR); e.shatter(x, 0.6, z, COMET_COLOR, 22);
    e.lay('burst', x, z, radius * 1.2, NOVA_COLOR, 0.35, { y: 0.12, sweep: true, power: 2.4 });
    game.blast(x, z, radius, hero.power() * 2.9, { kind: 'magic', color: COMET_COLOR, push: 5, stun: 0.4 });
    strikeScenery(game, (px, pz, r) => dist2d(px, pz, x, z) < radius + r, 1.6);
  });
}

// A held ray of every colour: ticks ten times while the hero turns it like a lighthouse.
function castSpectrum(game, hero) {
  hero.channel = 1.15; hero.channelTick = 0; hero.castPose = 1.15;
  game.audio.play('spectrum'); game.camera.shake(0.5);
}
function channelSpectrum(game, hero, dt) {
  hero.channel -= dt; hero.channelTick -= dt;
  const reach = 15, fx = Math.sin(hero.aim), fz = Math.cos(hero.aim), t = game.time, e = game.effects;
  const ex = hero.x + fx * reach, ez = hero.z + fz * reach;
  SPECTRUM_COLORS.forEach((c, i) => {
    const s = (i - 2.5) * 0.17 + Math.sin(t * 9 + i) * 0.06;
    e.beam([hero.x + fx * 0.8 + fz * s * 0.4, 0.95, hero.z + fz * 0.8 - fx * s * 0.4], [ex + fz * s * 2, 0.95, ez - fx * s * 2], 0.34, c, 1.7);
  });
  if (hero.channelTick > 0) return;
  hero.channelTick = 0.1; game.camera.shake(0.1);
  for (const m of [...game.monsters]) if (m.alive && m.spawning <= 0 && segmentDistance(m.x, m.z, hero.x, hero.z, ex, ez) < m.r + 0.75) game.hurtMonster(m, hero.power() * 0.75, { kind: 'beam', color: SPECTRUM_COLORS[Math.floor(Math.random() * 6)], dir: hero.aim, push: 1.2 });
  strikeScenery(game, (px, pz, r) => segmentDistance(px, pz, hero.x, hero.z, ex, ez) < r + 0.4, 1);
}
