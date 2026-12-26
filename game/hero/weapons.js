// Five weapon families, each with its own reach, rhythm and shape of blow, plus how each one looks in the hand.
'use strict';

const WEAPON_KINDS = { blade: 'sweeping arcs', lance: 'piercing thrusts', maul: 'crater slams', fangs: 'flurry', wand: 'bent light' };

const WEAPONS = {
  blade: { noun: 'Blade', rate: 0.34, power: 1, reach: 2.75, span: 1.05, push: 3.4, crit: 0.04, hint: 'Three-step combo; the third sweep hits half again as hard.' },
  lance: { noun: 'Lance', rate: 0.44, power: 1.2, reach: 4.6, width: 0.62, push: 2.4, crit: 0.08, hint: 'Pierces everything in a long line.' },
  maul: { noun: 'Maul', rate: 0.86, power: 2.25, reach: 1.9, radius: 2.25, push: 6.5, crit: 0, hint: 'Slams a crater that stuns and rings every crystal near.' },
  fangs: { noun: 'Twinfangs', rate: 0.17, power: 0.52, reach: 2.1, span: 0.85, push: 0.9, crit: 0.14, hint: 'A blur of cuts with a high critical chance.' },
  wand: { noun: 'Prismwand', rate: 0.36, power: 0.86, speed: 17, push: 1.6, crit: 0.05, hint: 'Bolts that split in three when they pass through a crystal.' },
};

// Starts a blow: the swing pose now, the hit a beat later so it lands where the weapon does.
function swingWeapon(game, hero) {
  const kind = hero.weaponKind(), w = WEAPONS[kind], rate = w.rate / hero.stats.haste;
  hero.combo = hero.sinceSwing < rate + 0.42 ? (hero.combo + 1) % 3 : 0;
  hero.sinceSwing = 0; hero.swing = 0; hero.swingTime = rate; hero.cooldown = rate;
  hero.lungeTime = 0.09; hero.lungeDir = hero.aim;
  game.audio.play('swing', kind === 'maul' ? 0.6 : kind === 'fangs' ? 1.5 : 1);
  game.after(rate * (kind === 'maul' ? 0.42 : 0.2), () => { if (hero.alive) landBlow(game, hero, kind, w); });
}

function landBlow(game, hero, kind, w) {
  const finisher = hero.combo === 2, power = hero.power() * w.power * (finisher ? 1.5 : 1), dir = hero.aim, color = hero.weaponColor();
  const fx = Math.sin(dir), fz = Math.cos(dir), fight = { kind: 'steel', color, dir, push: w.push * (finisher ? 1.6 : 1), crit: w.crit };
  if (kind === 'wand') {
    game.shoot({ x: hero.x + fx * 0.8, z: hero.z + fz * 0.8, dir, speed: w.speed, damage: power, radius: 0.3, color, look: 'bolt', life: 1.1, bend: true, fight });
    if (finisher) for (const s of [-0.2, 0.2]) game.shoot({ x: hero.x + fx * 0.8, z: hero.z + fz * 0.8, dir: dir + s, speed: w.speed, damage: power * 0.6, radius: 0.26, color, look: 'bolt', life: 1.1, bend: true, fight });
    game.effects.flashLight(hero.x + fx, 1, hero.z + fz, color, 3, 4, 0.12);
    return;
  }
  let within, hitCount = 0;
  if (kind === 'lance') {
    const ex = hero.x + fx * w.reach, ez = hero.z + fz * w.reach;
    within = (x, z, r) => segmentDistance(x, z, hero.x + fx * 0.3, hero.z + fz * 0.3, ex, ez) < w.width + r;
    game.effects.ray([hero.x + fx * 0.6, 0.85, hero.z + fz * 0.6], [ex, 0.85, ez], finisher ? 0.7 : 0.45, color, 0.16);
  } else if (kind === 'maul') {
    const cx = hero.x + fx * w.reach, cz = hero.z + fz * w.reach, radius = w.radius * (finisher ? 1.35 : 1);
    within = (x, z, r) => dist2d(x, z, cx, cz) < radius + r;
    fight.stun = 0.45; game.effects.shockwave(cx, cz, radius * 1.15, color); game.effects.puff(cx, 0.2, cz, [0.35, 0.3, 0.4], 7); game.camera.shake(0.36); game.audio.play('slam');
  } else {
    const reach = w.reach * (finisher ? 1.15 : 1), span = w.span * (finisher ? 1.4 : 1);
    within = (x, z, r) => { const d = dist2d(x, z, hero.x, hero.z); return d < reach + r && Math.abs(angleDelta(dir, Math.atan2(x - hero.x, z - hero.z))) < span + r / Math.max(d, 0.6); };
    game.effects.slashArc(hero.x, hero.z, dir, reach + 0.25, span, color, kind === 'fangs' ? 0.13 : 0.21);
  }
  for (const m of [...game.monsters]) if (m.alive && m.spawning <= 0 && within(m.x, m.z, m.r)) { game.hurtMonster(m, power, fight); hitCount++; }
  hitCount += strikeScenery(game, within, power / hero.power());
  if (hitCount) { game.hitStop(finisher || kind === 'maul' ? 0.06 : 0.028); game.camera.shake(finisher ? 0.22 : 0.12); }
  hero.strikes++;
  if (hero.perk('echo') && hero.strikes % 4 === 0) echoBeam(game, hero, power, color);
}

// Urns break and crystals ring for anything that reaches them.
function strikeScenery(game, within, power) {
  const room = game.room; let n = 0;
  if (!room) return 0;
  for (const u of [...room.urns]) if (within(u.x, u.z, u.r)) { game.breakUrn(room, u); n++; }
  for (const c of room.crystals) if (within(c.x, c.z, 0.5)) { strikeCrystal(game, room, c, Math.max(0.9, power)); n++; }
  return n;
}
function echoBeam(game, hero, power, color) {
  const a = [hero.x, 0.9, hero.z], ex = hero.x + Math.sin(hero.aim) * 9, ez = hero.z + Math.cos(hero.aim) * 9;
  game.effects.ray(a, [ex, 0.9, ez], 0.55, color, 0.35);
  for (const m of [...game.monsters]) if (m.alive && segmentDistance(m.x, m.z, hero.x, hero.z, ex, ez) < m.r + 0.5) game.hurtMonster(m, power * 0.9, { kind: 'beam', color, dir: hero.aim, push: 1 });
}

// Draws the weapon with its grip at the pen and its head along +Y.
function drawWeapon(pen, kind, rarity, time) {
  const glow = RARITIES[rarity].rgb, steel = rgb('#dfe9ff'), gold = rgb('#ffc34d'), grip = rgb('#5b2f3c'), heat = 0.25 + rarity * 0.22;
  if (kind === 'blade') {
    pen.put('tube', 0, 0, 0, 0.05, 0.2, 0.05, grip); pen.mat('metal').put('block', 0, 0.22, 0, 0.27, 0.055, 0.08, gold).put('blade', 0, 0.26, 0, 0.21, 1.42, 0.24, steel, 0.08);
    pen.mat('crystal').put('blade', 0, 0.3, 0, 0.085, 1.15, 0.42, glow, heat + 0.3).put('gem', 0, -0.24, 0, 0.08, 0.1, 0.08, glow, heat);
  } else if (kind === 'lance') {
    pen.put('tube', 0, 0.35, 0, 0.045, 1.15, 0.045, grip); pen.mat('metal').put('tube', 0, 1.3, 0, 0.08, 0.12, 0.08, gold).put('blade', 0, 1.4, 0, 0.27, 0.95, 0.3, steel, 0.08);
    pen.mat('crystal').put('blade', 0, 1.46, 0, 0.11, 0.7, 0.5, glow, heat + 0.3); pen.mat('matte').put('drape', 0, 1.3, 0, 0.13, 0.5, 0.4, glow, 0.2);
  } else if (kind === 'maul') {
    pen.put('tube', 0, 0.35, 0, 0.06, 0.8, 0.06, grip); pen.mat('metal').put('block', 0, 1.25, 0, 0.3, 0.3, 0.5, rgb('#b9c3e6')).put('block', 0, 1.25, 0, 0.34, 0.12, 0.54, gold);
    pen.mat('crystal').save().pitch(Math.PI / 2).put('spire', 0, 0.42 , -1.25, 0.24, 0.5, 0.24, glow, heat + 0.3).back().save().pitch(-Math.PI / 2).put('spire', 0, 0.42, 1.25, 0.24, 0.5, 0.24, glow, heat + 0.3).back();
  } else if (kind === 'fangs') {
    pen.put('tube', 0, 0, 0, 0.05, 0.13, 0.05, grip); pen.mat('metal').put('block', 0, 0.15, 0, 0.14, 0.04, 0.07, gold).put('blade', 0, 0.18, 0, 0.17, 0.85, 0.22, steel, 0.08);
    pen.mat('crystal').put('blade', 0, 0.2, 0, 0.07, 0.7, 0.4, glow, heat + 0.3);
  } else {
    pen.put('tube', 0, 0.3, 0, 0.05, 0.85, 0.05, grip); pen.mat('metal').put('horn', 0.1, 1.1, 0, 0.35, 0.5, 0.35, gold).save().yaw(Math.PI).put('horn', 0.1, 1.1, 0, 0.35, 0.5, 0.35, gold).back();
    pen.mat('crystal').save().move(0, 1.52 + Math.sin(time * 3) * 0.03, 0).yaw(time * 2).put('gem', 0, 0, 0, 0.17, 0.27, 0.17, glow, heat + 0.7).back();
  }
  pen.mat('matte');
}
