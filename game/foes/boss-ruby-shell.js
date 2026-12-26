// The ruby shell of Korundrax: a geode of clear facets round the whole boss, which Refraction cracks and breaks away.
'use strict';

const RUBY = rgb('#e0062e'), RUBY_GLASS = rgb('#ff1236'), CRACK_LIGHT = rgb('#ffe9b4');
const SHELL_EGG = { y: 2.75, wide: 3.55, tall: 3.05, deep: 3.25 };

// A point on the geode in the boss's own frame: `round` turns from its face, `high` climbs from its middle.
function shellPoint(round, high, lift = 1) {
  const { y, wide, tall, deep } = SHELL_EGG;
  return [Math.sin(round) * Math.cos(high) * wide * lift, y + Math.sin(high) * tall * lift, Math.cos(round) * Math.cos(high) * deep * lift];
}

function growShell(m, layers) { m.shell = m.shellMax = layers; m.crackGlow = 0; m.crackAt = 0.75; m.grown = 0; }

// One layer lost: remember where the light struck, so the cracks spread from there.
function crackShell(m, blow) {
  m.shell--; m.crackGlow = 1;
  if (blow.dir !== undefined) m.crackAt = clamp(angleDelta(m.face, blow.dir + Math.PI), -1.1, 1.1);
  if (Math.abs(m.crackAt) < 0.55) m.crackAt = m.crackAt < 0 ? -0.55 : 0.55;
}

// Facets come in four sets; every layer lost takes sets away and leaves real holes. Drawn with the glass pen, in the boss's frame.
function drawRubyShell(pen, m, game) {
  if (m.shell <= 0) return;
  const { y, wide, tall, deep } = SHELL_EGG, glass = game.renderer.glassPen, lost = m.shellMax - m.shell, whole = Math.ceil(m.shell / m.shellMax * 4), grown = easeBack(m.grown = Math.min(1, m.grown + 0.03));
  glass.m = pen.m.slice(); glass.style(m.flash * 0.6, 0, 0).mat('crystal');
  for (let i = 0; i < whole; i++) { const jolt = 1 + m.crackGlow * 0.02 * Math.sin(game.time * 70 + i * 2) + (lost ? i * 0.012 : 0); glass.put(`facets${i}`, 0, y, 0, wide * grown * jolt, tall * grown * jolt, deep * grown * jolt, RUBY_GLASS, 0.16 + m.crackGlow * 0.16); }
  if (lost > 0) drawCracks(pen, m, game, lost);
}

// Cracks fork out from the struck facet; each layer lost adds branches and lengthens the old ones.
function drawCracks(pen, m, game, lost) {
  const forks = 4 + lost * 2, steps = 3 + lost, hurt = m.crackGlow, e = game.effects, dice = (n) => { const v = Math.sin(n * 91.7 + 4.1) * 43758.5; return v - Math.floor(v); };
  const heart = pen.where(...shellPoint(m.crackAt, 0.42, 1.02));
  for (let f = 0; f < forks; f++) {
    let way = f / forks * TAU + dice(f) * 0.6, round = m.crackAt, high = 0.42, from = heart;
    for (let s = 0; s < steps; s++) {
      way += (s % 2 ? 0.75 : -0.75) * (0.6 + dice(f * 13 + s)); const leap = 0.13 + 0.15 * dice(f * 7 + s * 3);
      round += Math.cos(way) * leap * 1.2; high = clamp(high + Math.sin(way) * leap, -0.7, 1.2);
      const to = pen.where(...shellPoint(round, high, 1.02));
      e.beam(from, to, (0.085 * (1 - s / (steps + 1)) + 0.02) * (1 + hurt * 0.25), CRACK_LIGHT, 0.95 + hurt * 0.3);
      if (s === 1 || s === 3) e.beam(to, pen.where(...shellPoint(round + Math.cos(way + 1.2) * 0.16, clamp(high + Math.sin(way + 1.2) * 0.16, -0.7, 1.2), 1.02)), 0.04, CRACK_LIGHT, 0.8);
      from = to;
    }
  }
  e.sprite('star', heart[0], heart[1], heart[2], 0.5 + hurt * 0.7, CRACK_LIGHT, 0.6 + hurt * 0.6, 0.4);
  game.lights.push({ x: heart[0], y: heart[1], z: heart[2] + 0.6, radius: 4, color: CRACK_LIGHT, power: 0.8 + hurt * 1.6, priority: 5 });
}
