// Things you walk up to and use: chests, weapon racks, boon altars, springs, market stalls, the portal.
'use strict';

const BAG_SIZE = 10;

const THINGS = {
  chest: { verb: 'Open the chest', use: openChest, reach: 1.7 },
  rack: { verb: 'Take up this weapon', use: takeWeapon, reach: 1.5 },
  altar: { verb: 'Ask for a boon', use: askBoon, reach: 2.2 },
  spring: { verb: 'Drink from the spring', use: drinkSpring, reach: 2.4 },
  stall: { verb: 'Buy', use: buyGoods, reach: 1.5 },
  portal: { verb: 'Descend', use: (game) => game.descend(), reach: 2.0 },
};

function addThing(room, kind, x, z, o = {}) {
  const t = Object.assign({ kind, x, z, used: false, age: 0, open: 0, reach: THINGS[kind].reach }, o);
  room.things.push(t);
  const solid = { chest: 0.65, altar: 0.95, spring: 1.35, stall: 0.6 }[kind];
  if (solid) { t.block = { x, z, r: solid }; room.blocks.push(t.block); }
  return t;
}

// Fills the quiet rooms when a floor is made.
function stockRoom(game, room) {
  const rng = game.floor.rng, level = game.floor.theme.level, luck = game.hero.stats.luck, { cx, cz } = room;
  if (room.kind === 'start' && game.floor.index === 0) ['blade', 'lance', 'maul', 'fangs', 'wand'].forEach((kind, i) => { if (kind !== 'blade') addThing(room, 'rack', cx + (i - 2.5) * 2.5, cz - 2.6, { item: rollItem(rng, 1, 0, { slot: 'weapon', kind, rarity: 0 }) }); });
  if (room.kind === 'vault') {
    const trap = rng.int(0, 2);
    [-4, 0, 4].forEach((dx, i) => { if (i === trap) room.mimic = { x: cx + dx, z: cz - 1.5 }; else addThing(room, 'chest', cx + dx, cz - 1.5, { rarity: 3, loot: 2 }); });
  }
  if (room.kind === 'shrine') addThing(room, 'altar', cx, cz - 0.5);
  if (room.kind === 'portal') addThing(room, 'portal', room.portalSpot.x, room.portalSpot.z, { asleep: true });
  if (room.kind === 'spring') addThing(room, 'spring', cx, cz);
  if (room.kind === 'market') {
    for (let i = 0; i < 3; i++) { const item = rollItem(rng, level + 1, luck + 1, { least: 1 }); addThing(room, 'stall', cx + (i - 1) * 3, cz - 1.8, { item, price: Math.round(salvageValue(item) * 2.6) }); }
    addThing(room, 'stall', cx - 1.7, cz + 1.7, { goods: 'hp', price: 10 }); addThing(room, 'stall', cx + 1.7, cz + 1.7, { goods: 'mp', price: 7 });
  }
}

function openChest(game, t) {
  t.used = true; game.audio.play('chest'); game.effects.shatter(t.x, 0.9, t.z, RARITIES[t.rarity].rgb, 18);
  const rng = game.rng, level = game.floor.theme.level;
  game.after(0.25, () => {
    for (let i = 0; i < t.loot; i++) game.drops.push(makeDrop('gear', t.x, t.z + 0.6, { item: rollItem(rng, level + 1, game.hero.stats.luck + t.rarity * 0.35, { least: Math.min(2, t.rarity) }), vz: 3, vx: (i - (t.loot - 1) / 2) * 3 }));
    for (let i = 0; i < 5; i++) game.drops.push(makeDrop('shard', t.x, t.z + 0.6, { value: 2 + Math.floor(level / 2) }));
    if (rng.chance(0.5)) game.drops.push(makeDrop('potionHp', t.x, t.z + 0.6));
  });
}
function takeWeapon(game, t, room) {
  const old = game.hero.gear.weapon;
  game.hero.gear.weapon = t.item; t.item = old; game.hero.recount();
  game.audio.play('equip'); game.effects.healMotes(t.x, t.z, rgb('#8fe6ff'), 'star'); game.hud.refreshGear();
  for (const o of room.things) if (o.kind === 'rack') o.age = 0;
}
function askBoon(game, t) { t.used = true; game.audio.play('level'); game.menus.offerBoon('The shrine offers a boon', 'Choose one gift of light'); }
function drinkSpring(game, t) {
  t.used = true; const h = game.hero; h.heal(h.stats.maxHp); h.mp = h.stats.maxMp; h.potions.hp = Math.min(5, h.potions.hp + 1);
  game.audio.play('drink'); game.effects.healMotes(h.x, h.z, rgb('#5cf08a')); game.effects.healMotes(h.x, h.z, rgb('#4aa8ff'), 'star'); game.labels.float(h.x, 2.4, h.z, 'Fully restored', '#8affc0', 1.3);
}
function buyGoods(game, t) {
  const h = game.hero;
  if (h.shards < t.price) { game.audio.play('deny'); game.labels.float(h.x, 2.4, h.z, `Needs ${t.price} shards`, '#9fdcff', 1); return; }
  if (t.goods && h.potions[t.goods] >= 5) { game.audio.play('deny'); return; }
  if (t.item && h.bag.length >= BAG_SIZE && h.gear[t.item.slot]) { game.audio.play('deny'); game.labels.float(h.x, 2.4, h.z, 'Bag is full', '#ffb0b0', 1); return; }
  h.shards -= t.price; game.audio.play('treasure');
  if (t.goods) { h.potions[t.goods]++; t.price = Math.round(t.price * 1.4); return; }
  t.used = true; if (h.gear[t.item.slot]) h.bag.push(t.item); else h.equip(t.item);
  game.hud.showLoot(t.item); t.item = null;
}

function nearestThing(game) {
  const h = game.hero, room = game.room;
  if (!room || room.fighting) return null;
  let best = null, low = Infinity;
  for (const t of room.things) { const d = dist2d(t.x, t.z, h.x, h.z); if (!t.used && !t.asleep && d < t.reach && d < low) { best = t; low = d; } }
  return best;
}
function thingPrompt(t) {
  if (t.kind === 'rack') return `${WEAPONS[t.item.kind].noun}: ${WEAPON_KINDS[t.item.kind]}`;
  if (t.kind === 'stall') return t.goods ? `${t.goods === 'hp' ? 'Health' : 'Mana'} potion, ${t.price} shards` : `${t.item.name}, ${t.price} shards`;
  return THINGS[t.kind].verb;
}

function drawThing(pen, t, game) {
  const time = game.time, e = game.effects; t.open = damp(t.open, t.used ? 1.9 : 0, 7, 1 / 60);
  pen.save().move(t.x, 0, t.z).style(0, 0.3, 0.036);
  if (t.kind === 'chest') {
    const c = RARITIES[t.rarity].rgb; pen.size(1.15); drawChest(pen, t.open, t.rarity);
    if (!t.used) { lightPillar(game, t.x, t.z, c, 0.7); e.decal('rune', t.x, 0.045, t.z, 1.35, c, { power: 1.1, turn: time * 0.4 }); }
    game.lights.push({ x: t.x, y: 1.3, z: t.z + 0.5, radius: 5, color: c, power: t.used ? 1.2 : 3 });
  } else if (t.kind === 'rack' || t.kind === 'stall') {
    pen.put('soft', 0, 0.22, 0, 0.55, 0.24, 0.55, game.floor.theme.stone[0]).mat('metal').put('tube', 0, 0.46, 0, 0.5, 0.05, 0.5, rgb('#ffc34d')).mat('matte');
    if (t.item || t.goods) {
      pen.move(0, 0.95 + Math.sin(time * 2 + t.x) * 0.06, 0).yaw(time * 1.2);
      if (t.goods) pen.mat('crystal').put('ball', 0, 0, 0, 0.27, 0.27, 0.27, rgb(t.goods === 'hp' ? '#ff4a6a' : '#4a8aff'), 0.9).mat('metal').put('tube', 0, 0.3, 0, 0.1, 0.1, 0.1, rgb('#ffd98a')).mat('matte');
      else if (t.item.slot === 'weapon') { pen.move(0, -0.2, 0); drawWeapon(pen, t.item.kind, t.item.rarity, time); } else { pen.size(1.4); drawGearPiece(pen, t.item.slot, RARITIES[t.item.rarity].rgb); }
      const c = t.item ? RARITIES[t.item.rarity].rgb : rgb('#8fd8ff'); e.sprite('glow', t.x, 1.2, t.z, 1.2, c, 0.45); game.lights.push({ x: t.x, y: 1.4, z: t.z, radius: 3.4, color: c, power: 1.5 });
    }
  } else if (t.kind === 'altar') {
    pen.put('tube', 0, 0.16, 0, 1.0, 0.17, 1.0, game.floor.theme.stone[0]).put('tube', 0, 0.42, 0, 0.72, 0.14, 0.72, game.floor.theme.stone[1]).mat('metal').put('ring', 0, 0.56, 0, 0.66, 0.6, 0.66, rgb('#ffc34d')).mat('crystal');
    const k = t.used ? 0.15 : 1; pen.move(0, 1.75 + Math.sin(time * 1.6) * 0.12, 0).yaw(time * 0.8);
    pen.put('gem', 0, 0, 0, 0.42, 0.85, 0.42, rgb('#fff0c0'), 0.8 * k); for (let i = 0; i < 4; i++) pen.save().yaw(i / 4 * TAU + time).put('gem', 0, 0, 0.85, 0.12, 0.24, 0.12, game.floor.theme.glass[i % 2], 0.9 * k).back();
    pen.mat('matte'); e.sprite('glow', t.x, 1.8, t.z, 2.0, rgb('#ffe9b0'), 0.4 * k); e.decal('rune', t.x, 0.05, t.z, 2.4, rgb('#ffe2a0'), { power: 0.7 * k, turn: time * 0.3 }); game.lights.push({ x: t.x, y: 2, z: t.z, radius: 8, color: rgb('#ffe9b0'), power: 3 * k + 0.4 });
  } else if (t.kind === 'spring') {
    const c = rgb('#45ffb0'), k = t.used ? 0.2 : 1;
    pen.put('ring', 0, 0.3, 0, 1.25, 2.4, 1.25, rgb('#7fa3a8')).put('tube', 0, 0.12, 0, 1.3, 0.14, 1.3, rgb('#6b8a96')).mat('crystal').put('tube', 0, 0.34, 0, 1.12, 0.05, 1.12, c, 0.5 * k).put('spire', 0, 0.3, 0, 0.28, 1.7, 0.28, c, 0.9 * k).mat('matte');
    if (!t.used && Math.random() < 0.4) e.spawn({ kind: 'glow', x: t.x + (Math.random() - 0.5) * 1.6, y: 0.4, z: t.z + (Math.random() - 0.5) * 1.6, vy: 1.6, life: 1.1, size: 0.12, color: c, power: 2, drag: 0.2 });
    e.sprite('glow', t.x, 1, t.z, 2.2, c, 0.55 * k); game.lights.push({ x: t.x, y: 1.6, z: t.z, radius: 8, color: c, power: 3.6 * k + 0.3 });
  } else drawPortal(pen, t, game);
  pen.back(); pen.mat('matte');
}

// A standing arch round a whirl of light, built of whatever the floor is built of: the way down.
function drawPortal(pen, t, game) {
  const { theme } = game.floor, time = game.time, e = game.effects, [dark, pale] = theme.arch, [a, b] = theme.glass, open = t.asleep ? 0.8 : Math.min(1, 0.8 + (t.age += 1 / 60) * 0.4);
  pen.put('soft', 0, 0.12, 0, 2.1, 0.14, 0.85, dark).put('soft', 0, 0.3, -0.05, 1.75, 0.12, 0.6, pale);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) { const u = i / 5; pen.save().move(s * (1.62 + Math.sin(u * 2.4) * 0.22 - Math.max(0, u - 0.62) * 2.5), 0.6 + i * 0.62 - Math.max(0, u - 0.7) * 0.6, -0.1).roll(s * (0.1 + u * u * 1.0)).put('rock', 0, 0, 0, 0.42 - u * 0.05, 0.46, 0.42, i % 2 ? pale : dark).back(); }
    pen.mat('crystal').save().move(s * 1.75, 2.6, -0.1).roll(-s * 0.75).put('spire', 0, 0, 0, 0.24, 1.3, 0.24, a, 0.6).back().mat('matte');
  }
  pen.mat('crystal').put('gem', 0, 4.05, 0, 0.42, 0.62, 0.42, b, 0.7).mat('matte');
  e.decal('portal', t.x, 2.0, t.z, 1.62 * easeBack(open), a, { upright: true, power: 0.95 }); e.decal('portal', t.x, 2.0, t.z + 0.03, 1.05 * open, b, { upright: true, power: 0.85, turn: 0 });
  e.decal('disc', t.x, 0.06, t.z + 1, 2.6, a, { power: 0.3 });
  if (Math.random() < (t.asleep ? 0.2 : 0.6)) { const q = Math.random() * TAU; e.spawn({ kind: 'star', x: t.x + Math.cos(q) * 1.6, y: 2 + Math.sin(q) * 1.6, z: t.z + 0.2, vx: -Math.cos(q) * 1.8, vy: -Math.sin(q) * 1.8, vz: 0.6, life: 0.7, size: 0.18, color: Math.random() < 0.5 ? a : b, power: 2.2, drag: 0.1 }); }
  game.lights.push({ x: t.x, y: 2, z: t.z + 1.2, radius: 8, color: a, power: 2.4 * open, priority: 4 });
}
