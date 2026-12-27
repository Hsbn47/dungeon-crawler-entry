// Takes the four entry screenshots from the running game: real rooms, monsters, loot and skills, set up through
// the game's own calls and then played for a moment, exactly as rendered. Usage: node tools/capture.cjs [scene...]
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

// STEADY runs before the game loads and HELPERS before each scene: one steady clock, one steady dice, and no sound,
// whose timing follows the real clock. `walked` lets the bot play the same dungeon first,
// from the first room to the scene's own, so what a scene says of rooms walked and species met is what a real run had seen by then.
const STEADY = 'window.requestAnimationFrame = () => 0; window.dice = 7; Math.random = () => { dice = (dice * 16807) % 2147483647; return dice / 2147483647; };';
const HELPERS = `
  const g = window.game, W = 1280, H = 800; g.audio.wake = () => {}; g.renderer.locked = true; g.renderer.setQuality(0);
  const bot = ${require('./bot.cjs')};
  const walked = (seed, until) => { dice = 7; g.time = 0.2; g.camera.seed = 0; g.flowRest = 0; g.lockNag = 0; g.input.keys.clear(); const log = bot(seed, false, '', false, until); if (log.ended) throw new Error('the bot fell: ' + JSON.stringify(log)); g.input.keys.clear(); g.input.held.attack = false; g.input.presses = {}; return { met: [...g.met], floors: g.atlas.map((f) => f.rooms.map((r) => ({ seen: r.seen, cleared: r.cleared }))), level: g.hero.level, kills: g.hero.kills }; };
  const recall = (past) => { g.met = new Set(past.met); past.floors.forEach((rooms, i) => rooms.forEach((q, id) => { if (q.seen) Object.assign(g.atlas[i].rooms[id], q, { reveal: 1 }); })); };
  const begin = (seed, floor, level) => {
    dice = 7;
    document.querySelectorAll('.sheet').forEach((el) => { el.hidden = true; }); g.newRun(seed); g.time = 0.2; g.camera.seed = 0;
    const h = g.hero; h.level = level; h.recount(); if (floor) g.enterFloor(floor); g.hud.showBanner('', '', 0); g.hud.lootLeft = 0; g.hud.setCompact(true); return h;
  };
  const enter = (room, cleared, x, z) => { g.floor.rooms.forEach((r) => { if (r.neighbors.includes(room.id)) r.reveal = r.seen ? 1 : 0; }); Object.assign(g.hero, { x, z }); room.seen = true; room.reveal = 1; room.cleared = cleared; g.room = room; room.waves = []; room.wave = 0; room.fighting = !cleared; for (const s in room.gates) room.gates[s].shut = cleared ? 0 : 1; };
  const wear = (h, list) => { for (const [slot, rarity, kind, perk] of list) { const it = rollItem(g.rng, h.level, 0, { slot, rarity, kind }); h.gear[slot] = it; } h.recount(); h.hp = h.stats.maxHp; h.mp = h.stats.maxMp; };
  const grow = (h, level) => { h.level = level; h.recount(); h.hp = h.stats.maxHp; h.mp = h.stats.maxMp; };
  // The bot plays the whole run up to the scene: level, worn gear, bag, health and every count stay as it brought them.
  const arrive = (seed, weapon, until) => {
    dice = 7; g.time = 0.2; g.camera.seed = 0; g.flowRest = 0; g.lockNag = 0; g.input.keys.clear();
    const log = bot(seed, false, weapon, false, until); if (log.ended) throw new Error('the bot fell: ' + JSON.stringify(log));
    g.input.keys.clear(); g.input.held.attack = false; g.input.presses = {}; dice = 7; g.time = 0.2; g.camera.seed = 0; g.chain = null; g.near = null;
    for (const list of ['monsters', 'shots', 'telegraphs', 'timers', 'drops']) g[list].length = 0;
    document.querySelectorAll('.sheet').forEach((el) => { el.hidden = true; }); g.hud.showBanner('', '', 0); g.hud.lootLeft = 0; g.hud.setCompact(true);
    const h = g.hero; Object.assign(h, { cooldown: 0, swing: 9, combo: 0, dashTime: 0, safe: 0 }); for (const s in h.skillRest) h.skillRest[s] = 0; g.room.crystals.forEach((c) => { c.cool = 0; }); return h;
  };
  const portalOf = (floor) => (q) => q.floor.index === floor && q.room && q.room.kind === 'portal' && q.floor.rooms.every((r) => r.seen);
  const place = (kind, x, z, o) => { const m = g.addMonster(kind, x, z, o); m.spawning = 0; m.t = 1; m.face = Math.atan2(g.hero.x - x, g.hero.z - z); return m; };
  const aim = (x, z) => { const p = g.camera.project(x, 0.7, z); g.input.mouse.x = p.x; g.input.mouse.y = p.y; g.aimPoint = { x, z }; };
  const settle = () => { g.effects.clear(); g.labels.floats.length = 0; };
  const look = (x, z, d) => { g.shot = true; g.camera.distance = g.camera.wantDistance = d; g.camera.trauma = 0; g.camera.snapTo(x, z); g.camera.update(0, x, z, W, H); };
  const run = (seconds, each) => { for (let t = 0; t < seconds; t += 1 / 60) { if (each) each(t); g.step(1 / 60); } };
  const show = () => { g.hud.refreshGear(); g.hud.slow = 0; g.hud.update(0.001); g.labels.panelRest = 0; g.camera.trauma = 0; g.camera.update(0, g.camera.focus[0], g.camera.focus[2], W, H); g.drawFrame(); g.hud.slow = 0; g.hud.update(0.001); g.minimap.rest = 0; g.minimap.update(0.001); };
`;
const SCENES = require(process.env.SCENES || './scenes.cjs');

(async () => {
  const wanted = process.argv.slice(2), out = process.env.SHOTS_DIR || join(__dirname, '..', 'screenshots');
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, scene] of Object.entries(SCENES)) {
    if (wanted.length && !wanted.some((w) => name.includes(w))) continue;
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('pageerror', (e) => console.log(`${name}: ${e.stack}`));
    await page.addInitScript(STEADY); await page.goto(pathToFileURL(join(__dirname, '..', 'game', 'index.html')).href);
    await page.waitForFunction('window.game', null, { timeout: 25000 });
    const note = await page.evaluate(`(() => { ${HELPERS} ${scene} show(); })()`);
    if (note) console.log(note);
    await page.waitForTimeout(700);
    let quality = 92, bytes;
    do { bytes = await page.screenshot({ type: 'jpeg', quality }); quality -= 3; } while (bytes.length > 256 * 1024 - 2048);
    writeFileSync(join(out, `${name}.jpg`), bytes);
    console.log(`${name}.jpg  ${bytes.length} bytes  quality ${quality + 3}`);
    await page.close();
  }
  await browser.close();
})();
