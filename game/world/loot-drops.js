// What falls to the floor: shards, potions, keys and gear standing in a pillar of its rarity's light.
'use strict';

const DROP_KINDS = {
  shard: { color: rgb('#58d8ff'), magnet: 3.6 }, potionHp: { color: rgb('#ff4a6a'), magnet: 2.2 }, potionMp: { color: rgb('#4a8aff'), magnet: 2.2 },
  keyGold: { color: rgb('#ffcf3a'), magnet: 3 }, keyViolet: { color: rgb('#c05aff'), magnet: 3 }, gear: { color: rgb('#ffffff'), magnet: 0 },
};

function makeDrop(kind, x, z, o = {}) {
  const a = Math.random() * TAU, s = 1.5 + Math.random() * 2.5;
  return Object.assign({ kind, x, z, y: 0.6, r: 0.25, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: 5, age: 0, seed: Math.random() * 9, value: 1 }, o);
}

// Rolls what a slain monster leaves; elites and the mimic always leave gear.
function rollMonsterDrops(game, m) {
  const rng = game.rng, luck = game.hero.stats.luck, level = game.floor.theme.level, out = [], w = m.worth;
  const n = Math.round((1 + rng.next() * 2) * w * (m.elite ? 4 : 1));
  for (let i = 0; i < n; i++) out.push(makeDrop('shard', m.x, m.z, { value: 1 + Math.floor(level / 2) }));
  if (m.elite) out.push(makeDrop('gear', m.x, m.z, { item: rollItem(rng, level + 1, luck + 0.8, { least: 1 }) }));
  else if (m.kind === 'snapchest') out.push(makeDrop('gear', m.x, m.z, { item: rollItem(rng, level + 1, luck + 1, { least: 2 }) }));
  else if (rng.chance(0.11 * w)) out.push(makeDrop('gear', m.x, m.z, { item: rollItem(rng, level, luck) }));
  if (rng.chance(0.055 * w)) out.push(makeDrop('potionHp', m.x, m.z));
  if (rng.chance(0.05 * w)) out.push(makeDrop('potionMp', m.x, m.z));
  return out;
}

// Nor is anything lost behind a pillar or in a corner: it rolls toward the middle of its room until a hero can reach it.
function rollFree(floor, d, dt) {
  const r = floor.rooms.find((q) => d.x > q.x0 && d.x < q.x1 && d.z > q.z0 && d.z < q.z1); if (!r) return;
  const corner = Math.abs(d.x - r.cx) > (r.x1 - r.x0) / 2 - 1.7 && Math.abs(d.z - r.cz) > (r.z1 - r.z0) / 2 - 1.7;
  if (corner || r.blocks.some((b) => dist2d(b.x, b.z, d.x, d.z) < b.r + 0.6)) { const a = Math.atan2(r.cx - d.x, r.cz - d.z + 0.01); d.x += Math.sin(a) * 3 * dt; d.z += Math.cos(a) * 3 * dt; }
}

function updateDrops(game, dt) {
  const hero = game.hero;
  game.drops = game.drops.filter((d) => {
    d.age += dt;
    if (d.vy !== 0 || d.y > 0.35) {
      d.vy -= 15 * dt; d.y += d.vy * dt; moveBody(game.floor, game.room, d, d.vx * dt, d.vz * dt, true);
      if (d.y < 0.35) { d.y = 0.35; d.vy = Math.abs(d.vy) > 2 ? -d.vy * 0.4 : 0; d.vx *= 0.5; d.vz *= 0.5; }
    }
    // Nothing is lost to a pool: what falls in drifts back to dry stone.
    if (game.room && tileAt(game.floor, d.x, d.z) === TILE.pool) { const a = Math.atan2(game.room.cx - d.x, 0.01); d.x += Math.sin(a) * 2.5 * dt; }
    if (d.y <= 0.36) rollFree(game.floor, d, dt);
    const kind = DROP_KINDS[d.kind], gap = dist2d(d.x, d.z, hero.x, hero.z);
    if (d.age < 0.45 || !hero.alive) return true;
    const full = d.kind === 'potionHp' ? hero.potions.hp >= 5 : d.kind === 'potionMp' && hero.potions.mp >= 5;
    if (full) return true;
    if (kind.magnet && gap < kind.magnet) { const k = Math.min(1, dt * 11 / Math.max(gap, 0.4)); d.x += (hero.x - d.x) * k; d.z += (hero.z - d.z) * k; }
    if (gap > (d.kind === 'gear' ? 0.95 : 0.7)) return true;
    return !takeDrop(game, d);
  });
}

function takeDrop(game, d) {
  const h = game.hero, tell = (text, color) => game.labels.float(h.x, 2.3, h.z, text, color, 0.95);
  if (d.kind === 'shard') { h.shards += d.value; game.audio.play('shard'); return true; }
  if (d.kind === 'potionHp' || d.kind === 'potionMp') { const k = d.kind === 'potionHp' ? 'hp' : 'mp'; h.potions[k]++; game.audio.play('pick'); tell(k === 'hp' ? '+1 health potion' : '+1 mana potion', '#ffd0d8'); return true; }
  if (d.kind === 'keyGold' || d.kind === 'keyViolet') {
    const k = d.kind === 'keyGold' ? 'gold' : 'violet'; game.floor.keys[k]++; game.audio.play('key'); game.effects.healMotes(h.x, h.z, DROP_KINDS[d.kind].color, 'star');
    game.banner(k === 'gold' ? 'Gold Key' : 'Violet Key', k === 'gold' ? 'It opens the treasure vault' : 'It opens the way onward'); return true;
  }
  if (h.bag.length >= BAG_SIZE && h.gear[d.item.slot]) { if (d.warned) return false; d.warned = true; game.audio.play('deny'); tell('Bag is full', '#ffb0b0'); return false; }
  game.audio.play(d.item.rarity > 2 ? 'treasure' : 'pick'); game.effects.healMotes(h.x, h.z, RARITIES[d.item.rarity].rgb, 'star');
  if (!h.gear[d.item.slot]) h.equip(d.item); else h.bag.push(d.item);
  game.hud.showLoot(d.item); return true;
}

function drawDrop(pen, d, game) {
  const t = game.time + d.seed, e = game.effects, y = d.y + 0.18 + Math.sin(t * 2.6) * 0.07;
  if (d.kind === 'gear') { drawGearDrop(pen, d, game, t, y); return; }
  const c = DROP_KINDS[d.kind].color;
  pen.save().move(d.x, y, d.z).yaw(t * 2).style(0, 0.4, 0.025);
  if (d.kind === 'shard') pen.mat('crystal').put('gem', 0, 0, 0, 0.12, 0.2, 0.12, c, 1.3);
  else if (d.kind.startsWith('potion')) pen.mat('crystal').put('ball', 0, 0.08, 0, 0.2, 0.2, 0.2, c, 0.9).mat('metal').put('tube', 0, 0.3, 0, 0.08, 0.07, 0.08, rgb('#ffd98a')).put('tube', 0, 0.4, 0, 0.06, 0.05, 0.06, rgb('#7a4a2a'));
  else pen.mat('metal').save().move(0, 0.5, 0).pitch(Math.PI / 2).put('ring', 0, 0, 0, 0.2, 0.32, 0.2, c, 0.6).back().put('tube', 0, 0.12, 0, 0.055, 0.28, 0.055, c, 0.6).put('block', 0.12, -0.08, 0, 0.1, 0.045, 0.045, c, 0.6).put('block', 0.1, 0.04, 0, 0.08, 0.045, 0.045, c, 0.6);
  pen.back(); pen.mat('matte');
  const key = d.kind.startsWith('key');
  e.sprite('glow', d.x, y + 0.1, d.z, key ? 1.3 : 0.55, c, key ? 0.9 : 0.5);
  if (key) { lightPillar(game, d.x, d.z, c, 1); game.lights.push({ x: d.x, y: 1, z: d.z, radius: 5, color: c, power: 3 }); }
}

function drawGearDrop(pen, d, game, t, y) {
  const it = d.item, c = RARITIES[it.rarity].rgb, e = game.effects, k = 0.45 + it.rarity * 0.22;
  pen.save().move(d.x, y + 0.25, d.z).yaw(t * 1.3).style(0, 0.5, 0.03);
  if (it.slot === 'weapon') pen.roll(0.5).move(0, -0.4, 0).size(1.15); else pen.size(1.75);
  if (it.slot === 'weapon') drawWeapon(pen, it.kind, it.rarity, t); else drawGearPiece(pen, it.slot, c);
  pen.back(); pen.mat('matte');
  lightPillar(game, d.x, d.z, c, k);
  e.decal('rune', d.x, 0.045, d.z, 0.95 + it.rarity * 0.12, c, { power: 0.7 + k * 0.3, turn: t * 0.5, solid: 0.65 });
  e.sprite('glow', d.x, y + 0.3, d.z, 1.1 + it.rarity * 0.18, c, 0.2 + k * 0.15);
  if (Math.random() < 0.05 + it.rarity * 0.07) e.spawn({ kind: 'star', x: d.x + Math.random() - 0.5, y: 0.3, z: d.z + Math.random() - 0.5, vy: 1.6 + Math.random(), life: 1, size: 0.17, color: c, power: 2.6, drag: 0.3 });
  game.lights.push({ x: d.x, y: 0.9, z: d.z, radius: 3.4 + it.rarity * 0.5, color: c, power: 1.0 + it.rarity * 0.45 });
}
function drawGearPiece(pen, slot, c) {
  pen.mat('metal');
  if (slot === 'helm') pen.put('dome', 0, 0, 0, 0.26, 0.3, 0.27, rgb('#eef0ff')).put('ring', 0, 0.02, 0, 0.26, 0.32, 0.27, c, 0.5).mat('matte').put('horn', 0, 0.26, 0.05, 0.4, -0.5, 0.4, c, 0.5);
  if (slot === 'armor') pen.put('soft', 0, 0.12, 0, 0.27, 0.28, 0.18, rgb('#e6e9fb')).put('ball', -0.27, 0.3, 0, 0.13, 0.12, 0.14, c, 0.4).put('ball', 0.27, 0.3, 0, 0.13, 0.12, 0.14, c, 0.4).put('gem', 0, 0.16, 0.18, 0.08, 0.12, 0.05, c, 2);
  if (slot === 'boots') for (const s of [-1, 1]) pen.put('soft', s * 0.13, 0.15, -0.04, 0.09, 0.18, 0.1, rgb('#d8dcf4')).put('soft', s * 0.13, 0.02, 0.05, 0.1, 0.09, 0.18, c, 0.4);
  if (slot === 'charm') pen.save().pitch(Math.PI / 2).put('ring', 0, 0, -0.18, 0.2, 0.35, 0.2, rgb('#ffd66a')).back().mat('crystal').put('gem', 0, 0.0, 0, 0.13, 0.2, 0.13, c, 1.8);
  pen.mat('matte');
}
function lightPillar(game, x, z, c, power) {
  game.effects.beam([x, 0, z], [x, 3.0 + power, z], 0.34, c, 0.5 * power + 0.25);
}
