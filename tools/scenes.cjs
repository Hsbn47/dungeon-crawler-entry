// The four entry scenes in the order the page shows them. Each string runs in the page after the helpers in capture.cjs.
module.exports = {
  // The cover: a run the bot really played, brought to the portal room of floor 2 with its own level, gear, bag and health. One cut wakes a crystal, its light burns a golem and a candle mage, and two finds lie in front.
  '1-portal-refraction': `
    const h = arrive(78, 'blade', portalOf(1)), r = g.room, at = (x, z) => [r.cx + x, r.cz + z];
    enter(r, false, ...at(1.7, -2.0)); look(...at(0.25, -1.15), 13.5); settle(); for (let i = 0; i < 1; i++) Math.random();
    const foes = [['cairnback', -2.75, 0.1, 0.5], ['hexwick', 0.65, 0.45, 0.1], ['cindrake', 5, 1.7, -0.8]].map(([kind, x, z, face]) => Object.assign(place(kind, ...at(x, z)), { face, want: face }));
    aim(...at(4, 0)); settle(); run(0.03); g.input.held.attack = true; run(0.155); foes.forEach((m, i) => { m.face = [0.5,0.1,-0.8][i]; });
    const put = (x, z, slot, rarity, kind, seed) => g.drops.push(Object.assign(makeDrop('gear', ...at(x, z), { item: rollItem(g.rng, h.level, 0, { slot, rarity, kind }), vx: 0, vz: 0, vy: 0, y: 0.35 }), { seed }));
    put(-4.1, 1.9, 'weapon', 3, 'blade', 4.4); put(1.4, 2, 'armor', 4, undefined, 4.4);`,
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
  // Throne of the Unlight, with the same run's hero: refracted light strikes the ruby shell and cracks it open.
  '4-korundrax-shell': `
    const h = arrive(17, 'blade', (q) => q.room && q.room.kind === 'boss'), r = g.room, c = [r.cx, r.cz];
    enter(r, false, c[0] - 3.4, c[1] + 4.6); startBoss(g, r); g.hud.showBanner('', '', 0);
    const b = g.boss; b.spawning = 0; b.x = c[0] + 0.3; b.z = c[1] - 0.6; b.face = 0; b.hp = b.maxHp * 0.58; b.phase = 2; growShell(b, 3); b.grown = 1; b.wait = 9;
    look(c[0], c[1] - 0.95, 26.9); settle(); aim(b.x, b.z); run(0.2); h.stats.beamSplit = 1; h.stats.beamHops = 0; strikeCrystal(g, r, r.crystals[0], 1, 0, new Set(r.crystals.filter((q, i) => i !== 0 && i !== 3))); run(0.18);`,
};
