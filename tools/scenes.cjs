// The four entry scenes, in the order the page shows them. Each string runs in the page after the helpers in capture.cjs.
module.exports = {
  // A portal hall in full swing: hero in the middle, every kind of monster round it, crystals and portal burning.
  '1-portal-hall': `
    const h = begin(12, 0, 5); wear(h, [['weapon', 4, 'blade'], ['helm', 2], ['armor', 3], ['boots', 1], ['charm', 2]]);
    for (const r of g.floor.rooms) if (r.id < 6) r.seen = r.cleared = true, r.reveal = 1;
    const r = g.floor.rooms.find((q) => q.kind === 'portal'), c = [r.cx, r.cz]; enter(r, false, c[0], c[1] + 0.6);
    for (let i = 0; i < 6; i++) h.bag.push(rollItem(g.rng, 5, 1.2)); h.shards = 86; h.kills = 47; h.xp = h.xpNeeded() * 0.62;
    look(c[0], c[1] + 0.2, 16.5);
    place('wobblet', c[0] - 4.2, c[1] + 1.6); place('snikkit', c[0] + 3.6, c[1] + 2.4); place('rattlebow', c[0] - 5, c[1] - 2.6); place('grumblok', c[0] + 4.4, c[1] - 1.4, { elite: 'savage' });
    place('hexwick', c[0] - 1.9, c[1] - 3.4); place('cairnback', c[0] - 7.4, c[1] - 0.4); place('cindrake', c[0] + 1.8, c[1] - 3.2); place('wobblet', c[0] + 1.6, c[1] + 4); 
    aim(c[0] + 3, c[1] - 0.6); run(0.5);`,
};
