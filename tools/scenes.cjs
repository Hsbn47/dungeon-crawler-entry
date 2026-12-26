// The four entry scenes, in the order the page shows them. Each string runs in the page after the helpers in capture.cjs.
module.exports = {
  // A portal hall in full swing: hero in the middle, every kind of monster round it, crystals and portal burning.
  '1-portal-hall': `
    const h = begin(12, 0, 5); wear(h, [['weapon', 4, 'blade'], ['helm', 2], ['armor', 3], ['boots', 1], ['charm', 2]]);
    for (const r of g.floor.rooms) if (r.id < 6) r.seen = r.cleared = true, r.reveal = 1;
    const r = g.floor.rooms.find((q) => q.kind === 'portal'), c = [r.cx, r.cz]; enter(r, false, c[0], c[1] + 0.9);
    for (let i = 0; i < 6; i++) h.bag.push(rollItem(g.rng, 5, 1.2)); h.shards = 86; h.kills = 47; h.xp = h.xpNeeded() * 0.62; h.hp *= 0.84; h.skillRest.comet = 2.2;
    look(c[0], c[1], 18.4);
    place('wobblet', c[0] - 2.5, c[1] + 2.5); place('snikkit', c[0] + 1.0, c[1] + 3.3, { hp: 4 }); place('rattlebow', c[0] - 3.5, c[1] - 1.7); place('grumblok', c[0] + 3.5, c[1] - 1.1, { elite: 'savage', hp: 2 });
    place('hexwick', c[0] - 1.9, c[1] - 2.9); place('cairnback', c[0] - 4.5, c[1] + 1.2); place('cindrake', c[0] + 4.0, c[1] + 2.3, { hp: 3 });
    settle(); g.drops.push(makeDrop('gear', c[0] - 1.5, c[1] + 4.3, { item: rollItem(g.rng, 5, 0, { slot: 'charm', rarity: 4 }), vx: 0, vz: 0, vy: 0, y: 0.35 }));
    aim(c[0] + 2.4, c[1] + 2.8); run(0.05); g.input.held.attack = true; run(0.17);`,
  // A cleared crossroads on the second floor: loot of every rarity on the stones, four doors, a key.
  '2-loot-crossroads': `
    const h = begin(13, 1, 7); wear(h, [['weapon', 3, 'lance'], ['helm', 2], ['armor', 2], ['boots', 3], ['charm', 1]]);
    const r = g.floor.rooms.find((q) => Object.keys(q.gates).length === 4 && q.kind === 'battle'), c = [r.cx, r.cz];
    for (const n of g.floor.rooms) if (n.id < 7 && n.kind !== 'portal' && n.kind !== 'vault') n.seen = n.cleared = true, n.reveal = 1; enter(r, true, c[0] - 0.4, c[1] + 1.2);
    for (let i = 0; i < 7; i++) h.bag.push(rollItem(g.rng, 7, 1.4)); h.shards = 143; h.kills = 88; h.xp = h.xpNeeded() * 0.4;
    look(c[0], c[1] - 0.6, 20);
    const chest = addThing(r, 'chest', c[0], c[1] - 2.6, { rarity: 4, loot: 0 }); chest.used = true; chest.open = 1.9;
    const put = (x, z, slot, rarity, kind) => g.drops.push(makeDrop('gear', c[0] + x, c[1] + z, { item: rollItem(g.rng, 7, 0, { slot, rarity, kind }), vx: 0, vz: 0, vy: 0, y: 0.35 }));
    put(-2.6, -1.4, 'weapon', 4, 'maul'); put(2.6, -1.2, 'armor', 3); put(-4.4, 1.0, 'helm', 2); put(4.0, 1.4, 'boots', 1); put(-2.8, 3.4, 'charm', 4); put(2.4, 3.6, 'weapon', 3, 'wand');
    g.drops.push(makeDrop('keyGold', c[0] + 1.1, c[1] - 0.2, { vx: 0, vz: 0, vy: 0, y: 0.35, age: -9 })); for (let i = 0; i < 9; i++) g.drops.push(makeDrop('shard', c[0] + Math.sin(i) * 5, c[1] + Math.cos(i * 1.7) * 3, { age: -9 }));
    settle(); aim(c[0] - 1.4, c[1] + 4); run(0.6); g.hud.showLoot(rollItem(g.rng, 8, 0, { slot: 'weapon', rarity: 4, kind: 'blade' }));`,
  // The drowned choir: Prism Nova goes off in a crowd while refracted light rakes the room.
  '3-refraction-fight': `
    const h = begin(14, 2, 8); wear(h, [['weapon', 4, 'blade'], ['helm', 3], ['armor', 3], ['boots', 2], ['charm', 4]]);
    const r = g.floor.rooms.find((q) => q.kind === 'battle' && q.crystals.length === 6), c = [r.cx, r.cz];
    for (const n of g.floor.rooms) if (n.id < 6) n.seen = n.cleared = true, n.reveal = 1; enter(r, false, c[0], c[1] + 0.4);
    for (let i = 0; i < 8; i++) h.bag.push(rollItem(g.rng, 9, 1.6)); h.shards = 211; h.kills = 134; h.xp = h.xpNeeded() * 0.8; h.hp *= 0.68; h.mp *= 0.7; h.level = 9; h.potions = { hp: 4, mp: 3 };
    look(c[0], c[1] + 0.2, 18.4);
    for (const [k, x, z, o] of [['grumblok', 3.0, -0.9, { hp: 1.6 }], ['wobblet', -2.6, 1.9, { hp: 3 }], ['snikkit', -3.0, -0.8, { hp: 3 }], ['hexwick', 1.0, -2.9, { hp: 3 }], ['cairnback', 3.6, 2.0], ['rattlebow', -3.3, -2.5, { hp: 3 }], ['cindrake', -1.4, -2.9, { hp: 3 }], ['snikkit', 1.4, 3.0, { hp: 3 }], ['wobblet', -0.9, 3.4, { hp: 3 }]]) place(k, c[0] + x, c[1] + z, o);
    settle(); aim(c[0] + 1.4, c[1] + 3); run(0.05); h.skillRest.comet = 2.6; h.dashCharges = 0; h.dashRest = 0.5; strikeCrystal(g, r, r.crystals[2], 0.8); run(0.12); g.input.press('nova'); run(0.2);`,
  // The throne: Korundrax raises its claws, shell up, the hero mid-swing under its own health bar.
  '4-boss-korundrax': `
    const h = begin(15, 3, 11); wear(h, [['weapon', 4, 'blade'], ['helm', 4], ['armor', 3], ['boots', 3], ['charm', 4]]);
    for (const n of g.floor.rooms) n.seen = n.cleared = true, n.reveal = 1;
    const r = g.floor.rooms.find((q) => q.kind === 'boss'), c = [r.cx, r.cz]; enter(r, false, c[0] - 1.5, c[1] + 4.3); startBoss(g, r); g.hud.showBanner('', '', 0);
    const b = g.boss; b.spawning = 0; b.x = c[0] + 0.5; b.z = c[1] + 0.1; b.face = 0; b.hp = b.maxHp * 0.58; b.phase = 2; b.shell = 0; for (let i = 0; i < 8; i++) h.bag.push(rollItem(g.rng, 11, 2)); h.hp *= 0.62; h.shards = 268; h.kills = 201; h.xp = h.xpNeeded() * 0.5; h.skillRest.nova = 3.4; h.mp *= 0.55;
    look(c[0], c[1] + 0.1, 17.6); settle(); aim(b.x, b.z); run(0.2); b.wait = -1; run(0.42); strikeCrystal(g, r, r.crystals[1], 1); run(0.08); h.stats.crit = 1; g.input.held.attack = true; run(0.18);`,
};
