// The four entry scenes, one per floor, in the order the page shows them. Each string runs in the page after the helpers in capture.cjs.
module.exports = {
  // Bloomglass Hollow, the hero before the portal: one cut wakes a crystal, and its light leaps to the next and burns the hexwick between them.
  '1-portal-hall': `
    const h = begin(4, 0, 1); wear(h, [['weapon', 4, 'blade'], ['helm', 2], ['armor', 2], ['boots', 1], ['charm', 2]]); grow(h, 4);
    const r = g.floor.rooms.find((q) => q.kind === 'portal'), P = r.portalSpot, at = (x, z) => [P.x + x, P.z + z];
    for (const n of g.floor.rooms) if (n.id < r.id) n.seen = n.cleared = true, n.reveal = 1;
    for (let i = 0; i < 6; i++) h.bag.push(rollItem(g.rng, 5, 1.2)); h.xp = h.xpNeeded() * 0.62; h.hp *= 0.84; h.skillRest.comet = 2.2;
    enter(r, false, ...at(0.6, 1.5)); look(P.x + 0.4, P.z + 2.3, 13.4);
    const pack = [[place('hexwick', ...at(-1.0, 3.9)), 0.35], [place('snikkit', ...at(5.2, 5.5)), -0.8], [place('rattlebow', ...at(-4.8, 3.0)), 0.6]];
    for (let i = 0; i < 3; i++) Math.random(); aim(...at(3, 3.6)); settle(); run(0.03); g.input.held.attack = true; run(0.105); pack.forEach(([m, face]) => { m.face = face; });`,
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
  // The Gilded Abyss: a lance thrust wakes one crystal and Prism Nova two more, so light runs all six and burns three monsters at once.
  '3-refraction-fight': `
    const h = begin(1, 2, 3); wear(h, [['weapon', 2, 'lance'], ['helm', 3], ['armor', 3], ['boots', 2], ['charm', 2]]); grow(h, 7);
    const r = g.floor.rooms[4], at = (x, z) => [r.cx + x, r.cz + z];
    for (const n of g.floor.rooms) if (n.id < 6) n.seen = n.cleared = true, n.reveal = 1;
    for (let i = 0; i < 8; i++) h.bag.push(rollItem(g.rng, 9, 1.6)); h.xp = h.xpNeeded() * 0.8; h.hp *= 0.68; h.mp *= 0.9; h.potions = { hp: 4, mp: 3 };
    enter(r, false, ...at(-0.3, 1.5)); look(r.cx - 0.2, r.cz - 0.05, 17.1);
    const pack = [[place('cairnback', ...at(5.0, 2.3)), -0.8], [place('cindrake', ...at(0.3, -5.2)), -0.4], [place('grumblok', ...at(-4.8, 2.3)), -0.35]];
    for (let i = 0; i < 19; i++) Math.random(); aim(...at(-2.8, 4.3)); settle(); run(0.03); g.input.held.attack = true; run(0.2); g.input.press('nova'); run(0.18); pack.forEach(([m, face]) => { m.face = face; });`,
  // Throne of the Unlight: refracted light strikes the ruby shell and cracks it open, the hero small beneath.
  '4-boss-korundrax': `
    const h = begin(15, 3, 11); wear(h, [['weapon', 4, 'blade'], ['helm', 4], ['armor', 3], ['boots', 3], ['charm', 4]]);
    for (const n of g.floor.rooms) n.seen = n.cleared = true, n.reveal = 1;
    const r = g.floor.rooms.find((q) => q.kind === 'boss'), c = [r.cx, r.cz]; enter(r, false, c[0] - 3.0, c[1] + 5.0); startBoss(g, r); g.hud.showBanner('', '', 0);
    const b = g.boss; b.spawning = 0; b.x = c[0] + 0.3; b.z = c[1] - 0.6; b.face = 0; b.hp = b.maxHp * 0.58; b.phase = 2; growShell(b, 3); b.grown = 1; b.wait = 9;
    for (let i = 0; i < 8; i++) h.bag.push(rollItem(g.rng, 11, 2)); h.hp *= 0.62; h.xp = h.xpNeeded() * 0.5; h.skillRest.nova = 3.4; h.mp *= 0.55;
    look(c[0], c[1] + 0.3, 21.5); settle(); aim(b.x, b.z); run(0.2); h.stats.beamSplit = 1; h.stats.beamHops = 0; strikeCrystal(g, r, r.crystals[0], 1, 0, new Set(r.crystals.filter((q, i) => i !== 0 && i !== 3))); run(0.13);`,
};
