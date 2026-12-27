// The four entry scenes in the order the page shows them. Each string runs in the page after the helpers in capture.cjs.
module.exports = {
  // Bloomglass Hollow, the hero before the portal: one cut wakes a crystal, its light bends round to the next and burns the hexwick between them, and two finds lie on the moss.
  '1-portal-refraction': `
    const past = walked(4, (q) => q.room && q.room.kind === 'portal');
    const h = begin(4, 0, 1); recall(past); wear(h, [['weapon', 4, 'blade'], ['helm', 2], ['armor', 2], ['boots', 1], ['charm', 2]]); grow(h, 4);
    const r = g.floor.rooms.find((q) => q.kind === 'portal'), P = r.portalSpot, at = (x, z) => [P.x + x, P.z + z];
    for (let i = 0; i < 6; i++) h.bag.push(rollItem(g.rng, 5, 1.2)); h.xp = h.xpNeeded() * 0.62; h.hp *= 0.84; h.skillRest.comet = 2.2;
    enter(r, false, ...at(0.6, 1.5)); look(P.x + 0.4, P.z + 2.3, 13.4);
    const pack = [[place('hexwick', ...at(-1.0, 3.9)), 0.35], [place('snikkit', ...at(5.2, 5.5)), -0.8], [place('rattlebow', ...at(-4.8, 3.0)), 0.6]];
    for (let i = 0; i < 3; i++) Math.random(); aim(...at(3, 3.6)); settle(); run(0.03); g.input.held.attack = true; run(0.155); pack.forEach(([m, face]) => { m.face = face; });
    const put = (x, z, slot, rarity, kind) => g.drops.push(makeDrop('gear', ...at(x, z), { item: rollItem(g.rng, 4, 0, { slot, rarity, kind }), vx: 0, vz: 0, vy: 0, y: 0.35 }));
    put(-3.5, 5.55, 'weapon', 3, 'fangs'); put(0.8, 5.5, 'armor', 4);`,
  // The map of the whole descent, as key M shows it, in the middle of a run the bot is playing: two floors walked, the third half done, the throne still dark.
  '2-descent-map': `
    const past = walked(1, (q) => { if (q.floor.index !== 2) return false; const f = q.floor.rooms; f[4].later = f.filter((r) => r.seen).length < 6; return q.room && q.room.id === 4 && dist2d(q.hero.x, q.hero.z, f[4].cx, f[4].cz) < 3.4; });
    g.time = 0.2; g.hud.update(1); g.chart.toggle(true);`,
  // The Gilded Abyss: a lance thrust wakes one crystal and Prism Nova two more, so light runs all six and burns three monsters at once.
  '3-refraction-hexagon': `
    const past = walked(1, (q) => { if (q.floor.index !== 2) return false; const f = q.floor.rooms; f[4].later = f.filter((r) => r.seen).length < 6; return q.room && q.room.id === 4 && dist2d(q.hero.x, q.hero.z, f[4].cx, f[4].cz) < 3.4; });
    const h = begin(1, 2, 3); recall(past); wear(h, [['weapon', 2, 'lance'], ['helm', 3], ['armor', 3], ['boots', 2], ['charm', 2]]); grow(h, 7);
    const r = g.floor.rooms[4], at = (x, z) => [r.cx + x, r.cz + z];
    for (let i = 0; i < 8; i++) h.bag.push(rollItem(g.rng, 9, 1.6)); h.xp = h.xpNeeded() * 0.8; h.hp *= 0.68; h.mp *= 0.9; h.potions = { hp: 4, mp: 3 };
    enter(r, false, ...at(-0.3, 1.5)); look(r.cx - 0.2, r.cz - 0.05, 17.1);
    const pack = [[place('cairnback', ...at(5.0, 2.3)), -0.8], [place('cindrake', ...at(0.3, -5.2)), -0.4], [place('grumblok', ...at(-4.8, 2.3)), -0.35]];
    for (let i = 0; i < 19; i++) Math.random(); aim(...at(-2.8, 4.3)); settle(); run(0.03); g.input.held.attack = true; run(0.2); g.input.press('nova'); run(0.23); pack.forEach(([m, face]) => { m.face = face; });`,
  // Throne of the Unlight: refracted light strikes the ruby shell and cracks it open, the hero small beneath.
  '4-korundrax-shell': `
    const past = walked(15, (q) => q.room && q.room.kind === 'boss');
    const h = begin(15, 3, 11); recall(past); wear(h, [['weapon', 4, 'blade'], ['helm', 4], ['armor', 3], ['boots', 3], ['charm', 4]]);
    const r = g.floor.rooms.find((q) => q.kind === 'boss'), c = [r.cx, r.cz]; enter(r, false, c[0] - 3.0, c[1] + 5.0); startBoss(g, r); g.hud.showBanner('', '', 0);
    const b = g.boss; b.spawning = 0; b.x = c[0] + 0.3; b.z = c[1] - 0.6; b.face = 0; b.hp = b.maxHp * 0.58; b.phase = 2; growShell(b, 3); b.grown = 1; b.wait = 9;
    for (let i = 0; i < 8; i++) h.bag.push(rollItem(g.rng, 11, 2)); h.hp *= 0.62; h.xp = h.xpNeeded() * 0.5; h.skillRest.nova = 3.4; h.mp *= 0.55;
    look(c[0], c[1] + 0.3, 21.5); settle(); aim(b.x, b.z); run(0.2); h.stats.beamSplit = 1; h.stats.beamHops = 0; strikeCrystal(g, r, r.crystals[0], 1, 0, new Set(r.crystals.filter((q, i) => i !== 0 && i !== 3))); run(0.18);`,
};
