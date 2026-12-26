// What happens when you cross a threshold: gates seal, waves arrive, rooms are won, and what winning gives.
'use strict';

// Spends the floor's monster budget on a wave; later floors and deeper rooms spend more.
function rollWave(floor, room, rng, share) {
  const cost = { wobblet: 1, snikkit: 1.2, rattlebow: 1.4, hexwick: 2.1, grumblok: 2.6, cindrake: 2.4, cairnback: 3.2 };
  let left = (floor.theme.budget + room.depth * 0.5) * share; const kinds = [];
  while (left > 0.6 && kinds.length < 9) {
    const open = floor.theme.kinds.filter(([k]) => cost[k] <= left + 0.5 && kinds.filter((q) => q === k).length < 4);
    if (!open.length) break;
    const k = rng.weighted(open); kinds.push(k); left -= cost[k];
  }
  return kinds;
}

// A chest never lands in a doorway.
function chestSpot(game, room) {
  let spot; for (let i = 0; i < 20; i++) { spot = spawnSpot(game.floor, room, game.hero, game.rng, 0, 1); if (Object.values(room.gates).every((g) => dist2d(spot.x, spot.z, g.x, g.z) > 3.4)) break; }
  return spot;
}
function spawnSpot(floor, room, hero, rng, i, n) {
  for (let tries = 0; tries < 40; tries++) {
    const a = (i + rng.next()) / n * TAU, k = rng.range(0.45, 0.95), x = room.cx + Math.sin(a) * (room.w / 2 - 1.8) * k, z = room.cz + Math.cos(a) * (room.d / 2 - 1.6) * k;
    if (dist2d(x, z, hero.x, hero.z) > 4.2 && tileAt(floor, x, z) === TILE.floor && !room.blocks.some((b) => dist2d(b.x, b.z, x, z) < b.r + 1)) return { x, z };
  }
  return { x: room.cx, z: room.cz };
}

function startEncounter(game, room) {
  const { floor, rng } = game;
  room.fighting = true; room.wave = 0; game.audio.play('seal'); game.audio.mood = room.kind === 'boss' ? 'boss' : 'fight';
  if (room.kind === 'boss') { startBoss(game, room); return; }
  const hard = room.kind === 'elite' || room.kind === 'portal';
  room.waves = [rollWave(floor, room, rng, hard ? 0.55 : 0.62), rollWave(floor, room, rng, hard ? 0.4 : 0.55)];
  if (room.kind === 'battle' && floor.index > 0 && rng.chance(0.5)) room.waves.push(rollWave(floor, room, rng, 0.45));
  if (hard) game.banner(room.kind === 'elite' ? 'Elite lair' : 'Portal guardian', room.kind === 'elite' ? 'Its keeper holds the Violet Key' : 'Defeat it to wake the portal');
  sendWave(game, room);
  if (hard) {
    const heavy = floor.index === 0 ? ['snikkit', 'wobblet', 'rattlebow'] : ['grumblok', 'cairnback', 'cindrake', 'hexwick'], kind = room.kind === 'portal' ? floor.index === 0 ? 'grumblok' : 'cairnback' : rng.pick(heavy);
    const boss = game.addMonster(kind, room.cx, room.cz - 1.5, { elite: rng.pick(Object.keys(ELITE_AFFIXES)), hp: floor.index === 0 && kind === 'grumblok' ? 0.7 : 1 });
    boss.spawning = 1.1; game.audio.play('roar', 1.1);
  }
}
function sendWave(game, room) {
  const kinds = room.waves[room.wave++];
  kinds.forEach((k, i) => {
    const p = spawnSpot(game.floor, room, game.hero, game.rng, i, kinds.length);
    game.after(i * 0.12, () => { if (room.fighting) game.addMonster(k, p.x, p.z); });
  });
  room.pendingSpawn = 0.3 + kinds.length * 0.12;
}
function startBoss(game, room) {
  const boss = game.boss = game.addMonster('korundrax', room.cx, room.cz - 4.5, { worth: 0 });
  boss.spawning = 1.6; boss.face = 0; KORUNDRAX.begin(boss, game);
  game.banner('KORUNDRAX', 'the Light-Eater', 2.6); game.audio.play('roar', 0.5); game.camera.shake(0.9);
}

function updateEncounter(game, room, dt) {
  const hero = game.hero, inside = hero.x > room.x0 + 1.1 && hero.x < room.x1 - 1.1 && hero.z > room.z0 + 1.1 && hero.z < room.z1 - 1.1;
  if (!room.fighting && !room.cleared && inside) startEncounter(game, room);
  if (room.mimic && inside) { const m = game.addMonster('snapchest', room.mimic.x, room.mimic.z); m.spawning = 0; m.face = 0; room.mimic = null; }
  if (!room.fighting) return;
  room.pendingSpawn = (room.pendingSpawn || 0) - dt;
  callStragglers(game, room, dt);
  if (room.kind === 'boss' || room.pendingSpawn > 0) return;
  if (game.monsters.length <= (room.wave < room.waves.length ? 1 : 0)) { if (room.wave < room.waves.length) sendWave(game, room); else winRoom(game, room); }
}

// A room can always be won: if no blow has landed for a while, monsters out of reach are pulled back into the fight.
function callStragglers(game, room, dt) {
  room.quiet = (room.quiet || 0) + dt;
  if (room.quiet < 14 || room.kind === 'boss') return;
  room.quiet = 0;
  game.monsters.forEach((m, i) => { const p = spawnSpot(game.floor, room, game.hero, game.rng, i, game.monsters.length); game.effects.puff(m.x, 0.6, m.z, rgb('#a24bff'), 6); m.x = p.x; m.z = p.z; m.y = 0; m.go('enter'); m.spawning = 0.7; });
}

function winRoom(game, room) {
  room.fighting = false; room.cleared = true; room.rosette[3] = 1.1; game.audio.play('cleared'); game.audio.mood = 'calm';
  game.effects.lay('shock', room.cx, room.cz, 7, game.floor.theme.glass[0], 0.9, { y: 0.1, grow: 1, sweep: true, power: 2.4 });
  const h = game.hero; h.heal(h.stats.maxHp * 0.08); h.mp = Math.min(h.stats.maxMp, h.mp + h.stats.maxMp * 0.3);
  if (room.holdsKey) game.drops.push(makeDrop(room.holdsKey === 'gold' ? 'keyGold' : 'keyViolet', room.cx, room.cz, { vx: 0, vz: 0 }));
  if (room.kind === 'portal') { room.things.find((t) => t.kind === 'portal').asleep = false; game.banner('The portal wakes', 'Step through when you are ready'); }
  else { game.banner('Room cleared', room.holdsKey ? 'A key gleams in the middle of the room' : '', 1.3); if (room.kind === 'elite' || game.rng.chance(0.55)) { const spot = chestSpot(game, room); addThing(room, 'chest', spot.x, spot.z, { rarity: room.kind === 'elite' ? 3 : 1, loot: 1 }); } }
}

// Which room the hero stands in, which gates are shut, and what has been seen of the floor.
function trackRooms(game, dt) {
  const { floor, hero } = game, room = floor.rooms.find((r) => hero.x > r.x0 - 0.2 && hero.x < r.x1 + 0.2 && hero.z > r.z0 - 0.2 && hero.z < r.z1 + 0.2) || null;
  if (room && room !== game.room) { game.room = room; if (!room.seen) { room.seen = true; game.enteredRoom(room); } }
  for (const r of floor.rooms) {
    r.reveal = damp(r.reveal, r.seen ? 1 : 0, 5, dt);
    for (const side in r.gates) {
      const g = r.gates[side], shut = r.fighting || !!g.link.lock;
      g.shut = damp(g.shut, shut ? 1 : 0, 9, dt);
      if (g.link.lock && dist2d(g.x, g.z, hero.x, hero.z) < 2.6 && !r.fighting) tryUnlock(game, g);
    }
  }
  for (const h of floor.halls) h.reveal = damp(h.reveal, floor.rooms[h.link.a].seen || floor.rooms[h.link.b].seen ? 1 : 0, 5, dt);
}
function tryUnlock(game, g) {
  const kind = g.link.lock;
  if (lacksKey(game, kind)) { if (game.time > (game.lockNag || 0)) { game.lockNag = game.time + 3; game.audio.play('deny'); game.labels.float(g.x, 2.8, g.z, kind === 'gold' ? 'Needs the Gold Key' : 'Needs the Violet Key', kind === 'gold' ? '#ffd45a' : '#d78aff', 1.3); } return; }
  game.floor.keys[kind]--; g.link.lock = null; game.audio.play('unlock'); game.effects.shatter(g.x, 1.2, g.z, rgb(kind === 'gold' ? '#ffc62e' : '#c04bff'), 34); game.camera.shake(0.25);
}
function lacksKey(game, kind) { return game.floor.keys[kind] <= 0; }
