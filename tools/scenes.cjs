// The four entry scenes, one per floor, in the order the page shows them. Each string runs in the page after the helpers in capture.cjs.
module.exports = {
  // Bloomglass Hollow: the hero before the waking portal, flanked by four of its guardians.
  '1-portal-hall': `
    const h = begin(17, 0, 5); wear(h, [['weapon', 4, 'blade'], ['helm', 2], ['armor', 3], ['boots', 1], ['charm', 2]]);
    for (const r of g.floor.rooms) if (r.id < 6) r.seen = r.cleared = true, r.reveal = 1;
    const r = g.floor.rooms.find((q) => q.kind === 'portal'), c = [r.portalSpot.x, r.portalSpot.z + 4.1]; enter(r, false, c[0], c[1]);
    for (let i = 0; i < 6; i++) h.bag.push(rollItem(g.rng, 5, 1.2)); h.xp = h.xpNeeded() * 0.62; h.hp *= 0.84; h.skillRest.comet = 2.2;
    look(c[0], c[1] - 1.9, 17.4);
    const pack = [place('wobblet', c[0] - 3.4, c[1] + 1.5), place('snikkit', c[0] + 3.3, c[1] + 1.9), place('rattlebow', c[0] - 5.0, c[1] - 1.7), place('grumblok', c[0] + 4.9, c[1] - 1.5, { wait: 9 })];
    settle(); aim(c[0] + 0.9, c[1] + 4); run(0.05); g.input.held.attack = true; run(0.16); pack.forEach((m, i) => { m.face = [0.7, -0.6, 0.6, -0.5][i]; });`,
  // Thunderfrost Vault: a cleared crossroads, its chest just opened, three finds on the ice and doors onward.
  '2-loot-crossroads': `
    const h = begin(24, 1, 7); wear(h, [['weapon', 3, 'lance'], ['helm', 2], ['armor', 2], ['boots', 3], ['charm', 1]]);
    const r = g.floor.rooms[4], c = [r.cx, r.cz];
    for (const n of g.floor.rooms) if (n.id < 7 && n.kind !== 'portal' && n.kind !== 'vault') n.seen = n.cleared = true, n.reveal = 1; enter(r, true, c[0] - 0.2, c[1] + 2.7);
    for (let i = 0; i < 7; i++) h.bag.push(rollItem(g.rng, 7, 1.4)); h.xp = h.xpNeeded() * 0.4;
    look(c[0], c[1] - 0.3, 20.5);
    const chest = addThing(r, 'chest', c[0], c[1] - 1.7, { rarity: 4, loot: 0 }); chest.used = true; chest.open = 1.9;
    const put = (x, z, slot, rarity, kind) => g.drops.push(makeDrop('gear', c[0] + x, c[1] + z, { item: rollItem(g.rng, 7, 0, { slot, rarity, kind }), vx: 0, vz: 0, vy: 0, y: 0.35 }));
    put(-3.9, -0.6, 'weapon', 4, 'maul'); put(3.9, -0.5, 'armor', 3); put(3.4, 3.4, 'helm', 2);
    g.drops.push(makeDrop('keyGold', c[0] - 4.6, c[1] + 3.4, { vx: 0, vz: 0, vy: 0, y: 0.35, age: -9 }));
    settle(); aim(c[0] - 1, c[1] + 5); run(0.6); g.hud.showLoot(rollItem(g.rng, 8, 0, { slot: 'weapon', rarity: 3, kind: 'lance' }));`,
  // The Gilded Abyss: one leap of refracted light, one nova, four monsters taking both.
  '3-refraction-fight': `
    const h = begin(26, 2, 8); wear(h, [['weapon', 4, 'blade'], ['helm', 3], ['armor', 3], ['boots', 2], ['charm', 4]]);
    const r = g.floor.rooms[6], c = [r.cx, r.cz];
    for (const n of g.floor.rooms) if (n.id < 6) n.seen = n.cleared = true, n.reveal = 1; enter(r, false, c[0] - 0.2, c[1] + 1.0);
    for (let i = 0; i < 8; i++) h.bag.push(rollItem(g.rng, 9, 1.6)); h.level = 9; h.xp = h.xpNeeded() * 0.8; h.hp *= 0.68; h.mp *= 0.7; h.potions = { hp: 4, mp: 3 };
    look(c[0], c[1] - 0.5, 18);
    for (const [k, x, z, hp] of [['cairnback', 3.1, 1.9, 6], ['hexwick', 1.5, -3.1, 14], ['wobblet', -3.5, 1.5, 20], ['cindrake', -2.0, -3.0, 14]]) place(k, c[0] + x, c[1] + z, { hp });
    settle(); aim(c[0] + 2.6, c[1] + 1.9); run(0.03); h.skillRest.comet = 2.6; h.dashCharges = 0; h.dashRest = 0.5; h.stats.beamSplit = 1; h.stats.beamHops = 0; for (const q of r.crystals) q.cool = 2; r.crystals[0].cool = 0;
    g.input.held.attack = true; run(0.02); g.input.press('nova'); run(0.1); r.crystals[0].cool = 0; strikeCrystal(g, r, r.crystals[0], 0.8, 0, new Set([r.crystals[2], r.crystals[3]])); run(0.12); g.monsters.forEach((m, i) => { m.face = [-0.75, -0.2, 0.9, 0.3][i]; });`,
  // Throne of the Unlight: refracted light strikes the ruby shell and cracks it open, the hero small beneath.
  '4-boss-korundrax': `
    const h = begin(15, 3, 11); wear(h, [['weapon', 4, 'blade'], ['helm', 4], ['armor', 3], ['boots', 3], ['charm', 4]]);
    for (const n of g.floor.rooms) n.seen = n.cleared = true, n.reveal = 1;
    const r = g.floor.rooms.find((q) => q.kind === 'boss'), c = [r.cx, r.cz]; enter(r, false, c[0] - 3.0, c[1] + 5.0); startBoss(g, r); g.hud.showBanner('', '', 0);
    const b = g.boss; b.spawning = 0; b.x = c[0] + 0.3; b.z = c[1] - 0.6; b.face = 0; b.hp = b.maxHp * 0.58; b.phase = 2; growShell(b, 3); b.grown = 1; b.wait = 9;
    for (let i = 0; i < 8; i++) h.bag.push(rollItem(g.rng, 11, 2)); h.hp *= 0.62; h.xp = h.xpNeeded() * 0.5; h.skillRest.nova = 3.4; h.mp *= 0.55;
    look(c[0], c[1] + 0.3, 21.5); settle(); aim(b.x, b.z); run(0.2); h.stats.beamSplit = 1; h.stats.beamHops = 0; strikeCrystal(g, r, r.crystals[0], 1, 0, new Set(r.crystals.filter((q, i) => i !== 0 && i !== 3))); run(0.13);`,
};
