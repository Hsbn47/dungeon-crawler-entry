// Plays whole runs with a simple bot through the real input object and the real rules, without drawing.
// Usage: node tools/playtest.cjs [runs] [first seed] [clumsy|idle]
// "clumsy" sees only a third of the blows coming; "idle" stands still, to prove a run can be lost.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { join } = require('node:path');

const BOT = (seed, idle, weapon, clumsy) => {
  window.requestAnimationFrame = () => 0;
  const g = window.game, log = []; let ended = null, lastFloor = -1, floorStart = 0, hits = 0;
  document.querySelectorAll('.sheet').forEach((el) => { el.hidden = true; });
  g.menus.showEnd = (won, from) => { ended = { won, from: from ? from.name : null }; };
  const hurt = g.hurtHero.bind(g); g.hurtHero = (n, f) => { const r = hurt(n, f); if (r) hits++; return r; };
  g.newRun(seed);
  const keys = g.input.keys, steer = (dx, dz) => { keys.clear(); if (dx > 0.35) keys.add('KeyD'); if (dx < -0.35) keys.add('KeyA'); if (dz > 0.35) keys.add('KeyS'); if (dz < -0.35) keys.add('KeyW'); };
  const open = (x, z) => { const t = tileAt(g.floor, x, z); if (t === TILE.rock || t === TILE.pool) return false; if (t === TILE.gate) { const q = gateAt(g.floor, x, z); if (q && q.link.lock && g.floor.keys[q.link.lock] <= 0) return false; } return true; };
  // Breadth-first over the whole floor, around obstacles; returns the next step from the hero toward the goal. Urns are walked round, or broken when they fill the only way.
  const route = (tx, tz) => { const n = search(tx, tz, true); if (n) return n; const through = search(tx, tz, false); if (through && g.room && g.room.urns.some((u) => dist2d(u.x, u.z, g.hero.x, g.hero.z) < 2.2)) { const u = g.room.urns.find((q) => dist2d(q.x, q.z, g.hero.x, g.hero.z) < 2.2); g.aimPoint = { x: u.x, z: u.z }; const p = g.camera.project(u.x, 0.7, u.z); g.input.mouse.x = p.x; g.input.mouse.y = p.y; window.botAttack = true; } return through; };
  const search = (tx, tz, urns) => {
    const w = g.floor.w, d = g.floor.d, from = new Int32Array(w * d).fill(-1), blocked = new Uint8Array(w * d);
    for (const r of g.floor.rooms) for (const b of urns ? [...r.blocks, ...r.urns] : r.blocks) for (let z = Math.floor(b.z - 2); z <= b.z + 2; z++) for (let x = Math.floor(b.x - 2); x <= b.x + 2; x++) if (dist2d(x + 0.5, z + 0.5, b.x, b.z) < b.r + 0.4) blocked[z * w + x] = 1;
    const goal = Math.floor(tz) * w + Math.floor(tx), start = Math.floor(g.hero.z) * w + Math.floor(g.hero.x), queue = [goal]; from[goal] = goal; blocked[start] = blocked[goal] = 0;
    for (let i = 0; i < queue.length; i++) { const c = queue[i]; if (c === start) break; const x = c % w, z = (c - x) / w; for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (z + oz) * w + x + ox; if (from[n] < 0 && !blocked[n] && open(x + ox + 0.5, z + oz + 0.5)) { from[n] = c; queue.push(n); } } }
    if (from[start] < 0) return null; const n = from[start], x = n % w; return { x: x + 0.5, z: (n - x) / w + 0.5 };
  };
  const walk = (x, z) => { const n = dist2d(x, z, g.hero.x, g.hero.z) < 1.2 ? { x, z } : route(x, z); if (!n) return false; const dx = n.x - g.hero.x, dz = n.z - g.hero.z, l = Math.hypot(dx, dz) || 1; steer(dx / l, dz / l); return true; };
  const known = (r) => r.seen || r.neighbors.some((n) => g.floor.rooms[n].seen);
  let stuck = 0, last = { x: 0, z: 0 };
  for (let tick = 0; tick < 60 * 60 * 20 && !ended; tick++) {
    const h = g.hero, input = g.input; input.held.attack = false;
    if (g.state === 'boon') { g.menus.choice(0); continue; }
    if (g.floor.index !== lastFloor) { if (lastFloor >= 0) log.push(`floor ${lastFloor + 1}: ${Math.round(g.elapsed - floorStart)} s, level ${h.level}, hp ${Math.round(h.hp)}/${h.stats.maxHp}, potions ${h.potions.hp}, power ${Math.round(h.power())}, ${h.gear.weapon.name}, hits taken ${hits}`); lastFloor = g.floor.index; floorStart = g.elapsed; hits = 0; }
    if (weapon && tick === 1) h.gear.weapon = rollItem(g.rng, 1, 0, { slot: 'weapon', kind: weapon, rarity: 0 }), h.recount();
    if (!idle && tick % 4 === 0) {
      keys.clear();
      for (const it of [...h.bag]) if (itemScore(it) > itemScore(h.gear[it.slot]) && (it.slot !== 'weapon' || !weapon || it.kind === weapon)) h.equip(it); else if (h.bag.length > 8) h.bag.splice(h.bag.indexOf(it), 1);
      if (h.hp < h.stats.maxHp * 0.4 && h.potions.hp > 0) input.press('drinkHp');
      const foes = g.monsters.filter((m) => m.alive && m.spawning <= 0), foe = foes.sort((a, b) => a.gap(h) - b.gap(h))[0], danger = g.telegraphs.find((t) => dist2d(t.x, t.z, h.x, h.z) < t.size + 0.5) || g.shots.find((s) => s.hostile && dist2d(s.x, s.z, h.x, h.z) < 2.2);
      if (foe) {
        const aim = g.camera.project(foe.x, 0.7, foe.z); input.mouse.x = aim.x; input.mouse.y = aim.y; g.aimPoint = { x: foe.x, z: foe.z };
        const kind = WEAPONS[h.weaponKind()], reach = (h.weaponKind() === 'wand' ? 6.5 : h.weaponKind() === 'maul' ? 3 : kind.reach) + foe.r, d = foe.gap(h), away = Math.atan2(h.x - foe.x, h.z - foe.z);
        const crystal = foe.spec.boss && foe.shell > 0 ? g.room.crystals.filter((c) => c.cool <= 0).sort((a, b) => dist2d(a.x, a.z, h.x, h.z) - dist2d(b.x, b.z, h.x, h.z))[0] : null;
        if (danger && danger.noticed === undefined) danger.noticed = !clumsy || Math.random() < 0.33;
        if (danger && danger.noticed) { const a = danger.size ? Math.atan2(h.x - danger.x, h.z - danger.z) : danger.dir + Math.PI / 2; steer(Math.sin(a), Math.cos(a)); if (Math.random() < 0.25) input.press('dash'); }
        else if (crystal) { walk(crystal.x, crystal.z); if (dist2d(crystal.x, crystal.z, h.x, h.z) < 2.6) { g.aimPoint = { x: crystal.x, z: crystal.z }; const p = g.camera.project(crystal.x, 0.7, crystal.z); input.mouse.x = p.x; input.mouse.y = p.y; } }
        else if (d > reach * 0.85) walk(foe.x, foe.z); else if (d < reach * 0.5) steer(Math.sin(away + 0.6), Math.cos(away + 0.6));
        const near = crystal ? dist2d(crystal.x, crystal.z, h.x, h.z) < 2.6 : d < reach; window.botAttack = near;
        if (foes.filter((m) => m.gap(h) < 4).length > 1 || (foe.elite && d < 4) || (foe.spec.boss && d < 5)) input.press('nova');
        if (d < 9 && (foes.length > 2 || foe.elite || foe.spec.boss)) input.press('comet'); if (h.level >= 4 && (foe.elite || foe.spec.boss || foes.length > 4) && d < 8) input.press('spectrum');
      } else {
        window.botAttack = false;
        const loot = g.drops.find((d) => d.kind !== 'shard' && !(d.kind.startsWith('potion') && h.potions[d.kind === 'potionHp' ? 'hp' : 'mp'] >= 5) && !d.warned && !d.far && tileAt(g.floor, d.x, d.z) === TILE.floor), hurtNow = h.hp < h.stats.maxHp * 0.55;
        let goal = loot || null, use = false;
        if (!goal && !g.room?.fighting) for (const r of g.floor.rooms) if (r.seen && r.cleared) { const t = r.things.find((q) => !q.used && !q.asleep && (q.kind === 'chest' || q.kind === 'altar' || (q.kind === 'spring' && hurtNow) || (q.kind === 'stall' && q.price <= h.shards && (q.item ? itemScore(q.item) > itemScore(h.gear[q.item.slot]) : h.potions[q.goods] < 3)))); if (t && route(t.x, t.z + 1.6)) { goal = { x: t.x, z: t.z + 1.6 }; use = dist2d(t.x, t.z, h.x, h.z) < t.reach; break; } }
        if (!goal) { const rooms = g.floor.rooms.filter((r) => known(r) && (!r.cleared || !r.seen) && r.kind !== 'portal' && r.kind !== 'boss').sort((a, b) => dist2d(a.cx, a.cz, h.x, h.z) - dist2d(b.cx, b.cz, h.x, h.z)); const r = rooms.find((q) => route(q.cx, q.cz + 2)); if (r) goal = { x: r.cx, z: r.cz + 2 }; }
        if (!goal) { const r = g.floor.rooms.find((q) => q.kind === 'portal' || q.kind === 'boss'), t = r.things.find((q) => q.kind === 'portal' && !q.asleep); if (t && dist2d(t.x, t.z, h.x, h.z) < 1.9) use = true; goal = t ? { x: t.x, z: t.z + 1 } : { x: r.cx, z: r.cz + 2 }; }
        const way = use || walk(goal.x, goal.z); if (!way && g.room) { const a = Math.atan2(g.room.cx - h.x, g.room.cz + 2 - h.z) + Math.random() - 0.5; steer(Math.sin(a), Math.cos(a)); } window.botGoal = `${goal.kind || ''} ${goal.x.toFixed(1)},${goal.z.toFixed(1)} use ${use} way ${!!way}`; if (stuck > 1 && tick % 480 < 60) { const a = tick * 0.7; steer(Math.sin(a), Math.cos(a)); } if (use) input.press('use');
      }
    }
    if (!idle) input.held.attack = !!window.botAttack;
    if (tick % 240 === 0) { if (dist2d(h.x, h.z, last.x, last.z) < 0.4 && !g.monsters.length) stuck++; else if (stuck > 0) stuck -= 0.5; last = { x: h.x, z: h.z }; if (stuck > 12) return { log, ended: { won: false, from: `STUCK in ${g.room && g.room.kind} room ${g.room && g.room.id} at ${h.x.toFixed(1)},${h.z.toFixed(1)} floor ${g.floor.index + 1} keys ${JSON.stringify(g.floor.keys)} state ${g.state} goal ${window.botGoal} near ${g.near && g.near.kind} drops ${g.drops.map((d) => `${d.kind}@${d.x.toFixed(1)},${d.z.toFixed(1)}`).join(' ')}` }, time: g.elapsed }; }
    if (idle && tick === 0) { const r = g.floor.rooms.find((q) => q.kind === 'battle'); h.x = r.cx; h.z = r.cz + 2; }
    g.camera.update(1 / 60, h.x, h.z, 1280, 800); g.step(1 / 60);
  }
  return { log, ended, time: g.elapsed, level: g.hero.level, kills: g.hero.kills, floor: g.floor.index + 1, boss: ended ? '' : `in ${g.room && g.room.kind} room, hero ${g.hero.x.toFixed(1)},${g.hero.z.toFixed(1)}, wave ${g.room && g.room.wave}, foes ${g.monsters.map((m) => `${m.kind} ${m.state} ${Math.round(m.hp)}hp spawn ${m.spawning.toFixed(1)} at ${m.x.toFixed(1)},${m.z.toFixed(1)}`).join('; ')}, goal ${window.botGoal}` };
};

(async () => {
  const [runs = '3', first = '11', mode = ''] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  // Four runs at a time, so a small machine is not swamped.
  let next = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (next < +runs) await play(next++); }));
  async function play(i) {
    const page = await browser.newPage({ viewport: { width: 320, height: 200 } });
    page.on('pageerror', (e) => console.log('pageerror', e.stack.slice(0, 400)));
    await page.goto(pathToFileURL(join(__dirname, '..', 'game', 'index.html')).href); await page.waitForFunction('window.game');
    const seed = +first + i, kind = ['', 'lance', 'maul', 'fangs', 'wand'][i % 5];
    const r = await page.evaluate(`(${BOT})(${seed}, ${mode === 'idle'}, '${mode === 'idle' ? '' : kind}', ${mode === 'clumsy'})`);
    console.log(`seed ${seed} ${kind || 'any weapon'}: ${r.ended ? (r.ended.won ? 'WON' : `lost to ${r.ended.from}`) : 'timed out'} on floor ${r.floor} after ${Math.floor(r.time / 60)}m${Math.round(r.time % 60)}s, level ${r.level}, ${r.kills} slain ${r.boss || ''}`);
    for (const l of r.log) console.log('   ', l);
    await page.close();
  }
  await browser.close();
})();
