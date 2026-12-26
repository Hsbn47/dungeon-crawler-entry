// Times one heavy fight frame: rules and draw-call building in the page, and the frame rate at each quality level here.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { join } = require('node:path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }); await page.goto(pathToFileURL(join(__dirname, '..', 'game', 'index.html')).href); await page.waitForFunction('window.game');
  console.log(await page.evaluate('(() => { const gl = game.renderer.gl, x = gl.getExtension("WEBGL_debug_renderer_info"); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : "renderer not named"; })()'));
  await page.evaluate(`document.querySelectorAll('.sheet').forEach((el) => { el.hidden = true; }); game.newRun(12); game.renderer.locked = true; game.hurtHero = () => false;
    window.fill = () => { const h = game.hero; while (game.monsters.length < 14) game.addMonster(['wobblet', 'snikkit', 'rattlebow', 'grumblok', 'hexwick', 'cindrake', 'cairnback'][game.monsters.length % 7], h.x + Math.random() * 8 - 4, h.z + Math.random() * 6 - 3, { hp: 50 }); }; fill();`);
  const cpu = await page.evaluate(`(() => { game.renderer.setQuality(3); const t = { step: 0, draw: 0, hud: 0 }, n = 240; for (let i = 0; i < n; i++) { if (i % 60 === 0) { game.hero.skillRest.nova = 0; game.hero.mp = 99; game.input.press('nova'); } const a = performance.now(); game.step(1 / 60); const b = performance.now(); const render = game.renderer.render; game.renderer.render = () => {}; game.frameCamera(1 / 60); game.drawFrame(); game.renderer.render = render; const c = performance.now(); game.hud.update(1 / 60); game.minimap.update(1 / 60); t.step += b - a; t.draw += c - b; t.hud += performance.now() - c; } return Object.entries(t).map(([k, v]) => k + ' ' + (v / n).toFixed(2) + ' ms').join(', '); })()`);
  console.log(`script time per frame with 14 monsters: ${cpu}`);
  for (const q of [0, 1, 2, 3]) { await page.evaluate(`game.renderer.setQuality(${q}); game.fps = 0; window.count = 0; if (!window.tally) { const f = game.frame.bind(game); game.frame = (t) => { window.count++; f(t); }; window.tally = true; }`); await page.waitForTimeout(700); await page.evaluate('window.count = 0'); await page.waitForTimeout(3000); console.log(`quality ${q}: ${(await page.evaluate('window.count') / 3).toFixed(1)} frames a second`); }
  await browser.close();
})();
