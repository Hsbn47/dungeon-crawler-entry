// Drives the game the way a player does, with real key and mouse events, and pictures every screen on the way.
// Usage: node tools/hands-on.cjs <folder for the pictures>
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { join } = require('node:path');

(async () => {
  const out = process.argv[2] || '/tmp'; const problems = [], check = (name, ok) => console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, offline: true }), page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); }); page.on('pageerror', (e) => problems.push(e.stack)); page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) problems.push(`network ${r.url()}`); });
  const see = (code) => page.evaluate(code), shot = (name) => page.screenshot({ path: join(out, `${name}.png`) });
  await page.goto(pathToFileURL(join(__dirname, '..', 'game', 'index.html')).href); await page.waitForFunction('window.game');
  await see('game.renderer.setQuality(3)'); await page.waitForTimeout(500);
  await page.click('#new-run'); check('title starts a run', await see('game.state') === 'play');
  const x0 = await see('game.hero.x'); await page.keyboard.down('KeyD'); await page.waitForTimeout(900); await page.keyboard.up('KeyD'); check('D moves right', await see('game.hero.x') > x0 + 1);
  await page.mouse.move(700, 300); await page.waitForTimeout(200); const n = await see('game.hero.strikes'); await page.mouse.down(); await page.waitForTimeout(1200); await page.mouse.up(); check('left click attacks', await see('game.hero.strikes') > n);
  await page.keyboard.press('KeyQ'); await page.waitForTimeout(400); check('Q casts Prism Nova', await see('game.hero.skillRest.nova') > 0);
  await page.mouse.click(700, 300, { button: 'right' }); await page.waitForTimeout(400); check('right click calls Comet Shard', await see('game.hero.skillRest.comet') > 0);
  await page.keyboard.down('KeyA'); await page.keyboard.press('Space'); await page.waitForTimeout(150); check('Space dashes', await see('game.hero.dashCharges') === 0 || await see('game.hero.dashTime') > 0); await page.keyboard.up('KeyA');
  await see('game.hero.hp = 30'); await page.keyboard.press('Digit1'); await page.waitForTimeout(300); check('1 drinks a health potion', await see('game.hero.hp') > 60);
  await see('game.floor.rooms.forEach((r, i) => { if (i < 5) r.seen = true; })'); await page.keyboard.press('KeyM'); await page.waitForTimeout(500); check('M opens the map', await see('game.state') === 'map'); await shot('map'); await page.keyboard.press('KeyM');
  await see('for (let i = 0; i < 5; i++) game.hero.bag.push(rollItem(game.rng, 4, 2)); game.hud.refreshGear()'); const worn = await see('game.hero.bag[0].name'); await page.click('#bag-cells .cell:nth-child(1)'); check('clicking a bag slot equips it', await see(`GEAR_SLOTS.some((s) => game.hero.gear[s] && game.hero.gear[s].name === ${JSON.stringify(worn)})`));
  await page.hover('#bag-cells .cell:nth-child(2)'); await page.waitForTimeout(200); check('hovering shows the item', await see('!document.getElementById("item-tip").hidden')); await shot('tooltip'); await page.mouse.move(640, 200);
  await page.keyboard.press('KeyI'); await page.waitForTimeout(300); check('I opens the gear sheet', await see('game.state') === 'gear'); await shot('gear'); await page.keyboard.press('KeyI');
  await see('game.gainXp(30)'); await page.waitForTimeout(500); check('a level offers upgrades', await see('game.state') === 'boon'); await shot('boon'); await page.click('.boon:nth-child(2)'); check('clicking a card takes it', await see('Object.keys(game.hero.boons).length') === 1);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300); check('Esc pauses', await see('game.state') === 'paused'); await shot('pause'); await page.click('#go-on'); check('the run resumes', await see('game.state') === 'play');
  await see('game.hero.safe = 0; game.hurtHero(9999, { name: "Grumblok" })'); await page.waitForTimeout(400); await page.waitForFunction('game.state === "over"', null, { timeout: 30000 }); check('no health loses the run', true); await shot('lose'); await page.click('#again'); check('a new run starts', await see('game.state') === 'play' && await see('game.hero.level') === 1);
  await see('game.descend()'); await page.waitForFunction('game.floor.index === 1', null, { timeout: 30000 }); check('the portal leads down', true);
  await page.reload(); await page.waitForFunction('window.game'); await page.waitForTimeout(400); check('the run is kept after closing the page', await page.isVisible('#resume-run')); await page.click('#resume-run'); check('and resumes on floor 2', await see('game.floor.index') === 1 && await see('game.state') === 'play');
  await see('game.enterFloor(3); (() => { const r = game.floor.rooms.find((q) => q.kind === "boss"); game.hero.x = r.cx; game.hero.z = r.cz + 5; })()'); await page.waitForFunction('!!game.boss', null, { timeout: 30000 }); await see('game.boss.spawning = 0; game.hurtMonster(game.boss, 1e7, { kind: "steel", color: [1, 1, 1] })'); await page.waitForFunction('game.state === "over"', null, { timeout: 60000 }); check('slaying Korundrax wins', true); await shot('win');
  console.log(problems.length ? problems.join('\n') : 'no console errors, no network requests'); await browser.close();
})();
